'use strict';
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');
const { RoleCheckError, assertRuntimeRoleSafe, evaluateRoleReport } = require('../../dist-server/database/role-guard.js');

const safe = {
  is_superuser: false,
  can_create_role: false,
  can_create_db: false,
  can_replicate: false,
  bypasses_rls: false,
  can_create_in_database: false,
  can_create_in_schema: false,
  owns_database: false,
  owns_schema: false,
  owned_objects: 0,
  has_elevated_membership: false,
  tls_in_use: true,
};

test('a restricted role over TLS passes', () => {
  assert.deepEqual(evaluateRoleReport(safe), []);
});

for (const [field, value, name] of [
  ['is_superuser', true, 'superuser'],
  ['can_create_role', true, 'createrole'],
  ['can_create_db', true, 'createdb'],
  ['can_replicate', true, 'replication'],
  ['bypasses_rls', true, 'bypassrls'],
  ['can_create_in_database', true, 'database-create'],
  ['can_create_in_schema', true, 'schema-create'],
  ['owns_database', true, 'database-owner'],
  ['owns_schema', true, 'schema-owner'],
  ['owned_objects', 2, 'owns-objects'],
  ['has_elevated_membership', true, 'elevated-membership'],
  ['tls_in_use', false, 'tls-not-in-use'],
]) {
  test(`role guard flags ${name}`, () => {
    assert.deepEqual(evaluateRoleReport({ ...safe, [field]: value }), [name]);
  });
}

test('RoleCheckError lists check names only', async () => {
  const fake = { $queryRaw: async () => [{ ...safe, is_superuser: true }] };
  await assert.rejects(assertRuntimeRoleSafe(fake), (error) => {
    assert.ok(error instanceof RoleCheckError);
    assert.match(error.message, /superuser/);
    assert.doesNotMatch(error.message, /postgres(ql)?:\/\/|password/i);
    return true;
  });
  await assert.rejects(assertRuntimeRoleSafe({ $queryRaw: async () => [] }), /role-not-found/);
});

// Real PostgreSQL checks: run through server/test/with-disposable-db.cjs, which supplies a private TEST_DATABASE_URL.
test('role guard against a real disposable PostgreSQL', { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const { assertDisposableTestDatabase } = require('./test-database-guard.cjs');
  const { PrismaClient } = require('@prisma/client');
  const { url } = await assertDisposableTestDatabase(process.env);
  const id = randomBytes(5).toString('hex');
  const schema = `rg_${id}`;
  const roles = { migrator: `rg_migrator_${id}`, app: `rg_app_${id}`, creator: `rg_creator_${id}` };
  const password = randomBytes(16).toString('hex');
  const connect = (user, withSchema = true) => {
    const target = new URL(url);
    target.username = user;
    target.password = password;
    if (withSchema) target.searchParams.set('schema', schema);
    return new PrismaClient({ datasources: { db: { url: target.toString() } } });
  };
  const admin = new PrismaClient({ datasources: { db: { url } } });
  const clients = [];
  try {
    await admin.$executeRawUnsafe(`CREATE ROLE "${roles.migrator}" LOGIN PASSWORD '${password}'`);
    await admin.$executeRawUnsafe(`CREATE ROLE "${roles.app}" LOGIN PASSWORD '${password}'`);
    await admin.$executeRawUnsafe(`CREATE ROLE "${roles.creator}" LOGIN PASSWORD '${password}'`);
    await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}" AUTHORIZATION "${roles.migrator}"`);
    await admin.$executeRawUnsafe(`CREATE TABLE "${schema}".items (id int)`);
    await admin.$executeRawUnsafe(`ALTER TABLE "${schema}".items OWNER TO "${roles.migrator}"`);
    await admin.$executeRawUnsafe(`GRANT USAGE ON SCHEMA "${schema}" TO "${roles.app}", "${roles.creator}"`);
    await admin.$executeRawUnsafe(`GRANT SELECT, INSERT, UPDATE, DELETE ON "${schema}".items TO "${roles.app}"`);
    await admin.$executeRawUnsafe(`GRANT CREATE ON SCHEMA "${schema}" TO "${roles.creator}"`);

    const failuresFor = async (user) => {
      const client = connect(user);
      clients.push(client);
      try {
        await assertRuntimeRoleSafe(client);
        return [];
      } catch (error) {
        assert.ok(error instanceof RoleCheckError);
        return error.failedChecks;
      }
    };

    // The disposable server has no TLS, so the only acceptable failure for a restricted role is the TLS check.
    assert.deepEqual(await failuresFor(roles.app), ['tls-not-in-use']);
    const migrator = await failuresFor(roles.migrator);
    assert.ok(migrator.includes('schema-owner') && migrator.includes('owns-objects'), migrator.join());
    assert.ok((await failuresFor(roles.creator)).includes('schema-create'));
    const superuser = new URL(url).username;
    const superClient = new PrismaClient({ datasources: { db: { url: (() => { const u = new URL(url); u.searchParams.set('schema', schema); return u.toString(); })() } } });
    clients.push(superClient);
    await assert.rejects(assertRuntimeRoleSafe(superClient), (error) => error instanceof RoleCheckError && error.failedChecks.includes('superuser') && !error.message.includes(superuser));
  } finally {
    await Promise.all(clients.map((client) => client.$disconnect().catch(() => undefined)));
    await admin.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => undefined);
    for (const role of Object.values(roles)) await admin.$executeRawUnsafe(`DROP ROLE IF EXISTS "${role}"`).catch(() => undefined);
    await admin.$disconnect();
  }
});
