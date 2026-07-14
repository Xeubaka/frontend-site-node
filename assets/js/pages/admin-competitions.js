// Admin · Competitions management: windows, most-voted, end/reopen/edit, and
// awarding a winner (only once submissions are closed).
document.addEventListener('DOMContentLoaded', () => {
  if (!window.Auth.requireAdmin()) return;
  const Util = window.Util;
  const listEl = document.getElementById('comp-list');

  function windowText(c) {
    if (!c.submissionClosesAt) return c.isOpen ? 'Open (no end date)' : 'Not open';
    const closes = new Date(c.submissionClosesAt);
    const now = Date.now();
    if (now > closes.getTime()) return 'Submissions closed ' + Util.formatDate(c.submissionClosesAt);
    const days = Math.ceil((closes.getTime() - now) / (24 * 3600 * 1000));
    return `Open — closes in ${days} day${days === 1 ? '' : 's'} (${Util.formatDate(c.submissionClosesAt)})`;
  }

  // Format an ISO string for a datetime-local input value (local time).
  function toLocalInput(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function topMarkup(c) {
    if (!c.topSubmissions || !c.topSubmissions.length) {
      return '<p class="grey-text">No approved submissions yet.</p>';
    }
    // A winner can be chosen only after submissions close AND only while no
    // winner has been selected yet (a finished competition's winner is final).
    const canAward = !c.isOpen && !c.winnerSubmissionId;
    const actionsHead = canAward ? '<th>Award</th>' : '';
    return (
      `<table class="admin-table"><thead><tr><th>Submission</th><th>Votes</th><th>Avg</th>${actionsHead}</tr></thead><tbody>` +
      c.topSubmissions.map((s) => {
        const isWinner = c.winnerSubmissionId === s.id;
        const votes = s.voteCount != null ? s.voteCount : (s.ratings.publicCount + s.ratings.judgeCount);
        const awardCell = canAward
          ? `<td><button class="btn gold-btn award-btn" data-comp="${c.id}" data-sub="${s.id}">Award</button></td>`
          : '';
        return (
          `<tr>
             <td><a href="/submission.html?id=${s.id}">${Util.escape(s.title)}</a>${isWinner ? '<span class="winner-badge">winner 🏆</span>' : ''}</td>
             <td>${votes}</td>
             <td>${s.ratings.publicAvg || 0}★</td>
             ${awardCell}
           </tr>`
        );
      }).join('') +
      '</tbody></table>'
    );
  }

  function cardMarkup(c) {
    const chip = c.isOpen
      ? '<span class="status-chip open">open</span>'
      : '<span class="status-chip">closed</span>';
    const headerActions = c.isOpen
      ? `<button class="btn btn-outline end-btn" data-comp="${c.id}">End submissions now</button>`
      : `<button class="btn btn-outline reopen-btn" data-comp="${c.id}">Reopen</button>
         <button class="btn btn-outline edit-btn" data-comp="${c.id}">Edit dates</button>`;
    const awardHint = c.isOpen
      ? '<p class="grey-text"><em>Close submissions to choose a winner.</em></p>' : '';
    return (
      `<div class="panel" data-comp="${c.id}">
         <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
           <h5 style="margin:0;">${Util.escape(c.title)} <span class="grey-text">(${c.year})</span> ${chip}</h5>
           <div class="comp-actions">${headerActions}</div>
         </div>
         <p class="grey-text">${Util.escape(windowText(c))} · ${c.submissionCount || 0} approved</p>
         <div class="edit-box hide" data-comp="${c.id}">
           <div class="row" style="margin-bottom:0;">
             <div class="input-field col s12 m6">
               <input type="datetime-local" class="edit-opens" value="${toLocalInput(c.submissionOpensAt)}">
               <label class="active">Submissions open</label>
             </div>
             <div class="input-field col s12 m6">
               <input type="datetime-local" class="edit-closes" value="${toLocalInput(c.submissionClosesAt)}">
               <label class="active">Submissions close</label>
             </div>
           </div>
           <button class="btn gold-btn save-dates-btn" data-comp="${c.id}">Save dates</button>
         </div>
         <h6>Most voted</h6>
         ${awardHint}
         ${topMarkup(c)}
       </div>`
    );
  }

  async function patch(id, body, okMsg) {
    await window.Api.patch(`/api/admin/competitions/${id}`, body);
    window.M.toast({ html: okMsg });
    load();
  }

  function wire() {
    listEl.querySelectorAll('.award-btn').forEach((b) => b.addEventListener('click', async () => {
      try {
        await window.Api.post(`/api/admin/competitions/${b.dataset.comp}/award`, { submissionId: Number(b.dataset.sub) });
        window.M.toast({ html: 'Winner awarded 🏆' });
        load();
      } catch (err) { window.M.toast({ html: err.message || 'Award failed' }); }
    }));

    listEl.querySelectorAll('.end-btn').forEach((b) => b.addEventListener('click', () =>
      patch(b.dataset.comp, { submissionClosesAt: new Date().toISOString() }, 'Submissions closed')
        .catch((err) => window.M.toast({ html: err.message || 'Failed' }))));

    listEl.querySelectorAll('.reopen-btn').forEach((b) => b.addEventListener('click', () => {
      const opens = new Date().toISOString();
      const closes = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
      patch(b.dataset.comp, { submissionOpensAt: opens, submissionClosesAt: closes, isActive: true }, 'Competition reopened')
        .catch((err) => window.M.toast({ html: err.message || 'Failed' }));
    }));

    listEl.querySelectorAll('.edit-btn').forEach((b) => b.addEventListener('click', () => {
      const box = listEl.querySelector(`.edit-box[data-comp="${b.dataset.comp}"]`);
      if (box) box.classList.toggle('hide');
    }));

    listEl.querySelectorAll('.save-dates-btn').forEach((b) => b.addEventListener('click', () => {
      const box = listEl.querySelector(`.edit-box[data-comp="${b.dataset.comp}"]`);
      const opensVal = box.querySelector('.edit-opens').value;
      const closesVal = box.querySelector('.edit-closes').value;
      patch(b.dataset.comp, {
        submissionOpensAt: opensVal ? new Date(opensVal).toISOString() : null,
        submissionClosesAt: closesVal ? new Date(closesVal).toISOString() : null,
      }, 'Dates updated').catch((err) => window.M.toast({ html: err.message || 'Failed' }));
    }));
  }

  async function load() {
    listEl.innerHTML = '<div class="loader-wrap"><div class="loader"></div></div>';
    try {
      const res = await window.Api.get('/api/admin/competitions');
      listEl.innerHTML = res.competitions.map(cardMarkup).join('');
      wire();
    } catch (err) {
      listEl.innerHTML = `<p class="grey-text">${Util.escape(err.message || 'Failed to load')}</p>`;
    }
  }

  document.getElementById('comp-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      title: f.title.value.trim(),
      slug: f.slug.value.trim(),
      year: Number(f.year.value),
    };
    if (f.opens.value) payload.submissionOpensAt = new Date(f.opens.value).toISOString();
    if (f.closes.value) payload.submissionClosesAt = new Date(f.closes.value).toISOString();
    try {
      await window.Api.post('/api/admin/competitions', payload);
      window.M.toast({ html: 'Competition created' });
      f.reset();
      if (window.M) window.M.updateTextFields();
      load();
    } catch (err) {
      window.M.toast({ html: err.message || 'Create failed' });
    }
  });

  load();
});
