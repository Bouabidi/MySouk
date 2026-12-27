const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const { loadAppConfig, assertSeedAllowed, ConfigError } = require(path.join(root, 'dist-server', 'config', 'app-config.js'));

const secret = () => randomBytes(32).toString('hex');
const caUrl = 'postgresql://app:pw@db:5432/mysouk?sslmode=require&sslaccept=strict&sslcert=/run/certs/ca.crt';
const devEnv = (extra = {}) => ({ APP_ENV: 'test', NODE_ENV: 'test', DATABASE_URL: 'postgresql://u:p@localhost:5432/x', JWT_SECRET: secret(), ...extra });
const prodEnv = (extra = {}) => ({ APP_ENV: 'production', NODE_ENV: 'production', DATABASE_URL: caUrl, JWT_SECRET: secret(), ...extra });

function problemsOf(env) {
  try {
    loadAppConfig(env);
  } catch (error) {
    assert.ok(error instanceof ConfigError);
    return error.problems.join('\n');
  }
  return null;
}

test('valid development, test and production configurations are accepted', () => {
  assert.equal(loadAppConfig(devEnv()).appEnv, 'test');
  assert.equal(loadAppConfig(devEnv({ APP_ENV: 'development', NODE_ENV: undefined })).isDeployed, false);
  assert.equal(loadAppConfig(prodEnv()).isDeployed, true);
  assert.equal(loadAppConfig(prodEnv({ APP_ENV: 'staging' })).appEnv, 'staging');
});

test('JWT secret is required, well-formed and not trivially repetitive', () => {
  assert.match(problemsOf(prodEnv({ JWT_SECRET: undefined })), /JWT_SECRET is required/);
  assert.match(problemsOf(prodEnv({ JWT_SECRET: '' })), /JWT_SECRET is required/);
  for (const weak of ['short', 'mysouk-local-dev-secret-key-2026-change-in-production', 'g'.repeat(64), 'a'.repeat(64), 'ab'.repeat(32), '0123456789abcdef'.repeat(4), secret().slice(0, 63)]) {
    assert.ok(problemsOf(devEnv({ JWT_SECRET: weak })), `weak secret accepted: length ${weak.length}`);
  }
});

test('error messages never contain secret or credential values', () => {
  const weak = 'Sup3rS3cretWeakValue';
  const message = problemsOf(prodEnv({ JWT_SECRET: weak, DATABASE_URL: 'postgresql://u:HunterPassw0rd@db/x' }));
  assert.ok(message);
  assert.ok(!message.includes(weak) && !message.includes('HunterPassw0rd'));
});

test('environment names must be explicit and consistent', () => {
  assert.match(problemsOf(devEnv({ APP_ENV: undefined })), /APP_ENV is required/);
  assert.match(problemsOf(devEnv({ APP_ENV: 'prod' })), /APP_ENV is required/);
  assert.match(problemsOf(prodEnv({ NODE_ENV: 'development' })), /NODE_ENV must be "production"/);
  assert.match(problemsOf(prodEnv({ NODE_ENV: undefined })), /NODE_ENV must be "production"/);
  assert.match(problemsOf(devEnv({ NODE_ENV: 'production' })), /NODE_ENV must not be "production"/);
});

test('staging and production require strict verified database TLS', () => {
  const base = 'postgresql://app:pw@db:5432/mysouk';
  for (const query of ['', '?sslmode=disable', '?sslmode=require', '?sslmode=require&sslaccept=accept_invalid_certs&sslcert=/ca.crt', '?sslmode=require&sslaccept=strict', '?sslaccept=strict&sslcert=/ca.crt']) {
    assert.match(problemsOf(prodEnv({ DATABASE_URL: base + query })), /sslmode=require, sslaccept=strict and sslcert/, query);
  }
  assert.match(problemsOf(prodEnv({ DATABASE_URL: undefined })), /DATABASE_URL is required/);
  assert.match(problemsOf(prodEnv({ DATABASE_URL: 'not a url' })), /not a valid/);
  assert.equal(problemsOf(devEnv({ DATABASE_URL: base })), null);
});

test('PORT must be valid', () => {
  assert.match(problemsOf(devEnv({ PORT: '70000' })), /PORT/);
  assert.match(problemsOf(devEnv({ PORT: 'abc' })), /PORT/);
});

test('server process refuses to start without a valid secret and prints no secret', () => {
  const weak = 'WeakSecretValue123';
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, ...prodEnv({ JWT_SECRET: weak }) };
  const result = spawnSync(process.execPath, [path.join(root, 'dist-server', 'main.js')], { env, encoding: 'utf8', timeout: 30000 });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JWT_SECRET must be exactly 64 hexadecimal/);
  assert.ok(!(result.stdout + result.stderr).includes(weak));
});

test('sample and demo seeding is rejected outside development and test', () => {
  for (const env of [{}, { APP_ENV: 'production', NODE_ENV: 'production' }, { APP_ENV: 'staging', NODE_ENV: 'production' }, { APP_ENV: 'development', NODE_ENV: 'production' }, { APP_ENV: 'prod' }]) {
    assert.throws(() => assertSeedAllowed(env), ConfigError);
  }
  assert.doesNotThrow(() => assertSeedAllowed({ APP_ENV: 'development' }));
  assert.doesNotThrow(() => assertSeedAllowed({ APP_ENV: 'test', NODE_ENV: 'test' }));
});

test('seed script refuses to run in production before connecting to any database', () => {
  const base = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/none', DEMO_USER_EMAIL: 'd@example.test', DEMO_USER_PASSWORD: 'a-long-demo-password' };
  for (const [env, args] of [[{ APP_ENV: 'production', NODE_ENV: 'production' }, []], [{ APP_ENV: 'production', NODE_ENV: 'production' }, ['--demo-user']], [{ APP_ENV: 'staging', NODE_ENV: 'production' }, ['--demo-user']]]) {
    const result = spawnSync(process.execPath, [require.resolve('tsx/cli'), 'prisma/seed.ts', ...args], { cwd: root, env: { ...base, ...env }, encoding: 'utf8', timeout: 60000 });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /only allowed when APP_ENV is "development" or "test"/);
    assert.ok(!result.stderr.includes('a-long-demo-password') && !result.stdout.includes('a-long-demo-password'));
  }
});

test('source tree and frontend contain no fixed demo credentials or fallback secrets', () => {
  const fs = require('node:fs');
  const skip = new Set(['node_modules', 'dist', 'dist-server', '.git', '.tsupgrader', 'test']);
  const offenders = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name) || entry.name.startsWith('.env')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|cjs|js|json|yml|yaml|md|example)$/.test(entry.name) && entry.name !== 'package-lock.json') {
        const text = fs.readFileSync(full, 'utf8');
        if (/MySouk2026!|mysouk-local-dev-secret|POSTGRES_PASSWORD:\s*mysouk\b|mysouk:mysouk@/.test(text)) offenders.push(path.relative(root, full));
      }
    }
  };
  for (const dir of ['src', 'server', 'prisma', 'public']) walk(path.join(root, dir));
  for (const file of ['docker-compose.yml', 'docker-compose.dev.yml', 'docker-compose.prod.yml', '.env.example', 'Dockerfile', 'BACKEND_SETUP.md']) {
    if (/MySouk2026!|mysouk-local-dev-secret|POSTGRES_PASSWORD:\s*mysouk\b|mysouk:mysouk@/.test(fs.readFileSync(path.join(root, file), 'utf8'))) offenders.push(file);
  }
  assert.deepEqual(offenders, []);
});

test('compose files: no published database port in base/production, loopback-only in development, internal database network', () => {
  const compose = (files, env) => {
    const args = ['compose', '-p', 'msf-config-check', ...files.flatMap((file) => ['-f', file]), 'config', '--format', 'json'];
    const result = spawnSync('docker', args, { cwd: root, env: { ...process.env, POSTGRES_DB: '', POSTGRES_USER: '', POSTGRES_PASSWORD: '', TLS_CERT_DIR: '', APP_ENV: '', DATABASE_URL: '', JWT_SECRET: '', ...env }, encoding: 'utf8' });
    return result.status === 0 ? JSON.parse(result.stdout) : { error: result.stderr };
  };
  const dbEnv = { POSTGRES_DB: 'd', POSTGRES_USER: 'u', POSTGRES_PASSWORD: 'p' };
  assert.ok(compose(['docker-compose.yml'], {}).error, 'base compose must require credentials');
  const base = compose(['docker-compose.yml'], dbEnv);
  assert.equal(base.services.postgres.ports, undefined);
  const dev = compose(['docker-compose.yml', 'docker-compose.dev.yml'], dbEnv);
  assert.deepEqual(dev.services.postgres.ports.map((port) => port.host_ip), ['127.0.0.1']);
  const prodEnv2 = { ...dbEnv, TLS_CERT_DIR: root, APP_ENV: 'production', DATABASE_URL: 'x', JWT_SECRET: 'x' };
  assert.ok(compose(['docker-compose.yml', 'docker-compose.prod.yml'], dbEnv).error, 'production compose must require its secrets');
  const prod = compose(['docker-compose.yml', 'docker-compose.prod.yml'], prodEnv2);
  assert.equal(prod.services.postgres.ports, undefined);
  assert.equal(prod.networks.backend.internal, true);
  assert.deepEqual(Object.keys(prod.services.postgres.networks), ['backend']);
  assert.equal(prod.services.app.environment.HOST, '0.0.0.0');
});