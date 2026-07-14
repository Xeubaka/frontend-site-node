// Client-side auth state: JWT + user, stored in localStorage. UMD; unit-tested.
(function (global) {
  'use strict';

  const TOKEN_KEY = 'horus_token';
  const USER_KEY = 'horus_user';

  function store() {
    // localStorage in the browser; a tiny shim can be injected in tests.
    return (typeof localStorage !== 'undefined') ? localStorage : Auth._store;
  }

  const Auth = {
    _store: (() => {
      let m = {};
      return {
        getItem: (k) => (k in m ? m[k] : null),
        setItem: (k, v) => { m[k] = String(v); },
        removeItem: (k) => { delete m[k]; },
      };
    })(),

    getToken() { return store().getItem(TOKEN_KEY); },

    getUser() {
      const raw = store().getItem(USER_KEY);
      if (!raw) return null;
      try { return JSON.parse(raw); } catch { return null; }
    },

    setSession(token, user) {
      store().setItem(TOKEN_KEY, token);
      store().setItem(USER_KEY, JSON.stringify(user));
    },

    clear() {
      store().removeItem(TOKEN_KEY);
      store().removeItem(USER_KEY);
    },

    isLoggedIn() { return !!this.getToken(); },

    isAdmin() {
      const u = this.getUser();
      return !!u && u.role === 'admin';
    },

    // Page guards (browser only).
    requireAuth() {
      if (!this.isLoggedIn() && typeof location !== 'undefined') {
        location.href = '/login.html';
        return false;
      }
      return true;
    },
    requireAdmin() {
      if (!this.isAdmin() && typeof location !== 'undefined') {
        location.href = this.isLoggedIn() ? '/index.html' : '/login.html';
        return false;
      }
      return true;
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Auth;
  else global.Auth = Auth;
})(typeof globalThis !== 'undefined' ? globalThis : this);
