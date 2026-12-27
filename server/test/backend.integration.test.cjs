const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { randomBytes, createHmac, scryptSync } = require('node:crypto');
const net = require('node:net');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) throw new Error('Set TEST_DATABASE_URL to a PostgreSQL database where a temporary test schema may be created.');

test('backend contracts and non-destructive seed', { timeout: 180000 }, async () => {
  const schema = `mysouk_test_${randomBytes(8).toString('hex')}`;
  const url = new URL(databaseUrl);
  url.searchParams.set('schema', schema);
  const env = { ...process.env, APP_ENV: 'test', NODE_ENV: 'test', DATABASE_URL: url.toString(), JWT_SECRET: randomBytes(32).toString('hex') };
  const admin = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  let prisma;
  let server;
  const run = (script, args, extraEnv = {}) => {
    const result = spawnSync(process.execPath, [script, ...args], { env: { ...env, ...extraEnv }, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`${path.basename(script)} failed: ${result.stderr}\n${result.stdout}`);
    return result;
  };
  try {
    await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    run(require.resolve('prisma/build/index.js'), ['migrate', 'deploy']);
    const seed = () => run(require.resolve('tsx/cli'), ['prisma/seed.ts']);
    seed();
    prisma = new PrismaClient({ datasources: { db: { url: url.toString() } } });
    await prisma.product.update({ where: { id: 'p-iphone-13-pro' }, data: { price: 888 } });
    seed();
    assert.equal((await prisma.product.findUniqueOrThrow({ where: { id: 'p-iphone-13-pro' } })).price, 888);
    assert.equal(await prisma.user.count(), 0, 'ordinary seeding must not create any user');

    const demoPassword = randomBytes(12).toString('hex');
    const demoEnv = { DEMO_USER_EMAIL: 'Demo-Opt-In@example.test', DEMO_USER_PASSWORD: demoPassword };
    const seedDemo = (extra = demoEnv) => run(require.resolve('tsx/cli'), ['prisma/seed.ts', '--demo-user'], extra);
    assert.throws(() => seedDemo({}), /DEMO_USER_EMAIL/);
    assert.throws(() => seedDemo({ ...demoEnv, DEMO_USER_PASSWORD: 'short' }), /DEMO_USER_PASSWORD/);
    assert.equal(await prisma.user.count(), 0);
    const created = seedDemo();
    assert.ok(!(created.stdout + created.stderr).includes(demoPassword));
    const demo = await prisma.user.findUniqueOrThrow({ where: { id: 'usr-demo-1' } });
    assert.equal(demo.email, 'demo-opt-in@example.test');
    assert.match(demo.passwordHash, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
    assert.ok(!demo.passwordHash.includes(demoPassword));
    assert.equal(await prisma.order.count({ where: { userId: 'usr-demo-1' } }), 1);
    seedDemo({ ...demoEnv, DEMO_USER_PASSWORD: randomBytes(12).toString('hex') });
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: 'usr-demo-1' } })).passwordHash, demo.passwordHash, 'existing demo user must not be overwritten');
    assert.equal(await prisma.user.count(), 1);
    await prisma.user.create({ data: { id: 'usr-existing', name: 'Existing', email: 'existing@example.test', passwordHash: 'keep:me', helpfulVotes: [] } });
    seedDemo({ ...demoEnv, DEMO_USER_EMAIL: 'existing@example.test' });
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { email: 'existing@example.test' } })).passwordHash, 'keep:me');
    await prisma.user.delete({ where: { id: 'usr-existing' } });

    const socket = net.createServer();
    await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve));
    const port = socket.address().port;
    await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
    server = spawn(process.execPath, ['dist-server/main.js'], { env: { ...env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    server.stdout.on('data', (chunk) => { output += chunk; });
    server.stderr.on('data', (chunk) => { output += chunk; });
    const base = `http://127.0.0.1:${port}`;
    async function request(route, options = {}) {
      const { token, body, ...rest } = options;
      const response = await fetch(`${base}/api${route}`, {
        ...rest,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      return { status: response.status, data: await response.json() };
    }
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (server.exitCode !== null) throw new Error(`Backend exited: ${server.exitCode}\n${output}`);
      try {
        if ((await request('/health')).status === 200) { ready = true; break; }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    assert.ok(ready, 'backend did not start');
    const products = await request('/products?category=smartphones');
    assert.equal(products.status, 200);
    assert.ok(products.data.products.length > 0);
    assert.ok(products.data.products.every((product) => product.category === 'smartphones'));
    assert.equal((await request('/products/p-iphone-13-pro')).data.product.category, 'smartphones');
    assert.equal((await request('/cart')).status, 401);
    assert.equal((await request('/auth/register', { method: 'POST', body: { name: 'X', email: 'invalid', password: 'x' } })).status, 400);

    async function register(email) {
      const response = await request('/auth/register', {
        method: 'POST', body: { name: 'Test User', email, password: 'testpassword' },
      });
      assert.equal(response.status, 201);
      return response.data.token;
    }
    const first = await register('first@example.test');
    const second = await register('second@example.test');
    const cart = [{ key: 'same-key', productId: 'p-iphone-13-pro', quantity: 1, selectedVariants: {}, unitPrice: 1 }];
    for (const token of [first, second]) {
      const result = await request('/cart', { method: 'PUT', token, body: { cart } });
      assert.equal(result.status, 200);
      assert.equal(result.data.cart[0].key, 'same-key');
    }
    const invalid = await request('/cart', { method: 'PUT', token: first, body: { cart: [{ ...cart[0], productId: 'missing' }] } });
    assert.equal(invalid.status, 400);
    assert.equal((await request('/cart', { token: first })).data.cart.length, 1);
    const address = { fullName: 'Test User', street: 'Main', city: 'Paris', country: 'France', phone: '', postalCode: '' };
    assert.equal((await request('/orders', { method: 'POST', token: first, body: { items: cart } })).status, 400);
    const order = await request('/orders', { method: 'POST', token: first, body: { items: cart, address } });
    assert.equal(order.status, 201);
    assert.equal(order.data.order.items[0].unitPrice, 888);
    assert.equal((await request('/cart', { token: first })).data.cart.length, 0);
    assert.equal((await request('/cart', { token: second })).data.cart.length, 1);
    assert.equal((await request('/orders', { token: first })).data.orders.length, 1);
    assert.equal((await request('/orders', { token: second })).data.orders.length, 0);
    const review = await request('/products/p-iphone-13-pro/reviews', {
      method: 'POST', token: first, body: { rating: 5, title: 'Good', comment: 'Works' },
    });
    assert.equal(review.status, 201);
    assert.equal(review.data.review.verified, true);
    const helpful = await request(`/reviews/${review.data.review.id}/helpful`, { method: 'POST', token: first });
    const repeated = await request(`/reviews/${review.data.review.id}/helpful`, { method: 'POST', token: first });
    assert.equal(helpful.data.review.helpful, repeated.data.review.helpful);
    assert.equal((await request('/addresses', { method: 'POST', token: first, body: address })).status, 201);
    assert.equal((await request('/addresses/not-mine/default', { method: 'PATCH', token: first })).status, 404);
    assert.equal((await request('/addresses', { token: first })).data.addresses[0].isDefault, true);
    assert.equal((await request('/wishlist/toggle', { method: 'POST', token: first, body: { productId: 'p-iphone-13-pro' } })).status, 201);
    assert.equal((await request('/promo/validate', { method: 'POST', body: { code: 'SOUK10' } })).data.value, 10);
    assert.equal((await request('/auth/me', { token: first })).status, 200);
    const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const [headerPart, payloadPart] = first.split('.');
    assert.equal(JSON.parse(Buffer.from(headerPart, 'base64url')).alg, 'HS256');
    const claims = JSON.parse(Buffer.from(payloadPart, 'base64url'));
    assert.equal(claims.exp - claims.iat, 7 * 24 * 3600);
    const forge = (alg, key) => {
      const unsigned = `${b64({ alg, typ: 'JWT' })}.${payloadPart}`;
      return `${unsigned}.${alg === 'none' ? '' : createHmac('sha256', key).update(unsigned).digest('base64url')}`;
    };
    for (const forged of [forge('HS256', 'mysouk-local-dev-secret-key-2026-change-in-production'), forge('HS256', env.JWT_SECRET.slice(1)), forge('none', ''), `${first.slice(0, -2)}xx`]) {
      assert.equal((await request('/auth/me', { token: forged })).status, 401);
    }
    // Accounts created before the shared password helper use the same salt:scrypt format and must still sign in.
    const legacySalt = randomBytes(16).toString('hex');
    await prisma.user.create({
      data: { id: 'usr-legacy-format', name: 'Legacy', email: 'legacy@example.test', helpfulVotes: [], passwordHash: `${legacySalt}:${scryptSync('legacy-password', legacySalt, 64).toString('hex')}` },
    });
    const legacyLogin = await request('/auth/login', { method: 'POST', body: { email: 'legacy@example.test', password: 'legacy-password' } });
    assert.equal(legacyLogin.status, 200);
    assert.equal((await request('/auth/me', { token: legacyLogin.data.token })).status, 200);
    const demoLogin = await request('/auth/login', { method: 'POST', body: { email: 'demo-opt-in@example.test', password: demoPassword } });
    assert.equal(demoLogin.status, 200);
    assert.equal((await request('/auth/login', { method: 'POST', body: { email: 'demo@mysouk.com', password: 'MySouk2026!' } })).status, 401);
    const login = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'first@example.test', password: 'testpassword' }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie');
    assert.ok(cookie?.includes('HttpOnly'));
    const cookieSession = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie.split(';')[0] } });
    assert.equal(cookieSession.status, 200);
  } finally {
    if (server && server.exitCode === null) {
      server.kill();
      await new Promise((resolve) => server.once('exit', resolve));
    }
    await prisma?.$disconnect();
    await admin.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await admin.$disconnect();
  }
});
