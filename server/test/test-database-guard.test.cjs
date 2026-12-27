const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { MARKER, TestDatabaseError, validateTestDatabaseUrl, assertDisposableTestDatabase } = require('./test-database-guard.cjs');

const noDotenv = path.join(os.tmpdir(), 'msf-no-such-dotenv-file');
const appUrl = 'postgresql://appuser:app-pw-1@db.internal:5432/mysouk';
const refuse = (env, pattern, options = { dotenvPath: noDotenv }) => {
  assert.throws(() => validateTestDatabaseUrl(env, options), (error) => {
    assert.ok(error instanceof TestDatabaseError);
    assert.match(error.message, pattern);
    return true;
  });
};

test('a missing TEST_DATABASE_URL is refused and DATABASE_URL is never a fallback', () => {
  refuse({ DATABASE_URL: appUrl }, /TEST_DATABASE_URL is required/);
  refuse({ TEST_DATABASE_URL: '' }, /TEST_DATABASE_URL is required/);
  refuse({ TEST_DATABASE_URL: 'mysql://u:p@127.0.0.1/x_test' }, /valid PostgreSQL/);
});

test('a URL that matches the normal application database is refused under every alias', () => {
  const normal = 'postgresql://appuser:app-pw-1@127.0.0.1:5432/mysouk_test';
  const aliases = [
    'postgresql://appuser:app-pw-1@127.0.0.1:5432/mysouk_test',
    'postgresql://other:x@127.0.0.1/mysouk_test',
    'postgres://appuser:x@127.0.0.1:5432/mysouk_test',
    'postgresql://appuser:x@LOCALHOST:5432/mysouk_test',
    'postgresql://appuser:x@[::1]:5432/mysouk_test',
    'postgresql://appuser:x@0.0.0.0/mysouk_test?sslmode=disable&schema=public',
    'postgresql://appuser:x@127.0.0.1:5432/mysouk_test?schema=a&connection_limit=5',
  ];
  for (const alias of aliases) refuse({ DATABASE_URL: normal, TEST_DATABASE_URL: alias }, /application database/);

  const remote = 'postgresql://appuser:app-pw-1@Db.Internal:5432/mysouk_test';
  const env = { DATABASE_URL: remote, TEST_DATABASE_ALLOWED_HOSTS: 'db.internal' };
  refuse({ ...env, TEST_DATABASE_URL: 'postgres://u:p@db.internal/mysouk_test?b=2&a=1' }, /application database/);
  refuse({ ...env, TEST_DATABASE_URL: 'postgresql://u:p@DB.INTERNAL.:5432/mysouk_test' }, /application database/);
});

test('the application database from a .env file is read as text and also refused', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'msf-guard-')), '.env');
  fs.writeFileSync(file, 'DATABASE_URL="postgresql://u:p@localhost:5432/mysouk_test?schema=public"\r\nOTHER=1\r\n');
  try {
    refuse({ TEST_DATABASE_URL: 'postgresql://x:y@127.0.0.1:5432/mysouk_test' }, /application database/, { dotenvPath: file });
    assert.equal(process.env.OTHER, undefined, 'the .env file must never be loaded into the environment');
  } finally {
    fs.rmSync(path.dirname(file), { recursive: true, force: true });
  }
});

test('the database name must look like a test database', () => {
  refuse({ TEST_DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/mysouk' }, /contain "test"/);
  refuse({ TEST_DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/MySoukTest' }, /contain "test"/);
});

test('non-loopback hosts need an explicit allowlist entry', () => {
  const url = 'postgresql://u:p@pg.example.test:5432/mysouk_test';
  refuse({ TEST_DATABASE_URL: url }, /loopback or listed/);
  refuse({ TEST_DATABASE_URL: url, TEST_DATABASE_ALLOWED_HOSTS: 'other.example.test' }, /loopback or listed/);
  assert.ok(validateTestDatabaseUrl({ TEST_DATABASE_URL: url, TEST_DATABASE_ALLOWED_HOSTS: 'PG.example.test' }, { dotenvPath: noDotenv }));
  assert.ok(validateTestDatabaseUrl({ TEST_DATABASE_URL: 'postgresql://u:p@localhost/mysouk_test' }, { dotenvPath: noDotenv }));
});

test('the server-side marker must be present and describe the same database', async () => {
  const env = { TEST_DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/mysouk_test' };
  const options = (rows) => ({ dotenvPath: noDotenv, query: async () => rows });
  assert.ok(await assertDisposableTestDatabase(env, options([{ db: 'mysouk_test', comment: MARKER }])));
  for (const rows of [[], [{ db: 'mysouk_test', comment: null }], [{ db: 'mysouk_test', comment: 'something-else' }], [{ db: 'other_test', comment: MARKER }]]) {
    await assert.rejects(assertDisposableTestDatabase(env, options(rows)), /marker/);
  }
  await assert.rejects(assertDisposableTestDatabase(env, { dotenvPath: noDotenv, query: async () => { throw new Error('connect failed postgresql://u:SECRET@h/db'); } }), (error) => {
    assert.match(error.message, /marker/);
    assert.doesNotMatch(error.message, /SECRET|postgresql:/);
    return true;
  });
});

test('error messages never contain credentials, users or URLs', () => {
  const secretUrl = 'postgresql://secretuser:secret-pw-9@db.internal:5432/mysouk';
  const attempts = [
    { TEST_DATABASE_URL: secretUrl },
    { TEST_DATABASE_URL: secretUrl, DATABASE_URL: secretUrl },
    { TEST_DATABASE_URL: 'postgresql://secretuser:secret-pw-9@db.internal:5432/mysouk_test' },
    { TEST_DATABASE_URL: 'not a url with secret-pw-9' },
  ];
  for (const env of attempts) {
    try {
      validateTestDatabaseUrl(env, { dotenvPath: noDotenv });
      assert.fail('expected a refusal');
    } catch (error) {
      assert.ok(error instanceof TestDatabaseError);
      assert.doesNotMatch(error.message, /secretuser|secret-pw-9|db\.internal|postgresql:\/\//);
    }
  }
});
