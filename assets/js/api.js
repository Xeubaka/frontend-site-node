// Fetch wrapper around /api/*. Attaches the Bearer token, centralises error
// handling, and redirects to login on 401. UMD; unit-tested with a mocked fetch.
(function (global) {
  'use strict';

  const isNode = (typeof module !== 'undefined' && module.exports);
  const Auth = isNode ? require('./auth') : global.Auth;

  function apiBase() {
    return (global.APP_CONFIG && global.APP_CONFIG.apiBase) || '';
  }

  const Api = {
    async request(method, path, opts = {}) {
      const headers = {};
      const token = Auth.getToken();
      if (token) headers['Authorization'] = 'Bearer ' + token;

      const init = { method, headers };
      if (opts.form) {
        init.body = opts.form; // FormData — let the browser set the boundary.
      } else if (opts.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(opts.body);
      }

      const res = await fetch(apiBase() + path, init);
      const text = await res.text();
      let data = null;
      if (text) { try { data = JSON.parse(text); } catch { /* non-JSON */ } }

      if (!res.ok) {
        if (res.status === 401) {
          Auth.clear();
          if (typeof location !== 'undefined' && !/login\.html$/.test(location.pathname)) {
            location.href = '/login.html';
          }
        }
        const err = new Error((data && data.error && data.error.message) || 'Request failed');
        err.status = res.status;
        err.code = data && data.error && data.error.code;
        throw err;
      }
      return data;
    },

    get(path) { return this.request('GET', path); },
    post(path, body) { return this.request('POST', path, { body }); },
    put(path, body) { return this.request('PUT', path, { body }); },
    patch(path, body) { return this.request('PATCH', path, { body }); },
    postForm(path, form) { return this.request('POST', path, { form }); },
  };

  if (isNode) module.exports = Api;
  else global.Api = Api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
