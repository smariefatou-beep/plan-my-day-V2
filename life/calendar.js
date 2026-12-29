// Calendar: a summary of what was planned everywhere else. Nothing is stored here (LifeUI.agenda gathers it);
// a line opens the page it comes from, an event opens its own card.
(function () {
  'use strict';
  var L = window.Life, UI = window.LifeUI, H = window.LifeHome; if (!L || !UI) return;
  var NAMES = { Date: 'Important', Calendar: 'Events', Goals: 'Goals and tasks', Project: 'Projects', School: 'School', Sport: 'Sport', Content: 'Content', Meals: 'Meals', Outfit: 'Outfit', Day: 'My rhythm' };
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML.replace(/"/g, '&quot;'); }
  function fmt(d, o) { return L.date(d).toLocaleDateString('en-US', o); }
  function days(from, n) { var l = []; for (var i = 0; i < n; i++) l.push(L.add(from, i)); return l; }
  function line(e, icon) {
    var a = ' data-go="' + esc(JSON.stringify({ ev: e.ev, page: e.page, href: e.href, d: e.d })) + '"';
    return '<button type="button" class="cl-line k-' + e.k + (e.done ? ' done' : '') + '"' + a + '>' + (icon ? '' : '<i></i>') + '<span>' + (e.time ? '<b>' + e.time + '</b> ' : '') + esc(e.t) + (e.sub ? ' <small>' + esc(e.sub) + '</small>' : '') + '</span></button>';
  }
  function head(t, step) {
    function b(v, l, p) { return '<button type="button" class="btn-icon" data-cal="' + v + '" aria-label="' + l + '"><svg width="20" height="20" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="' + p + '"/></svg></button>'; }
    return '<div class="cl-head">' + b('-' + step, 'Before', 'M15 18l-6-6 6-6') + '<h2>' + t + '</h2>' + b('+' + step, 'After', 'M9 18l6-6-6-6') + '</div>';
  }
  // A day, grouped by part of life.
  function groups(l) {
    var by = {}; l.forEach(function (e) { (by[e.k] = by[e.k] || []).push(e); });
    return Object.keys(NAMES).filter(function (k) { return by[k]; }).map(function (k) {
      return '<section class="rc"><h2>' + H.icon(k === 'Date' ? 'Month' : k) + '<b>' + NAMES[k] + '</b></h2><div class="rc-body">' + by[k].map(function (e) { return line(e, true); }).join('') + '</div></section>'; }).join('') ||
      '<p class="cl-none">Nothing planned on this day.</p>';
  }
  // School fills whole days: its tasks become one line (and its classes too when all = true), the day view keeps the detail.
  function short(l, all) {
    var s = l.filter(function (e) { return e.k === 'School' && (all || !e.time); }), n = s.length; if (n < 2) return l;
    var one = { k: 'School', t: all ? 'School, ' + n + ' things' : n + ' school tasks', done: s.every(function (e) { return e.done; }), href: s[0].href };
    return l.filter(function (e) { return e === s[0] || s.indexOf(e) < 0; }).map(function (e) { return e === s[0] ? one : e; });
  }
  function day(d) { return head(fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }), 'day') + '<div class="cl-groups">' + groups(UI.agenda(d, UI.agendaData())) + '</div>'; }
  function week(d, today) {
    var mon = L.monday(d), x = UI.agendaData();
    return head(fmt(mon, { month: 'long', day: 'numeric' }) + ' to ' + fmt(L.add(mon, 6), { month: 'long', day: 'numeric' }), 'week') + '<div class="cl-week">' + days(mon, 7).map(function (k) {
      return '<section class="cl-col' + (k === today ? ' now' : '') + '"><button type="button" class="cl-day" data-cal="' + k + '">' + fmt(k, { weekday: 'short' }) + ' <b>' + (+k.slice(8)) + '</b></button>' + (short(UI.agenda(k, x)).map(function (e) { return line(e); }).join('') || '<p class="cl-none">Free</p>') + '</section>'; }).join('') + '</div>';
  }
  function month(d, today) {
    var m = d.slice(0, 7), from = L.monday(m + '-01'), end = L.add(L.addMonth(m, 1) + '-01', -1), x = UI.agendaData(), all = {}, l = days(from, 42).filter(function (k, i) { return L.monday(k) <= end; });
    var goals = UI.monthGoals(m);
    return head(fmt(d, { month: 'long', year: 'numeric' }), 'month') + (goals.length ? '<div class="cl-goals"><b>Goals of the month</b>' + goals.map(function (g) { return '<span>' + esc(g) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="cl-names">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="cl-month">' + l.map(function (k) {
        if (k.slice(0, 7) !== m) return '<div class="cl-cell out"></div>';
        var e = all[k] = UI.agenda(k, x), show = short(e, true).filter(function (q) { return q.k !== 'Day'; });
        return '<button type="button" class="cl-cell' + (k === today ? ' now' : '') + (k === d ? ' on' : '') + '" data-pick="' + k + '" aria-pressed="' + (k === d) + '" aria-label="' + fmt(k, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + show.length + ' planned"><b>' + (+k.slice(8)) + '</b>' +
          show.slice(0, 6).map(function (q) { return '<span class="k-' + q.k + (q.done ? ' done' : '') + '"><i></i><em>' + esc(q.t) + '</em></span>'; }).join('') + (show.length > 6 ? '<small>+' + (show.length - 6) + '</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<h3 class="cl-title">' + fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }) + '</h3><div class="cl-groups">' + groups(all[d] || []) + '</div>';
  }
  function year(d, today) {
    var y = d.slice(0, 4), h = '';
    for (var n = 1; n < 13; n++) {
      var m = y + '-' + ('0' + n).slice(-2), l = [], g = UI.monthGoals(m);
      for (var k = m + '-01'; k.slice(0, 7) === m; k = L.add(k, 1)) UI.marks(k).forEach(function (t) { l.push('<div class="cl-date"><b>' + (+k.slice(8)) + '</b><span>' + esc(t) + '</span></div>'); });
      h += '<section class="cl-col' + (m === today.slice(0, 7) ? ' now' : '') + '"><button type="button" class="cl-day" data-month="' + m + '"><b>' + fmt(m + '-01', { month: 'long' }) + '</b></button>' + g.map(function (t) { return '<div class="cl-date"><span>' + esc(t) + '</span></div>'; }).join('') + l.join('') + (g.length + l.length ? '' : '<p class="cl-none">Nothing yet</p>') + '</section>';
    }
    return head(y, 'year') + '<div class="cl-year">' + h + '</div>';
  }
  window.LifeCalendar = { render: function (view, d) { return { day: day, week: week, month: month, year: year }[view](d, L.iso(new Date())); } };

  document.addEventListener('click', function (e) {
    var n = e.target.closest('#cal-body [data-cal], #cal-body [data-go], #cal-body [data-pick], #cal-body [data-month]'); if (!n) return;
    var s = n.dataset, d = window.calDay();
    if (s.pick) return window.calGo(s.pick);
    if (s.month) return window.calGo(s.month === d.slice(0, 7) ? d : s.month + '-01', 'month');
    if (s.cal) {
      if (/^\d/.test(s.cal)) return window.calGo(s.cal, 'day');
      var w = s.cal[0] === '-' ? -1 : 1, u = s.cal.slice(1), m = u === 'month' ? L.addMonth(d.slice(0, 7), w) : u === 'year' ? L.addMonth(d.slice(0, 7), 12 * w) : '';
      return window.calGo(m ? m + '-01' : L.add(d, u === 'week' ? 7 * w : w));
    }
    var g = JSON.parse(s.go);
    if (g.ev != null) window.openEventEditor(g.ev); else if (g.href) window.location.href = g.href; else if (g.page === 'page-myday') { window.showPage(g.page); window.myDayGo(g.d); } else window.showPage(g.page);
  });
})();
