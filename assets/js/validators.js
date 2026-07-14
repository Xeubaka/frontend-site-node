// Pure form-validation helpers. UMD; unit-tested with Jest.
(function (global) {
  'use strict';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const Validators = {
    isEmail(value) {
      return typeof value === 'string' && EMAIL_RE.test(value.trim());
    },
    required(value) {
      return typeof value === 'string' && value.trim().length > 0;
    },
    minLen(value, n) {
      return typeof value === 'string' && value.trim().length >= n;
    },
    maxLen(value, n) {
      return typeof value === 'string' && value.trim().length <= n;
    },
    inRange(n, min, max) {
      const x = Number(n);
      return Number.isFinite(x) && x >= min && x <= max;
    },

    // Validate a registration form; returns { valid, errors: {field: msg} }.
    registration({ email, password, displayName }) {
      const errors = {};
      if (!this.isEmail(email)) errors.email = 'Enter a valid email';
      if (!this.minLen(password, 8)) errors.password = 'Password must be at least 8 characters';
      if (!this.minLen(displayName, 2)) errors.displayName = 'Name must be at least 2 characters';
      return { valid: Object.keys(errors).length === 0, errors };
    },

    login({ email, password }) {
      const errors = {};
      if (!this.isEmail(email)) errors.email = 'Enter a valid email';
      if (!this.required(password)) errors.password = 'Password is required';
      return { valid: Object.keys(errors).length === 0, errors };
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Validators;
  else global.Validators = Validators;
})(typeof globalThis !== 'undefined' ? globalThis : this);
