// Native WebSocket client for real-time notifications. Connects to /api/ws,
// authenticates with a first message, auto-reconnects with backoff. UMD; the
// WebSocket global is mockable in tests.
(function (global) {
  'use strict';

  const isNode = (typeof module !== 'undefined' && module.exports);
  const Auth = isNode ? require('./auth') : global.Auth;

  const WSClient = {
    socket: null,
    listeners: new Set(),
    shouldRun: false,
    backoff: 1000,
    maxBackoff: 30000,

    _url() {
      const loc = global.location || { protocol: 'http:', host: 'localhost' };
      const proto = loc.protocol === 'https:' ? 'wss' : 'ws';
      return `${proto}://${loc.host}/api/ws`;
    },

    connect() {
      if (!Auth.isLoggedIn()) return;
      const WS = global.WebSocket;
      if (!WS) return;
      this.shouldRun = true;

      const socket = new WS(this._url());
      this.socket = socket;

      socket.addEventListener('open', () => {
        this.backoff = 1000;
        socket.send(JSON.stringify({ type: 'auth', token: Auth.getToken() }));
      });

      socket.addEventListener('message', (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg && msg.type === 'notification') {
          this.listeners.forEach((fn) => {
            try { fn(msg.notification); } catch { /* listener error ignored */ }
          });
        }
      });

      socket.addEventListener('close', () => {
        if (!this.shouldRun) return;
        setTimeout(() => this.connect(), this.backoff);
        this.backoff = Math.min(this.backoff * 2, this.maxBackoff);
      });

      socket.addEventListener('error', () => {
        try { socket.close(); } catch { /* ignore */ }
      });
    },

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    },

    close() {
      this.shouldRun = false;
      if (this.socket) { try { this.socket.close(); } catch { /* ignore */ } }
    },
  };

  if (isNode) module.exports = WSClient;
  else global.WSClient = WSClient;
})(typeof globalThis !== 'undefined' ? globalThis : this);
