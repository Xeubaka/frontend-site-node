// Awards carousel: one slide per competition. Open competitions show a submit
// CTA; ended competitions show the winner and all contestants.
document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('awards');
  const Util = window.Util;
  const Gallery = window.Gallery;

  function windowText(c) {
    if (c.isOpen) {
      if (c.submissionClosesAt) {
        const days = Math.ceil((Date.parse(c.submissionClosesAt) - Date.now()) / (24 * 3600 * 1000));
        return `Accepting submissions — closes in ${days} day${days === 1 ? '' : 's'}`;
      }
      return 'Accepting submissions';
    }
    return c.submissionClosesAt ? `Closed ${Util.formatDate(c.submissionClosesAt)}` : 'Closed';
  }

  function winnerCard(c) {
    if (!c.winner) return '';
    const w = c.winner;
    return (
      `<div class="winner-card">
         <div class="trophy">🏆</div>
         <div>
           <div class="w-title">${Util.escape(w.title)}</div>
           <div class="w-sub">Winner · by ${Util.escape(w.author.name)}</div>
         </div>
         <a class="btn btn-outline" style="margin-left:auto;" href="/submission.html?id=${w.id}">View</a>
       </div>`
    );
  }

  function slideMarkup(c) {
    const chip = c.isOpen
      ? '<span class="status-chip open">open</span>'
      : '<span class="status-chip">ended</span>';
    const cta = c.isOpen
      ? '<a class="btn gold-btn" href="/submit.html">Submit your design</a>'
      : winnerCard(c);
    const contestants = c.entries && c.entries.length
      ? `<h5>Contestants (${c.entries.length})</h5><div class="gallery">${c.entries.map((s) => Gallery.tileMarkup(s)).join('')}</div>`
      : '<p class="grey-text">No approved contestants yet.</p>';
    return (
      `<div class="award-slide">
         <div class="award-slide-head"><h2>${Util.escape(c.title)}</h2><span class="grey-text">${c.year}</span>${chip}</div>
         <p class="award-window">${Util.escape(windowText(c))} · ${c.submissionCount || 0} approved</p>
         <div style="margin-bottom:18px;">${cta}</div>
         ${contestants}
       </div>`
    );
  }

  let competitions = [];
  try {
    const res = await window.Api.get('/api/awards');
    competitions = res.competitions;
  } catch {
    root.innerHTML = '<p class="grey-text">Could not load competitions.</p>';
    return;
  }
  if (!competitions.length) {
    root.innerHTML = '<p class="grey-text">No competitions yet.</p>';
    return;
  }

  const slides = competitions.map(slideMarkup).join('');
  const dots = competitions.map((c, i) => `<button class="dot ${i === 0 ? 'active' : ''}" data-i="${i}" aria-label="Go to ${Util.escape(c.title)}"></button>`).join('');
  root.innerHTML =
    slides +
    `<div class="carousel-controls">
       <button class="carousel-btn" id="aw-prev" aria-label="Previous">‹</button>
       <div class="carousel-dots">${dots}</div>
       <button class="carousel-btn" id="aw-next" aria-label="Next">›</button>
     </div>`;

  const slideEls = Array.from(root.querySelectorAll('.award-slide'));
  const dotEls = Array.from(root.querySelectorAll('.dot'));
  let current = 0;

  function show(i) {
    current = (i + slideEls.length) % slideEls.length;
    slideEls.forEach((el, idx) => el.classList.toggle('active', idx === current));
    dotEls.forEach((el, idx) => el.classList.toggle('active', idx === current));
  }
  show(0);

  // Hide controls entirely if there is only one competition.
  if (slideEls.length < 2) {
    root.querySelector('.carousel-controls').style.display = 'none';
  }

  document.getElementById('aw-prev').addEventListener('click', () => show(current - 1));
  document.getElementById('aw-next').addEventListener('click', () => show(current + 1));
  dotEls.forEach((d) => d.addEventListener('click', () => show(Number(d.dataset.i))));
});
