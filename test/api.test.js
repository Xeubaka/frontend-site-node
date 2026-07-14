'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const JS = path.join(__dirname, '..', 'assets', 'js');
const Api = require(path.join(JS, 'api.js'));
const Auth = require(path.join(JS, 'auth.js'));

test('api: attaches bearer token and parses JSON', async () => {
  Auth.clear();
  Auth.setSession('abc123', { id: 1 });
  let captured = null;
  global.fetch = async (url, init) => {
    captured = { url, init };
    return { ok: true, status: 200, text: async () => JSON.stringify({ hello: 'world' }) };
  };
  const data = await Api.get('/api/x');
  assert.equal(captured.init.headers['Authorization'], 'Bearer abc123');
  assert.deepEqual(data, { hello: 'world' });
});

test('api: serialises JSON body with content-type', async () => {
  let captured = null;
  global.fetch = async (url, init) => {
    captured = init;
    return { ok: true, status: 200, text: async () => '{}' };
  };
  await Api.post('/api/x', { a: 1 });
  assert.equal(captured.headers['Content-Type'], 'application/json');
  assert.equal(captured.body, JSON.stringify({ a: 1 }));
});

test('api: throws structured error on non-2xx', async () => {
  global.fetch = async () => ({
    ok: false, status: 400,
    text: async () => JSON.stringify({ error: { code: 'bad_request', message: 'nope' } }),
  });
  await assert.rejects(
    () => Api.post('/api/x', {}),
    (e) => e.status === 400 && e.code === 'bad_request' && /nope/.test(e.message)
  );
});

test('api: 401 clears the session', async () => {
  Auth.setSession('t', { id: 1 });
  global.fetch = async () => ({ ok: false, status: 401, text: async () => '' });
  await assert.rejects(() => Api.get('/api/x'));
  assert.equal(Auth.isLoggedIn(), false);
});
