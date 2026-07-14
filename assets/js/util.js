// Small shared utilities. UMD so Jest can require() it and the browser gets a
// global `Util`.
(function (global) {
  'use strict';

  const Util = {
    // Escape a string for safe insertion as text/HTML. Never build markup from
    // unescaped user input.
    escape(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    // Human-friendly relative-ish date from an ISO string.
    formatDate(iso) {
      if (!iso) return '';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    },

    // Read a query-string parameter from the current URL.
    queryParam(name, search) {
      const params = new URLSearchParams(search || (typeof location !== 'undefined' ? location.search : ''));
      return params.get(name);
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Util;
  else global.Util = Util;
})(typeof globalThis !== 'undefined' ? globalThis : this);
