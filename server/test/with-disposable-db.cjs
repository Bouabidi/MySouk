'use strict';
// Starts a private, labelled PostgreSQL container, runs a command against it, then removes exactly what it created.
// Usage: node server/test/with-disposable-db.cjs -- <command> [args...]
//        node server/test/with-disposable-db.cjs --reap     (removes leftovers whose owning process no longer exists)
const { spawn, spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { MARKER } = require('./test-database-guard.cjs');

const IMAGE = 'postgres:16-alpine';
const PHASE_LABEL = 'msf-phase=1.2';
const HELPER_LABEL = 'msf-helper=with-disposable-db';
const DB_NAME = 'mysouk_test';

const docker = (args, options = {}) => spawnSync('docker', args, { encoding: 'utf8', ...options });

function labelsOf(kind, name) {
  const field = kind === 'container' ? '.Config.Labels' : '.Labels';
  const result = docker([kind, 'inspect', '--format', `{{json ${field}}}`, name]);
  if (result.status !== 0) return undefined;
  try {
    return JSON.parse(result.stdout.trim()) ?? {};
  } catch {
    return {};
  }
}

// Only removes a resource that still carries this run's labels.
function removeOwned(kind, name, runId) {
  const labels = labelsOf(kind, name);
  if (!labels) return;
  if (labels['msf-phase'] !== '1.2' || labels['msf-helper'] !== 'with-disposable-db' || labels['msf-run'] !== runId) {
    console.error(`Refusing to remove ${kind} ${name}: labels do not match this run.`);
    return;
  }
  const args = kind === 'container' ? ['rm', '-f', '-v', name] : [kind, 'rm', name];
  const result = docker(args);
  console.error(`${result.status === 0 ? 'Removed' : 'Could not remove'} ${kind} ${name}`);
}

function reap() {
  const listed = docker(['ps', '-a', '--filter', `label=${PHASE_LABEL}`, '--filter', `label=${HELPER_LABEL}`, '--format', '{{.Names}}']);
  for (const name of listed.stdout.split(/\r?\n/).filter(Boolean)) {
    const labels = labelsOf('container', name) ?? {};
    const pid = Number(labels['msf-owner-pid']);
    let alive = false;
    try {
      process.kill(pid, 0);
      alive = true;
    } catch {
      alive = false;
    }
    if (alive) {
      console.error(`Skipping ${name}: owner process ${pid} is still running.`);
      continue;
    }
    const runId = labels['msf-run'];
    removeOwned('container', name, runId);
    removeOwned('network', `${name}-net`, runId);
    removeOwned('volume', `${name}-vol`, runId);
  }
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--reap') return reap();
  const separator = argv.indexOf('--');
  const command = separator === -1 ? argv : argv.slice(separator + 1);
  if (command.length === 0) throw new Error('Usage: with-disposable-db.cjs -- <command> [args...]');

  const runId = randomBytes(4).toString('hex');
  const container = `msf-p12-${runId}`;
  const network = `${container}-net`;
  const volume = `${container}-vol`;
  const labels = ['--label', 'msf-phase=1.2', '--label', 'msf-helper=with-disposable-db', '--label', `msf-run=${runId}`, '--label', `msf-owner-pid=${process.pid}`];
  const password = randomBytes(18).toString('hex');
  let cleaned = false;
  let child;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (child && child.exitCode === null) child.kill();
    removeOwned('container', container, runId);
    removeOwned('network', network, runId);
    removeOwned('volume', volume, runId);
  };
  process.on('exit', cleanup);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) {
    process.on(signal, () => {
      cleanup();
      process.exit(130);
    });
  }

  const must = (result, what) => {
    if (result.status !== 0) throw new Error(`${what} failed: ${(result.stderr || '').trim().split('\n')[0]}`);
    return result;
  };
  must(docker(['network', 'create', ...labels, network]), 'network create');
  must(docker(['volume', 'create', ...labels, volume]), 'volume create');
  must(
    docker(
      ['run', '-d', '--name', container, ...labels, '--network', network, '-v', `${volume}:/var/lib/postgresql/data`,
        '-p', '127.0.0.1::5432', '-e', 'POSTGRES_PASSWORD', '-e', `POSTGRES_DB=${DB_NAME}`, IMAGE],
      { env: { ...process.env, POSTGRES_PASSWORD: password } },
    ),
    'container start',
  );

  // The init-time server listens on the socket only, so a TCP query succeeding means the final server is up.
  let ready = false;
  for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
    ready = docker(['exec', container, 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-d', DB_NAME, '-tAc', 'select 1']).status === 0;
    if (!ready) await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (!ready) throw new Error('Disposable PostgreSQL did not become ready.');
  must(docker(['exec', container, 'psql', '-U', 'postgres', '-d', DB_NAME, '-c', `COMMENT ON DATABASE ${DB_NAME} IS '${MARKER}'`]), 'marker');

  const mapping = must(docker(['port', container, '5432/tcp']), 'port lookup').stdout.split(/\r?\n/).find((line) => line.startsWith('127.0.0.1:'));
  if (!mapping) throw new Error('The disposable database is not published on loopback.');
  const port = mapping.split(':')[1].trim();

  const env = { ...process.env, TEST_DATABASE_URL: `postgresql://postgres:${password}@127.0.0.1:${port}/${DB_NAME}` };
  delete env.DATABASE_URL;
  // With --exit-on-stdin-close the caller ends the run by closing our stdin, which allows cleanup where signals do not exist (Windows).
  const stdinShutdown = argv.slice(0, Math.max(separator, 0)).includes('--exit-on-stdin-close');
  if (stdinShutdown) {
    process.stdin.resume();
    process.stdin.on('end', () => {
      cleanup();
      process.exit(0);
    });
  }
  child = spawn(command[0], command.slice(1), { stdio: [stdinShutdown ? 'ignore' : 'inherit', 'inherit', 'inherit'], env, shell: false });
  const code = await new Promise((resolve) => {
    child.on('error', (error) => {
      console.error(error.message);
      resolve(1);
    });
    child.on('exit', (status) => resolve(status ?? 1));
  });
  cleanup();
  process.exitCode = code;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
