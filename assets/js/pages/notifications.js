// Notifications page: full list, mark one / mark all read. Live-updates on push.
document.addEventListener('DOMContentLoaded', () => {
  if (!window.Auth.requireAuth()) return;
  const listEl = document.getElementById('notif-list');
  const Util = window.Util;

  function rowMarkup(n) {
    const link = n.submissionId ? `/submission.html?id=${encodeURIComponent(n.submissionId)}` : '#';
    return (
      `<a class="notif-row ${n.isRead ? '' : 'unread'}" href="${link}" data-id="${n.id}">
         <div class="n-title">${Util.escape(n.title)}</div>
         <div class="n-msg">${Util.escape(n.message)}</div>
         <div class="grey-text">${Util.escape(Util.formatDate(n.createdAt))}</div>
       </a>`
    );
  }

  const markAllBtn = document.getElementById('mark-all');
  function toggleMarkAll(hasUnread) {
    markAllBtn.style.display = hasUnread ? '' : 'none';
  }

  async function load() {
    try {
      const res = await window.Api.get('/api/notifications');
      toggleMarkAll((res.unreadCount || 0) > 0);
      listEl.innerHTML = res.notifications.length
        ? res.notifications.map(rowMarkup).join('')
        : '<p class="grey-text">No notifications yet.</p>';
      // Mark a row read when clicked (navigation still proceeds).
      listEl.querySelectorAll('.notif-row').forEach((row) => {
        row.addEventListener('click', () => {
          const id = row.getAttribute('data-id');
          window.Api.patch(`/api/notifications/${id}/read`).catch(() => {});
        });
      });
    } catch {
      listEl.innerHTML = '<p class="grey-text">Could not load notifications.</p>';
    }
  }

  markAllBtn.style.display = 'none';
  markAllBtn.addEventListener('click', async () => {
    try {
      await window.Api.post('/api/notifications/read-all');
      if (window.Notifications) window.Notifications.setBadge(0);
      await load();
    } catch { /* ignore */ }
  });

  // Live refresh when a push arrives.
  document.addEventListener('horus:notification', load);

  load();
});
