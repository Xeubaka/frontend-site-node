// Submission detail: renders the design, mounts the rating widget and comments.
document.addEventListener('DOMContentLoaded', async () => {
  const id = window.Util.queryParam('id');
  const detail = document.getElementById('detail');
  const Util = window.Util;

  if (!id) {
    detail.innerHTML = '<div class="col s12"><p class="grey-text">No submission specified.</p></div>';
    return;
  }

  try {
    const res = await window.Api.get(`/api/submissions/${encodeURIComponent(id)}`);
    const s = res.submission;
    const image = s.imageUrl
      ? `<img class="detail-image" src="${Util.escape(s.imageUrl)}" alt="${Util.escape(s.title)}">`
      : '<div class="detail-image"></div>';
    const comp = s.competition
      ? `<span class="comp-badge">${Util.escape(s.competition.title)}</span>` : '';
    detail.innerHTML =
      `<div class="col s12 m7">${image}</div>
       <div class="col s12 m5">
         <h4>${Util.escape(s.title)}</h4>
         <p class="grey-text">by ${Util.escape(s.author.name)} · ${Util.escape(s.category)}</p>
         <div>${comp} <span class="status-chip">${Util.escape(s.status)}</span></div>
         <p>${Util.escape(s.description)}</p>
       </div>`;
  } catch (e) {
    detail.innerHTML = `<div class="col s12"><p class="grey-text">${Util.escape(e.message || 'Submission not found')}</p></div>`;
    return;
  }

  window.Rating.mount(document.getElementById('rating'), id);
  window.Comments.mount(
    document.getElementById('comments'),
    document.getElementById('comment-form'),
    id
  );

  if (window.M && window.M.updateTextFields) window.M.updateTextFields();
  if (window.M && window.M.Tooltip) window.M.Tooltip.init(document.querySelectorAll('.tooltipped'));

  // Live: if a notification arrives for this submission, refresh comments/rating.
  document.addEventListener('horus:notification', (ev) => {
    if (ev.detail && String(ev.detail.submissionId) === String(id)) {
      window.Comments.mount(document.getElementById('comments'), null, id);
      window.Rating.mount(document.getElementById('rating'), id);
    }
  });
});
