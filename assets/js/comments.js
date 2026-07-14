// Comment list + form. `itemMarkup` (escaped, with admin badge) is unit-tested.
// UMD.
(function (global) {
  'use strict';

  const isNode = (typeof module !== 'undefined' && module.exports);
  const Api = isNode ? require('./api') : global.Api;
  const Auth = isNode ? require('./auth') : global.Auth;
  const Util = isNode ? require('./util') : global.Util;

  const Comments = {
    itemMarkup(c) {
      const badge = c.isAdmin ? '<span class="badge-admin" title="Administrator">admin</span>' : '';
      return (
        `<li class="comment-item">
           <div class="comment-head">
             <span class="comment-author">${Util.escape(c.author.name)}</span>${badge}
             <span class="comment-date grey-text">${Util.escape(Util.formatDate(c.createdAt))}</span>
           </div>
           <p class="comment-body">${Util.escape(c.body)}</p>
         </li>`
      );
    },

    async mount(listEl, formEl, submissionId) {
      if (!listEl) return;

      const load = async () => {
        try {
          const res = await Api.get(`/api/submissions/${submissionId}/comments`);
          listEl.innerHTML = res.comments.length
            ? res.comments.map((c) => this.itemMarkup(c)).join('')
            : '<li class="grey-text">No comments yet. Be the first!</li>';
        } catch {
          listEl.innerHTML = '<li class="grey-text">Comments unavailable</li>';
        }
      };

      if (formEl) {
        if (!Auth.isLoggedIn()) {
          formEl.innerHTML = '<p class="grey-text"><a href="/login.html">Log in</a> to comment.</p>';
        } else {
          formEl.addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = formEl.querySelector('[name="body"]');
            const body = (input.value || '').trim();
            if (!body) return;
            try {
              await Api.post(`/api/submissions/${submissionId}/comments`, { body });
              input.value = '';
              if (global.M && global.M.updateTextFields) global.M.updateTextFields();
              await load();
            } catch (err) {
              if (global.M && global.M.toast) global.M.toast({ html: err.message || 'Could not post comment' });
            }
          });
        }
      }

      await load();
    },
  };

  if (isNode) module.exports = Comments;
  else global.Comments = Comments;
})(typeof globalThis !== 'undefined' ? globalThis : this);
