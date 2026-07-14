'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const JS = path.join(__dirname, '..', 'assets', 'js');
const WSClient = require(path.join(JS, 'ws.js'));
const Auth = require(path.join(JS, 'auth.js'));

class FakeWS {
  constructor(url) { this.url = url; this.listeners = {}; this.sent = []; FakeWS.last = this; }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  send(data) { this.sent.push(data); }
  close() { this.closed = true; this.emit('close'); }
  emit(type, ev) { (this.listeners[type] || []).forEach((fn) => fn(ev)); }
}

test('ws: connects, sends auth on open, dispatches notifications', () => {
  Auth.clear();
  Auth.setSession('tok', { id: 1 });
  global.WebSocket = FakeWS;

  const received = [];
  const unsub = WSClient.subscribe((n) => received.push(n));
  WSClient.connect();

  const sock = FakeWS.last;
  sock.emit('open');
  assert.ok(sock.sent[0].includes('"type":"auth"'));
  assert.ok(sock.sent[0].includes('tok'));

  sock.emit('message', { data: JSON.stringify({ type: 'notification', notification: { id: 9 } }) });
  assert.equal(received.length, 1);
  assert.equal(received[0].id, 9);

  // non-notification messages are ignored
  sock.emit('message', { data: JSON.stringify({ type: 'auth_ok' }) });
  assert.equal(received.length, 1);

  unsub();
  WSClient.close();
});

test('ws: does not connect when logged out', () => {
  Auth.clear();
  FakeWS.last = null;
  global.WebSocket = FakeWS;
  WSClient.connect();
  assert.equal(FakeWS.last, null);
});
