// Navbar notification badge + live updates via WebSocket. Browser-only glue.
(function () {
  'use strict';

  const Notifications = {
    badgeEl() { return document.getElementById('notif-badge'); },

    setBadge(count) {
      const el = this.badgeEl();
      if (!el) return;
      if (count > 0) {
        el.textContent = count > 9 ? '9+' : String(count);
        el.classList.remove('hide');
      } else {
        el.classList.add('hide');
      }
      // Let pages react (e.g. show/hide "Mark all read").
      document.dispatchEvent(new CustomEvent('horus:unread', { detail: { count } }));
    },

    async refresh() {
      if (!window.Auth.isLoggedIn()) return;
      try {
        const res = await window.Api.get('/api/notifications?unread=1');
        this.setBadge(res.unreadCount || 0);
      } catch { /* ignore */ }
    },

    init() {
      if (!window.Auth.isLoggedIn()) return;
      // Backfill on load, then subscribe to live pushes.
      this.refresh();
      if (window.WSClient) {
        window.WSClient.subscribe((n) => {
          this.refresh();
          if (window.M && window.M.toast) {
            window.M.toast({ html: '🔔 ' + (n.title || 'New notification') });
          }
          document.dispatchEvent(new CustomEvent('horus:notification', { detail: n }));
        });
        window.WSClient.connect();
      }
    },
  };

  window.Notifications = Notifications;
  // Run after partials have injected the navbar.
  document.addEventListener('DOMContentLoaded', () => {
    // Defer a tick so #notif-badge exists.
    setTimeout(() => Notifications.init(), 0);
  });
})();
