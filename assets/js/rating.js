// 5-star voting widget. Pure `starsMarkup` is unit-tested; `mount` wires it to
// the API. UMD.
(function (global) {
  'use strict';

  const isNode = (typeof module !== 'undefined' && module.exports);
  const Api = isNode ? require('./api') : global.Api;
  const Auth = isNode ? require('./auth') : global.Auth;

  const Rating = {
    // filled: number of solid stars (0..5). interactive: render clickable stars.
    // Uses Unicode ★/☆ so no icon web font is required.
    starsMarkup(filled, interactive) {
      const n = Math.max(0, Math.min(5, Math.round(filled)));
      let html = '';
      for (let i = 1; i <= 5; i++) {
        const glyph = i <= n ? '★' : '☆'; // ★ / ☆
        const cls = 'star' + (interactive ? ' clickable' : '');
        html += `<span class="${cls}" data-star="${i}" role="button" aria-label="${i} star">${glyph}</span>`;
      }
      return html;
    },

    summaryText(ratings) {
      const pub = ratings.publicCount
        ? `${ratings.publicAvg}★ (${ratings.publicCount} vote${ratings.publicCount === 1 ? '' : 's'})`
        : 'No votes yet';
      return pub;
    },

    async mount(el, submissionId) {
      if (!el) return;
      const canVote = Auth.isLoggedIn();
      const isAdmin = Auth.isAdmin();

      const render = (ratings) => {
        const mine = ratings.myVote || 0;
        const judge = ratings.judgeCount
          ? `<div class="judge-score">Judge score: <strong>${ratings.judgeAvg}★</strong> (${ratings.judgeCount})</div>`
          : '';
        el.innerHTML =
          `<div class="rating-widget">
             <div class="public-stars" data-role="stars">${this.starsMarkup(canVote ? mine : ratings.publicAvg, canVote)}</div>
             <div class="rating-summary">${this.summaryText(ratings)}</div>
             ${(isAdmin || ratings.judgeCount) ? judge : ''}
             ${canVote ? '' : '<div class="rating-hint grey-text"><a href="/login.html">Log in</a> to vote</div>'}
           </div>`;

        if (canVote) {
          el.querySelectorAll('.star.clickable').forEach((star) => {
            star.addEventListener('click', async () => {
              const stars = Number(star.getAttribute('data-star'));
              try {
                const res = await Api.put(`/api/submissions/${submissionId}/ratings`, { stars });
                render(res.ratings);
                if (global.M && global.M.toast) global.M.toast({ html: 'Vote saved' });
              } catch (e) {
                if (global.M && global.M.toast) global.M.toast({ html: e.message || 'Could not save vote' });
              }
            });
          });
        }
      };

      try {
        const res = await Api.get(`/api/submissions/${submissionId}/ratings`);
        render(res.ratings);
      } catch (e) {
        el.innerHTML = `<div class="grey-text">Ratings unavailable</div>`;
      }
    },
  };

  if (isNode) module.exports = Rating;
  else global.Rating = Rating;
})(typeof globalThis !== 'undefined' ? globalThis : this);
