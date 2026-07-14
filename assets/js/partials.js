// Injects the shared navbar and footer into every page (#site-nav / #site-footer)
// and wires auth-dependent bits + the day/night theme. Browser-only glue.
(function () {
  'use strict';

  // ---- Theme (day/night) ----
  const THEME_KEY = 'horus_theme';
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') || 'dark';
  }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
  }
  // Apply the saved theme as early as this script runs (minimises flash).
  try { applyTheme(localStorage.getItem(THEME_KEY) || 'dark'); } catch (e) { /* ignore */ }
  window.Theme = {
    current: currentTheme,
    toggle() {
      const t = currentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(t);
      try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignore */ }
      return t;
    },
  };

  // Inline SVG icons (24x24, currentColor) so no icon web font / CDN is needed.
  const ICONS = {
    competitors: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
    awards: '<circle cx="12" cy="8" r="6"/><path d="M8.5 13.5L7 22l5-3 5 3-1.5-8.5"/>',
    submit: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    mine: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    admin: '<path d="M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5M15 12H3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  };

  function svg(name) {
    return `<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  }

  // An icon link with a tooltip (desktop) and a visible label (mobile sidenav).
  function iconLink(href, name, label, extra) {
    return `<li><a href="${href}" class="tooltipped nav-icon-link ${extra || ''}" data-position="bottom" data-tooltip="${label}" aria-label="${label}">${svg(name)}<span class="nav-label">${label}</span></a></li>`;
  }

  function themeToggleItem() {
    const dark = currentTheme() === 'dark';
    const icon = dark ? 'sun' : 'moon';
    const label = dark ? 'Light mode' : 'Dark mode';
    return `<li><a href="#" class="tooltipped nav-icon-link theme-toggle" data-position="bottom" data-tooltip="${label}" aria-label="${label}">${svg(icon)}<span class="nav-label">${label}</span></a></li>`;
  }

  function navMarkup() {
    const loggedIn = window.Auth.isLoggedIn();
    const isAdmin = window.Auth.isAdmin();

    const links = [];
    links.push(iconLink('/awards.html', 'awards', 'Awards'));
    links.push(iconLink('/competitors.html', 'competitors', 'Competitors'));
    if (loggedIn) {
      links.push(iconLink('/submit.html', 'submit', 'Submit a design'));
      links.push(iconLink('/my-submissions.html', 'mine', 'My submissions'));
    }
    if (isAdmin) links.push(iconLink('/admin/index.html', 'admin', 'Admin'));
    if (loggedIn) {
      links.push(
        `<li><a href="/notifications.html" class="tooltipped nav-icon-link nav-bell" data-position="bottom" data-tooltip="Notifications" aria-label="Notifications">
           ${svg('bell')}<span class="nav-label">Notifications</span><span id="notif-badge" class="notif-badge hide">0</span></a></li>`
      );
      links.push(iconLink('/logout', 'logout', 'Log out', 'logout-trigger'));
    } else {
      links.push(iconLink('/login.html', 'login', 'Log in'));
      links.push('<li><a class="btn gold-btn nav-cta" href="/submit.html">Submit now</a></li>');
    }
    links.push(themeToggleItem());
    return links.join('');
  }

  function wireLogout(scope) {
    scope.querySelectorAll('.logout-trigger').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        if (window.WSClient) window.WSClient.close();
        window.Auth.clear();
        window.location.href = '/index.html';
      });
    });
  }

  function wireTheme(scope) {
    scope.querySelectorAll('.theme-toggle').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        window.Theme.toggle();
        render(); // re-render nav so the icon/label reflect the new theme
      });
    });
  }

  function render() {
    const navHost = document.getElementById('site-nav');
    if (navHost) {
      const items = navMarkup();
      navHost.innerHTML =
        `<nav class="horus-nav">
           <div class="nav-wrapper container">
             <a href="/index.html" class="brand-logo"><span class="logo-mark">H</span>HORUS</a>
             <a href="#" data-target="mobile-nav" class="sidenav-trigger">☰</a>
             <ul class="right hide-on-med-and-down">${items}</ul>
           </div>
         </nav>
         <ul class="sidenav" id="mobile-nav">${items}</ul>`;

      wireLogout(navHost);
      wireTheme(navHost);
      if (window.M) {
        // Sidenav slides in from the right (the hamburger sits on the right).
        if (window.M.Sidenav) window.M.Sidenav.init(navHost.querySelectorAll('.sidenav'), { edge: 'right' });
        if (window.M.Tooltip) window.M.Tooltip.init(navHost.querySelectorAll('.tooltipped'));
      }
    }

    const footHost = document.getElementById('site-footer');
    if (footHost) {
      footHost.innerHTML =
        `<footer class="page-footer horus-footer">
           <div class="container footer-cols">
             <div class="footer-col"><h6>Explore</h6><a href="/rules.html">Rules</a><a href="/regulaments.html">Regulaments</a><a href="/competitors.html">Competitors</a></div>
             <div class="footer-col"><h6>About</h6><a href="/awards.html">The awards</a><a href="/faq.html">FAQ</a></div>
             <div class="footer-col"><h6>Support</h6><a href="/faq.html">FAQ's</a><a href="/privacy.html">Privacy &amp; Legal</a><a href="/policies.html">Policies</a></div>
             <div class="footer-col footer-brand"><span class="logo-mark big">H</span></div>
           </div>
           <div class="footer-copyright"><div class="container">© 2025 Horus Awards</div></div>
         </footer>`;
    }
  }

  document.addEventListener('DOMContentLoaded', render);
})();
