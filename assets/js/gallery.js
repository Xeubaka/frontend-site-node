// Gallery tile rendering, shared by the landing preview and competitors page.
// `tileMarkup` is escaped and unit-tested. UMD.
(function (global) {
  'use strict';

  const isNode = (typeof module !== 'undefined' && module.exports);
  const Util = isNode ? require('./util') : global.Util;

  const Gallery = {
    tileMarkup(s) {
      const thumb = s.imageUrl
        ? `<img src="${Util.escape(s.imageUrl)}" alt="${Util.escape(s.title)}">`
        : `<span>${Util.escape(s.category || 'stone')}</span>`;
      const rating = (s.ratings && s.ratings.publicCount)
        ? `${s.ratings.publicAvg}★ (${s.ratings.publicCount})`
        : 'No votes yet';
      const comp = s.competition
        ? `<div><span class="comp-badge">${Util.escape(s.competition.title)}</span></div>`
        : '';
      const status = (s.status && s.status !== 'approved')
        ? ` <span class="status-chip">${Util.escape(s.status)}</span>` : '';
      return (
        `<a class="card-tile" href="/submission.html?id=${encodeURIComponent(s.id)}">
           <div class="thumb">${thumb}</div>
           <div class="meta">
             <div class="title">${Util.escape(s.title)}${status}</div>
             <div class="sub">${Util.escape(s.author.name)} · ${rating}</div>
             ${comp}
           </div>
         </a>`
      );
    },

    showLoader(el) {
      if (el) el.innerHTML = '<div class="loader-wrap"><div class="loader" role="status" aria-label="Loading"></div></div>';
    },

    renderInto(el, items, append) {
      if (!el) return;
      const html = items.map((i) => this.tileMarkup(i)).join('');
      if (append) el.insertAdjacentHTML('beforeend', html);
      else el.innerHTML = items.length ? html : '<p class="grey-text">No submissions yet.</p>';
    },
  };

  if (isNode) module.exports = Gallery;
  else global.Gallery = Gallery;
})(typeof globalThis !== 'undefined' ? globalThis : this);
