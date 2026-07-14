// Competitors gallery with "See more" pagination.
document.addEventListener('DOMContentLoaded', () => {
  const gallery = document.getElementById('gallery');
  const btn = document.getElementById('see-more');
  const limit = 12;
  let page = 1;

  async function load() {
    if (page === 1) window.Gallery.showLoader(gallery);
    btn.disabled = true;
    try {
      const res = await window.Api.get(`/api/submissions?page=${page}&limit=${limit}`);
      window.Gallery.renderInto(gallery, res.items, page > 1);
      btn.style.display = res.hasMore ? '' : 'none';
      page += 1;
    } catch {
      if (page === 1) gallery.innerHTML = '<p class="grey-text">Could not load submissions.</p>';
    } finally {
      btn.disabled = false;
    }
  }

  btn.addEventListener('click', load);
  load();
});
