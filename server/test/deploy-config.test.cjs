'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..', '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const rules = (file) => read(file).split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));

test('pg_hba template rejects plaintext and superuser network login, in the right order', () => {
  const lines = rules('docker/postgres/pg_hba.conf.template');
  assert.ok(lines.every((line) => !/^host\s/.test(line) && !/\btrust\b/.test(line) && !/0\.0\.0\.0\/0/.test(line)));
  const index = (pattern) => lines.findIndex((line) => pattern.test(line));
  const superReject = index(/^hostssl\s+all\s+__SUPERUSER__\s+__SUBNET__\s+reject$/);
  const allow = index(/^hostssl\s+all\s+all\s+__SUBNET__\s+scram-sha-256$/);
  const nossl = index(/^hostnossl\s+all\s+all\s+all\s+reject$/);
  assert.ok(superReject >= 0 && allow > superReject && nossl > allow);
  assert.equal(lines[lines.length - 1], 'hostssl   all all all reject');
});

test('production compose enforces hba, TLS floor, healthcheck, pinned subnet and unpublished database', () => {
  const compose = read('docker-compose.prod.yml');
  assert.match(compose, /-c hba_file=\/ssl\/pg_hba\.conf/);
  assert.match(compose, /ssl_min_protocol_version=TLSv1\.2/);
  assert.match(compose, /password_encryption=scram-sha-256/);
  assert.match(compose, /pg_hba\.conf\.template:\/etc\/postgresql\/pg_hba\.conf\.template:ro/);
  assert.match(compose, /condition: service_healthy/);
  assert.match(compose, /subnet: \$\{BACKEND_SUBNET:-/);
  assert.match(compose, /sslmode=require&sslaccept=strict&sslcert=/);
  assert.doesNotMatch(compose, /verify-full/);
  const postgres = compose.slice(compose.indexOf('  postgres:'), compose.indexOf('  app:'));
  assert.doesNotMatch(postgres, /^\s+ports:/m);
});

test('evaluation plan never loads .env, never reads DATABASE_URL as a test target and uses the disposable helper', () => {
  const planText = read('.tsupgrader/runtime-validation/eval-plan.json');
  const plan = JSON.parse(planText);
  assert.doesNotMatch(planText, /dotenv|\.env\b|TEST_DATABASE_URL: process\.env\.DATABASE_URL/);
  assert.doesNotMatch(planText, /"startArgs": \["(start|run", "dev)"\]|dist-server\/main\.js/);
  const steps = JSON.stringify(plan);
  assert.match(steps, /with-disposable-db\.cjs/);
  assert.match(steps, /eval-launch\.cjs/);
});

test('eval launcher sets an isolated test environment', () => {
  const source = read('server/test/eval-launch.cjs');
  assert.match(source, /APP_ENV: 'test'/);
  assert.match(source, /NODE_ENV: 'test'/);
  assert.match(source, /randomBytes\(32\)\.toString\('hex'\)/);
  assert.match(source, /assertDisposableTestDatabase/);
  assert.doesNotMatch(source, /dotenv|process\.env\.DATABASE_URL/);
});
