// My Submissions: the signed-in user's own designs, any status.
document.addEventListener('DOMContentLoaded', async () => {
  if (!window.Auth.requireAuth()) return;
  const el = document.getElementById('gallery');
  window.Gallery.showLoader(el);
  try {
    const res = await window.Api.get('/api/submissions/mine');
    if (!res.items.length) {
      el.innerHTML = '<p class="grey-text">You haven\'t submitted any designs yet. <a href="/submit.html">Submit one</a>.</p>';
      return;
    }
    window.Gallery.renderInto(el, res.items);
  } catch {
    el.innerHTML = '<p class="grey-text">Could not load your submissions.</p>';
  }
});
