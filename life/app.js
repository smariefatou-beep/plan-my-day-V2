// Life planner: the screens. They live inside Plan the Day (index.html) and use its cards, buttons, chips and modal.
// Every answer is saved as it is typed; nothing here keeps data of its own (see store.js).
(function () {
  'use strict';
  var L = window.Life, S = window.LifeSteps; if (!L || !S) return;
  var flow = null, mealDay = '', openAdd = '', year = 0, tab = 'days', draft = {}, open = {};
  var WHY = ["Remember why you're doing all of this.", "You're building a life where money gives you freedom, not limitations. A life where you can take care of your children, support the people you love, help children who need opportunities, and contribute to the development of your country.",
    "A life where you can travel, explore the world, create, paint all day if that's what your heart desires, and choose how you spend your time.", "You're working towards a life where you're free to do what you want, when you want, without having to ask for permission.",
    "Keep going. Everything you're building today is bringing you closer to that life."];
  var DL = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { return L.iso(new Date()); }
  function fmt(d, o) { return L.date(d).toLocaleDateString('en-US', o); }
  function dayName(d) { return fmt(d, { weekday: 'long', month: 'short', day: 'numeric' }); }
  function monthName(m) { return fmt(m + '-01', { month: 'long', year: 'numeric' }); }
  function shortMonth(m) { return fmt(m + '-01', { month: 'short' }); }
  function weekName(mon) { return window.weekLabel(L.date(mon)); }
  function hours(h) { var m = Math.round(h * 60); return Math.floor(m / 60) + 'h' + (m % 60 ? ('0' + m % 60).slice(-2) : ''); }
  function cash(n) { return n == null ? 'Not recorded' : (Math.round(n * 100) / 100).toLocaleString('en-US') + ((window.getPurchaseSettings() || {}).currency || ' €'); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function svg(p, n) { return '<svg width="' + (n || 16) + '" height="' + (n || 16) + '" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var I = { cal: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', 16), x: svg('<path d="M18 6L6 18M6 6l12 12"/>', 14), go: svg('<path d="M9 18l6-6-6-6"/>', 18), back: '<svg fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 18l-6-6 6-6"/></svg>', prev: svg('<path d="M15 18l-6-6 6-6"/>', 14), next: svg('<path d="M9 18l6-6-6-6"/>', 14),
    pig: svg('<path d="M4 11.500C4 8 7.500 6 11.500 6c1.200 0 2.300.2 3.300.5L18 4.500v3.700c1 .8 1.700 1.800 2 2.800h1.500v4H20c-.5 1-1.300 1.900-2.500 2.500V20h-3v-1.500c-1.900.3-4 .3-5.500 0V20H6v-2.700c-1.300-1.300-2-3.300-2-5.800zM9.500 9.500c1.500-.5 2.700-.5 4 0"/>', 18), jar: svg('<path d="M7 3h10M8 3v3c-2 .8-3 2.4-3 4.500V18a3 3 0 003 3h8a3 3 0 003-3v-7.500C19 8.400 18 6.800 16 6V3"/><path d="M12 10.500v6M14 11.500h-3a1 1 0 000 2h2a1 1 0 010 2h-3"/>', 18), book: svg('<path d="M4 19.500A2.500 2.500 0 016.500 17H20V2H6.500A2.500 2.500 0 004 4.500v15zM4 19.500A2.500 2.500 0 006.500 22H20v-5"/>', 18) };
  function attrs(o) { return Object.keys(o || {}).map(function (k) { return o[k] == null ? '' : ' data-' + k + '="' + esc(o[k]) + '"'; }).join(''); }
  function btn(txt, a, o, cls) { return '<button type="button" class="' + (cls || 'lf-link') + '" data-a="' + a + '"' + attrs(o) + '>' + txt + '</button>'; }
  function chip(txt, on, a, o) { return '<button type="button" class="chip lf-chip' + (on ? ' selected' : '') + '" aria-pressed="' + !!on + '" data-a="' + a + '"' + attrs(o) + '>' + txt + '</button>'; }
  function check(txt, on, a, o, sub, extra) {
    return '<div class="check-item' + (on ? ' checked' : '') + '" role="checkbox" tabindex="0" aria-checked="' + !!on + '" data-a="' + a + '"' + attrs(o) + '><div class="check-box"><svg fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg></div>' +
      '<div style="flex:1;min-width:0;"><div class="check-label">' + esc(txt) + '</div>' + (sub ? '<div class="lf-sub">' + esc(sub) + '</div>' : '') + '</div>' + (extra || '') + '</div>';
  }
  // A line of the day: its text and action, and h, the same line ready to show.
  function row(txt, on, a, o, sub, extra, dur) { return { done: !!on, t: txt, a: a, o: o, sub: sub || '', dur: dur || '', h: check(txt, on, a, o, sub, extra) }; }
  function bar(p) { return '<div class="progress-bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill' + (p >= 100 ? ' success' : '') + '" style="width:' + p + '%"></div></div>'; }
  function title(t, right) { return '<div class="lf-head"><div class="section-title" style="margin:0;">' + t + '</div>' + (right || '') + '</div>'; }
  function empty(t) { return '<div class="lf-empty">' + t + '</div>'; }
  function adder(key, ctx, ph, label) {
    return '<div class="lf-add"><input class="input" data-draft="' + esc(key) + '" data-c="' + esc(JSON.stringify(ctx)) + '" value="' + esc(draft[key] || '') + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(label || 'New entry') + '">' + btn('Add', 'add', null, 'btn btn-primary btn-sm') + '</div>';
  }
  function bound(kind, id, path, o) {
    o = o || {}; var v = L.read(L.rec(kind, id), path); v = v == null ? '' : v;
    var a = ' data-kind="' + kind + '" data-id="' + esc(id) + '" data-p="' + esc(path) + '" aria-label="' + esc(o.label || '') + '" placeholder="' + esc(o.ph || '') + '"';
    if (o.type) return '<input class="input" type="' + o.type + '"' + (o.type === 'number' ? ' inputmode="decimal" min="0" step="any"' : '') + (o.list ? ' list="' + o.list + '"' : '') + a + ' value="' + esc(v) + '">';
    return '<textarea class="input textarea lf-text" rows="2"' + a + '>' + esc(v) + '</textarea>';
  }

  // ---- Piggy bank feedback
  // One piggy bank: a dollar for each tick here, plus what École OS pays for school work.
  function school() {
    var E = window.SchoolEngine, o = { total: 0, list: [] };
    Object.keys(window.SCHOOL_CURRICULA || {}).forEach(function (k) {
      try {
        var C = window.SCHOOL_CURRICULA[k], pre = C.storage || 'school', st = L.get(pre + '_state', null); if (!st) return;
        var set = E.withDefaults(C, L.get(pre + '_settings', {})); o.total += E.wallet(C, st, set).total;
        function add(at, n, t) { if (at && n) o.list.push({ date: String(at).length > 10 ? L.iso(new Date(at)) : at, at: String(at), n: n, t: t }); }
        E.activities(C, st, set).forEach(function (a) { var s = (st.acts || {})[a.id]; if (s && s.s === 'done') add(s.at, E.reward(a), a.title); });
        Object.keys(st.routineLog || {}).forEach(function (d) { Object.keys(st.routineLog[d]).forEach(function (id) { var x = E.routineList(C, set).filter(function (r) { return r.id === id; })[0]; add(d, st.routineLog[d][id].pay || (x ? E.rewardMins(x.mins) : 0), x ? x.title : 'Study habit'); }); });
        (st.extras || []).forEach(function (x) { if (x.done) add(x.date, E.rewardMins(x.mins), x.title); });
        Object.keys((st.solo || {}).done || {}).forEach(function (id) { var x = st.solo.done[id]; if (x) add(x.d || x.date || x.at, x.pay, 'Revision'); });
      } catch (e) { console.error(e); }
    });
    return o;
  }
  function bank() { return L.jar().length + school().total; }
  var inBank = null;
  // Called after any tick: shows what really changed since the last look.
  function pay() {
    var now = bank(), n = inBank == null ? 0 : now - inBank; inBank = now;
    if (n) {
      var b = $('lf-coin') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'lf-coin' }));
      b.setAttribute('role', 'status'); b.innerHTML = I.pig + '<span>' + (n > 0 ? '+$' : '−$') + Math.abs(n) + ' · $' + now + '</span>';
      b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(b.t); b.t = setTimeout(function () { b.classList.remove('on'); }, 1800);
    }
    document.querySelectorAll('[data-jar]').forEach(function (e) { e.textContent = '$' + now; });
  }

  // ---- My Day
  function moved(d) { try { return window.Sport.leJour(d).some(function (o) { return o.fini; }) || L.itemsOn(d).some(function (i) { return i.cat === 'sport' && i.done[d]; }); } catch (e) { return false; } }
  function habitRows(d, part) {
    var r = L.rec('day', d)[part] || {};
    return L.habits(part).map(function (h) { var own = part === 'day' && h === L.MOVE && !r[h] && moved(d); return Object.assign(own ? row(h, true, 'auto', null, 'My sport session counts') : row(h, r[h], 'habit', { d: d, part: part, name: h }), { habit: true }); });
  }
  function habitList(d, part) { return html(habitRows(d, part)) || empty('No habits yet. Add them on the Habits page.'); }
  function habitTally(d, part) { var l = habitRows(d, part); return l.filter(function (x) { return x.done; }).length + '/' + l.length; }
  function fold(key, name, right, body, first) { return '<details class="lf-fold" data-fold="' + key + '"' + ((key in open ? open[key] : first) ? ' open' : '') + '><summary><span>' + name + '</span><span class="lf-right">' + right + '</span></summary><div>' + body + '</div></details>'; }
  function itemRow(mon, i, d) { return check(i.text, i.done[d], 'item-done', { mon: mon, id: i.id, d: d }, L.catName(i.cat)); }
  function why() { return '<div class="quote-block lf-why">' + WHY.map(function (p, n) { return '<p' + (n ? '' : ' class="lf-why1"') + '>' + p + '</p>'; }).join('') + '</div>'; }
  var KINDS = { main: 'Main goal', nonneg: 'Non-negotiable', small: 'Small task', todo: 'To-do', extra: 'Task' };
  function taskRow(t) { return row(t.text, t.done, 'task', { kind: t.kind, id: t.id, on: t.done ? '' : 1 }, t.sub, t.done || !t.d ? '' : mv(t.kind, t.d, t.id), t.dur && t.dur + ' min'); }
  function mv(kind, d, id, mon) { return '<button type="button" class="lf-x lf-mv" aria-label="Another day" data-a="move"' + attrs({ kind: kind, d: d, id: id, mon: mon }) + '>' + I.cal + '</button>'; }
  // What I decided for the day: morning goals, goals typed here and the actions of the week.
  function goalRows(d) {
    var r = L.rec('day', d), mon = L.monday(d);
    return L.get('planner_events', []).map(function (e, i) { return { e: e, i: i }; }).filter(function (x) { return x.e.goal && x.e.scheduled !== false && L.iso(new Date(x.e.date)) === d; }).map(function (x) { return row(x.e.name, x.e.done, 'event', { i: x.i }, 'Morning plan', '', x.e.duration && x.e.duration + ' min'); })
      .concat((r.goals || []).map(function (g) { return row(g.text, g.done, 'day-goal', { d: d, id: g.id }, g.kind ? KINDS[g.kind] + (g.dur ? ' · ' + g.dur : '') : '', mv('goal', d, g.id) + btn(I.x, 'day-goal-x', { d: d, id: g.id }, 'lf-x'), g.dur); }),
        r.brave && r.brave.text ? [row(r.brave.text, r.brave.done, 'brave', { d: d }, 'My brave thing')] : [],
        L.itemsOn(d).map(function (i) { return row(i.text, i.done[d], 'item-done', { mon: mon, id: i.id, d: d }, L.catName(i.cat), mv('item', d, i.id, mon)); }),
        // A to-do picked in the morning is already there as a goal.
        L.tasksOn(d, today()).filter(function (t) { return !(r.goals || []).some(function (g) { return key(g.text) === key(t.text); }); }).map(taskRow));
  }
  function key(s) { return String(s || '').replace(/['"]/g, '').trim().toLowerCase(); }
  function html(l) { return l.map(function (x) { return x.h; }).join(''); }
  // ---- My Day: any day of the week, with everything planned on it
  function planned(d) { return goalRows(d).length + L.mealsOf(d).filter(function (m) { return m.text; }).length + extra(d).length + schoolDay(d).length + marks(d).length; }
  function renderToday(dateObj) {
    var el = $('myday-life-wrap'); if (!el) return;
    var d = L.iso(dateObj || new Date()), r = L.rec('day', d), mon = L.monday(d), y = L.add(d, -1), s = sleepOf(d), now = d === today();
    var any = L.items(mon).filter(function (i) { return !i.days.length; }), mine = goalRows(d), bs = dayBlocks(d), all = tally(mine, bs), n = all.filter(function (x) { return x.done; }).length;
    schoolPlan = null;
    $('md-title').textContent = now ? 'Today' : fmt(d, { weekday: 'long' }); $('md-date').textContent = fmt(d, now ? { weekday: 'long', month: 'long', day: 'numeric' } : { month: 'long', day: 'numeric' });
    $('md-week').innerHTML = btn(I.prev, 'day-go', { v: L.add(d, -7), l: 'Previous week' }, 'btn-icon') + L.days(mon).map(function (x, k) { var c = planned(x); return '<button type="button" class="md-day' + (x === d ? ' on' : '') + (x === today() ? ' now' : '') + (c ? ' dot' : '') + '" aria-pressed="' + (x === d) + '" aria-label="' + dayName(x) + ', ' + plural(c, 'thing') + ' planned" data-a="day-go" data-v="' + x + '"><span>' + DL[k] + '</span><b>' + +x.slice(8) + '</b></button>'; }).join('') + btn(I.next, 'day-go', { v: L.add(d, 7), l: 'Next week' }, 'btn-icon');
    $('md-sum').innerHTML = all.length ? '<div class="lf-strong">' + (n === all.length ? 'Everything is done' : n + ' of ' + all.length + ' done') + '</div>' + bar(Math.round(100 * n / all.length)) : '<div class="lf-strong">Nothing planned yet</div>';
    el.innerHTML = marksHtml(d) + rhythm(d) + '<h2 class="hm-h">My goals</h2>' + html(mine) + adder('day' + d, { t: 'day', d: d }, 'Add a goal', 'New goal for the day') + anyDay(mon, any, d) +
      '<h2 class="hm-h">My day</h2>' + '<div class="rc-wrap">' + bs.map(function (b) { return recap(b, true); }).join('') + '</div>' + '<h2 class="hm-h">My routines</h2><div class="card card-sm md-folds">' +
      fold('morning', 'Morning routine', habitTally(d, 'morning'), habitList(d, 'morning')) +
      fold('evening', 'Evening habits, ' + (now ? 'yesterday' : fmt(y, { weekday: 'long' })), habitTally(y, 'evening'), '<div class="lf-note">The evening routine starts at 9:30 PM.</div>' + habitList(y, 'evening')) +
      (d > today() ? '' : fold('review', 'Evening review', r.night ? 'Done' : '', lastNight(d) + btn(r.night ? 'Open it again' : 'Start', 'evening', { v: d }, 'btn btn-outline btn-sm'))) +
      fold('deep', 'Deep work', mins(L.focus(d)), deepInputs(d)) +
      fold('night', 'Last night', s ? hours(s.hours) : 'Not recorded', (s ? '<div class="lf-note">' + [s.bed && 'In bed ' + s.bed, s.asleep && 'asleep ' + s.asleep, s.wake && 'up ' + s.wake].filter(Boolean).join(' · ') + (s.dreamType ? '<br>' + esc(s.dreamType) + (s.dreamText ? ': ' + esc(s.dreamText) : '') : '') + '</div>' : '') + (now ? btn(s ? 'Edit my night' : 'Record my night', 'night', null, 'btn btn-outline btn-sm') : '')) +
      fold('promise', 'My motivation and commitment', r.signedAt ? 'Signed' : '', '<label class="label">My Motivation for Today</label>' + bound('day', d, 'motivation', { label: 'My Motivation for Today', ph: "I'm doing this because…" }) +
        '<label class="label" style="margin-top:12px;">I commit to following through today</label><div class="lf-add">' + bound('day', d, 'signature', { type: 'text', label: 'Signature', ph: 'Sign here…' }) + btn(r.signedAt ? 'Signed' : 'Sign', 'sign', { d: d }, 'btn btn-sm ' + (r.signedAt ? 'btn-success' : 'btn-primary')) + '</div>') +
      fold('why', "Why I'm doing all of this", '', why()) + '</div>';
    if (window.DressBoard) window.DressBoard.load(el);
    if (window.renderSportToday) window.renderSportToday(L.date(d)); if (window.renderOutfitToday) window.renderOutfitToday(L.date(d));
  }
  // Actions of the week without a day: done from here, or given a day.
  function anyDay(mon, l, d) { var wk = L.tasks(today()).filter(function (t) { return t.week === mon; }); return (wk.length ? '<div class="card card-sm md-folds">' + fold('wk', 'To-dos for this week', wk.filter(function (t) { return t.done; }).length + '/' + wk.length, html(wk.map(taskRow))) + '</div>' : '') + (l.length ? '<div class="card card-sm md-folds">' + fold('any', 'Any day this week', l.filter(function (i) { return i.done.any; }).length + '/' + l.length, l.map(function (i) { return check(i.text, i.done.any, 'item-done', { mon: mon, id: i.id, d: 'any' }, L.catName(i.cat), i.done.any ? '' : btn(d === today() ? 'Today' : fmt(d, { weekday: 'short' }), 'item-day', { mon: mon, id: i.id, v: d })); }).join(''), true) + '</div>' : ''); }
  // Important dates and exams of a day, then what is close.
  function marks(d) { return L.datesOf(d.slice(0, 7)).filter(function (x) { return x.d === d; }).map(function (x) { return x.t; }).concat(examsOn(d), L.deadlines(d)); }
  function examsOn(d) {
    try { var o = []; Object.keys(window.SCHOOL_CURRICULA).forEach(function (k) { var C = window.SCHOOL_CURRICULA[k], s = C === window.SCHOOL_CURRICULUM ? window.SchoolStore.getSettings() : L.get((C.storage || 'school') + '_settings', {});
      C.assessments.forEach(function (x) { if (window.SchoolEngine.examDate(s, x) === d) o.push((x.title || 'Exam') + (x.time ? ', ' + x.time : '')); }); }); return o; } catch (e) { return []; }
  }
  function marksHtml(d, soon) {
    var l = marks(d).map(function (t) { return '<div class="hm-mark"><b>' + (d === today() ? 'Today' : fmt(d, { weekday: 'long' })) + '</b><span>' + esc(t) + '</span></div>'; });
    if (soon) for (var n = 1; n < 7; n++) marks(L.add(d, n)).forEach(function (t) { l.push('<div class="hm-mark soon"><b>' + (n === 1 ? 'Tomorrow' : fmt(L.add(d, n), { weekday: 'long' })) + '</b><span>' + esc(t) + '</span></div>'); });
    return l.join('');
  }
  function rhythm(d) {
    var p = L.rec('week', L.monday(d)).plan || {}, s = ((p.sleep || {}).times || {})[d] || {}, l = [((p.work || {}).days || []).indexOf(d) >= 0 && 'Work day', s.wake && 'Up at ' + s.wake, s.bed && 'In bed at ' + s.bed].filter(Boolean);
    return l.length ? '<div class="lf-note hm-rhythm">' + l.join(' · ') + '</div>' : '';
  }

  // ---- Morning flow pieces (index.html keeps the flow itself)
  function sleepOf(d) { return L.get('sleep_log', []).filter(function (e) { return String(e.date || '').slice(0, 10) === d; })[0]; }
  var DREAMS = ['Dream', 'Nightmare', 'Neutral', 'No dream remembered'];
  function sleepTop() {
    var e = sleepOf(today()) || {};
    function row(l, id, v) { return '<div class="mf-sl-row"><label class="mf-sl-label" for="' + id + '">' + l + '</label><input type="time" class="mf-sl-input" id="' + id + '" value="' + esc(v || '') + '" onchange="mfCalcSleep()"></div>'; }
    return '<div class="card card-sm" style="margin-bottom:12px;">' + row('I went to bed at', 'mf-sl-bed', e.bed) + row('I fell asleep at', 'mf-sl-asleep', e.asleep) + row('I woke up at', 'mf-sl-wake', e.wake) +
      '<div class="mf-sl-row"><span class="mf-sl-label">Time asleep</span><span id="mf-sl-hours" style="font-size:14px;font-weight:800;">—</span></div></div>' +
      '<div class="card card-sm" style="margin-bottom:12px;"><div class="label">Did I have any dreams?</div><div class="chips-row" id="mf-dream">' + DREAMS.map(function (x) { return chip(x, e.dreamType === x, 'dream', { v: x }); }).join('') + '</div>' +
      '<textarea class="input textarea lf-text" id="mf-dream-text" rows="3" style="margin-top:12px;' + (e.dreamType && e.dreamType !== DREAMS[3] ? '' : 'display:none;') + '" placeholder="Describe the dream…" aria-label="Describe the dream">' + esc(e.dreamText) + '</textarea></div>';
  }
  function sleepRead() { var c = document.querySelector('#mf-dream .selected'), t = c ? c.dataset.v : ''; return { asleep: $('mf-sl-asleep').value, dreamType: t, dreamText: t && t !== DREAMS[3] ? $('mf-dream-text').value : '' }; }
  function eveningStep() {
    var y = L.add(today(), -1);
    return '<div style="margin-bottom:20px;"><div class="lf-h1">Yesterday evening</div><div class="lf-note">' + dayName(y) + '. The evening routine starts at 9:30 PM. Tick what you did.</div></div>' + habitList(y, 'evening') + '<div class="lf-q">How much deep work did I do yesterday?</div><div class="lf-note" style="margin-bottom:10px;">The hours shown in my tracking app.</div>' + deepInputs(y);
  }
  // Yesterday, looked at in the morning: what was done, what is left, how it felt.
  function recapStep() {
    var y = L.add(today(), -1), l = tally(goalRows(y), dayBlocks(y)), mine = goalRows(y), n = l.filter(function (x) { return x.done; }).length, left = canMove(mine);
    var r = L.rec('day', y).review || {};
    function rate(k, name) { return '<div class="lf-q">' + name + '</div><div class="rating-row lf-score">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<button type="button" class="rating-dot' + (v <= r[k] ? ' active' : '') + '" aria-pressed="' + (r[k] === v) + '" data-a="set"' + attrs({ kind: 'day', id: y, p: 'review.' + k, v: v, n: 1 }) + '>' + v + '</button>'; }).join('') + '</div>'; }
    function say(k, q, ph) { return '<div class="lf-q">' + q + '</div>' + bound('day', y, 'review.' + k, { label: q, ph: ph }); }
    return '<div class="lf-recap"><div><div class="lf-h1">Yesterday</div><div class="lf-note">' + dayName(y) + '</div><div class="lf-strong">' + (n ? plural(n, 'thing') + ' done' : 'A quiet day') + '</div></div></div>' +
      lastNight(y) + (mine.length ? '<div class="lf-note">Tick what I did and forgot to tick.</div>' + html(mine) : '') +
      (left ? btn('Bring what is left to today', 'bring', { d: y }, 'btn btn-outline btn-full lf-gap') : '') +
      (habitBlock(y) ? '<div class="lf-q">My habits of the day</div>' + habitList(y, 'day') : '') + rate('day', 'How was the day?') + rate('energy', 'How was my energy?') +
      '<div class="lf-pad">' + fold('words', 'A few words, optional', '', say('good', 'What went well?', '1 to 3 things') + say('hard', 'What was harder?', 'Just the facts') + say('lesson', 'What did I learn?', 'Yesterday I learned that…') + say('thanks', 'One good thing', 'Something that made me smile')) + '</div>';
  }
  function canMove(l) { return l.filter(function (x) { return !x.done && x.a !== 'brave' && x.a !== 'event'; }).length; }
  // What was written in the evening review, read again the next morning.
  function lastNight(d) {
    var v = L.rec('day', d).review || {}, l = [['I am grateful for', v.thanks], ['I liked', v.liked]].filter(function (x) { return x[1]; });
    return l.length ? '<div class="nt-card">' + l.map(function (x) { return '<div><b>' + x[0] + '</b><p>' + esc(x[1]) + '</p></div>'; }).join('') + '</div>' : '';
  }

  // ---- Evening review: four short pages before sleeping. What is planned here is a goal of the next day, seen again in the morning.
  var NIGHT = ['night-goals', 'night-habits', 'night-thanks', 'night-tomorrow'], nightOf = '';
  // After midnight, the day that ends is still the one before.
  function nightDay() { return new Date().getHours() < 5 ? L.add(today(), -1) : today(); }
  function startNight(d) { nightOf = d || nightDay(); return NIGHT.slice(); }
  function nightStep(k) {
    var d = nightOf, t = L.add(d, 1), mine, bs;
    function head(a, b) { return '<div style="margin-bottom:14px;"><div class="lf-h1">' + a + '</div><div class="lf-note">' + b + '</div></div>'; }
    function say(p, q, ph) { return '<div class="lf-q">' + q + '</div>' + bound('day', d, 'review.' + p, { label: q, ph: ph }); }
    if (k === NIGHT[0]) {
      mine = goalRows(d); bs = dayBlocks(d).filter(function (b) { return ['Habits', 'Reading', 'Outfit'].indexOf(b.name) < 0; });
      var rest = tally([], bs).filter(function (x) { return x.a; }), ok = rest.filter(function (x) { return x.done; }).length;
      return head('Did I reach my goals?', dayName(d) + '. Tick what is done.') + (html(mine) || empty('No goal was written for this day.')) +
        (canMove(mine) ? btn('Move what is left to the next day', 'bring', { d: d, to: t }, 'btn btn-outline btn-full lf-gap') : '') +
        (rest.length ? '<div class="lf-pad card card-sm md-folds">' + fold('nrest', 'Also planned: school, sport, meals', ok + '/' + rest.length, html(rest)) + '</div>' : '');
    }
    if (k === NIGHT[1]) return head('My habits of the day', 'Tick what I did. Tomorrow is another chance for the rest.') + habitList(d, 'day');
    if (k === NIGHT[2]) return head('Good moments', 'A few words are enough.') + say('thanks', 'What am I grateful for?', 'A person, a moment, a small thing…') + say('liked', 'What did I like today?', 'Something that felt good…');
    var own = L.rec('day', t).goals || [], other = L.itemsOn(t).map(function (i) { return i.text; }).concat(L.tasksOn(t, today()).map(function (x) { return x.text; }), tally([], dayBlocks(t).filter(function (b) { return ['School', 'Sport'].indexOf(b.name) >= 0; })).filter(function (x) { return !x.habit; }).map(function (x) { return x.t; }));
    return head('What will I do next?', dayName(t) + '. I will find it in the morning, when I plan my day.') + marksHtml(t) + adder('day' + t, { t: 'day', d: t }, 'One thing to do', 'Something to do the next day') +
      own.map(function (g) { return '<div class="check-item nt-line"><div class="check-label" style="flex:1;min-width:0;">' + esc(g.text) + '</div><button type="button" class="lf-x" aria-label="Remove" data-a="day-goal-x"' + attrs({ d: t, id: g.id }) + '>' + I.x + '</button></div>'; }).join('') +
      (other.length ? '<div class="card card-sm lf-pad"><div class="label">Already planned</div>' + other.slice(0, 6).map(function (x) { return '<div class="lf-line">' + esc(x) + '</div>'; }).join('') + (other.length > 6 ? '<div class="lf-sub">and ' + (other.length - 6) + ' more</div>' : '') + '</div>' : '');
  }
  // What is typed and not added yet counts too.
  function nightSave() { document.querySelectorAll('#morning-body [data-draft]').forEach(function (i) { if (commit(i)) i.value = ''; }); }
  function nightDone() { L.edit('day', nightOf, function (r) { r.night = r.night || new Date().toISOString(); }); pay(L.reward('evening:' + nightOf, true, 'Evening review')); }
  // One more star lights up with each page.
  function nightSky(i, n) {
    var P = [[152, 34], [190, 20], [228, 36], [264, 20]], s = '', k;
    for (k = 0; k < 22; k++) s += '<circle cx="' + (k * 67 % 352 + 4) + '" cy="' + (k * 29 % 58 + 5) + '" r="' + (k % 3 ? .7 : 1.1) + '" fill="#A9B4D6" opacity=".6"/>';
    P.slice(0, n).forEach(function (c, j) { var on = j <= i; s += '<path transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + (on ? 1 : .6) + ')" d="M0 -10C1.500 -3 3 -1.500 10 0C3 1.500 1.500 3 0 10C-1.500 3 -3 1.500 -10 0C-3 -1.500 -1.500 -3 0 -10z" fill="' + (on ? '#F3DFA8' : '#56649A') + '"/>'; });
    return '<div class="nt-sky"><svg viewBox="0 0 360 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="360" height="76" fill="#222F62"/>' + s + '<path d="M108 16a14 14 0 1 0 11 21a12 12 0 0 1 -11 -21z" fill="#F1ECD8"/><path d="M0 76V66Q60 52 130 62T270 60T360 64V76z" fill="#17213F"/></svg><div><b>' + ['The first star', 'Two stars', 'Three stars', 'My sky is complete'][i] + '</b><span>' + (i + 1) + ' of ' + n + '</span></div></div>';
  }
  // In the morning: what was decided the evening before. Tapping one gives it a place in the plan.
  var SLOTS = ['m-main', 'm-nonneg', 'm-small', 'm-todo'];
  function decided(m) {
    var l = (L.rec('day', today()).goals || []).filter(function (g) { return !g.kind && !g.done; }); if (!l.length) return '';
    var used = [m.mainGoal, m.nonNeg, m.smallTask, m.todo];
    return '<div class="nt-card nt-pick"><div><b>' + (L.rec('day', L.add(today(), -1)).night ? 'What I decided last night' : 'Already on my list for today') + '</b><p>Tap one to give it a place below. The others stay in my day.</p></div><div class="chips-row">' + l.map(function (g) { return chip(esc(g.text), used.indexOf(g.text) >= 0, 'pick-goal', { v: g.text }); }).join('') + '</div></div>';
  }
  // The plant grows with each page of the morning.
  function morningPlant(i, n) {
    var g = i / Math.max(1, n - 1), t = i === 0 ? 'A new plant for today' : g < .4 ? 'First leaves' : g < .7 ? 'It is growing' : g < 1 ? 'It is about to bloom' : 'In full bloom';
    return n < 2 ? '' : '<div class="mf-plant"><div class="lf-pot">' + H.plant(g, 'day') + '</div><div><b>' + t + '</b><span>' + (i + 1) + ' of ' + n + '</span></div></div>';
  }
  function morningStepHtml() { return '<div style="margin-bottom:20px;"><div class="lf-h1">Morning routine</div><div class="lf-note">Tick what you have done so far. You can finish later in My Day.</div></div>' + habitList(today(), 'morning') + '<div class="lf-q">My habits for today</div><div class="lf-note" style="margin-bottom:10px;">To keep in mind. I look at them again tonight.</div>' + habitList(today(), 'day'); }
  function weekCard() {
    var l = L.itemsOn(today()).concat(L.tasksOn(today(), today()).map(function (t) { return { text: t.text, sub: t.sub }; })); if (!l.length) return '';
    return '<div class="card card-sm" style="margin-top:10px;"><div class="label">Already planned for today</div>' + l.map(function (i) { return '<div class="lf-line">' + esc(i.text) + ' <span>' + esc(i.sub || L.catName(i.cat)) + '</span></div>'; }).join('') + '</div>';
  }
  function saveMorning(m) {
    L.edit('day', today(), function (r) {
      r.flow = true;
      var old = r.goals || [], had = L.get('planner_events', []).filter(function (e) { return e.goal && L.iso(new Date(e.date)) === today(); }).map(function (e) { return e.name; });
      var l = [['main', m.mainGoal, m.mainGoalDur], ['nonneg', m.nonNeg, m.nonNegDur], ['small', m.smallTask, m.smallTaskDur], ['todo', m.todo, m.todoDur]].concat((m.extraTasks || []).map(function (x) { return ['extra', x.name, x.duration + ' min']; }));
      // Same text again = same goal, also when it was decided the evening before: it keeps its tick and its dollar.
      var used = {};
      r.goals = l.filter(function (x) { return x[1] && x[1].trim() && had.indexOf(x[1]) < 0; }).map(function (x) { var was = old.filter(function (g) { return !used[g.id] && g.text === x[1].trim(); })[0] || { id: L.uid(), done: false }; used[was.id] = 1; return { id: was.id, text: x[1].trim(), done: was.done, kind: x[0], dur: x[2] || '' }; }).concat(old.filter(function (g) { return !g.kind && !used[g.id]; }));
      var b = (m.rejection || '').trim(); if (b) r.brave = { text: b, done: !!(r.brave && r.brave.text === b && r.brave.done) };
      if (m.motivation) r.motivation = m.motivation; if (m.signature) { r.signature = m.signature; r.signedAt = r.signedAt || new Date().toISOString(); }
    });
  }

  // ---- Goals
  function goalCard(g, m, plain) {
    var st = L.STATUS, sub = [L.catName(g.cat), g.priority + ' priority', m ? '' : g.months.map(shortMonth).join(', ')].filter(Boolean).join(' · ');
    var frozen = m && (g.closed || {})[m];
    return '<div class="card card-sm lf-goal"><button type="button" class="lf-open" data-a="goal" data-id="' + esc(g.id) + '"><span class="lf-strong">' + esc(g.name) + '</span><span class="lf-sub">' + esc(sub) + '</span>' + (g.why ? '<span class="lf-sub">Why: ' + esc(g.why) + '</span>' : '') + (g.expected ? '<span class="lf-sub">Expected: ' + esc(g.expected) + '</span>' : '') + '</button>' +
      '<div class="lf-prog">' + bar(g.progress || 0) + '<span>' + (g.progress || 0) + '%</span></div>' + (frozen || g.status === 'Completed' ? '' : when(g.id)) +
      (plain ? '' : frozen ? '<div class="lf-sub">' + L.outcome(g) + (g.decision === 'carry' ? ' · Carried over' : ' · Left in ' + shortMonth(m)) + '</div>' : '<div class="chips-row lf-tight">' + st.map(function (s) { return chip(s, g.status === s, 'goal-status', { id: g.id, v: s }); }).join('') + '</div>') + '</div>';
  }
  function when(id) { var l = L.goalDays(id, today()); return '<div class="lf-row lf-plan-day"><span class="lf-sub">' + (l.length ? 'Planned ' + l.slice(0, 3).map(function (d) { return fmt(d, { weekday: 'short', month: 'short', day: 'numeric' }); }).join(', ') : 'No day chosen yet') + '</span>' + btn(l.length ? 'Another day' : 'Choose a day', 'plan-day', { id: id }) + '</div>'; }
  function goalList(l, m) {
    return L.CATS.map(function (c) { var x = l.filter(function (g) { return g.cat === c.id; }); return x.length ? '<div class="lf-cat">' + c.name + '</div>' + x.map(function (g) { return goalCard(g, m); }).join('') : ''; }).join('');
  }
  function monthChips(on, y) { return '<div class="chips-row lf-tight">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { var m = y + '-' + ('0' + n).slice(-2); return chip(shortMonth(m), on.indexOf(m) >= 0, 'pick', { v: m }); }).join('') + '</div>'; }
  function options(l, v) { return l.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function field(l, h) { return '<div class="field"><label class="label">' + l + '</label>' + h + '</div>'; }
  function input(id, v, ph, t) { return '<input class="input" id="' + id + '" type="' + (t || 'text') + '" value="' + esc(v) + '" placeholder="' + esc(ph || '') + '">'; }
  function same(l) { return l.map(function (x) { return [x, x]; }); }
  function modal(t, h, fn) { window.openModal(t, h, fn); $('modal-save-btn').textContent = 'Save'; }
  function range(v) { return '<div class="lf-prog"><input type="range" id="lg-prog" min="0" max="100" step="5" value="' + v + '" aria-label="Progress" oninput="this.nextElementSibling.textContent=this.value+\'%\'"><span>' + v + '%</span></div>'; }
  function openGoal(id, pre, back) {
    if (id && id.indexOf('book:') === 0) return openBook(id.slice(5), null, back);
    var g = id ? L.goal(id) : Object.assign({ cat: 'growth', name: '', why: '', expected: '', priority: 'Medium', status: 'Not Started', progress: 0, months: [], year: new Date().getFullYear(), yearly: false }, pre), y = g.year || +(g.months[0] || today()).slice(0, 4);
    if (!g) return;
    modal(id ? 'Edit goal' : 'New goal', field('Goal', input('lg-name', g.name, 'Run 5 km without stopping')) + field('Category', '<select class="input" id="lg-cat">' + options(L.CATS.filter(function (c) { return c.id !== 'reading' || g.cat === 'reading'; }).map(function (c) { return [c.id, c.name]; }), g.cat) + '</select>') +
      field('Why this goal matters', input('lg-why', g.why)) + field('Expected result', input('lg-exp', g.expected)) + field('Priority', '<select class="input" id="lg-prio">' + options(same(['High', 'Medium', 'Low']), g.priority) + '</select>') +
      field('Months of ' + y, '<div id="lg-months">' + monthChips(g.months, y) + '</div>') + (id ? field('Progress', range(g.progress)) : '') +
      '<label class="lf-tick"><input type="checkbox" id="lg-year"' + (g.yearly ? ' checked' : '') + '> A goal for the whole year</label>' + (id ? btn('Delete this goal', 'goal-x', { id: id }, 'lf-danger') : '') + '<div class="lf-note">For a book, use the Reading List: it becomes a goal by itself.</div>', function () {
      var n = $('lg-name').value.trim(); if (!n) return;
      var f = { name: n, cat: $('lg-cat').value, why: $('lg-why').value.trim(), expected: $('lg-exp').value.trim(), priority: $('lg-prio').value, yearly: $('lg-year').checked, year: y,
        months: g.months.filter(function (m) { return +m.slice(0, 4) !== y; }).concat([].map.call(document.querySelectorAll('#lg-months .selected'), function (c) { return c.dataset.v; })).sort() };
      if (id) f.progress = +$('lg-prog').value; L.saveGoal(id || null, f); refresh(); again(back);
    });
  }
  // The dialog closes itself after saving; the month it was opened from comes back.
  function again(m) { if (m) setTimeout(function () { openVision(m); }, 0); }
  function openBook(id, pre, back) {
    var b = id ? L.book(id) : Object.assign({ title: '', author: '', notes: '', status: 'To Read', progress: 0, month: '', year: year || new Date().getFullYear() }, pre); if (!b) return;
    var y = b.year || year || new Date().getFullYear(), ms = [['', 'No month yet']];
    [y, y + 1].forEach(function (k) { for (var n = 1; n < 13; n++) { var m = k + '-' + ('0' + n).slice(-2); ms.push([m, monthName(m)]); } });
    modal(id ? 'Edit book' : 'New book', field('Title', input('lb-title', b.title, 'Atomic Habits')) + field('Author', input('lb-author', b.author)) + field('Month', '<select class="input" id="lb-month">' + options(ms, b.month) + '</select>') +
      '<label class="lf-tick"><input type="checkbox" id="lb-year"' + (b.year ? ' checked' : '') + '> I want to finish it before the end of ' + y + '</label>' + field('Status', '<select class="input" id="lb-status">' + options(same(L.BOOK_STATUS), b.status) + '</select>') + field('Progress', range(b.progress || 0)) +
      field('Notes', '<textarea class="input textarea" id="lb-notes">' + esc(b.notes) + '</textarea>') + (id ? btn('Delete this book', 'goal-x', { id: 'book:' + id }, 'lf-danger') : ''), function () {
      var t = $('lb-title').value.trim(); if (!t) return;
      L.saveBook(id || null, { title: t, author: $('lb-author').value.trim(), notes: $('lb-notes').value.trim(), month: $('lb-month').value, year: $('lb-year').checked ? y : 0, status: $('lb-status').value, progress: +$('lg-prog').value }); refresh(); again(back);
    });
  }

  // ---- Weekly actions
  function dayChips(sel, a, o, mon) { return '<div class="lf-days">' + L.days(mon).map(function (d, n) { var on = sel.indexOf(d) >= 0; return '<button type="button" class="lf-day' + (on ? ' on' : '') + '" aria-pressed="' + on + '" aria-label="' + dayName(d) + '" data-a="' + a + '" data-v="' + d + '"' + attrs(o) + '>' + DL[n] + '</button>'; }).join('') + '</div>'; }
  function actions(mon, l) { return l.map(function (i) { return '<div class="lf-item"><div class="lf-row"><span>' + esc(i.text) + '</span>' + btn(I.x, 'item-x', { mon: mon, id: i.id }, 'lf-x') + '</div>' + dayChips(i.days, 'item-day', { mon: mon, id: i.id }, mon) + '</div>'; }).join(''); }
  function monthBlock(mon, cat) {
    var gs = L.goalsOfMonth(L.monthOf(mon)).filter(function (g) { return (cat === 'month' ? S.LOOSE.indexOf(g.cat) >= 0 : g.cat === cat) && !(g.closed || {})[L.monthOf(mon)]; }), all = L.items(mon);
    return gs.map(function (g) {
      var l = all.filter(function (i) { return i.goal === g.id; });
      return '<div class="card card-sm"><div class="lf-sub">Goal of ' + monthName(L.monthOf(mon)) + '</div><div class="lf-strong">' + esc(g.name) + '</div><div class="lf-prog">' + bar(g.progress) + '<span>' + g.progress + '%</span></div>' + actions(mon, l) +
        (g.book && !l.length ? btn('Dedicate this week to it', 'read-week', { mon: mon, id: g.id }, 'btn btn-outline btn-sm') : '') + adder('g' + g.id + mon, { t: 'item', mon: mon, cat: g.cat, goal: g.id }, 'An action for this week', 'Action for ' + g.name) + '</div>';
    }).join('');
  }
  function weekExtra(d) {
    var l = extra(d), planned = L.items(L.monday(d)).map(function (i) { return key(i.text); });
    L.tasksOn(d, today()).forEach(function (t) { if (planned.indexOf(key(t.text)) < 0) l.push({ cat: t.kind === 'todo' ? 'work' : 'projects', text: t.text + (t.kind === 'todo' ? '' : ', ' + t.sub), done: t.done }); });
    try { var a = schoolPlan ? schoolPlan.acts : {}, x = schoolDay(d), c = x.filter(function (i) { return i.inClass; }), n = x.length - c.length; a = schoolPlan.acts;
      c.forEach(function (i) { var z = a[i.id]; l.push({ cat: 'school', text: ((window.SchoolEngine.subjectById(window.SCHOOL_CURRICULUM, z.subject) || {}).short || 'Class') + (z.start ? ', ' + z.start : '') }); });
      if (n) l.push({ cat: 'school', text: plural(n, 'study task') + ' in École OS' }); } catch (e) {} return l;
  }
  function extra(d) { try { return window.Sport ? window.Sport.leJour(d).map(function (o) { return { cat: 'sport', text: o.seance.t, done: o.fini }; }) : []; } catch (e) { return []; } }
  function overviewHtml(mon) {
    schoolPlan = null; var o = L.overview(mon, weekExtra);
    function lines(g, d) { return g.map(function (x) { return '<div class="lf-ov"><b>' + L.catName(x.cat) + '</b><div>' + x.lines.map(function (l) {
      return l.item ? '<button type="button" class="lf-do' + (l.done ? ' on' : '') + '" role="checkbox" aria-checked="' + !!l.done + '" data-a="item-done" data-mon="' + mon + '" data-id="' + l.item + '" data-d="' + d + '"><i></i>' + esc(l.text) + '</button>' : '<div class="lf-plain' + (l.done ? ' on' : '') + '">' + esc(l.text) + '</div>'; }).join('') + '</div></div>'; }).join(''); }
    return o.days.map(function (x) { return '<div class="card card-sm lf-dayc' + (x.date === today() ? ' now' : '') + '"><div class="lf-row"><div class="lf-strong">' + dayName(x.date) + '</div>' + btn('Open', 'day-go', { v: x.date }) + '</div>' + marksHtml(x.date) + (lines(x.groups, x.date) || (marks(x.date).length ? '' : empty('Free'))) + '</div>'; }).join('') +
      (o.any.length ? '<div class="card card-sm lf-dayc"><div class="lf-strong">Any day this week</div>' + lines(o.any, 'any') + '</div>' : '');
  }

  // ---- Guided week and month
  function where(st) { var w = flow.kind === 'week'; return st.from ? { id: w ? L.add(flow.id, -7) : L.addMonth(flow.id, -1), base: 'review.' + st.cat + '.' } : { id: flow.id, base: 'plan.' + st.cat + '.' }; }
  function periodName(kind, id) { return kind === 'week' ? weekName(id) : monthName(id); }
  function dishes(mon) { return window.Meal ? window.Meal.semaine(mon).plats.map(function (p) { return window.Meal.recette(p).t; }) : []; }
  function facts(st, id) {
    var o = [], w = flow.kind === 'week', from = w ? id : id + '-01', to = w ? L.add(id, 6) : L.add(L.addMonth(id, 1) + '-01', -1), x;
    if (st.from) {
      if (st.cat === 'sleep' && (x = L.sleepAvg(from, to)) != null) o.push('Average in your sleep log: ' + hours(x));
      if (st.cat === 'sport' && (x = L.metrics(from, to).sport)) o.push(plural(x, 'session') + ' recorded');
      if (st.cat === 'meal' && w && (x = dishes(id)).length) o.push('Dishes chosen: ' + x.join(', '));
      if (st.cat === 'finance') { x = L.monthMoney(id); o.push('Earned: ' + cash(x.earned), 'Spent: ' + cash(x.spent)); }
      if (w) L.items(id).filter(function (i) { return i.cat === st.cat; }).forEach(function (i) { o.push((Object.keys(i.done).length ? 'Done: ' : 'Planned: ') + i.text); });
      else L.goalsOfMonth(id).filter(function (g) { return g.cat === st.cat; }).forEach(function (g) { o.push(L.outcome(g) + ': ' + g.name); });
    } else if (w) {
      if (st.cat === 'sport' && window.Sport) L.days(id).forEach(function (d) { extra(d).forEach(function (s) { o.push(fmt(d, { weekday: 'long' }) + ': ' + s.text); }); });
      if (st.cat === 'school') exams(id).forEach(function (e) { o.push(e); });
    }
    return o.length ? '<div class="alert alert-info lf-facts"><div>' + o.map(esc).join('<br>') + '</div></div>' : '';
  }
  function exams(mon) {
    try {
      var C = window.SCHOOL_CURRICULUM, E = window.SchoolEngine, s = window.SchoolStore.getSettings();
      return C.assessments.map(function (x) { return { d: E.examDate(s, x), x: x }; }).filter(function (e) { return e.d && e.d >= mon && e.d <= L.add(mon, 13); }).sort(function (a, b) { return a.d < b.d ? -1 : 1; })
        .map(function (e) { var u = E.subjectById(C, e.x.subject) || {}; return dayName(e.d) + ': ' + (u.short || '') + ' ' + (e.x.title || e.x.name || 'exam'); });
    } catch (e) { return []; }
  }
  function auto(st, f, id) {
    if (f.t !== 'num' || !st.from) return null;
    if (st.cat === 'sleep') { var a = L.sleepAvg(id, L.add(id, 6)); return a == null ? null : Math.round(a * 10) / 10; }
    if (st.cat === 'sport') return L.metrics(id, L.add(id, 6)).sport || null;
    var n = 0; L.items(id).forEach(function (i) { if (i.cat === 'out') n += Object.keys(i.done).length; }); return n || null;
  }
  function fieldHtml(st, f) {
    var w = where(st), path = w.base + f.k, k = flow.kind, v = f.k ? L.read(L.rec(k, w.id), path) : null, lab = f.l ? '<div class="lf-q">' + f.l + '</div>' : '', o = { kind: k, id: w.id, p: path };
    switch (f.t) {
      case 'score': return lab + '<div class="rating-row lf-score">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button type="button" class="rating-dot' + (n <= v ? ' active' : '') + '" aria-label="' + n + ' out of 10" data-a="set" data-v="' + n + '" data-n="1"' + attrs(o) + '>' + n + '</button>'; }).join('') + '</div>';
      case 'choice': return lab + '<div class="chips-row">' + f.o.map(function (x) { return chip(x, v === x, 'set', Object.assign({ v: x }, o)); }).join('') + '</div>';
      case 'num': return lab + bound(k, w.id, path, { type: 'number', label: f.l });
      case 'list': return lab + [0, 1, 2].map(function (n) { return '<div class="lf-three"><span>' + (n + 1) + '</span>' + bound(k, w.id, path + '.' + n, { type: 'text', label: f.l + ' ' + (n + 1) }) + '</div>'; }).join('');
      case 'items': var first = st.f.filter(function (x) { return x.t === 'items'; })[0] === f;
        return lab + actions(flow.id, L.items(flow.id).filter(function (i) { return i.cat === st.cat && !i.goal && (i.q === f.k || (first && !i.q)); })) + adder(st.id + f.k, { t: 'item', mon: flow.id, cat: st.cat, q: f.k }, f.ph, f.l);
      case 'days': return lab + dayChips(v || [], 'toggle', o, flow.id);
      case 'projects': var all = L.get('projects', []).map(function (p) { return p.name; }).filter(Boolean); (v || []).forEach(function (x) { if (all.indexOf(x) < 0) all.push(x); });
        return lab + '<div class="chips-row">' + all.map(function (x) { return chip(esc(x), (v || []).indexOf(x) >= 0, 'toggle', Object.assign({ v: x }, o)); }).join('') + '</div>' + adder('proj', { t: 'proj', id: flow.id, p: path }, 'Another project', 'Another project');
      case 'confirm': return '<div class="card" style="text-align:center;"><div class="lf-h1" style="margin-bottom:18px;">' + f.l + '</div>' + btn(v ? 'Yes, confirmed' : 'Yes, my outfits are planned', 'set', Object.assign({ v: v ? '' : 1, n: 1 }, o), 'btn btn-full ' + (v ? 'btn-success' : 'btn-primary')) + '<a class="lf-link" style="display:inline-block;margin-top:16px;" href="tenues/index.html">Open Tenues</a></div>';
      case 'dates': return lab + '<div class="lf-note">Each one shows up on Home when its day comes.</div>' + L.datesOf(flow.id).map(function (x) { return '<div class="lf-row lf-date"><b>' + fmt(x.d, { weekday: 'short', day: 'numeric' }) + '</b><span>' + esc(x.t) + '</span>' + btn(I.x, 'date-x', { m: flow.id, id: x.id }, 'lf-x') + '</div>'; }).join('') +
        '<input class="input lf-when" type="date" id="lf-when" aria-label="Date" value="' + (pickedDay.slice(0, 7) === flow.id ? pickedDay : flow.id + '-01') + '">' + adder('date', { t: 'date' }, 'Italian exam, birthday…', 'Important date');
      case 'meals': return lab + meals();
      case 'sleep': return lab + '<div class="lf-times"><span></span><b>Wake up</b><b>Bed time</b>' + L.days(flow.id).map(function (d) { var b = 'plan.sleep.times.' + d; return '<span>' + fmt(d, { weekday: 'long' }) + '</span>' + bound('week', flow.id, b + '.wake', { type: 'time', label: 'Wake up, ' + dayName(d) }) + bound('week', flow.id, b + '.bed', { type: 'time', label: 'Bed time, ' + dayName(d) }); }).join('') + '</div>' + btn("Use Monday's times every day", 'same-sleep', null, 'btn btn-outline btn-sm');
      case 'money': return moneyFields(L.add(flow.id, -7));
      case 'overview': return overviewHtml(flow.id);
      case 'carry': return carry();
      case 'goals': return monthGoals(flow.id);
      case 'weeks': return spread(flow.id);
      default: return lab + bound(k, w.id, path, { label: f.l, ph: f.ph });
    }
  }
  function moneyFields(mon) {
    return '<div class="lf-note" style="margin-bottom:14px;">Week of ' + weekName(mon) + '</div><div class="lf-q">How much money did I spend this week?</div>' + bound('week', mon, 'finance.spent', { type: 'number', label: 'Money spent' }) + '<div class="lf-q">' + (L.earnedNotes(mon) ? 'Already in My money jar: ' + cash(L.earnedNotes(mon)) + '. Did I earn anything else?' : 'How much money did I earn this week?') + '</div>' + bound('week', mon, 'finance.earned', { type: 'number', label: 'Money earned' });
  }
  function pic(id) { return '<span class="lf-pic">' + window.MealDessins.plat(id) + '</span>'; }
  function meals() {
    var ds = L.days(flow.id), all = L.rec('week', flow.id).meals || {}; if (ds.indexOf(mealDay) < 0) mealDay = ds.indexOf(today()) >= 0 ? today() : ds[0];
    var m = all[mealDay] || {}, list = L.mealsOf(mealDay);
    function slot(k, name) {
      var x = list.filter(function (y) { return y.k === k; })[0] || {};
      return '<div class="lf-slot"><div class="lf-strong">' + name + '</div>' + (k === 'l' ? '<div class="chips-row lf-tight">' + ['Home', 'School'].map(function (w) { return chip(w === 'Home' ? 'At home' : 'At school', m.lw === w, 'set', { kind: 'week', id: flow.id, p: 'meals.' + mealDay + '.lw', v: w }); }).join('') + '</div>' : '') +
        (x.text ? '<div class="lf-portion">' + (x.dish ? pic(x.dish) : '') + '<div><b>' + esc(x.text) + '</b>' + (x.dish ? '<div class="lf-sub">' + left(x.dish) + '</div>' : '') + '</div>' + btn('Change', 'pick-dish', { k: k }) + btn(I.x, 'dish', { k: k }, 'lf-x') + '</div>' : btn(k === 'l' && m.lw === 'School' ? 'Bring a dish' : 'Choose a dish', 'pick-dish', { k: k }, 'btn btn-outline btn-sm')) + '</div>';
    }
    return '<div class="lf-days">' + ds.map(function (d, n) { var c = L.mealsOf(d).length; return '<button type="button" class="lf-day' + (d === mealDay ? ' on' : '') + (c ? ' dot' : '') + '" aria-pressed="' + (d === mealDay) + '" aria-label="' + dayName(d) + (c ? ', ' + plural(c, 'meal') : '') + '" data-a="meal-day" data-v="' + d + '">' + DL[n] + '</button>'; }).join('') + '</div>' +
      '<div class="card card-sm" style="margin-top:10px;"><div class="lf-cat" style="margin-top:0;">' + dayName(mealDay) + '</div>' + slot('l', 'Lunch') + slot('d', 'Dinner') + '</div><a class="lf-link" style="display:inline-block;margin-top:14px;" href="meal-prep/index.html">Cooking, portions and groceries are in Meal prep</a>' + mine();
  }
  // Groceries typed here before the list moved to Meal prep stay readable.
  function mine() { var l = L.rec('week', flow.id).shopping || []; return l.length ? '<div class="lf-q">Groceries I had added</div>' + l.map(function (s, n) { return check(s.text, s.done, 'shop', { n: n }, '', btn(I.x, 'shop-x', { n: n }, 'lf-x')); }).join('') : ''; }
  function pickDish(k) {
    var M = window.Meal, cur = L.mealsOf(mealDay).filter(function (x) { return x.k === k; })[0] || {}, plats = M.semaine(flow.id).plats;
    var l = M.recettes().map(function (r) { return { r: r, n: L.portionsFree(r.id, flow.id, today()) + (cur.dish === r.id && !cur.eaten ? 1 : 0), w: plats.indexOf(r.id) >= 0 }; }).sort(function (a, b) { return (b.n > 0) - (a.n > 0) || b.w - a.w; });
    show((k === 'l' ? 'Lunch' : 'Dinner') + ', ' + fmt(mealDay, { weekday: 'long' }), '<div class="lf-note">A dish with no portion left joins the dishes to cook in Meal prep.</div><div class="lf-dishes">' + l.map(function (x) {
      return '<button type="button" class="lf-dish' + (cur.dish === x.r.id ? ' on' : '') + '" data-a="dish" data-k="' + k + '" data-id="' + x.r.id + '">' + pic(x.r.id) + '<b>' + esc(x.r.t) + '</b><span>' + (x.n ? x.n + ' left' : 'To cook') + '</span></button>'; }).join('') + '</div>' +
      '<div class="lf-q">Something else</div><div class="lf-add"><input class="input" id="lf-other" aria-label="Another meal" value="' + esc(cur.dish ? '' : cur.text) + '">' + btn('Save', 'dish', { k: k, other: 1 }, 'btn btn-primary btn-sm') + '</div>');
  }
  function toClose(m) { return L.goalsOfMonth(m).filter(function (g) { return g.status !== 'Completed' || g.decision; }); }
  function carry() {
    var p = L.addMonth(flow.id, -1), l = L.goalsOfMonth(p); if (!l.length) return empty('No goals were set for ' + monthName(p) + '.');
    return ['Completed', 'Partially completed', 'Not completed'].map(function (o) {
      var x = l.filter(function (g) { return L.outcome(g) === o; }); return x.length ? '<div class="lf-cat">' + o + '</div>' + x.map(function (g) {
        return '<div class="card card-sm"><div class="lf-strong">' + esc(g.name) + '</div><div class="lf-prog">' + bar(g.progress) + '<span>' + g.progress + '%</span></div>' + (g.decision ? '<div class="lf-row"><span class="lf-sub">' + (g.decision === 'carry' ? 'Continues in ' + monthName(flow.id) : 'Stays in ' + monthName(p)) + '</span>' + btn('Change', 'reopen', { id: g.id, m: p }) + '</div>' :
          o === 'Completed' ? '' : '<div class="lf-two">' + btn('Continue in ' + shortMonth(flow.id), 'close', { id: g.id, m: p, v: 1 }, 'btn btn-primary btn-sm') + btn('Leave it there', 'close', { id: g.id, m: p }, 'btn btn-outline btn-sm') + '</div>') + '</div>'; }).join('') : '';
    }).join('');
  }
  function monthGoals(m) {
    var y = +m.slice(0, 4), v = L.read(L.rec('year', String(y)), 'vision.' + m) || {}, l = L.goalsOfMonth(m), ids = l.map(function (g) { return g.id; });
    var more = L.goalsOfYear(y).filter(function (g) { return ids.indexOf(g.id) < 0 && g.status !== 'Completed'; }), bk = L.books().filter(function (b) { return !b.month && b.status !== 'Completed'; });
    return (v.experience || v.focus ? '<div class="alert alert-info lf-facts"><div>' + [v.experience && 'To experience: ' + esc(v.experience), v.focus && 'Focus: ' + esc(v.focus)].filter(Boolean).join('<br>') + '</div></div>' : '') +
      (goalList(l, m) || empty('No goals yet for ' + monthName(m) + '.')) + btn('Add a goal', 'goal-new', { m: m }, 'btn btn-primary btn-full lf-gap') +
      (more.length ? '<div class="lf-cat">From your year plan</div><div class="chips-row">' + more.map(function (g) { return chip('+ ' + esc(g.name), false, 'in-month', { id: g.id, m: m }); }).join('') + '</div>' : '') +
      (bk.length ? '<div class="lf-cat">Books without a month</div><div class="chips-row">' + bk.map(function (b) { return chip('+ ' + esc(b.title), false, 'in-month', { id: 'book:' + b.id, m: m }); }).join('') + '</div>' : '');
  }
  function spread(m) {
    var l = L.goalsOfMonth(m).filter(function (g) { return !(g.closed || {})[m] && g.status !== 'Completed'; }); if (!l.length) return empty('Add goals for the month first, on the page before.');
    return l.map(function (g) {
      return '<div class="card card-sm"><div class="lf-strong" style="margin-bottom:6px;">' + esc(g.name) + '</div>' + L.weeksOf(m).map(function (w) {
        var k = g.id + w, x = L.items(w).filter(function (i) { return i.goal === g.id; });
        return '<div class="lf-wk"><div class="lf-row"><span class="lf-sub">' + weekName(w) + '</span>' + btn(openAdd === k ? 'Close' : '+ Action', 'open-add', { v: k }) + '</div>' + x.map(function (i) { return '<div class="lf-row"><span>' + esc(i.text) + '</span>' + btn(I.x, 'item-x', { mon: w, id: i.id }, 'lf-x') + '</div>'; }).join('') + (openAdd === k ? adder('s' + k, { t: 'item', mon: w, cat: g.cat, goal: g.id }, g.book ? 'Read 3 chapters' : 'One concrete action', 'Action for the week of ' + weekName(w)) : '') + '</div>';
      }).join('') + '</div>';
    }).join('');
  }

  function any(v) { return v && typeof v === 'object' ? Object.keys(v).some(function (k) { return any(v[k]); }) : v != null && v !== ''; }
  function filled(st) {
    if (st.f.some(function (f) { return ['overview', 'carry', 'goals', 'weeks', 'money'].indexOf(f.t) >= 0; }) || st.id === 'month') return true;
    var w = where(st), r = L.rec(flow.kind, w.id), v = L.read(r, w.base.slice(0, -1));
    return any(v) || L.items(flow.id).some(function (i) { return !st.from && i.cat === st.cat; }) || (st.id === 'meal' && !!(r.meals || (r.shopping || []).length)) || Object.keys(draft).some(function (k) { return draft[k]; });
  }
  function openFlow(kind, id, step) { flow = { kind: kind, id: id, step: step || (S.next(kind, id) || S.all(kind, id)[0]).id }; draft = {}; window.showPage('page-life-flow'); }
  function renderFlow(top) {
    if (!flow) return window.showPage('page-plan-hub');
    var l = S.all(flow.kind, flow.id), n = Math.max(0, l.map(function (s) { return s.id; }).indexOf(flow.step)), st = l[n], ok = L.rec(flow.kind, flow.id).ok || {}, w = st.cat ? where(st) : { id: flow.id }; flow.step = st.id;
    st.f.forEach(function (f) { if (!f.k || ok[st.id]) return; var a = auto(st, f, w.id); if (a != null && L.read(L.rec(flow.kind, w.id), w.base + f.k) == null) L.write(flow.kind, w.id, w.base + f.k, a); });
    var done = l.filter(function (s) { return ok[s.id]; }).length, reach = S.next(flow.kind, flow.id), max = reach ? l.indexOf(reach) : l.length;
    var act = document.activeElement, key = act && act.dataset && act.dataset.draft;
    $('lf-title').textContent = flow.kind === 'week' ? 'Weekly Planning' : 'Monthly Planning'; $('lf-period').textContent = periodName(flow.kind, flow.id);
    $('lf-body').innerHTML = '<div class="lf-prog">' + bar(Math.round(100 * done / l.length)) + '<span>' + done + '/' + l.length + '</span></div>' +
      '<details class="lf-steps"><summary>Step ' + (n + 1) + ' of ' + l.length + ' · ' + st.part + '</summary><div>' + l.map(function (s, i) { return '<button type="button" data-a="step" data-v="' + s.id + '"' + (i > max ? ' disabled' : '') + (i === n ? ' aria-current="step"' : '') + '><i class="' + (ok[s.id] ? 'on' : '') + '"></i>' + (s.from ? 'Review: ' : '') + s.title + '</button>'; }).join('') + '</div></details>' +
      '<div class="lf-h1">' + st.title + '</div><div class="lf-note" style="margin-bottom:16px;">' + [st.from ? periodName(flow.kind, w.id) : '', st.sub].filter(Boolean).join(' · ') + '</div>' + (st.cat ? facts(st, w.id) : '') +
      st.f.map(function (f) { return '<div class="lf-field">' + fieldHtml(st, f) + '</div>'; }).join('') + (flow.kind === 'week' && st.part === 'Plan' && st.id !== 'outfits' && st.id !== 'finance' ? monthBlock(flow.id, st.cat) : '');
    $('lf-prev').style.visibility = n ? 'visible' : 'hidden'; nextLabel(st); $('lf-hint').textContent = '';
    if (top) $('lf-body').scrollTop = 0;
    if (key) { var e = document.querySelector('#lf-body [data-draft="' + CSS.escape(key) + '"]'); if (e) e.focus({ preventScroll: true }); }
  }
  function nextLabel(st) { $('lf-next').textContent = st.last ? 'Finish' : filled(st) || st.f.some(function (f) { return f.need; }) ? 'Validate and continue' : 'Nothing to add, continue'; }
  function step() { return S.all(flow.kind, flow.id).filter(function (s) { return s.id === flow.step; })[0]; }
  function validate() {
    document.querySelectorAll('#lf-body [data-draft]').forEach(commit); draft = {};
    var st = step(), w = st.cat ? where(st) : null, miss = st.f.filter(function (f) { return f.need && !L.read(L.rec(flow.kind, w.id), w.base + f.k); })[0], hint = '';
    if (miss) hint = miss.t === 'confirm' ? 'Confirm your outfits first: they are planned in Outfits.' : 'Choose a score out of 10 to continue.';
    if (st.id === 'carry' && toClose(L.addMonth(flow.id, -1)).some(function (g) { return !g.decision; })) hint = 'Choose what happens to each unfinished goal.';
    if (hint) { renderFlow(); $('lf-hint').textContent = hint; return; }
    L.write(flow.kind, flow.id, 'ok.' + st.id, true);
    if (st.last) {
      var left = S.next(flow.kind, flow.id); if (left) { flow.step = left.id; renderFlow(true); $('lf-hint').textContent = 'One page is still waiting: ' + left.title + '.'; return; }
      return leave();
    }
    var l = S.all(flow.kind, flow.id); flow.step = l[l.map(function (s) { return s.id; }).indexOf(st.id) + 1].id; renderFlow(true);
  }
  function leave() { var k = flow.kind; draft = {}; if (k === 'week') window.weeklyPlanGo(L.date(flow.id)); else window.monthlyPlanGo(+flow.id.slice(0, 4), +flow.id.slice(5)); }

  // ---- Weekly, monthly and yearly pages
  function hero(kind, id, sub) {
    var c = S.count(kind, id), p = Math.round(100 * c[0] / c[1]), nx = S.next(kind, id);
    return '<div class="card lf-hero"><div class="lf-sub">' + sub + '</div><div class="lf-h1">' + (c[0] === c[1] ? 'Your ' + kind + ' is planned' : c[0] ? 'Next: ' + (nx.from ? 'review, ' : '') + nx.title : 'Plan your ' + kind + ', one page at a time') + '</div><div class="lf-prog">' + bar(p) + '<span>' + c[0] + '/' + c[1] + '</span></div>' +
      btn(c[0] === c[1] ? 'Review or edit' : c[0] ? 'Continue' : 'Start', 'flow', { kind: kind, id: id, step: c[0] === c[1] ? S.all(kind, id)[0].id : '' }, 'btn btn-white lf-white') + '</div>';
  }
  function renderWeek() {
    var el = $('life-week'); if (!el) return; var mon = L.iso(window.weeklyPlanDate()), now = L.monday(today()), c = S.count('week', mon), dow = L.date(today()).getDay();
    el.innerHTML = hero('week', mon, weekName(mon)) + (mon === now && (dow === 0 || dow === 6) ? btn('Plan next week, ' + weekName(L.add(now, 7)), 'week-go', { v: L.add(now, 7) }, 'btn btn-outline btn-full lf-gap') : '') +
      (c[0] === c[1] || L.items(mon).length ? '<div class="section-title">Monday to Sunday' + (c[0] === c[1] ? '' : ', so far') + '</div>' + overviewHtml(mon) : '') +
      '<div class="card">' + title('Weekly Finance', btn('Month', 'page', { to: 'page-monthly-planning' })) + moneyFields(mon) + '</div>';
    var p = L.get('weekly_plans', {})[mon] || {}; $('wp-more').open = !!(p.focus || (p.big3 || []).length || (p.todos || []).length);
  }
  function tile(v, l, was) { return '<div class="stat-card" style="text-align:center;"><div class="stat-value">' + v + '</div><div class="stat-label">' + l + '</div>' + (was ? '<div class="lf-sub">' + was + '</div>' : '') + '</div>'; }
  // One or two series of bars, with every value written: series = [{ name, color, v:[…] }]
  function chart(name, labels, series, f) {
    var max = Math.max.apply(null, [0].concat.apply([0], series.map(function (s) { return s.v.map(function (x) { return x || 0; }); })));
    if (!max) return '';
    return '<div class="lf-chart" role="group" aria-label="' + esc(name) + '"><div class="lf-ct">' + name + '</div>' + (series.length > 1 ? '<div class="lf-legend">' + series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + s.name + '</span>'; }).join('') + '</div>' : '') +
      '<div class="lf-bars">' + labels.map(function (l, n) { return '<div class="lf-col" tabindex="0" title="' + esc(l + ': ' + series.map(function (s) { return (series.length > 1 ? s.name + ' ' : '') + (s.v[n] == null ? 'no data' : f(s.v[n])); }).join(', ')) + '"><div class="lf-plot">' + series.map(function (s) { var v = s.v[n]; return '<div class="lf-b"><em>' + (v == null ? '' : f(v)) + '</em><i style="height:' + Math.round(76 * (v || 0) / max) + 'px;background:' + s.color + '"></i></div>'; }).join('') + '</div><span>' + l + '</span></div>'; }).join('') + '</div></div>';
  }
  var A = '#1D2A62', B = '#5B8DD9';
  function round(n) { return n >= 1000 ? Math.round(n / 100) / 10 + 'k' : String(Math.round(n)); }
  function lastMonths(m, n) { var o = []; for (var i = n - 1; i >= 0; i--) o.push(L.addMonth(m, -i)); return o; }
  function moneyChart(m) { var ms = lastMonths(m, 6), x = ms.map(L.monthMoney); return chart('Income and spending', ms.map(shortMonth), [{ name: 'Earned', color: A, v: x.map(function (y) { return y.earned; }) }, { name: 'Spent', color: B, v: x.map(function (y) { return y.spent; }) }], round); }
  function renderMonth() {
    var el = $('life-month'); if (!el) return; var m = window.monthPlanKey(), k = L.monthMetrics(m), pm = L.addMonth(m, -1), q = L.monthMetrics(pm), x = L.monthMoney(m), px = L.monthMoney(pm), o = (L.rec('month', m).plan || {}).overview || {}, P = shortMonth(pm) + ': ';
    var lines = [['dates', 'Dates and deadlines'], ['events', 'Important events'], ['forward', 'Looking forward to'], ['intention', 'My intention']].filter(function (z) { return o[z[0]]; }), pr = Object.keys(o.prio || {}).map(function (n) { return o.prio[n]; });
    var ds = L.datesOf(m); lines = lines.filter(function (z) { return z; });
    el.innerHTML = hero('month', m, monthName(m)) + '<div class="card">' + title('Important dates', btn('Add', 'flow', { kind: 'month', id: m, step: 'overview' })) + (ds.length ? ds.map(function (x) { return '<button type="button" class="lf-open lf-row lf-date" data-a="day-go" data-v="' + x.d + '"><b>' + fmt(x.d, { weekday: 'short', day: 'numeric' }) + '</b><span>' + esc(x.t) + '</span>' + I.go + '</button>'; }).join('') : empty('Exams, deadlines, birthdays: they come back on Home on the right day.')) + '</div>' + (lines.length || pr.length ? '<div class="card">' + title('Monthly Overview', btn('Edit', 'flow', { kind: 'month', id: m, step: 'overview' })) + (pr.length ? '<ol class="lf-ol">' + pr.map(function (z) { return '<li>' + esc(z) + '</li>'; }).join('') + '</ol>' : '') + lines.map(function (z) { return '<div class="label" style="margin:12px 0 2px;">' + z[1] + '</div><div class="lf-body">' + esc(o[z[0]]) + '</div>'; }).join('') + '</div>' : '') +
      '<div class="section-title">Key figures</div><div class="grid-2">' + tile(k.sleep == null ? '—' : hours(k.sleep), 'Average sleep', q.sleep == null ? '' : P + hours(q.sleep)) + tile(k.sport, 'Sport sessions', P + q.sport) + tile(k.habits, 'Habits completed', P + q.habits) + tile(k.goals, 'Goals achieved', P + q.goals) +
      tile(x.earned == null ? '—' : cash(x.earned), 'Earned this month', px.earned == null ? '' : P + cash(px.earned)) + tile(x.spent == null ? '—' : cash(x.spent), 'Spent this month', px.spent == null ? '' : P + cash(px.spent)) + '</div>' +
      '<div class="lf-note" style="margin:8px 0 16px;">Money comes from your weekly records. A week counts in the month that holds most of its days.</div>' + (function (c) { return c ? '<div class="card">' + c + '</div>' : ''; })(moneyChart(m));
    var p = L.get('monthly_plans', {})[m.slice(0, 4) + '-M' + +m.slice(5)] || {}; $('mp-more').open = !!(p.theme || (p.bigWins || []).length || (p.todos || []).length);
    var g = $('mp-pillars-list'); if (g) g.innerHTML = monthGoals(m) + (L.goalsOfMonth(m).length ? btn('Spread them over the weeks', 'flow', { kind: 'month', id: m, step: 'weeks' }, 'btn btn-outline btn-full lf-gap') : '');
  }
  function reading(y) { var l = L.books().filter(function (b) { return b.year === y; }), d = l.filter(function (b) { return b.status === 'Completed'; }).length; return { all: l, done: d, pct: l.length ? Math.round(l.reduce(function (s, b) { return s + (b.progress || 0); }, 0) / l.length) : 0 }; }
  function renderYear() {
    var y = window.annualPlanGet(), el = $('ap-pillars-list'), v = $('life-year'); if (!el || !v) return;
    var r = reading(y), now = today().slice(0, 7), vis = L.rec('year', String(y)).vision || {};
    v.innerHTML = '<div class="section-title">12-Month Vision</div><div class="lf-year">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) {
      var m = y + '-' + ('0' + n).slice(-2), x = vis[m] || {}, g = L.goalsOfMonth(m), lines = g.map(function (z) { return { t: z.name, on: z.status === 'Completed' }; }).concat(x.experience ? { t: x.experience } : [], x.focus ? { t: x.focus } : []);
      return '<button type="button" class="lf-sq' + (m === now ? ' now' : '') + (lines.length ? ' full' : '') + '" data-a="vision" data-v="' + m + '" aria-label="' + monthName(m) + ', ' + plural(g.length, 'goal') + '"><b>' + fmt(m + '-01', { month: 'long' }) + '</b>' +
        lines.slice(0, 3).map(function (z) { return '<span' + (z.on ? ' class="on"' : '') + '>' + esc(z.t) + '</span>'; }).join('') + (lines.length > 3 ? '<em>+' + (lines.length - 3) + '</em>' : '') + '</button>';
    }).join('') + '</div>';
    el.innerHTML = (goalList(L.goalsOfYear(y)) || empty('No goals yet for ' + y + '.')) + btn('Add a goal for ' + y, 'goal-new', { y: y }, 'btn btn-primary btn-full lf-gap') +
      '<div class="card">' + title('Reading in ' + y, btn('Reading List', 'page', { to: 'page-reading' })) + (r.all.length ? '<div class="lf-body">' + r.done + ' of ' + plural(r.all.length, 'book') + ' finished</div><div class="lf-prog">' + bar(r.pct) + '<span>' + r.pct + '%</span></div>' : empty('No books planned yet.')) + '</div>';
  }
  function openVision(m) {
    var y = m.slice(0, 4);
    show(monthName(m), '<div class="lf-q">I want to achieve</div>' + L.goalsOfMonth(m).map(function (z) { return '<button type="button" class="lf-open lf-vg" data-a="goal" data-id="' + esc(z.id) + '" data-back="' + m + '"><span>' + esc(z.name) + '</span><span class="lf-sub">' + z.status + '</span></button>'; }).join('') + btn('Add a goal', 'goal-new', { m: m, back: m }) +
      '<div class="lf-q">I want to experience</div>' + bound('year', y, 'vision.' + m + '.experience', { label: 'I want to experience' }) + '<div class="lf-q">I want to focus on</div>' + bound('year', y, 'vision.' + m + '.focus', { label: 'I want to focus on' }) +
      '<div class="lf-gap">' + btn('Open ' + fmt(m + '-01', { month: 'long' }), 'month-go', { v: m }, 'btn btn-outline btn-full') + '</div>');
  }
  // ---- Quarters: four large squares, goals readable without opening anything
  var qYear = 0, QN = ['January to March', 'April to June', 'July to September', 'October to December'];
  function renderQuarters() {
    var y = qYear = qYear || new Date().getFullYear(), now = today(), cur = now.slice(0, 4) === String(y) ? Math.ceil(+now.slice(5, 7) / 3) : 0, plans = L.get('quarter_plans', {}), ms = ((L.get('annual_plans', {})[y] || {}).milestones || []);
    $('lf-qy').textContent = y;
    $('lf-quarters').innerHTML = '<div class="qt-grid">' + [1, 2, 3, 4].map(function (q) {
      var p = plans[y + '-Q' + q] || {}, g = L.goalsOfQuarter(y, q).map(function (x) { return { t: x.name, on: x.status === 'Completed' }; }), more = (p.bigWins || []).concat(ms.filter(function (x) { return x.quarter === q; })).map(function (x) { return { t: x.text || x, on: !!x.done }; });
      var l = g.concat(more).filter(function (x, n, a) { return x.t && a.findIndex(function (z) { return z.t === x.t; }) === n; }), done = l.filter(function (x) { return x.on; }).length;
      return '<button type="button" class="qt q' + q + (q === cur ? ' now' : '') + '" data-a="quarter" data-y="' + y + '" data-q="' + q + '"><span class="qt-top"><b>Q' + q + '</b><span>' + QN[q - 1] + '</span>' + (q === cur ? '<em>Now</em>' : '') + '</span>' + (p.theme || p.focus ? '<strong>' + esc(p.theme || p.focus) + '</strong>' : '') +
        (l.length ? '<span class="qt-list">' + l.slice(0, 7).map(function (x) { return '<span' + (x.on ? ' class="on"' : '') + '><i></i>' + esc(x.t) + '</span>'; }).join('') + (l.length > 7 ? '<span class="qt-more">and ' + (l.length - 7) + ' more</span>' : '') + '</span><span class="qt-foot">' + done + ' of ' + l.length + ' done</span>' : '<span class="qt-foot">Plan this quarter</span>') + '</button>';
    }).join('') + '</div>';
  }
  function renderQuarter(key) {
    var el = $('qp-pillars-list'); if (!el) return; var p = key.split('-Q'), q = +p[1];
    el.innerHTML = [q * 3 - 2, q * 3 - 1, q * 3].map(function (n) { var m = p[0] + '-' + ('0' + n).slice(-2), l = L.goalsOfMonth(m); return '<div class="lf-cat">' + monthName(m) + '</div>' + (l.map(function (g) { return goalCard(g, m); }).join('') || empty('No goals yet.')) + btn('Add a goal', 'goal-new', { m: m }); }).join('') + '<div style="height:16px;"></div>';
  }

  // ---- Reading List
  function bookRow(b) { return '<div class="card card-sm lf-goal"><button type="button" class="lf-open" data-a="goal" data-id="book:' + b.id + '"><span class="lf-strong">' + esc(b.title) + '</span><span class="lf-sub">' + esc([b.author, b.month && monthName(b.month)].filter(Boolean).join(' · ')) + '</span>' + (b.notes ? '<span class="lf-sub">' + esc(b.notes) + '</span>' : '') + '</button><div class="lf-prog">' + bar(b.progress || 0) + '<span>' + (b.progress || 0) + '%</span></div><div class="chips-row lf-tight">' + L.BOOK_STATUS.map(function (s) { return chip(s, b.status === s, 'book-status', { id: b.id, v: s }); }).join('') + '</div></div>'; }
  function renderReading() {
    var y = year = year || new Date().getFullYear(), r = reading(y), all = L.books(); $('lf-ry').textContent = y;
    $('lf-reading').innerHTML = '<div class="card lf-hero"><div class="lf-sub">Books to finish before the end of ' + y + '</div><div class="lf-h1">' + (r.all.length ? r.done + ' of ' + r.all.length + ' finished' : 'Choose your first book') + '</div><div class="lf-prog">' + bar(r.pct) + '<span>' + r.pct + '%</span></div>' + btn('Add a book', 'book-new', null, 'btn btn-white lf-white') + '</div>' +
      '<div class="section-title">Monthly reading plan</div><div class="card card-sm">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) {
        var m = y + '-' + ('0' + n).slice(-2), l = all.filter(function (b) { return b.month === m; }); return '<div class="lf-mrow"><b>' + shortMonth(m) + '</b><div>' + l.map(function (b) { return '<div class="lf-row"><button type="button" class="lf-open" data-a="goal" data-id="book:' + b.id + '">' + esc(b.title) + '</button>' + btn(I.x, 'book-month', { id: b.id, v: '' }, 'lf-x') + '</div>'; }).join('') +
          '<select class="lf-sel" data-m="' + m + '" aria-label="Assign a book to ' + monthName(m) + '"><option value="">' + (l.length ? 'Add another book' : 'Choose a book') + '</option>' + all.filter(function (b) { return b.month !== m && b.status !== 'Completed'; }).map(function (b) { return '<option value="' + b.id + '">' + esc(b.title) + (b.month ? ' (now in ' + shortMonth(b.month) + ')' : '') + '</option>'; }).join('') + '</select></div></div>'; }).join('') + '</div>' +
      ['Currently Reading', 'To Read', 'Completed'].map(function (s) { var l = all.filter(function (b) { return b.status === s; }); return l.length ? '<div class="section-title">' + s + '</div>' + l.map(bookRow).join('') : ''; }).join('');
  }

  // ---- Piggy bank: a dollar for each thing done
  function renderJar() {
    var s = school(), d = today(), mon = L.monday(d), ms = lastMonths(d.slice(0, 7), 6), tr = L.treats();
    var l = L.jar().map(function (e) { return { date: e.date, at: e.at, n: 1, t: e.t }; }).concat(s.list).sort(function (a, b) { return a.date === b.date ? (a.at < b.at ? 1 : -1) : a.date < b.date ? 1 : -1; }), all = L.jar().length + s.total;
    function sum(f) { return l.filter(f).reduce(function (n, e) { return n + e.n; }, 0); }
    $('lf-jar').innerHTML = '<div class="card lf-bank"><div style="width:180px;">' + H.pig('day') + '</div><div class="lf-big" data-jar>$' + all + '</div><div class="lf-note">$1 for each task, habit, meal or session. School work pays $5 to $10.</div></div>' +
      '<div class="grid-3" style="margin-bottom:16px;">' + tile('$' + sum(function (e) { return e.date === d; }), 'Today') + tile('$' + sum(function (e) { return e.date >= mon; }), 'This week') + tile('$' + sum(function (e) { return e.date.slice(0, 7) === d.slice(0, 7); }), 'This month') + '</div>' +
      '<div class="card"><div class="lf-head"><div class="section-title" style="margin:0;">My treats</div>' + btn('Add a treat', 'treat', null, 'btn btn-outline btn-sm') + '</div>' + (tr.map(function (x) {
        var ok = all >= x.at; return '<div class="lf-treat"><div class="lf-row"><span><b>' + esc(x.t) + '</b><small>' + (x.got ? 'Enjoyed on ' + fmt(x.got, { month: 'long', day: 'numeric' }) : ok ? 'It is yours, enjoy it' : '$' + (x.at - all) + ' to go') + '</small></span>' + (ok && !x.got ? btn('I got it', 'treat-got', { id: x.id }, 'btn btn-primary btn-sm') : '<b>$' + x.at + '</b>') + btn(I.x, 'treat-x', { id: x.id }, 'lf-x') + '</div>' + (x.got ? '' : bar(Math.min(100, Math.round(100 * all / x.at)))) + '</div>'; }).join('') || empty('Choose something nice and the amount that unlocks it.')) + '</div>' +
      (function (c) { return c ? '<div class="card">' + c + '</div>' : ''; })(chart('Saved each month', ms.map(shortMonth), [{ name: 'Saved', color: A, v: ms.map(function (m) { return sum(function (e) { return e.date.slice(0, 7) === m; }) || null; }) }], function (v) { return '$' + v; })) +
      (s.total ? '<a class="card card-sm lf-row lf-a" href="ecole/index.html"><span>From school work, in École OS</span><b>$' + s.total + '</b></a>' : '') +
      '<div class="section-title">Latest</div>' + (l.slice(0, 30).map(function (e) { return '<div class="lf-line">' + esc(e.t || 'Task') + ' <span>' + fmt(e.date, { month: 'short', day: 'numeric' }) + '</span><b>+$' + e.n + '</b></div>'; }).join('') || empty('Your first dollar comes with your next tick.'));
  }
  function openTreat() {
    var at = Math.ceil((bank() + 50) / 50) * 50;
    modal('A treat for me', field('What would make me happy?', input('lt-t', '', 'Brunch, a book, a massage…')) + field('When my piggy bank reaches ($)', '<input class="input" id="lt-at" type="number" inputmode="numeric" min="1" value="' + at + '">'), function () {
      var x = $('lt-t').value.trim(), n = Math.round(+$('lt-at').value); if (x && n > 0) { L.saveTreat(null, { t: x, at: n }); refresh(); } else window.alert('Write a treat and an amount above zero.');
    });
  }

  // ---- Garden: one plant for each day, as tall as what was done. An empty day keeps its place, nothing withers.
  var gMonth = today().slice(0, 7), BLOOM = 10;
  function renderGarden() {
    var by = {}, d = today(), first = L.date(gMonth + '-01'), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), h = '', grown = 0, bloom = 0;
    L.jar().concat(school().list).forEach(function (e) { by[e.date] = (by[e.date] || 0) + 1; });
    for (var b = (first.getDay() + 6) % 7; b > 0; b--) h += '<span></span>';
    for (var i = 1; i <= n; i++) { var x = gMonth + '-' + ('0' + i).slice(-2), c = by[x] || 0; if (c) grown++; if (c >= BLOOM) bloom++;
      h += '<button type="button" class="gd-day' + (x === d ? ' now' : '') + '" data-a="day-detail" data-v="' + x + '" aria-label="' + dayName(x) + ', ' + plural(c, 'thing') + ' done">' + (c ? H.plant(Math.min(1, c / BLOOM), 'day') : '<i></i>') + '<b>' + i + '</b></button>'; }
    $('lf-gm').textContent = shortMonth(gMonth) + ' ' + gMonth.slice(0, 4);
    $('lf-garden').innerHTML = '<div class="gd-top"><div class="lf-h1">' + (grown ? plural(grown, 'plant') + ' in ' + monthName(gMonth) : 'Your garden is ready') + '</div><div class="lf-note">Each thing you tick makes the plant of the day taller. At ' + BLOOM + ', it is in full bloom' + (bloom ? ': ' + bloom + ' so far' : '') + '.</div></div>' +
      '<div class="gd-week">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="gd">' + h + '</div>';
  }

  // ---- Calendar: everything planned on a day, gathered from every page. Shown by life/calendar.js, changed where it lives.
  // { k (icon), t, time, sub, done, ev (place in planner_events) | page | href }; x = agendaData(), read once for many days.
  function agendaData() {
    var x = { ev: {}, tasks: L.tasks(today()), school: {} }; schoolPlan = null;
    L.get('planner_events', []).forEach(function (e, i) { var d = L.iso(new Date(e.date)); (x.ev[d] = x.ev[d] || []).push({ e: e, i: i }); });
    school().list.forEach(function (s) { (x.school[s.date] = x.school[s.date] || []).push(s.t); });
    return x;
  }
  function agenda(d, x) {
    var o = [], r = L.rec('day', d), names = {};
    function add(k, t, f) { if (t) { o.push(Object.assign({ k: k, t: t }, f)); names[key(t)] = 1; } }
    function part(fn) { try { fn(); } catch (e) { console.error(e); } }
    marks(d).forEach(function (t) { add('Date', t, { page: 'page-monthly-planning' }); });
    (x.ev[d] || []).forEach(function (v) { add(v.e.sportKey ? 'Sport' : v.e.goal ? 'Goals' : 'Calendar', v.e.name, { time: v.e.scheduled === false ? '' : v.e.time, done: v.e.done, ev: v.i }); });
    (r.goals || []).forEach(function (g) { add('Goals', g.text, { done: g.done, page: 'page-myday', d: d }); });
    L.itemsOn(d).forEach(function (i) { add('Goals', i.text, { done: i.done[d], sub: L.catName(i.cat), page: 'page-myday', d: d }); });
    L.tasksOn(d, today(), x.tasks).forEach(function (t) { if (!names[key(t.text)]) add(t.kind === 'step' ? 'Project' : 'Goals', t.text, { done: t.done, sub: t.sub, page: t.kind === 'step' ? 'page-projects' : 'page-todo' }); });
    part(function () {
      var E = window.SchoolEngine, seen = {};
      schoolDay(d).forEach(function (i) { var a = schoolPlan.acts[i.id], s = a && (E.subjectById(window.SCHOOL_CURRICULUM, a.subject) || {}).short; if (a) seen[a.title] = 1;
        add('School', a ? (a.inClass ? s + ', ' + (a.typeLabel || 'class').toLowerCase() : a.title) : i.title, { time: a && a.inClass && a.start || '', sub: a && !a.inClass ? s : '', done: a ? E.statusOf(window.SchoolStore.getState(), a.id) === 'done' : i.done, href: 'ecole/index.html' }); });
      revision(d).forEach(function (v) { add('School', v.t, { done: v.done, sub: 'Revision', href: 'ecole/index.html' }); });
      if (d < today()) (x.school[d] || []).forEach(function (t) { if (!seen[t]) add('School', t, { done: true, href: 'ecole/index.html' }); });
    });
    part(function () { window.Sport.leJour(d).forEach(function (s) { if (!s.calendrier) add('Sport', s.seance.t, { done: s.fini, href: 'sport/index.html' }); }); });
    part(function () { contentBlock(d, true).rows.forEach(function (c) { add('Content', c.t, { done: c.done, href: 'content/index.html' }); }); });
    L.mealsOf(d).forEach(function (m) { if (m.text) add('Meals', m.text, { sub: m.name, done: m.eaten, href: 'meal-prep/index.html' }); });
    part(function () {
      var fit = window.DressPlan.getDay(d).fit, f = fit && window.DressEngine.resolve(fit, window.DressStore.all());
      if (f) add('Outfit', window.DressEngine.SLOTS.map(function (s) { return f[s] && (f[s].name || f[s].sub); }).filter(Boolean).join(', '), { href: 'tenues/index.html' });
    });
    var w = rhythm(d).replace(/<[^>]*>/g, ''); add('Day', w, { page: 'page-weekly-planning' });
    return o.map(function (e, i) { e.n = i; return e; }).sort(function (a, b) { var p = a.k === 'Date', q = b.k === 'Date'; return p !== q ? (p ? -1 : 1) : (a.time || '99').localeCompare(b.time || '99') || a.n - b.n; });
  }

  // ---- My money jar: the money really earned
  function coins(n) { return n > 0 ? Math.min(60, Math.ceil(n / 10)) : 0; }
  function renderMoney() {
    var l = L.earnings(), n = L.earnedTotal(), m = today().slice(0, 7), y = m.slice(0, 4), ms = lastMonths(m, 6), v = ms.map(function (x) { return L.monthMoney(x).earned; }), mon = L.monday(today());
    $('lf-money').innerHTML = '<div class="card lf-bank"><div style="width:150px;">' + H.jar(coins(n), 'day') + '</div><div class="lf-big">' + cash(n) + '</div><div class="lf-note">Earned so far. One coin for every ' + cash(10) + '.</div>' + btn('I earned money', 'earn', null, 'btn btn-primary btn-full lf-gap') + '</div>' +
      '<div class="grid-3" style="margin-bottom:16px;">' + tile(cash(L.money(mon).earned || 0), 'This week') + tile(cash(L.monthMoney(m).earned || 0), 'This month') + tile(cash(l.filter(function (e) { return e.d.slice(0, 4) === y; }).reduce(function (s, e) { return s + e.n; }, 0)), 'In ' + y) + '</div>' +
      (function (c) { return c ? '<div class="card">' + c + '</div>' : ''; })(chart('Earned each month', ms.map(shortMonth), [{ name: 'Earned', color: A, v: v }], round)) +
      '<div class="section-title">Everything I earned</div>' + (l.map(function (e) {
        return e.week ? '<div class="lf-line">From my weekly review <span>' + weekName(e.week) + '</span><b>' + cash(e.n) + '</b></div>' :
          '<div class="lf-line"><button type="button" class="lf-open" data-a="earn" data-id="' + e.id + '">' + esc(e.t || 'Money earned') + '</button><span>' + fmt(e.d, { month: 'short', day: 'numeric' }) + '</span><b>' + cash(e.n) + '</b>' + btn(I.x, 'unearn', { id: e.id }, 'lf-x') + '</div>'; }).join('') || empty('Write down the first amount you earn, and the jar starts to fill.'));
  }
  function openEarn(id) {
    var e = L.earnings().filter(function (x) { return id && x.id === id; })[0] || { d: today(), n: '', t: '' };
    modal(id ? 'Edit this amount' : 'I earned money', field('How much?', '<input class="input" id="le-n" type="number" inputmode="decimal" min="0" step="any" value="' + e.n + '" placeholder="50">') + field('What for?', input('le-t', e.t, 'Website, tutoring…')) + field('When?', input('le-d', e.d, '', 'date')), function () {
      if (L.earn({ n: $('le-n').value, t: $('le-t').value.trim(), d: $('le-d').value }, id)) refresh(); else window.alert('Add an amount above zero and a date.');
    });
  }

  // ---- History
  function renderHistory() {
    $('lf-tabs').innerHTML = [['days', 'Days'], ['weeks', 'Weeks'], ['months', 'Months'], ['done', 'Goals and habits']].map(function (t) { return '<button type="button" class="tab' + (tab === t[0] ? ' active' : '') + '" aria-pressed="' + (tab === t[0]) + '" data-a="tab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('');
    var h = '', now = L.monday(today()), ws = [], i; for (i = 7; i >= 0; i--) ws.push(L.add(now, -7 * i));
    function wl(w) { return fmt(w, { month: 'short', day: 'numeric' }); }
    function box(c) { c = c.filter(Boolean).join(''); return c ? '<div class="card">' + c + '</div>' : ''; }
    function row(a, o, t, s) { return '<button type="button" class="card card-sm lf-open lf-row lf-hist" data-a="' + a + '"' + attrs(o) + '><span><span class="lf-strong">' + t + '</span><span class="lf-sub">' + esc(s) + '</span></span>' + I.go + '</button>'; }
    if (tab === 'days') {
      var ds = L.keys('life_day_').map(function (k) { return k.slice(9); }).concat(L.get('sleep_log', []).map(function (e) { return String(e.date || '').slice(0, 10); })).filter(function (d, n, l) { return /^\d{4}-\d\d-\d\d$/.test(d) && l.indexOf(d) === n; }).sort().reverse().slice(0, 90);
      h = box([chart('Habits completed per week', ws.map(wl), [{ name: 'Habits', color: A, v: ws.map(function (w) { return L.metrics(w, L.add(w, 6)).habits || null; }) }], String)]) + ds.map(function (d) { var r = L.rec('day', d), s = sleepOf(d); return row('day-detail', { v: d }, dayName(d), [s && s.hours && hours(s.hours) + ' of sleep', plural(L.habitCount(d), 'habit'), r.signedAt && 'Signed'].filter(Boolean).join(' · ')); }).join('');
    } else if (tab === 'weeks') {
      h = box([chart('Energy, out of 10', ws.map(wl), [{ name: 'Energy', color: A, v: ws.map(function (w) { return L.read(L.rec('week', w), 'review.general.energy') || null; }) }], String), chart('Average sleep, in hours', ws.map(wl), [{ name: 'Sleep', color: A, v: ws.map(function (w) { return L.sleepAvg(w, L.add(w, 6)); }) }], function (v) { return v.toFixed(1); })]) +
        L.keys('life_week_').reverse().map(function (k) { var w = k.slice(10), e = L.read(L.rec('week', w), 'review.general.energy'), l = L.items(w); return row('week-detail', { v: w }, weekName(w) + ', ' + w.slice(0, 4), [e && 'Energy ' + e + '/10', l.length && l.filter(function (x) { return Object.keys(x.done).length; }).length + '/' + l.length + ' actions done'].filter(Boolean).join(' · ')); }).join('');
    } else if (tab === 'months') {
      var ms = lastMonths(today().slice(0, 7), 6);
      h = box([chart('Month score, out of 10', ms.map(shortMonth), [{ name: 'Score', color: A, v: ms.map(function (m) { return L.read(L.rec('month', m), 'review.general.score') || null; }) }], String), chart('Sport sessions', ms.map(shortMonth), [{ name: 'Sessions', color: A, v: ms.map(function (m) { return L.monthMetrics(m).sport || null; }) }], String), moneyChart(ms[5])]) +
        L.keys('life_month_').reverse().map(function (k) { var m = k.slice(11), g = L.goalsOfMonth(m), s = L.read(L.rec('month', m), 'review.general.score'); return row('month-detail', { v: m }, monthName(m), [s && 'Score ' + s + '/10', g.length && g.filter(function (x) { return x.status === 'Completed'; }).length + '/' + g.length + ' goals completed'].filter(Boolean).join(' · ')); }).join('');
    } else {
      var gd = L.goals().filter(function (g) { return g.completedAt; }).sort(function (a, b) { return a.completedAt < b.completedAt ? 1 : -1; }), from = L.add(today(), -29), cnt = {};
      L.keys('life_day_').forEach(function (k) { if (k.slice(9) < from) return; var r = L.get(k, {}); ['morning', 'day', 'evening'].forEach(function (p) { Object.keys(r[p] || {}).forEach(function (n) { cnt[n] = (cnt[n] || 0) + 1; }); }); });
      h = '<div class="section-title">Goals completed</div>' + (gd.map(function (g) { return '<div class="lf-line">' + esc(g.name) + ' <span>' + new Date(g.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + '</span></div>'; }).join('') || empty('Your completed goals will be kept here.')) +
        '<div class="section-title" style="margin-top:20px;">Habits, last 30 days</div>' + (Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).map(function (n) { return '<div class="lf-hb"><div class="lf-row"><span>' + esc(n) + '</span><b>' + plural(cnt[n], 'day') + '</b></div>' + bar(Math.round(cnt[n] / .3)) + '</div>'; }).join('') || empty('Your habits will be counted here.'));
    }
    $('lf-hist').innerHTML = h || empty('Nothing recorded yet. It fills up as you plan.');
  }
  function show(t, h) { window.openModal(t, h, null); $('modal-save-btn').style.display = 'none'; }
  function qa(l, v) { return v == null || v === '' ? '' : '<div class="label" style="margin:14px 0 2px;">' + l + '</div><div class="lf-body">' + v + '</div>'; }
  function answers(kind, id, part) {
    var r = L.rec(kind, id)[part] || {};
    return S.all(kind, id).filter(function (s) { return s.cat && (part === 'review') === !!s.from; }).map(function (s) {
      var b = s.f.map(function (f) { var v = (r[s.cat] || {})[f.k]; if (v == null || f.t === 'sleep' || f.t === 'confirm') return ''; if (f.t === 'days') v = v.map(function (d) { return fmt(d, { weekday: 'long' }); }).join(', '); else if (typeof v === 'object') v = Object.keys(v).map(function (k) { return v[k]; }).join(', '); return qa(f.l, esc(v) + (f.t === 'score' ? '/10' : '')); }).join('');
      return b ? '<div class="lf-cat">' + s.title + '</div>' + b : '';
    }).join('');
  }
  function weekDetail(w) { var m = L.money(w); show(weekName(w), (answers('week', w, 'review') || empty('No review for this week.')) + qa('Money', m.earned == null && m.spent == null ? '' : 'Earned ' + cash(m.earned) + ', spent ' + cash(m.spent)) + answers('week', w, 'plan') + '<div class="lf-two lf-gap">' + btn('Open the plan', 'week-go', { v: w }, 'btn btn-primary btn-sm') + btn('Edit the review', 'flow', { kind: 'week', id: L.add(w, 7), step: 'r-general' }, 'btn btn-outline btn-sm') + '</div>'); }
  function monthDetail(m) { show(monthName(m), (answers('month', m, 'review') || empty('No review for this month.')) + answers('month', m, 'plan') + '<div class="lf-two lf-gap">' + btn('Open the month', 'month-go', { v: m }, 'btn btn-primary btn-sm') + btn('Edit the review', 'flow', { kind: 'month', id: L.addMonth(m, 1), step: 'r-general' }, 'btn btn-outline btn-sm') + '</div>'); }
  function dayDetail(d) {
    var r = L.rec('day', d), s = sleepOf(d); function hb(p) { return Object.keys(r[p] || {}).map(esc).join('<br>'); }
    show(dayName(d), (s ? qa('Night', [s.bed && 'In bed ' + s.bed, s.asleep && 'asleep ' + s.asleep, s.wake && 'up ' + s.wake, s.hours && hours(s.hours)].filter(Boolean).join(' · ')) + qa(s.dreamType || 'Dream', esc(s.dreamText)) : '') + qa('Goals', (r.main || []).map(esc).concat((r.goals || []).map(function (g) { return esc(g.text) + (g.done ? ' (done)' : ''); }), L.itemsOn(d).map(function (i) { return esc(i.text) + (i.done[d] ? ' (done)' : ''); })).join('<br>')) + qa('Morning routine', hb('morning')) + qa('Habits of the day', hb('day')) + qa('Evening habits', hb('evening')) + (r.review ? qa('How it was', [r.review.day && 'Day ' + r.review.day + '/10', r.review.energy && 'energy ' + r.review.energy + '/10'].filter(Boolean).join(' · ')) + qa('What went well', esc(r.review.good)) + qa('What was harder', esc(r.review.hard)) + qa('What I learned', esc(r.review.lesson)) + qa('What I am grateful for', esc(r.review.thanks)) + qa('What I liked', esc(r.review.liked)) : '') + qa('Motivation', esc(r.motivation)) + qa('Signed', r.signedAt && esc(r.signature)) || empty('Nothing recorded.'));
  }

  // ---- Dashboard, hub, pages
  // Each block reads the module it comes from, and ticking here ticks there: nothing is copied.
  var schoolPlan = null;
  function schoolDay(d) { schoolPlan = schoolPlan || window.SchoolStore.recompute(); var x = schoolPlan.days.filter(function (y) { return y.date === d; })[0]; return x ? x.items.concat(x.extras || []) : []; }
  function schoolBlock(d) {
    var E = window.SchoolEngine, Q = window.SchoolStore, C = window.SCHOOL_CURRICULUM, plan = schoolPlan = Q.recompute(), st = Q.getState(), day = plan.days.filter(function (x) { return x.date === d; })[0]; if (!day) return null;
    function name(s, c) { return (E.subjectById(c || C, s) || {}).short || ''; }
    // École OS takes a finished task off its path; here it stays, ticked, until the end of the day.
    var ids = day.items.map(function (i) { return i.id; }), log = {};
    if (d === today()) Q.getHistory().forEach(function (h) { if (h.t && L.iso(new Date(h.t)) === d) log[h.id] = h.ev === 'done'; });
    var did = Object.keys(log).filter(function (id) { return log[id] && plan.acts[id] && ids.indexOf(id) < 0 && E.statusOf(st, id) === 'done'; });
    var l = day.items.map(function (i) { return [i.id, i.mins]; }).concat(did.map(function (id) { return [id, plan.acts[id].mins]; })).filter(function (x) { return plan.acts[x[0]]; }).map(function (x) {
      var a = plan.acts[x[0]], on = E.statusOf(st, a.id) === 'done', at = a.inClass && a.start ? a.start + ' to ' + a.end : x[1] + ' min';
      return Object.assign(row(a.inClass ? name(a.subject) + ', ' + (a.typeLabel || 'class').toLowerCase() : a.title, on, 'school', { id: a.id }, [!a.inClass && name(a.subject), at].filter(Boolean).join(' · '), '', x[1] + ' min'), { at: a.inClass && a.start || '' }); })
      .sort(function (a, b) { return (a.at || '99').localeCompare(b.at || '99'); });
    l = l.concat((day.extras || []).map(function (x) { return row(x.title, x.done, 'school-extra', { id: x.id }, [name(x.subject), x.mins + ' min'].filter(Boolean).join(' · '), '', x.mins + ' min'); }), revision(d));
    var rl = (st.routineLog || {})[d] || {}, hb = day.routines.filter(function (x) { return x.kind !== 'class'; }).map(function (x) { return Object.assign(row(x.title, rl[x.id], 'school-habit', { d: d, id: x.id }, 'Study habit · ' + x.mins + ' min', '', x.mins + ' min'), { habit: true }); });
    return { name: 'School', href: 'ecole/index.html', link: 'École OS', rows: l.concat(hb), none: 'Nothing planned for school today.' };
  }
  // My revision plan of semester 1 has its own dates.
  function revision(d) {
    var C = (window.SCHOOL_CURRICULA || {})[1], P = window.SoloPlan; if (!C || !P) return [];
    var solo = L.get('school_state', {}).solo; if (!solo) return [];
    return P.dayTasks(C, solo, d).map(function (x) { return row(x.title, (solo.done || {})[x.id], 'revise', { id: x.id }, [(window.SchoolEngine.subjectById(C, x.subject) || {}).short, x.unitLabel, x.mins + ' min'].filter(Boolean).join(' · '), '', x.mins + ' min'); });
  }
  function contentKey(ws, k) { return 'contentos_ws_' + ws + '_' + k; }
  // only = the things of that very day, without those still waiting from the week before.
  function contentBlock(d, only) {
    var ws = L.get('contentos_workspaces', []), l = [], late = d === today() && !only ? L.add(d, -7) : d;
    function due(x) { return x.plannedDate && x.plannedDate <= d && x.plannedDate >= late; }
    ws.forEach(function (w) {
      var on = ws.length > 1 ? w.name : '', vids = L.get(contentKey(w.id, 'videos'), []);
      L.get(contentKey(w.id, 'ideas'), []).forEach(function (i) {
        var done = i.status === 'done'; if (!due(i) || (done && i.plannedDate !== d) || vids.some(function (v) { return v.id === i.videoId; })) return;
        l.push(row(i.title, done, 'content', { ws: w.id, id: i.id }, [on, i.plannedDate < d && 'Planned ' + fmt(i.plannedDate, { weekday: 'long' })].filter(Boolean).join(' · ')));
      });
      vids.forEach(function (v) {
        var done = v.stage === 'published'; if (!due(v) || (done && v.plannedDate !== d)) return;
        var s = { idea: 'Idea', research: 'Research', script: 'Script', filming: 'To film', editing: 'Editing', scheduled: 'Scheduled', published: 'Published' }[v.stage] || '';
        l.push({ done: done, t: v.title, h: link('content/index.html', v.title, ['Video', s, on].filter(Boolean).join(' · '), done) });
      });
    });
    return { name: 'Content', href: 'content/index.html', link: 'Content OS', rows: l, none: 'Nothing planned in Content OS today.' };
  }
  function link(href, t, sub, done, pic) { return '<a class="check-item lf-go' + (done ? ' checked' : '') + '" href="' + href + '">' + (pic || '') + '<div style="flex:1;min-width:0;"><div class="check-label">' + esc(t) + '</div><div class="lf-sub">' + esc(sub) + '</div></div>' + I.go + '</a>'; }
  function sportBlock(d) { return { name: 'Sport', href: 'sport/index.html', link: 'Sport', none: 'Rest day.', rows: window.Sport.leJour(d).map(function (o) { var m = window.Sport.duree(o.seance); return row(o.seance.t, o.fini, 'sport', { id: o.cle }, [o.heure, m && m + ' min'].filter(Boolean).join(' · '), '', m && m + ' min'); }) }; }
  function left(id) { var n = window.Meal.reste(id); return n ? n + ' left in the freezer' : 'None left in the freezer'; }
  function mealBlock(d) {
    return { name: 'Meals', href: 'meal-prep/index.html', link: 'Meal prep', none: 'No meal chosen for today. ' + btn('Choose', 'flow', { kind: 'week', id: L.monday(d), step: 'meal' }), rows: L.mealsOf(d).filter(function (m) { return m.text; }).map(function (m) {
      return Object.assign(row(m.text, m.eaten, 'eat', { d: d, k: m.k }, [m.name, m.dish && left(m.dish)].filter(Boolean).join(' · '), m.dish ? '<span class="lf-pic">' + window.MealDessins.plat(m.dish) + '</span>' : ''), { dish: m.dish }); }) };
  }
  function outfitBlock(d) {
    var D = window.DressStore.all(), fit = window.DressPlan.getDay(d).fit; if (!D.length) return null;
    var f = fit ? window.DressEngine.resolve(fit, D) : {}, n = window.DressEngine.SLOTS.filter(function (s) { return f[s]; });
    return { name: 'Outfit', href: 'tenues/index.html', link: 'Outfits', none: 'No outfit chosen for today.', rows: n.length ? [{ info: true, t: n.map(function (s) { return f[s].name || f[s].sub || ''; }).filter(Boolean).join(', '), pic: n.some(function (s) { return f[s].photo; }) ? window.DressBoard.html(f) : '', h: link('tenues/index.html', "Today's outfit", n.map(function (s) { return f[s].name || f[s].sub || ''; }).filter(Boolean).join(', '), false, '<span class="lf-fit">' + window.DressBoard.html(f) + '</span>') }] : [] };
  }
  function readBlock(d) {
    var on = !!(L.rec('day', d).evening || {}).Read, planned = L.itemsOn(d).map(function (i) { return i.goal; });
    var l = L.books().filter(function (b) { return b.status !== 'Completed' && (b.status === 'Currently Reading' || b.month === d.slice(0, 7)) && planned.indexOf('book:' + b.id) < 0; }).slice(0, 2);
    return { name: 'Reading', page: 'page-reading', link: 'Reading List', none: 'No book chosen for this month.', rows: l.length ? [Object.assign(row('Read "' + l.map(function (b) { return b.title; }).join('" or "') + '"', on, 'habit', { d: d, part: 'evening', name: 'Read' }, l.map(function (b) { return (b.progress || 0) + '% read'; }).join(' · ')), { book: l[0].title })] : [] };
  }
  // From the day they were chosen on: the days before are not judged on them.
  function habitBlock(d) { var s = L.get('life_setup', {}).dayHabits, l = s && d >= s ? habitRows(d, 'day') : []; return l.length ? { name: 'Habits', page: 'page-habits', link: 'Habits', rows: l } : null; }
  // Home: the painted view, one thing to do next, my numbers, then the whole day in cards, nothing hidden.
  var H = window.LifeHome, pickedDay = '', painted = '', quote = null;
  function card(name, head, l, body) {
    var ticks = l.filter(function (x) { return !x.info; }), n = ticks.filter(function (x) { return x.done; }).length;
    return '<section class="rc" data-tile="' + name + '"><h2>' + H.icon(name) + head + (ticks.length ? '<span>' + n + '/' + ticks.length + '</span>' : '') + '</h2><div class="rc-body">' + body + '</div></section>';
  }
  // deep = My Day, where Sport and Outfit bring their own widget (another day, weather).
  function recap(b, deep) {
    var head = b.page ? btn(b.name, 'page', { to: b.page }, 'rc-go') : '<a class="rc-go" href="' + b.href + '">' + b.name + '</a>';
    var body = deep && b.name === 'Sport' ? '<div id="myday-sport-wrap"></div>' : deep && b.name === 'Outfit' ? '<div id="myday-outfit-wrap"></div>' : html(b.rows) || '<p>' + b.none + '</p>';
    return card(b.name, head, b.rows, body);
  }
  function nextHtml(d, l, n) {
    var x = l.filter(function (r) { return !r.done && r.a && r.a !== 'eat' && !r.habit; })[0], late = new Date().getHours() >= 19;
    function card(i, k, t, sub, b) { return '<div class="hm-next">' + H.icon(i) + '<div><span class="hm-kick">' + k + '</span><div class="hm-big">' + esc(t) + '</div>' + (sub ? '<span class="lf-sub">' + esc(sub) + '</span>' : '') + '</div><div class="hm-btns">' + b + '</div></div>'; }
    var plan = btn('Plan my day', 'morning', null, 'hm-go'), h = new Date().getHours(), nd = nightDay(), go = btn('Start', 'evening', null, 'hm-go');
    if (h >= 21 || h < 5) {
      if (!L.rec('day', nd).night) return card('Night', 'Before I sleep', 'My evening review', 'Four short pages.', go);
      var k = goalRows(L.add(nd, 1)).length; return card('Night', 'Tonight', 'Good night', k ? plural(k, 'thing') + ' ready for the morning.' : 'The morning can wait.', '');
    }
    if (!L.rec('day', d).flow && !late) return card('Day', 'Start here', 'What matters today?', 'Choose your main goal and a few small ones.', plan);
    if (x) return card(late ? 'Night' : 'Day', 'Next', x.t, x.sub, btn('Start', 'focus', { t: x.t, dur: x.dur || '' }, 'hm-go') + btn('Done', x.a, x.o, 'hm-go alt'));
    return n ? card('Night', 'Today', 'Everything is done', 'Your plant is in full bloom. The rest of the day is yours.', btn('See my garden', 'page', { to: 'page-garden' }, 'hm-go')) : late ? card('Night', 'Tonight', 'Time to rest', 'My evening review is ready when I am.', go) : card('Day', 'Today', 'Your day is open', 'Add a goal whenever you like.', plan);
  }
  function scene(p, n, all) {
    var ph = H.phase(new Date().getHours()), page = $('page-dashboard');
    if (painted !== ph) { painted = ph; page.dataset.ph = ph; $('home-view').innerHTML = H.view(ph); }
    $('home-hello').textContent = { morning: 'Good morning', day: 'Good afternoon' }[ph] || 'Good evening';
    $('home-pig').innerHTML = H.pig(ph) + '<span class="hm-tag" data-jar>$' + bank() + '</span>';
    var e = L.earnedTotal(); $('home-money').innerHTML = H.jar(coins(e), ph) + '<span class="hm-tag">' + cash(e) + '</span>';
    $('home-plant').innerHTML = H.plant(p / 100, ph) + '<span class="hm-tag">' + n + '/' + all + '</span>';
    $('home-plant').setAttribute('aria-label', n + ' of ' + all + ' done today. The plant grows with each one.');
  }
  // Another quote each time the app is opened, never the same twice in a row.
  function newQuote() {
    var l = L.get('quotes', []).filter(function (q) { return q && q.text; }).concat(H.quotes), last = sessionStorage.getItem('lf_quote'), o = l.filter(function (q) { return q.text !== last; });
    quote = o[Math.floor(Math.random() * o.length)]; sessionStorage.setItem('lf_quote', quote.text);
  }
  function getQuote() { if (!quote) newQuote(); return quote; }
  function mins(n) { return n == null ? '—' : hours(n / 60); }
  function deepInputs(d) { return '<div class="lf-deep">' + bound('day', d, 'deep.h', { type: 'number', label: 'Hours of deep work', ph: '0' }) + '<span>h</span>' + bound('day', d, 'deep.m', { type: 'number', label: 'Minutes of deep work', ph: '0' }) + '<span>min</span></div>'; }
  function openDeep() {
    var t = today(), y = L.add(t, -1), l = [t, y];
    modal('Deep work', l.map(function (d, i) { var x = L.rec('day', d).deep || {}; return field(i ? 'Yesterday' : 'Today, so far', '<div class="lf-deep"><input class="input" type="number" inputmode="numeric" min="0" id="dh' + i + '" aria-label="Hours" placeholder="0" value="' + esc(x.h == null ? '' : x.h) + '"><span>h</span><input class="input" type="number" inputmode="numeric" min="0" max="59" id="dm' + i + '" aria-label="Minutes" placeholder="0" value="' + esc(x.m == null ? '' : x.m) + '"><span>min</span></div>'); }).join(''), function () {
      l.forEach(function (d, i) { ['h', 'm'].forEach(function (k) { var v = $('d' + k + i).value; L.write('day', d, 'deep.' + k, v === '' ? '' : Math.max(0, +v)); }); }); refresh();
    });
  }
  function numbers() {
    var m = today().slice(0, 7), k = L.monthMetrics(m), t = today(), y = L.add(t, -1), name = fmt(today(), { month: 'long' });
    function num(v, l, to) { return btn('<b>' + v + '</b><span>' + l + '</span>', 'page', { to: to }, 'hm-n'); }
    return btn('<b>' + mins(L.focus(t) == null && L.focus(y) != null ? L.focus(y) : L.focus(t)) + '</b><span>' + (L.focus(t) == null && L.focus(y) != null ? 'Focus yesterday' : 'Focus today') + '</span>', 'deep', null, 'hm-n') + btn('<b>' + mins(L.focusSum(L.monday(t), t)) + '</b><span>Focus this week</span>', 'deep', null, 'hm-n') + num(k.habits, 'Habits in ' + name, 'page-life-history') + num(k.sport, 'Sport in ' + name, 'page-life-history') + num(k.sleep == null ? '—' : hours(k.sleep), 'Average sleep', 'page-life-history') + num(cash(L.monthMoney(m).earned || 0), 'Earned in ' + name, 'page-money');
  }
  function dayBlocks(d) { return [schoolBlock, contentBlock, sportBlock, mealBlock, readBlock, habitBlock, outfitBlock].map(function (f) { try { return f(d); } catch (e) { console.error(e); return null; } }).filter(Boolean); }
  function tally(mine, bs) { return bs.reduce(function (a, b) { return a.concat(b.rows.filter(function (x) { return !x.info; })); }, mine.slice()); }
  // Not done in the last days: bring it to today, give it another day, or let it go.
  function before(d) {
    var late = L.lateTasks(d), more = Math.max(0, late.length - 6), l = L.openBefore(d).concat(late.slice(0, 6).map(function (t) { return { d: t.d, text: t.text, sub: t.sub, task: t.kind, item: t.id }; })); if (!l.length) return '';
    return '<div class="card card-sm md-folds">' + fold('before', 'From the last days', plural(l.length, 'thing'), l.map(function (x) {
      var o = { kind: x.task || (x.goal ? 'goal' : 'item'), d: x.d, id: x.goal || x.item, mon: x.mon };
      return '<div class="lf-back"><div><b>' + esc(x.text) + '</b><span class="lf-sub">' + esc((x.sub ? x.sub + ' · ' : '') + fmt(x.d, x.d < L.add(d, -7) ? { month: 'long', day: 'numeric' } : { weekday: 'long' })) + '</span></div>' + btn('Today', 'move-to', Object.assign({ to: d }, o), 'btn btn-outline btn-sm') + mv(o.kind, o.d, o.id, o.mon) + (x.task ? '' : btn(I.x, 'drop', o, 'lf-x')) + '</div>'; }).join('') + (more ? btn(more + ' more in To-Do List and Projects', 'page', { to: 'page-todo' }, 'lf-link') : ''), true) + '</div>';
  }
  function openMove(o) {
    var t = today(), l = []; for (var n = 0; n < 7; n++) l.push(L.add(t, n));
    show('Which day?', '<div class="chips-row">' + l.map(function (x, n) { return btn(n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmt(x, { weekday: 'long', day: 'numeric' }), 'move-to', { kind: o.kind, d: o.d, id: o.id, mon: o.mon, to: x }, 'chip lf-chip'); }).join('') + '</div>' +
      '<div class="lf-q">Another date</div><div class="lf-add"><input class="input" type="date" id="lf-to" aria-label="Another date" min="' + t + '">' + btn('Move', 'move-to', { kind: o.kind, d: o.d, id: o.id, mon: o.mon }, 'btn btn-primary btn-sm') + '</div>');
  }
  // From a goal of the month, the quarter or the year to a day.
  function planDay(id, back) {
    var g = L.goal(id); if (!g) return;
    modal('Choose a day', field('What will I do?', input('lp-text', g.name)) + field('Day', '<input class="input" type="date" id="lp-day" value="' + today() + '">'), function () {
      var x = $('lp-text').value.trim(), d = $('lp-day').value; if (!x || !d) return; L.addItem(L.monday(d), { cat: g.cat, goal: g.id, text: x, days: [d] }); refresh(); again(back);
    });
  }
  function renderDash() {
    var el = $('life-dash'), d = today(); if (!el || window.lifePage() !== 'page-dashboard') return;
    var mine = goalRows(d), blocks = dayBlocks(d), all = tally(mine, blocks), mon = L.monday(d);
    var n = all.filter(function (x) { return x.done; }).length;
    if (L.get('life_setup', {}).since) L.syncSport(); inBank = bank();
    scene(all.length ? Math.round(100 * n / all.length) : 0, n, all.length);
    $('home-next').innerHTML = nextHtml(d, all, n);
    $('home-marks').innerHTML = marksHtml(d, true) + rhythm(d);
    document.querySelectorAll('#page-dashboard [data-ico]').forEach(function (i) { i.outerHTML = H.icon(i.dataset.ico); });
    $('home-nums').innerHTML = numbers();
    var q = getQuote(); $('home-quote').innerHTML = '<p>“' + esc(q.text) + '”</p>' + (q.author ? '<span>' + esc(q.author) + '</span>' : '');
    el.innerHTML = card('Goals', '<b>My goals for today</b>', mine, html(mine) + adder('day' + d, { t: 'day', d: d }, mine.length ? 'Add a goal' : 'What do I want to accomplish?', 'New goal for the day') + anyDay(mon, L.items(mon).filter(function (i) { return !i.days.length; }), d) + before(d));
    var school = blocks.filter(function (b) { return b.name === 'School'; })[0] || { name: 'School', href: 'ecole/index.html', rows: [], none: 'Nothing planned for school today.' };
    $('home-school').innerHTML = recap(school);
    $('home-tiles').innerHTML = blocks.filter(function (b) { return b !== school; }).map(function (b) { return recap(b); }).join('');
    if (window.DressBoard) window.DressBoard.load($('home-tiles'));
  }

  // ---- Planning: one section, three levels
  var LEVELS = [['page-annual-planning', 'Year'], ['page-monthly-planning', 'Month'], ['page-weekly-planning', 'Week']];
  function planTabs(id) {
    var s = document.querySelector('#' + id + ' .page-scroll'), t = s.querySelector('.lf-plan'); if (t) return;
    t = document.createElement('div'); t.className = 'tabs lf-plan';
    t.innerHTML = LEVELS.map(function (l) { return '<button type="button" class="tab' + (l[0] === id ? ' active' : '') + '"' + (l[0] === id ? ' aria-current="page"' : '') + ' data-a="plan" data-to="' + l[0] + '">' + l[1] + '</button>'; }).join('');
    s.insertBefore(t, s.firstChild);
  }

  function renderHub() { var el = $('life-hub'); if (el) el.innerHTML = '<button type="button" class="card card-sm lf-open lf-row" style="flex-direction:row;" data-a="page" data-to="page-life-history"><span><span class="lf-strong">History</span><span class="lf-sub">Past days, weeks and months</span></span>' + I.go + '</button>'; }
  // Same shape as getPlanHubStatus in index.html; null = nothing started, the older figures stay.
  function status(key) {
    var kind = key === 'weekly' ? 'week' : key === 'monthly' ? 'month' : '', c; if (!kind) return null;
    c = S.count(kind, kind === 'week' ? L.iso(window.weeklyPlanDate()) : window.monthPlanKey()); return c[0] ? { progress: Math.round(100 * c[0] / c[1]), updated: c[0] + '/' + c[1] + ' pages' } : null;
  }
  function onPage(id) {
    if (LEVELS.some(function (l) { return l[0] === id; })) planTabs(id);
    ({ 'page-life-flow': function () { renderFlow(true); }, 'page-reading': renderReading, 'page-quarters': renderQuarters, 'page-jar': renderJar, 'page-garden': renderGarden, 'page-money': renderMoney, 'page-life-history': renderHistory, 'page-plan-hub': renderHub,
      'page-weekly-planning': renderWeek, 'page-monthly-planning': renderMonth, 'page-annual-planning': renderYear, 'page-myday': function () { renderToday(window.plannerDate()); }, 'page-quarterly-planning': function () { renderQuarter(window.currentQuarterKey()); } }[id] || function () {})();
  }
  function refresh() { inBank = bank(); if ($('morning-modal').classList.contains('open')) return window.renderMorningStep(); var id = window.lifePage(); if (id === 'page-life-flow') renderFlow(); else if (id === 'page-dashboard') renderDash(); else onPage(id); }

  function header(t, right) { return '<div class="page-header"><button class="back-btn" onclick="goBack()">' + I.back + 'Back</button><div class="page-title">' + t + '</div>' + (right || '<span style="width:50px;"></span>') + '</div>'; }
  (function pages() {
    var nav = $('bottom-nav'); if (!nav) return;
    function add(id, h) { var p = document.createElement('div'); p.className = 'page'; p.id = id; p.innerHTML = h; nav.parentNode.insertBefore(p, nav); }
    add('page-life-flow', '<div class="page-header"><button class="back-btn" data-a="leave">' + I.back + 'Save and leave</button><div style="text-align:right;"><div class="page-title" id="lf-title"></div><div class="page-subtitle" id="lf-period"></div></div></div><div class="page-scroll" id="lf-body"></div><div class="lf-foot"><div id="lf-hint" role="status"></div><div><button type="button" class="btn btn-outline" id="lf-prev" data-a="prev">Back</button><button type="button" class="btn btn-primary btn-full" id="lf-next" data-a="next"></button></div></div>');
    add('page-reading', header('Reading List', '<div class="lf-yr">' + btn(I.prev, 'ry', { v: -1 }, 'btn-icon') + '<b id="lf-ry"></b>' + btn(I.next, 'ry', { v: 1 }, 'btn-icon') + '</div>') + '<div class="page-scroll" id="lf-reading"></div>');
    add('page-quarters', header('Quarters', '<div class="lf-yr">' + btn(I.prev, 'qy', { v: -1 }, 'btn-icon') + '<b id="lf-qy"></b>' + btn(I.next, 'qy', { v: 1 }, 'btn-icon') + '</div>') + '<div class="page-scroll" id="lf-quarters"></div>');
    add('page-jar', header('Piggy bank') + '<div class="page-scroll" id="lf-jar"></div>');
    add('page-garden', header('My garden', '<div class="lf-yr">' + btn(I.prev, 'garden', { v: -1 }, 'btn-icon') + '<b id="lf-gm"></b>' + btn(I.next, 'garden', { v: 1 }, 'btn-icon') + '</div>') + '<div class="page-scroll" id="lf-garden"></div>');
    add('page-money', header('My money jar') + '<div class="page-scroll" id="lf-money"></div>');
    add('page-life-history', header('History') + '<div class="page-scroll"><div class="tabs" id="lf-tabs"></div><div id="lf-hist"></div></div>');
  })();

  // ---- Actions
  function commit(n) {
    var t = n.value.trim(); if (!t) return false; var c = JSON.parse(n.dataset.c); delete draft[n.dataset.draft];
    if (c.t === 'item') L.addItem(c.mon, c.goal ? { cat: c.cat, goal: c.goal, text: t } : { cat: c.cat, q: c.q, text: t });
    if (c.t === 'day') L.addDayGoal(c.d, t);
    if (c.t === 'date') { var on = $('lf-when').value; if (!on) return false; pickedDay = on; L.addDate(on, t); }
    if (c.t === 'proj') { var v = L.read(L.rec('week', c.id), c.p) || []; if (v.indexOf(t) < 0) L.write('week', c.id, c.p, v.concat(t)); }
    return true;
  }
  var ACT = {
    page: function (d) { window.showPage(d.to); }, deep: function () { openDeep(); }, earn: function (d) { openEarn(d.id); }, unearn: function (d) { if (!window.confirm('Remove this amount from My money jar?')) return; L.unearn(d.id); refresh(); },
    quarter: function (d) { window.openQuarter(+d.y, +d.q); }, qy: function (d) { qYear += +d.v; renderQuarters(); }, 'day-go': function (d) { window.closeModal(); window.myDayGo(d.v); },
    task: function (d) { if (d.kind === 'todo') window.toggleTodoTaskDone(d.id); else L.stepDone(d.id, !!d.on, today()); pay(); refresh(); },
    brave: function (d) { var b; L.edit('day', d.d, function (r) { b = r.brave; b.done = !b.done; }); L.reward('brave:' + d.d, b.done, b.text); pay(); refresh(); },
    bring: function (d) {
      var t = d.to || today(); (L.rec('day', d.d).goals || []).filter(function (g) { return !g.done; }).forEach(function (g) { L.moveGoal(d.d, g.id, t); });
      L.itemsOn(d.d).filter(function (i) { return !i.done[d.d]; }).forEach(function (i) { L.moveItem(L.monday(d.d), i.id, d.d, t); });
      L.lateTasks(t).filter(function (x) { return x.d === d.d; }).forEach(function (x) { L.moveTask(x.kind, x.id, t); }); refresh();
    },
    garden: function (d) { gMonth = L.addMonth(gMonth, +d.v); renderGarden(); }, treat: function () { openTreat(); }, 'treat-got': function (d) { L.saveTreat(d.id, { got: today() }); refresh(); }, 'treat-x': function (d) { if (window.confirm('Remove this treat?')) { L.saveTreat(d.id, null); refresh(); } },
    move: function (d) { openMove(d); }, 'plan-day': function (d) { planDay(d.id); }, 'date-x': function (d) { L.removeDate(d.m, d.id); refresh(); },
    'move-to': function (d) { var to = d.to || ($('lf-to') || {}).value; if (!to) return; if (d.kind === 'goal') L.moveGoal(d.d, d.id, to); else if (d.kind !== 'item') L.moveTask(d.kind, d.id, to); else L.moveItem(d.mon, d.id, d.d, to); window.closeModal(); refresh(); },
    drop: function (d) { if (d.kind === 'goal') L.removeDayGoal(d.d, d.id); else { var i = L.items(d.mon).filter(function (x) { return x.id === d.id; })[0]; if (i && i.days.length > 1) L.itemDay(d.mon, d.id, d.d); else L.removeItem(d.mon, d.id); } refresh(); },
    'school-habit': function (d) { window.SchoolStore.toggleRoutine(d.d, d.id); pay(); refresh(); },
    revise: function (d) { var s = L.get('school_state', {}), x = window.SoloPlan.tasks(window.SCHOOL_CURRICULA[1], s.solo).filter(function (y) { return y.id === d.id; })[0]; s.solo = window.SoloPlan.toggle(s.solo, d.id, today(), x ? window.SchoolEngine.rewardMins(x.mins) : 0); L.set('school_state', s); pay(); refresh(); }, morning: function () { window.startMorningFlow(); }, evening: function (d) { window.startEveningReview(d.v); },
    'pick-goal': function (d, n) {
      var l = SLOTS.map($).filter(Boolean), was = l.filter(function (i) { return i.value.trim() === d.v; })[0], to = l.filter(function (i) { return !i.value.trim(); })[0]; if (!was && !to) return;
      if (was) was.value = ''; else to.value = d.v; n.classList.toggle('selected', !was); n.setAttribute('aria-pressed', !was);
    }, idea: function () { window.openAddIdea(); }, wish: function () { window.openAddPurchase(); },  focus: function (d) { window.startFocusTimer(d.t, d.dur); }, add: function (d, n) { var i = n.parentNode.querySelector('[data-draft]'); commit(i); refresh(); var e = document.querySelector('[data-draft="' + CSS.escape(i.dataset.draft) + '"]'); if (e) e.focus(); },
    habit: function (d) { pay(L.habit(d.d, d.part, d.name, !(L.rec('day', d.d)[d.part] || {})[d.name])); refresh(); },
    'day-goal': function (d) { var g = L.rec('day', d.d).goals.filter(function (x) { return x.id === d.id; })[0]; pay(L.dayGoal(d.d, d.id, !g.done)); if (g.kind === 'todo') { var td = L.get('todo_tasks', []); td.forEach(function (t) { if (key(t.title) === key(g.text)) { t.done = !g.done; t.updatedAt = new Date().toISOString(); } }); L.set('todo_tasks', td); } refresh(); }, 'day-goal-x': function (d) { L.removeDayGoal(d.d, d.id); refresh(); },
    event: function (d) { window.toggleEventEditorDone(+d.i); }, night: function () { window.openMorningAt('sleep-log'); },
    sign: function (d) { var r = L.rec('day', d.d); if (!r.signature) { var i = document.querySelector('[data-p="signature"]'); if (i) i.focus(); return; } L.write('day', d.d, 'signedAt', r.signedAt ? '' : new Date().toISOString()); refresh(); },
    dream: function (d, n) { document.querySelectorAll('#mf-dream .chip').forEach(function (c) { var on = c === n; c.classList.toggle('selected', on); c.setAttribute('aria-pressed', on); }); $('mf-dream-text').style.display = d.v === DREAMS[3] ? 'none' : ''; },
    'item-done': function (d) { var i = L.items(d.mon).filter(function (x) { return x.id === d.id; })[0]; pay(L.itemDone(d.mon, d.id, d.d, !i.done[d.d])); refresh(); }, 'item-x': function (d) { L.removeItem(d.mon, d.id); refresh(); }, 'item-day': function (d) { L.itemDay(d.mon, d.id, d.v); refresh(); },
    'read-week': function (d) { L.addItem(d.mon, { cat: 'reading', goal: d.id, text: L.goal(d.id).name }); refresh(); }, 'open-add': function (d) { openAdd = openAdd === d.v ? '' : d.v; refresh(); var e = document.querySelector('.lf-wk [data-draft]'); if (e) e.focus(); },
    set: function (d) { L.write(d.kind, d.id, d.p, d.n ? +d.v || '' : L.read(L.rec(d.kind, d.id), d.p) === d.v ? '' : d.v); refresh(); },
    'pick-dish': function (d) { pickDish(d.k); },
    dish: function (d) {
      var M = window.Meal; if (d.id && !L.portionsFree(d.id, flow.id, today()) && M.semaine(flow.id).plats.indexOf(d.id) < 0) M.choisir(flow.id, d.id);
      M.manger(mealDay, d.k, '', false); L.setMeal(mealDay, d.k, d.id, d.other ? $('lf-other').value.trim() : ''); window.closeModal(); refresh();
    },
    eat: function (d) { var m = L.mealsOf(d.d).filter(function (x) { return x.k === d.k; })[0]; window.Meal.manger(d.d, d.k, m.dish, !m.eaten); pay(L.syncSport()); refresh(); },
    school: function (d) { var Q = window.SchoolStore; Q.setActivity(d.id, window.SchoolEngine.statusOf(Q.getState(), d.id) === 'done' ? 'todo' : 'done'); pay(); refresh(); },
    'school-extra': function (d) { window.SchoolStore.updateState(function (s) { (s.extras || []).forEach(function (x) { if (x.id === d.id) x.done = !x.done; }); }); pay(); refresh(); },
    sport: function (d) { window.Sport.finir(d.id, !window.Sport.occ(d.id).fini); window.syncDoneEverywhere(); },
    content: function (d) {
      var k = contentKey(d.ws, 'ideas'), l = L.get(k, []), i = l.filter(function (x) { return x.id === d.id; })[0]; if (!i) return;
      i.status = i.status === 'done' ? 'planned' : 'done'; i.updatedAt = new Date().toISOString(); L.set(k, l); pay(L.reward('content:' + i.id, i.status === 'done', i.title)); refresh();
    }, toggle: function (d) { var v = L.read(L.rec(d.kind, d.id), d.p) || []; v = v.indexOf(d.v) >= 0 ? v.filter(function (x) { return x !== d.v; }) : v.concat(d.v); L.write(d.kind, d.id, d.p, v.length ? v : ''); refresh(); },
    'meal-day': function (d) { mealDay = d.v; refresh(); }, shop: function (d) { L.edit('week', flow.id, function (w) { w.shopping[d.n].done = !w.shopping[d.n].done; }); refresh(); }, 'shop-x': function (d) { L.edit('week', flow.id, function (w) { w.shopping.splice(d.n, 1); }); refresh(); },
    'same-sleep': function () { var t = L.read(L.rec('week', flow.id), 'plan.sleep.times.' + flow.id); if (!t) return; L.days(flow.id).forEach(function (d) { L.write('week', flow.id, 'plan.sleep.times.' + d, Object.assign({}, t)); }); refresh(); },
    goal: function (d) { openGoal(d.id, null, d.back); }, vision: function (d) { openVision(d.v); }, plan: function (d) { window.planTab(d.to); }, 'goal-new': function (d) { var m = d.m; openGoal(null, { months: m ? [m] : [], year: +(d.y || m.slice(0, 4)), yearly: !!d.y }, d.back); }, 'goal-status': function (d) { L.saveGoal(d.id, { status: d.v }); refresh(); },
    'goal-x': function (d) { if (!confirm('Delete it for good? Its weekly actions stay.')) return; L.removeGoal(d.id); window.closeModal(); refresh(); }, pick: function (d, n) { n.setAttribute('aria-pressed', n.classList.toggle('selected')); },
    'in-month': function (d) { L.inMonth(d.id, d.m, true); refresh(); }, close: function (d) { L.closeGoal(d.id, d.m, !!d.v); refresh(); }, reopen: function (d) { L.reopenGoal(d.id, d.m); refresh(); },
    'book-new': function () { openBook(); }, 'book-status': function (d) { L.saveBook(d.id, { status: d.v }); refresh(); }, 'book-month': function (d) { L.saveBook(d.id, { month: d.v }); refresh(); }, ry: function (d) { year += +d.v; renderReading(); },
    flow: function (d) { window.closeModal(); openFlow(d.kind, d.id, d.step); }, step: function (d) { flow.step = d.v; draft = {}; renderFlow(true); }, next: validate, prev: function () { var l = S.all(flow.kind, flow.id); flow.step = l[Math.max(0, l.map(function (s) { return s.id; }).indexOf(flow.step) - 1)].id; draft = {}; renderFlow(true); },
    leave: function () { document.querySelectorAll('#lf-body [data-draft]').forEach(commit); leave(); }, 'week-go': function (d) { window.closeModal(); window.weeklyPlanGo(L.date(d.v)); }, 'month-go': function (d) { window.closeModal(); window.monthlyPlanGo(+d.v.slice(0, 4), +d.v.slice(5)); },
    tab: function (d) { tab = d.v; renderHistory(); }, 'day-detail': function (d) { dayDetail(d.v); }, 'week-detail': function (d) { weekDetail(d.v); }, 'month-detail': function (d) { monthDetail(d.v); }
  };
  document.addEventListener('click', function (e) { var n = e.target.closest('[data-a]'); if (!n || !ACT[n.dataset.a]) return; ACT[n.dataset.a](n.dataset, n); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.dataset && e.target.dataset.draft) { e.preventDefault(); if (e.target.value.trim()) ACT.add(null, e.target); }
    else if ((e.key === ' ' || e.key === 'Enter') && e.target.getAttribute && e.target.getAttribute('role') === 'checkbox' && e.target.tagName !== 'BUTTON' && e.target.dataset.a) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('input', function (e) {
    var d = e.target.dataset; if (!d) return;
    if (d.draft) draft[d.draft] = e.target.value;
    else if (d.p) L.write(d.kind, d.id, d.p, e.target.type === 'number' ? (e.target.value === '' ? '' : +e.target.value) : e.target.value);
    else return;
    if (d.kind === 'year') renderYear();
    if (/^deep/.test(d.p || '')) { var f = e.target.closest('[data-fold=deep]'); if (f) f.querySelector('.lf-right').textContent = mins(L.focus(d.id)); }
    if (flow && window.lifePage() === 'page-life-flow') nextLabel(step());
  });
  document.addEventListener('change', function (e) { var m = e.target.dataset && e.target.dataset.m; if (m && e.target.value) { L.saveBook(e.target.value, { month: m }); refresh(); } });
  document.addEventListener('click', function (e) { var s = e.target.closest('summary'), k = s && s.parentNode.dataset.fold; if (k) open[k] = !s.parentNode.open; });

  window.renderLifeToday = renderToday;
  window.LifeUI = { startNight: startNight, nightStep: nightStep, nightSave: nightSave, nightDone: nightDone, nightSky: nightSky, decided: decided, quote: getQuote, newQuote: newQuote, onPage: onPage, dash: renderDash, status: status, reward: function (id, on, label, first) { if (first) first(); pay(L.reward(id, on, label)); }, sleepTop: sleepTop, sleepRead: sleepRead, eveningStep: eveningStep, recapStep: recapStep, morningPlant: morningPlant, agenda: agenda, agendaData: agendaData, marks: marks, refresh: refresh, monthGoals: function (m) { return L.goalsOfMonth(m).map(function (g) { return g.name; }); }, morningStep: morningStepHtml, weekCard: weekCard, sport: function () { pay(L.syncSport()); }, why: why, saveMorning: saveMorning, goalsYear: renderYear,
    // Not before this device holds the cloud's data: otherwise the first run would work on an empty copy.
    start: function () { if ($('sync-gate') && sessionStorage.getItem('__co_sync_hydrated__') !== '1') return; L.setup(today()); L.syncSport(); inBank = bank(); } };
})();
