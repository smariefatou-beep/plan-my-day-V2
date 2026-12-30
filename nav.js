// The navigation bar of the whole app, in one place.
// index.html draws it from these lists; every other part (Sport, Meal prep, Outfits, School, Content OS)
// loads this file and gets the same bar: on the left on a computer, at the bottom on a phone.
//   <script src="../nav.js" data-here="sport/index.html"></script>   data-here = the part we are in
(function () {
'use strict';
var MAIN = [
  { page: 'page-dashboard', label: 'Home', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><rect x="14" y="3" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><rect x="14" y="14" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><rect x="3" y="14" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/>' },
  { page: 'page-myday', label: 'My Day', icon: '<rect x="3" y="4" width="18" height="18" rx="3" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 2v4M8 2v4M3 10h18"/>' },
  { page: 'page-projects', label: 'Projects', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/>' },
  { page: 'page-calendar', label: 'Calendar', icon: '<rect x="3" y="4" width="18" height="18" rx="3" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 2v4M8 2v4M3 10h18M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01"/>' },
  { href: 'content/index.html', label: 'Content OS', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><rect x="14" y="3" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><rect x="14" y="14" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><rect x="3" y="14" width="7" height="7" rx="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><path d="M9 6h1M17.5 9.5v1M17.5 17.5v1M6 17.5v1" stroke-linecap="round" stroke-width="2"/>' },
  { href: 'ecole/index.html', label: 'School', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2 9l10-5 10 5-10 5L2 9z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6"/>' },
  { page: 'page-more', label: 'More', icon: '<circle cx="12" cy="6" r="1.5" stroke-width="2"/><circle cx="12" cy="12" r="1.5" stroke-width="2"/><circle cx="12" cy="18" r="1.5" stroke-width="2"/>' }
];
var MORE = [
  { page: 'page-plan-hub', label: 'Planning', icon: '<rect x="3" y="4" width="18" height="18" rx="2" stroke-width="2"/><path d="M3 10h18M8 2v4M16 2v4M8 15l2.5 2.5L16 12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-weekly-planning', label: 'Week', sub: true },
  { page: 'page-monthly-planning', label: 'Month', sub: true },
  { page: 'page-annual-planning', label: 'Year', sub: true },
  { page: 'page-quarters', label: 'Quarters', icon: '<rect x="3" y="3" width="8" height="8" rx="2" stroke-width="2"/><rect x="13" y="3" width="8" height="8" rx="2" stroke-width="2"/><rect x="3" y="13" width="8" height="8" rx="2" stroke-width="2"/><path d="M14 17l2.500 2.500L21 14.500" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-reading', label: 'Reading List', icon: '<path d="M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { href: 'tenues/index.html', label: 'Outfits', icon: '<path d="M12 8a2 2 0 10-2-2M12 8v2.5L3.6 16A1.5 1.5 0 004.5 19h15a1.5 1.5 0 00.9-3L12 10.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { href: 'sport/index.html', label: 'Sport', icon: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { href: 'meal-prep/index.html', label: 'Meal prep', icon: '<path d="M4 11h16v5a4 4 0 01-4 4H8a4 4 0 01-4-4v-5zM2 11h20M9 7c-1-1.5 1-2.5 0-4M14 7c-1-1.5 1-2.5 0-4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-jar', label: 'Piggy bank', icon: '<path d="M4 11.500C4 8 7.500 6 11.500 6c1.200 0 2.300.2 3.300.5L18 4.500v3.700c1 .8 1.700 1.800 2 2.800h1.500v4H20c-.5 1-1.300 1.900-2.500 2.500V20h-3v-1.500c-1.900.3-4 .3-5.500 0V20H6v-2.700c-1.300-1.300-2-3.300-2-5.800zM9.500 9.500c1.500-.5 2.700-.5 4 0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-money', label: 'My money jar', icon: '<path d="M7 3h10M8 3v3C6 6.800 5 8.400 5 10.500V18a3 3 0 003 3h8a3 3 0 003-3v-7.500C19 8.400 18 6.800 16 6V3M9 13h6M9 16.500h6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-life-history', label: 'History', icon: '<path d="M3 12a9 9 0 109-9 9 9 0 00-7.500 4M4 3v4h4M12 8v4l3 2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-roadmap', label: 'Life Roadmap', icon: '<path d="M9 20l-5.5-2V4l5.5 2m0 14l6-2m-6 2V6m6 12l5.5 2V6L15 4m0 14V4m0 0L9 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-idea-parking', label: 'Idea Parking', icon: '<path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0012 2z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-purchase-parking', label: 'Purchase Parking', icon: '<path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 6h18M16 10a4 4 0 01-8 0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-networking', label: 'Networking', icon: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="7" r="4" stroke-width="2"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-habits', label: 'Habits', icon: '<path d="M9 11l3 3L22 4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-quotes', label: 'Quotes', icon: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-rejection', label: 'Chasing Rejection', icon: '<path d="M13 10V3L4 14h7v7l9-11h-7z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-todo', label: 'To-Do List', icon: '<path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-sleep', label: 'Sleep Tracker', icon: '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-stats', label: 'Stats & Insights', icon: '<path d="M18 20V10M12 20V4M6 20v-6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-reminders', label: 'Reminders', icon: '<path d="M12 2a7 7 0 017 7v3l2 3H3l2-3V9a7 7 0 017-7z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 17v1a3 3 0 006 0v-1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-rules', label: 'My Rules', icon: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { page: 'page-focus', label: 'Focus Session', icon: '<circle cx="12" cy="12" r="9" stroke-width="2"/><path d="M12 7v5l3 3" stroke-width="2" stroke-linecap="round"/>' },
  { page: 'page-data', label: 'My data', icon: '<ellipse cx="12" cy="5" rx="9" ry="3" stroke-width="2"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5" stroke-width="2" stroke-linecap="round"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3" stroke-width="2" stroke-linecap="round"/>' },
];
window.PlannerNav = { main: MAIN, more: MORE };

var me = document.currentScript, home = document.getElementById('bottom-nav');
if (home) {
  home.innerHTML = MAIN.map(function (i) {
    return '<div class="nav-item' + (i.page === (/^#page-/.test(location.hash) ? location.hash.slice(1) : 'page-dashboard') ? ' active' : '') + (i.page === 'page-more' ? ' nav-item-more' : '') + '" ' +
      (i.page ? 'onclick="showPage(\'' + i.page + '\',this)" data-page="' + i.page + '"' : 'onclick="window.location.href=\'' + i.href + '\'" title="Open ' + i.label + '"') + '>' +
      '<svg fill="none" viewBox="0 0 24 24">' + i.icon + '</svg><span class="nav-label">' + i.label + '</span></div>';
  }).join('');
  return;
}
if (window.top !== window.self) return;
// Révisions à deux is shared with a friend who has no planner: no bar for them.
if (me.hasAttribute('data-shared')) { try { if (!localStorage.getItem('school_state')) return; } catch (e) { return; } }

var here = me.getAttribute('data-here'), root = me.src.replace(/nav\.js.*$/, '');
var inMain = MAIN.some(function (i) { return i.href === here; });
function link(i, extra) {
  var on = i.href === here, cls = (extra ? 'pn-extra' : '') + (i.sub ? ' pn-sub' : '') + (i.page === 'page-more' ? ' pn-more' + (inMain ? '' : ' pn-on') : '') + (on ? ' pn-on' : '');
  return '<a class="' + cls + '" href="' + root + (i.href || (i.page === 'page-dashboard' ? 'index.html' : 'index.html#' + i.page)) + '"' + (on ? ' aria-current="page"' : '') + '>' +
    (i.sub ? '' : '<svg fill="none" viewBox="0 0 24 24" aria-hidden="true">' + i.icon + '</svg>') + '<span>' + i.label + '</span></a>';
}
var css = document.createElement('style');
css.textContent =
  '.pn { position: fixed; z-index: 40; background: #fff; font-family: "Urbanist", system-ui, sans-serif; letter-spacing: 0; line-height: 1.3; scrollbar-width: none; }' +
  '.pn::-webkit-scrollbar { display: none; }' +
  '.pn a { display: flex; align-items: center; border-radius: 12px; color: #9CA3AF; font-weight: 600; text-decoration: none; }' +
  '.pn a:hover { background: #F3F4F6; } .pn a:focus-visible { outline: 2px solid #1D2A62; outline-offset: -2px; }' +
  '.pn svg { stroke: #9CA3AF; fill: none; flex-shrink: 0; } .pn .pn-on { color: #1D2A62; } .pn .pn-on svg { stroke: #1D2A62; }' +
  '@media (max-width: 899.98px) {' +
  '  :root { --pn-bottom: calc(80px + env(safe-area-inset-bottom)); --pn-left: 0px; }' +
  '  .pn { left: 0; right: 0; bottom: 0; display: flex; height: var(--pn-bottom); padding: 0 8px env(safe-area-inset-bottom); border-top: 1px solid #E5E7EB; }' +
  '  .pn a { flex: 1; min-width: 0; flex-direction: column; justify-content: center; gap: 4px; padding: 6px 0; font-size: 10px; white-space: nowrap; }' +
  '  .pn svg { width: 22px; height: 22px; } .pn .pn-extra { display: none; }' +
  '  body { padding-bottom: var(--pn-bottom) !important; }' +
  '}' +
  '@media (min-width: 900px) {' +
  '  :root { --pn-bottom: 0px; --pn-left: 220px; }' +
  '  .pn { left: 0; top: 0; bottom: 0; width: 220px; display: flex; flex-direction: column; gap: 4px; padding: 24px 12px; border-right: 1px solid #E5E7EB; overflow-y: auto; }' +
  '  .pn a { flex: 0 0 auto; gap: 14px; padding: 12px 16px; font-size: 14px; } .pn svg { width: 20px; height: 20px; }' +
  '  .pn .pn-sub { padding: 7px 16px 7px 50px; } .pn .pn-more { display: none; }' +
  '  body { padding-left: var(--pn-left) !important; }' +
  '}';
document.head.appendChild(css);
var nav = document.createElement('nav');
nav.className = 'pn'; nav.setAttribute('aria-label', 'My planner');
nav.innerHTML = MAIN.map(function (i) { return link(i); }).join('') + MORE.map(function (i) { return link(i, true); }).join('');
document.body.appendChild(nav);
var on = nav.querySelector('[aria-current]');
if (on && on.offsetTop > nav.clientHeight - 60) nav.scrollTop = on.offsetTop - nav.clientHeight / 2;
})();
