// Admin · Moderation queue: filter by status and change a submission's status.
document.addEventListener('DOMContentLoaded', () => {
  if (!window.Auth.requireAdmin()) return;
  const Util = window.Util;
  const body = document.getElementById('queue-body');
  const filter = document.getElementById('status-filter');
  const STATUSES = ['pending', 'under_review', 'approved', 'rejected'];

  function rowMarkup(s) {
    const options = STATUSES
      .map((st) => `<option value="${st}" ${st === s.status ? 'selected' : ''}>${st.replace('_', ' ')}</option>`)
      .join('');
    const comp = s.competition ? Util.escape(s.competition.title) : '—';
    return (
      `<tr data-id="${s.id}">
         <td><a href="/submission.html?id=${s.id}">${Util.escape(s.title)}</a></td>
         <td><span class="comp-badge">${comp}</span></td>
         <td>${Util.escape(s.author.name)}</td>
         <td><span class="status-chip">${Util.escape(s.status)}</span></td>
         <td><select class="browser-default status-select">${options}</select></td>
       </tr>`
    );
  }

  async function load() {
    const status = filter.value;
    body.innerHTML = '<tr><td colspan="5"><div class="loader-wrap"><div class="loader"></div></div></td></tr>';
    try {
      const res = await window.Api.get('/api/admin/submissions' + (status ? `?status=${status}` : ''));
      body.innerHTML = res.items.length
        ? res.items.map(rowMarkup).join('')
        : '<tr><td colspan="5" class="grey-text">Nothing here.</td></tr>';
      body.querySelectorAll('tr[data-id]').forEach((tr) => {
        const id = tr.getAttribute('data-id');
        tr.querySelector('.status-select').addEventListener('change', async (e) => {
          try {
            await window.Api.patch(`/api/admin/submissions/${id}`, { status: e.target.value });
            window.M.toast({ html: 'Status updated' });
            load();
          } catch (err) {
            window.M.toast({ html: err.message || 'Update failed' });
          }
        });
      });
    } catch (err) {
      body.innerHTML = `<tr><td colspan="5" class="grey-text">${Util.escape(err.message || 'Failed to load')}</td></tr>`;
    }
  }

  filter.addEventListener('change', load);
  load();
});
