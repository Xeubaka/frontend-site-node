// Login + register handling with client-side validation.
document.addEventListener('DOMContentLoaded', () => {
  const V = window.Validators;

  function showErrors(form, errors) {
    form.querySelectorAll('.field-error').forEach((el) => {
      const field = el.getAttribute('data-for');
      el.textContent = errors[field] || '';
    });
  }

  function values(form) {
    const out = {};
    new FormData(form).forEach((v, k) => { out[k] = v; });
    return out;
  }

  function redirectAfterAuth() {
    const back = window.Util.queryParam('next');
    window.location.href = back || '/index.html';
  }

  const loginForm = document.getElementById('login-form');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = values(loginForm);
    const { valid, errors } = V.login(data);
    showErrors(loginForm, errors);
    if (!valid) return;
    try {
      const res = await window.Api.post('/api/auth/login', { email: data.email, password: data.password });
      window.Auth.setSession(res.token, res.user);
      redirectAfterAuth();
    } catch (err) {
      window.M.toast({ html: err.message || 'Login failed' });
    }
  });

  const regForm = document.getElementById('register-form');
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = values(regForm);
    const { valid, errors } = V.registration(data);
    showErrors(regForm, errors);
    if (!valid) return;
    try {
      const res = await window.Api.post('/api/auth/register', data);
      window.Auth.setSession(res.token, res.user);
      redirectAfterAuth();
    } catch (err) {
      window.M.toast({ html: err.message || 'Registration failed' });
    }
  });
});
