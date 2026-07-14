// Submit page: auth-gated; posts multipart form with optional image.
document.addEventListener('DOMContentLoaded', async () => {
  if (!window.Auth.requireAuth()) return;
  const Util = window.Util;

  // Populate the open competitions select.
  const compSelect = document.getElementById('competition');
  try {
    const res = await window.Api.get('/api/competitions?open=1');
    if (res.competitions.length) {
      compSelect.innerHTML = res.competitions
        .map((c) => `<option value="${c.id}">${Util.escape(c.title)} (${c.year})</option>`)
        .join('');
    } else {
      compSelect.innerHTML = '<option value="" disabled selected>No open competitions</option>';
    }
  } catch {
    compSelect.innerHTML = '<option value="" disabled selected>Could not load competitions</option>';
  }

  if (window.M) {
    window.M.FormSelect.init(document.querySelectorAll('select'));
    window.M.updateTextFields();
  }

  const form = document.getElementById('submit-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = form.querySelector('[name="title"]').value.trim();
    const errEl = form.querySelector('.field-error[data-for="title"]');
    if (title.length < 3) {
      errEl.textContent = 'Title must be at least 3 characters';
      return;
    }
    errEl.textContent = '';

    const fd = new FormData();
    fd.append('title', title);
    fd.append('description', form.querySelector('[name="description"]').value.trim());
    fd.append('category', form.querySelector('[name="category"]').value);
    const compVal = form.querySelector('[name="competitionId"]').value;
    if (compVal) fd.append('competitionId', compVal);
    const file = form.querySelector('[name="image"]').files[0];
    if (file) fd.append('image', file);

    try {
      const res = await window.Api.postForm('/api/submissions', fd);
      window.M.toast({ html: 'Submitted! Awaiting review.' });
      window.location.href = `/submission.html?id=${res.submission.id}`;
    } catch (err) {
      window.M.toast({ html: err.message || 'Submission failed' });
    }
  });
});
