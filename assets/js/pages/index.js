// Landing page: a carousel of all competitions in the award banner, plus the
// gallery preview.
document.addEventListener('DOMContentLoaded', () => {
  const Util = window.Util;

  // ---- Award banner carousel ----
  (async () => {
    const banner = document.getElementById('home-banner');
    if (!banner) return;
    let comps = [];
    try {
      comps = (await window.Api.get('/api/awards')).competitions;
    } catch {
      banner.innerHTML = '<div class="grey-text" style="padding:20px;">Could not load competitions.</div>';
      return;
    }
    if (!comps.length) {
      banner.innerHTML = '<div class="grey-text" style="padding:20px;">No competitions yet.</div>';
      return;
    }

    function slide(c) {
      const meta = c.isOpen
        ? (c.submissionClosesAt
            ? `Submissions open — closes ${Util.escape(Util.formatDate(c.submissionClosesAt))}`
            : 'Submissions open')
        : (c.winner ? `Winner: ${Util.escape(c.winner.title)}` : 'Competition ended');
      const cta = c.isOpen
        ? '<a class="btn gold-btn" href="/submit.html">Enter now</a>'
        : `<a class="btn gold-btn" href="/awards.html">See results</a>`;
      return (
        `<div class="banner-slide">
           <div class="banner-info">
             <h2>HORUS<br>AWARDS<br>${c.year}</h2>
             <div class="tagline">Design. Compete. Win.</div>
             <p class="banner-meta">${meta} · ${c.submissionCount || 0} entries</p>
             ${cta}
           </div>
           <div class="banner-brand"><span class="logo-mark big">H</span></div>
         </div>`
      );
    }

    const dots = comps.map((c, i) => `<button class="dot ${i === 0 ? 'active' : ''}" data-i="${i}" aria-label="${Util.escape(c.title)}"></button>`).join('');
    banner.innerHTML =
      comps.map(slide).join('') +
      (comps.length > 1
        ? `<div class="banner-controls">
             <button class="carousel-btn" id="hb-prev" aria-label="Previous">‹</button>
             <div class="carousel-dots">${dots}</div>
             <button class="carousel-btn" id="hb-next" aria-label="Next">›</button>
           </div>`
        : '');

    const slides = Array.from(banner.querySelectorAll('.banner-slide'));
    const dotEls = Array.from(banner.querySelectorAll('.dot'));
    let cur = 0;
    const show = (i) => {
      cur = (i + slides.length) % slides.length;
      slides.forEach((el, idx) => el.classList.toggle('active', idx === cur));
      dotEls.forEach((el, idx) => el.classList.toggle('active', idx === cur));
    };
    show(0);
    if (comps.length > 1) {
      banner.querySelector('#hb-prev').addEventListener('click', () => show(cur - 1));
      banner.querySelector('#hb-next').addEventListener('click', () => show(cur + 1));
      dotEls.forEach((d) => d.addEventListener('click', () => show(Number(d.dataset.i))));
    }
  })();

  // ---- Gallery preview ----
  (async () => {
    const el = document.getElementById('gallery');
    window.Gallery.showLoader(el);
    try {
      const res = await window.Api.get('/api/submissions?limit=8');
      window.Gallery.renderInto(el, res.items);
    } catch {
      el.innerHTML = '<p class="grey-text">Could not load submissions.</p>';
    }
  })();
});
