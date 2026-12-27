'use strict';
// Evaluation launcher. Run it through with-disposable-db.cjs so TEST_DATABASE_URL points at a private database:
//   node server/test/with-disposable-db.cjs -- node server/test/eval-launch.cjs serve
// It never reads .env or DATABASE_URL, builds an isolated APP_ENV=test environment, prepares a private schema and serves the API.
const { spawn, spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const { assertDisposableTestDatabase } = require('./test-database-guard.cjs');

const root = path.resolve(__dirname, '..', '..');

async function main() {
  const mode = process.argv[2];
  if (mode !== 'serve') throw new Error('Usage: eval-launch.cjs serve');
  const { url: databaseUrl } = await assertDisposableTestDatabase(process.env);

  const { PrismaClient } = require('@prisma/client');
  const schema = `mysouk_eval_${randomBytes(8).toString('hex')}`;
  const scoped = new URL(databaseUrl);
  scoped.searchParams.set('schema', schema);
  const env = {
    ...process.env,
    APP_ENV: 'test',
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: process.env.EVAL_PORT || '4000',
    DATABASE_URL: scoped.toString(),
    JWT_SECRET: randomBytes(32).toString('hex'),
  };
  delete env.TEST_DATABASE_URL;

  const admin = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  let child;
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    if (child && child.exitCode === null) child.kill();
    try {
      await admin.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await admin.$disconnect();
    }
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK']) {
    process.on(signal, () => close().finally(() => process.exit(130)));
  }

  try {
    await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    const step = (script, args) => {
      const result = spawnSync(process.execPath, [script, ...args], { cwd: root, env, encoding: 'utf8' });
      if (result.status !== 0) throw new Error(`${path.basename(script)} failed:\n${result.stderr || result.stdout}`);
    };
    step(require.resolve('prisma/build/index.js'), ['migrate', 'deploy']);
    step(require.resolve('tsx/cli'), ['prisma/seed.ts']);

    child = spawn(process.execPath, ['dist-server/main.js'], { cwd: root, env, stdio: 'inherit' });
    const code = await new Promise((resolve) => child.on('exit', (status) => resolve(status ?? 1)));
    process.exitCode = code;
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
