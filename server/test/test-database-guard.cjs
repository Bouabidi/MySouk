'use strict';
const fs = require('node:fs');
const path = require('node:path');

const MARKER = 'mysouk-disposable-test';
const TEST_DB_NAME = /^[a-z0-9_]*test[a-z0-9_]*$/;
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

class TestDatabaseError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TestDatabaseError';
  }
}

function parse(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') return undefined;
  return url;
}

function normalizeHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  return LOOPBACK_HOSTS.has(host) ? 'loopback' : host;
}

// Identity is host + port + database. The user is deliberately not part of the comparison:
// a different role on the same database still reaches the same data.
function databaseIdentity(raw) {
  const url = parse(raw);
  if (!url) return undefined;
  return {
    host: normalizeHost(url.hostname),
    port: Number(url.port || 5432),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
  };
}

function sameDatabase(a, b) {
  return a && b && a.host === b.host && a.port === b.port && a.database === b.database;
}

// Reads DATABASE_URL as text only; the file is never loaded into the environment.
function readDotenvDatabaseUrl(dotenvPath) {
  let text;
  try {
    text = fs.readFileSync(dotenvPath, 'utf8');
  } catch {
    return undefined;
  }
  const line = text.split(/\r?\n/).find((entry) => /^\s*DATABASE_URL\s*=/.test(entry));
  return line?.replace(/^\s*DATABASE_URL\s*=\s*/, '').trim().replace(/^(['"])(.*)\1$/, '$2');
}

function allowedHosts(env) {
  return new Set((env.TEST_DATABASE_ALLOWED_HOSTS || '').split(',').map((host) => normalizeHost(host.trim())).filter(Boolean));
}

// Static checks. Error messages never contain the URL, user or password.
function validateTestDatabaseUrl(env = process.env, options = {}) {
  const dotenvPath = options.dotenvPath ?? path.join(__dirname, '..', '..', '.env');
  const raw = env.TEST_DATABASE_URL;
  if (!raw) throw new TestDatabaseError('TEST_DATABASE_URL is required. Run the tests through server/test/with-disposable-db.cjs; there is no fallback to DATABASE_URL.');
  const target = databaseIdentity(raw);
  if (!target) throw new TestDatabaseError('TEST_DATABASE_URL must be a valid PostgreSQL connection URL.');

  const normal = [env.DATABASE_URL, readDotenvDatabaseUrl(dotenvPath)].filter(Boolean);
  if (normal.some((candidate) => sameDatabase(target, databaseIdentity(candidate)))) {
    throw new TestDatabaseError('TEST_DATABASE_URL points at the application database; refusing to run.');
  }
  if (!TEST_DB_NAME.test(target.database)) {
    throw new TestDatabaseError('The test database name must be lowercase and contain "test".');
  }
  if (target.host !== 'loopback' && !allowedHosts(env).has(target.host)) {
    throw new TestDatabaseError('The test database host must be loopback or listed in TEST_DATABASE_ALLOWED_HOSTS.');
  }
  return { url: raw, identity: target };
}

async function defaultQuery(url) {
  const { PrismaClient } = require('@prisma/client');
  const client = new PrismaClient({ datasources: { db: { url } } });
  try {
    return await client.$queryRawUnsafe(
      "SELECT current_database() AS db, shobj_description(d.oid, 'pg_database') AS comment FROM pg_database d WHERE d.datname = current_database()",
    );
  } finally {
    await client.$disconnect();
  }
}

// The server-side marker is an additional safeguard, not proof of disposability on its own.
async function assertDisposableTestDatabase(env = process.env, options = {}) {
  const { url, identity } = validateTestDatabaseUrl(env, options);
  let rows;
  try {
    rows = await (options.query ?? defaultQuery)(url);
  } catch {
    throw new TestDatabaseError('Could not read the disposable-database marker from the test database.');
  }
  const row = rows?.[0];
  if (!row || row.db !== identity.database || row.comment !== MARKER) {
    throw new TestDatabaseError('The test database does not carry the disposable-database marker; refusing to run.');
  }
  return { url, identity };
}

module.exports = {
  MARKER,
  TestDatabaseError,
  databaseIdentity,
  validateTestDatabaseUrl,
  assertDisposableTestDatabase,
};
