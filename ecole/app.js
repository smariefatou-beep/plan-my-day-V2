// École OS — interface. Lit le curriculum, la progression et le planning via SchoolStore /
// SchoolEngine, dessine avec SchoolArt ; ne contient aucune règle de planification.
(function () {
  'use strict';
  var S = window.SchoolStore, E = window.SchoolEngine, C = window.SCHOOL_CURRICULUM, ART = window.SchoolArt;
  var ui = { view: 'today', subject: null, week: null, weekPage: 0 };
  var S2 = C.semester === 2, VIEW_KEY = S2 ? 'school2_ui_view' : 'school_ui_view';
  var plan, today, state, settings;

  var TYPE = {
    understand: 'Understand', video: 'Video', write: 'Write up the lecture', read: 'Read the lecture', chat: 'ChatGPT discussion', film: 'Video for my parents', aiquiz: 'AI quiz',
    notebooklm: 'NotebookLM', fiches: 'Flashcards', inclass: 'In class', test: 'Online test', practice: 'Exercises',
    reading: 'Textbook', reallife: 'Real life', section: 'Sub-chapter', prep: 'Seminar prep', project: 'Group project', revision: 'Revision', mine: 'Added by me'
  };
  var KIND = { deadline: 'Deadline', current: 'This week', catchup: 'Catch-up', seminar: 'In class', optional: 'Optional', mine: 'Added by me' };
  var MASTERY = C.semester === 2 ? ['Spore', 'Sprout', 'Cap', 'Glowing'] : ['Seed', 'Sprout', 'Bud', 'In bloom'];
  var MASTERY_HINT = ['not seen yet', 'discovered', 'understood', 'mastered'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
  var BUILDING = { MA11: 'cottage', EC11: 'stall', IR11: 'manor', MG11: 'shop', SK11: 'gazebo', LE11: 'nook', ZH: 'teahouse', IT: 'piazza',
    ST11: 'cottage', LW11: 'manor', AC11: 'shop', PS11: 'gazebo', SE11: 'nook', CO11: 'stall' };
  // Une plante par routine (jamais deux fois la même le même jour).
  var PLANT_OF = {
    'math-practice': 'sunflower', 'math-practice-thu': 'sunflower', 'zh-practice': 'peony', 'ir-book': 'lavender',
    'zh-homework': 'daisy', 'micro-review': 'hydrangea', 'zh-prep-tue': 'muguet',
    'check-new': 'cactus', 'mylab-check': 'bell', 'biz-monday': 'poppy',
    'zh-prep-sun': 'muguet', 'week-review': 'daisy',
    's2-maths': 'lune', 's2-mandarin': 'lanterne', 's2-quiz': 'clochette'
  };
  function plantOf(r, i) { var k = Object.keys(ART.PLANTS); return ART.PLANTS[r.plant] ? r.plant : PLANT_OF[r.id] || k[i % k.length]; }

  function daysText(l) { return l.length === 7 ? 'every day' : WEEK_ORDER.filter(function (d) { return l.indexOf(d) !== -1; }).map(function (d) { return DAYS[d].slice(0, 3); }).join(', '); }

  // ---------------------------------------------------------------- utilitaires
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function subj(id) { return E.subjectById(C, id) || { id: id, short: 'Personal', color: '#B6D39A', soft: '#E5F0D8', ink: '#5B7C42' }; }
  function vars(s) { return '--c:' + s.color + ';--cs:' + s.soft + ';--ci:' + s.ink + ';'; }
  function hm(mins) { mins = Math.round(mins || 0); if (mins < 60) return mins + ' min'; var h = Math.floor(mins / 60), m = mins % 60; return h + 'h' + (m ? ' ' + (m < 10 ? '0' : '') + m : ''); }
  function gain(a) { return E.reward(a) ? '+' + money(E.reward(a)) : 'no pay'; }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  var MONTHS_S = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function shortDate(s) { var d = E.parseDay(s); return d.getDate() + ' ' + MONTHS_S[d.getMonth()]; }
  function longDate(s) { var d = E.parseDay(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS_L[d.getMonth()]; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function act(id) { return plan.acts[id]; }
  function stOf(id) { return (state.acts || {})[id] || { s: 'todo' }; }
  function load() { today = S.today(); plan = S.recompute(); state = S.getState(); settings = S.getSettings();
    // Semestre 2 : on part de zéro, donc pas de bilan initial à remplir (jamais enregistré).
    if (C.noBilan) { state.assessed = {}; C.subjects.forEach(function (s) { state.assessed[s.id] = true; }); } }
  function typeOf(a) { return a.typeLabel || TYPE[a.type] || a.type; }
  function isCourseWeek(n) { return n > 0 && !!C.calendar.weeks[n]; }
  function toast(msg, undo) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = esc(msg) + (undo ? ' &nbsp;<button style="color:#F6C3D2;font-weight:700;">Undo</button>' : '');
    document.body.appendChild(t);
    if (undo) t.querySelector('button').onclick = function () { undo(); t.remove(); };
    setTimeout(function () { t.remove(); }, undo ? 6000 : 2600);
  }
  function petals(el) {
    var r = el.getBoundingClientRect(), cols = ['#F2B6C8', '#C4ADE0', '#F5D27E', '#9CC896', '#A9D2EA'];
    for (var i = 0; i < 8; i++) {
      var b = document.createElement('span'); b.className = 'petal';
      b.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 1c3 2 3 7 0 10-3-3-3-8 0-10z" fill="' + cols[i % 5] + '" stroke="#8A6A5C" stroke-width=".8"/></svg>';
      b.style.left = (r.left + r.width / 2 - 6) + 'px'; b.style.top = (r.top + r.height / 2 - 6) + 'px';
      var ang = (Math.PI * 2 * i) / 8;
      b.style.setProperty('--dx', Math.round(Math.cos(ang) * 44) + 'px'); b.style.setProperty('--dy', Math.round(Math.sin(ang) * 44) + 'px');
      document.body.appendChild(b);
      setTimeout(function (x) { return function () { x.remove(); }; }(b), 1000);
    }
  }
  var XMARK = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="#6D4D57" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------------------------------------------------------------- briques
  function stoneBtn(a, cls) {
    var st = stOf(a.id), c = 'stone' + (cls ? ' ' + cls : ''), style = '';
    if (st.s === 'done') c += ' on';
    else if (st.s === 'doing') { c += ' half'; style = '--p:' + (st.p || 0) + '%;'; }
    else if (st.s === 'blocked' || (a.blocked && st.s === 'todo')) c += ' blocked';
    return '<button class="' + c + '" style="' + style + '" data-a="toggle" data-id="' + esc(a.id) + '" aria-label="Tick “' + esc(a.title) + '”">' + CHECK + '</button>';
  }
  function pills(a, it, opts) {
    opts = opts || {};
    var s = subj(a.subject), st = stOf(a.id), out = [];
    out.push('<span class="pill">' + typeOf(a) + '</span>');
    if (a.start) out.push('<span class="pill">' + (it ? '' : shortDate(a.date) + ' · ') + a.start + ' – ' + a.end + '</span>');
    if (a.mins) out.push('<span class="pill">' + hm(st.s === 'done' ? a.mins : E.remainingMins(a, state)) + (st.s === 'doing' ? ' left' : '') + '</span>');
    if (it) out.push('<span class="pill k-' + it.kind + '">' + (it.pinned ? 'Chosen by you' : KIND[it.kind]) + '</span>');
    if (a.due && st.s !== 'done') out.push('<span class="pill k-deadline">' + (a.due < today ? 'past deadline' : 'before ' + E.niceDay(a.due, today)) + '</span>');
    if (st.s === 'doing') out.push('<span class="pill">in progress · ' + (st.p || 0) + '%</span>');
    if (st.s === 'blocked' || (a.blocked && st.s === 'todo')) out.push('<span class="pill">' + esc(a.blocked || 'not available yet') + '</span>');
    else if (a.release && a.release > today && st.s !== 'done') out.push('<span class="pill">available around ' + shortDate(a.release) + '</span>');
    if (a.custom) out.push('<span class="pill">added by you</span>');
    if (a.removed) out.push('<span class="pill k-removed">removed from your plan</span><button class="pill restore" data-a="restore" data-id="' + esc(a.id) + '">Put back</button>');
    return out.join('');
  }
  function taskRow(a, it, opts) {
    opts = opts || {};
    var s = subj(a.subject), st = stOf(a.id);
    return '<div class="task' + (st.s === 'done' ? ' done' : '') + (a.removed ? ' removed' : '') + '" id="t-' + esc(a.id) + '" style="' + vars(s) + '">' +
      (opts.stepN ? '<span class="step-n">' + opts.stepN + '</span>' : '') +
      stoneBtn(a, opts.trail ? '' : 'inline') +
      '<div class="t-ico">' + ART.icon(a.type === 'test' ? 'test' : a.type, s.color, 22) + '</div>' +
      '<div class="t-main">' + (opts.noSubject ? '' : '<span class="t-subj">' + esc(s.short) + (a.unitLabel ? ' · ' + a.unitLabel : isCourseWeek(a.week) ? ' · W' + a.week : '') + '</span>') +
      '<div class="t-title">' + esc(a.title) + '</div>' +
      '<div class="t-meta">' + pills(a, it, opts) + '<span class="pill money mob">' + gain(a) + '</span></div>' +
      (it && it.reason ? '<details class="why"><summary>Why ' + (opts.dayLabel || 'today') + '?</summary><p>' + esc(it.reason) + '</p></details>' : '') +
      (a.questions ? '<details class="why"><summary>The 3 seminar questions</summary><p>' + a.questions.map(function (q, i) { return (i + 1) + '. ' + esc(q); }).join('<br>') + '</p></details>' : '') +
      '</div><span class="reward">' + gain(a) + '</span><button class="more" data-a="open" data-id="' + esc(a.id) + '" aria-label="Details">⋯</button></div>';
  }
  function extraRow(x, opts) {
    opts = opts || {};
    var s = subj(x.subject || '');
    return '<div class="task' + (x.done ? ' done' : '') + '" style="' + vars(s) + '">' +
      '<button class="stone' + (opts.trail ? '' : ' inline') + (x.done ? ' on' : '') + '" data-a="extra-toggle" data-id="' + esc(x.id) + '" aria-label="Tick">' + CHECK + '</button>' +
      '<div class="t-ico">' + ART.icon('mine', s.color, 22) + '</div>' +
      '<div class="t-main">' + (x.subject ? '<span class="t-subj">' + esc(s.short) + '</span>' : '') + '<div class="t-title">' + esc(x.title) + '</div><div class="t-meta">' +
      '<span class="pill">' + hm(x.mins) + '</span><span class="pill k-mine">Added by me</span></div></div>' +
      '<span class="reward">+' + money(E.rewardMins(x.mins)) + '</span><button class="more" data-a="extra-del" data-id="' + esc(x.id) + '" aria-label="Remove">×</button></div>';
  }

  // ---------------------------------------------------------------- Aujourd'hui
  function doneTodayIds() {
    var h = S.getHistory(), m = {};
    h.forEach(function (e) { if (e.t && E.dayStr(new Date(e.t)) === today) { if (e.ev === 'done') m[e.id] = 1; else delete m[e.id]; } });
    return Object.keys(m).filter(function (id) { return stOf(id).s === 'done' && act(id); });
  }
  function assessedCount() {
    var subs = C.subjects.filter(function (s) { return !s.noSyllabus; });
    return { done: subs.filter(function (s) { return (state.assessed || {})[s.id]; }).length, total: subs.length };
  }
  function walletChip() {
    var w = E.wallet(C, state, settings);
    return '<button class="wallet-chip" data-a="go" data-view="progress">' + ART.icon('coin', null, 34) + '<span><b>' + money(w.total) + '</b><small>' + esc(w.levelName) + (w.next ? ' · ' + money(w.next.at - w.total) + ' to go' : '') + '</small></span></button>';
  }

  function viewToday() {
    var day = plan.days[0];
    var items = day.items.filter(function (it) { return act(it.id); });
    var extras = day.extras || [];
    var doneIds = doneTodayIds();
    var left = items.reduce(function (s, it) { return s + (it.inClass ? 0 : it.mins); }, 0) + extras.reduce(function (s, x) { return s + (x.done ? 0 : x.mins); }, 0);
    var rlog = (state.routineLog || {})[today] || {};
    var h = (S2 ? '<div class="glade">' + ART.glade() + '</div>' : '') + '<section class="hello"><div><div class="date">' + longDate(today) + '</div>' +
      '<div class="sub">' + (day.inBreak ? 'No classes this week · ' : (day.academicWeek ? 'Week ' + day.academicWeek + ' · ' : '')) +
      (items.length + extras.length ? (items.length + extras.length) + ' step' + (items.length + extras.length > 1 ? 's' : '') + ' on your path · ' + hm(left) + ' + ' + hm(day.routineMins) + ' of habits' : 'Nothing else to do for school today') + '</div>' +
      '<div class="today-actions">' + (items.length ? '<button class="btn" data-a="helper">' + ART.icon('pin', S2 ? '#F7A97B' : '#FBE0E8', 18) + ' Where do I start?</button>' : '') +
      '<button class="btn soft" data-a="day-add" data-date="' + today + '">' + ART.icon('plus', null, 16) + ' Add a task</button></div></div>' + walletChip() + '</section>';

    var as = assessedCount();
    if (as.done < as.total) {
      h += '<div class="banner">' + ART.icon('map', '#FBF5EA', 34) + '<div class="b-txt"><b>First check-in: ' + as.done + ' of ' + as.total + ' subjects done' + '</b>' +
        'Everything starts empty. Open each subject on the map and tick, week by week, what you have already done.</div>' +
        '<button class="btn" data-a="go" data-view="subjects">Open the map</button></div>';
    }

    h += understandBlock();
    h += '<div class="grid-2"><div>';
    h += '<div class="section-h"><h3>Today’s path</h3><span class="aside">in the suggested order</span></div>';
    if (items.length || extras.length) {
      h += '<div class="trail snake">' + items.map(function (it) { return taskRow(act(it.id), it, { trail: true }); }).join('') +
        extras.map(function (x) { return extraRow(x, { trail: true }); }).join('') + '</div>';
    } else if (S2 && !doneIds.length) h += '<div class="card empty">' + ART.plant(1, '#CB96BA') + '<br>' + (today < C.calendar.weeks[1] ? 'Your path is empty for now. Classes start on ' + longDate(C.calendar.weeks[1]) + '.' : 'Nothing on your path today.') + '</div>';
    else h += '<div class="card empty">' + ART.plant(3, '#F2B6C8') + '<br>Everything planned is done. Rest, or go and water your garden.</div>';

    day.seminars.forEach(function (sm) {
      var s = subj(sm.subject);
      h += '<div class="soft-note" style="margin-top:10px;"><b>' + (sm.kind === 'seminar' ? 'Seminar' : sm.kind === 'workshop' ? 'Workshop' : 'Follow-up session') + ' · ' + esc(s.short) + (sm.start ? ' · ' + esc(sm.start) : '') + '</b>: ' +
        (sm.activity && act(sm.activity) ? 'week ' + sm.week + ' exercises' + '.' : '') + (sm.note ? ' ' + esc(sm.note) : '') + '</div>';
    });
    if (plan.conflicts.length) {
      h += '<div class="gentle" style="margin-top:14px;"><h4>A little traffic jam</h4><ul>' + plan.conflicts.map(function (c) { return '<li><span>' + esc(c.msg) + '</span></li>'; }).join('') + '</ul></div>';
    }
    h += '</div><div>';

    var rTodo = day.routines.filter(function (r) { return r.kind !== 'class'; });
    var rDone = rTodo.filter(function (r) { return rlog[r.id]; }).length;
    h += '<div class="section-h"><h3>My little garden</h3><span class="aside">' + rDone + '/' + rTodo.length + (S2 ? ' glowing' : ' in bloom') + '</span><button class="btn soft small" data-a="garden-edit" style="margin-left:auto;">' + (ui.gardenEdit ? 'Done' : 'Edit') + '</button></div>' +
      '<p class="garden-hint">' + (ui.gardenEdit ? 'Tap a plant to change it, or the cross to remove it. All your habits are here, whatever the day.' : 'Your habits for today, one plant each. Tap it when it’s done and it ' + (S2 ? 'lights up.' : 'blooms.')) + '</p><div class="garden">';
    if (ui.gardenEdit) E.routineList(C, settings).filter(function (r) { return r.kind !== 'class' && !(settings.routinesOff || {})[r.id]; }).forEach(function (r, i) {
      h += '<div class="sprout editing"><button class="g-open" data-a="habit" data-r="' + r.id + '" aria-label="Change ' + esc(r.title) + '">' + ART.gardenPlant(plantOf(r, i), true) + '<span class="g-name">' + esc(r.title) + '</span><span class="min">' + r.mins + ' min · ' + daysText(r.days) + '</span></button>' +
        '<button class="g-del" data-a="habit-del" data-r="' + r.id + '" aria-label="Remove ' + esc(r.title) + '">' + XMARK + '</button></div>';
    });
    else rTodo.forEach(function (r, i) {
      var done = !!rlog[r.id], kind = plantOf(r, i);
      h += '<button class="sprout' + (done ? ' done' : '') + '" data-a="routine" data-r="' + r.id + '" aria-pressed="' + done + '" aria-label="' + esc(r.title) + (done ? ': done' : ': to do') + '">' +
        '<span class="g-check">' + CHECK + '</span>' + ART.gardenPlant(kind, done) +
        '<span class="g-name">' + esc(r.title) + (r.optional ? ' (if needed)' : '') + '</span><span class="min">' + r.mins + ' min · ' + ART.PLANTS[kind].name + '</span></button>';
    });
    h += '<button class="sprout add" data-a="habit"><b>+</b><span class="g-name">Add a habit</span></button></div>';
    var classes = day.routines.filter(function (r) { return r.kind === 'class'; });
    if (classes.length) h += '<p class="garden-note">' + classes.map(function (r) { return esc(r.title); }).join(' · ') + '</p>';
    var mathR = day.routines.filter(function (r) { return r.adaptive; })[0];
    if (mathR) {
      var nx = E.nextInSequence(C, state, settings, mathR.adaptive, today, ['practice', 'reading', 'section', 'fiches']);
      if (nx) h += '<p class="garden-note">For your maths practice, the logical next step: <b>' + esc(nx.title) + '</b> (W' + nx.week + '). <a href="#" class="btn-link" data-a="routine-link" data-r="' + mathR.id + '" data-id="' + esc(nx.id) + '">Done, count it too</a></p>';
    }
    if (!S2) h += '<p class="garden-note">Today’s International Relations book moves your pre-class readings forward (Allison, Ambrose & Brinkley).</p>';

    if (doneIds.length) {
      h += '<div class="section-h"><h3>Already done today</h3><span class="aside">' + doneIds.length + '</span></div>';
      h += doneIds.map(function (id) { return taskRow(act(id)); }).join('');
    }
    var missed = plan.missed.filter(function (id) { return !(state.dismissed || {})[id]; });
    if (missed.length) {
      h += '<div class="gentle" style="margin-top:16px;"><h4>Deadlines already passed</h4><p>These tests had a real deadline. If you did them, tick them. If not, let them go, it’s fine.</p><ul>' +
        missed.slice(0, 5).map(function (id) {
          var a = act(id), s = subj(a.subject);
          return '<li><span>' + esc(s.short) + ' W' + a.week + ' · ' + esc(a.title) + '</span><span style="display:flex;gap:6px;flex-shrink:0;">' +
            '<button class="btn soft small" data-a="set" data-s="done" data-id="' + esc(id) + '">Done</button><button class="btn soft small" data-a="dismiss" data-id="' + esc(id) + '">Let go</button></span></li>';
        }).join('') + '</ul>' + (missed.length > 5 ? '<p style="margin-top:8px;">… and ' + (missed.length - 5) + ' more, in the Piggy bank.</p>' : '') + '</div>';
    }
    h += '</div></div>';
    return h;
  }

  // Rappel doux : les matières dont « J'ai tout compris » n'est pas encore coché en fin de semaine.
  function understandBlock() {
    var l = E.understandReminders(C, state, settings, today);
    if (!l.length) return '';
    return '<div class="gentle" style="margin-top:14px;"><h4>Is everything clear?</h4><p>Tick what is clear. For the rest, go back to your notes or ask your question before moving on.</p><ul>' +
      l.slice(0, 3).map(function (a) {
        return '<li><span><b>' + esc(subj(a.subject).short) + '</b> · week ' + a.week + '</span><button class="btn soft small" data-a="set" data-s="done" data-id="' + esc(a.id) + '">It’s clear</button></li>';
      }).join('') + '</ul>' + (l.length > 3 ? '<p style="margin-top:8px;">The next ones will show up as you go (' + (l.length - 3) + ').</p>' : '') + '</div>';
  }

  // ---------------------------------------------------------------- Semaine
  function viewWeek() {
    var page = ui.weekPage, days = plan.days.slice(page * 7, page * 7 + 7);
    var total = days.reduce(function (s, d) { return s + d.load + d.routineMins; }, 0);
    var h = '<h2 class="title">My week</h2><div class="subtitle">Tap a task to move it to another day, the small cross to remove it, or “Add” to put anything you like on a day.</div>';
    h += '<div class="week-nav"><button class="btn soft small" data-a="wpage" data-d="-1" ' + (page === 0 ? 'disabled style="opacity:.4"' : '') + '>← 7 days</button>' +
      '<b>' + shortDate(days[0].date) + ' → ' + shortDate(days[days.length - 1].date) + ' · ' + hm(total) + '</b>' +
      '<button class="btn soft small" data-a="wpage" data-d="1" ' + (page === 1 ? 'disabled style="opacity:.4"' : '') + '>7 days →</button></div>';
    h += '<div class="week-days">';
    days.forEach(function (d) {
      var pct = d.studyCap ? Math.min(100, Math.round(100 * d.load / d.studyCap)) : 0;
      h += '<div class="wday' + (d.date === today ? ' today' : '') + '"><div class="wday-h"><b>' + DAYS[d.weekday] + '</b><span>' + shortDate(d.date) + '</span></div>' +
        (d.inBreak ? '<span class="tag">no classes</span>' : (d.academicWeek ? '<span class="tag blue">week ' + d.academicWeek + '</span>' : '')) +
        '<div class="load' + (d.over ? ' over' : '') + '"><i style="width:' + pct + '%"></i></div><div class="load-txt">' + hm(d.load) + ' of ' + hm(d.studyCap) + '</div>';
      if (!d.items.length && !(d.extras || []).length) h += '<div style="font-size:12.5px;color:var(--ink-3);padding:4px 0;">Light day</div>';
      d.items.forEach(function (it) {
        var a = act(it.id); if (!a) return;
        var s = subj(a.subject);
        var tag = it.pinned ? '<span class="wk pin">chosen</span>' : it.kind === 'catchup' ? '<span class="wk catch">catch-up</span>' : it.kind === 'deadline' ? '<span class="wk dead">deadline</span>' : it.kind === 'seminar' ? '<span class="wk sem">in class</span>' : '';
        h += '<div class="wtask' + (stOf(a.id).s === 'done' ? ' done' : '') + '" style="' + vars(s) + '" data-a="open" data-id="' + esc(a.id) + '" role="button"><span class="w-body"><span class="t-subj">' + esc(s.short) + '</span><span class="w-title">' + esc(a.title.length > 70 ? a.title.slice(0, 68) + '…' : a.title) + '</span><span class="w-meta">' + (it.mins ? hm(it.mins) + ' ' : '') + tag + '</span></span>' +
          (it.inClass ? '' : '<button class="w-del" data-a="remove" data-id="' + esc(a.id) + '" aria-label="Remove this task" title="Remove">' + XMARK + '</button>') + '</div>';
      });
      (d.extras || []).forEach(function (x) {
        var s = subj(x.subject || '');
        h += '<div class="wtask' + (x.done ? ' done' : '') + '" style="' + vars(s) + '" data-a="extra-toggle" data-id="' + esc(x.id) + '" role="button"><span class="w-body">' + (x.subject ? '<span class="t-subj">' + esc(s.short) + '</span>' : '') + '<span class="w-title">' + esc(x.title) + '</span><span class="w-meta">' + hm(x.mins) + ' <span class="wk mine">mine</span></span></span>' +
          '<button class="w-del" data-a="extra-del" data-id="' + esc(x.id) + '" aria-label="Remove this task" title="Remove">' + XMARK + '</button></div>';
      });
      d.seminars.forEach(function (sm) { h += '<div class="wtask cls" style="' + vars(subj(sm.subject)) + '"><span class="w-body"><span class="t-subj">' + esc(subj(sm.subject).short) + '</span><span class="w-title">' + (sm.kind === 'seminar' ? 'Seminar' : sm.kind === 'workshop' ? 'Workshop' : 'Follow-up session') + '</span>' + (sm.start ? '<span class="w-meta">' + esc(sm.start) + (sm.end ? ' – ' + esc(sm.end) : '') + '</span>' : '') + '</span></div>'; });
      h += '<div class="w-foot"><span>' + d.routines.filter(function (r) { return r.kind !== 'class'; }).length + ' routines · ' + hm(d.routineMins) + '</span><button class="add-day" data-a="day-add" data-date="' + d.date + '">+ Add</button></div></div>';
    });
    h += '</div>';

    var un = plan.unscheduled.filter(function (u) { return u.kind !== 'optional'; });
    var bySub = {};
    un.forEach(function (u) { var a = act(u.id); (bySub[a.subject] = bySub[a.subject] || []).push(a); });
    h += '<div class="grid-2"><div><div class="section-h"><h3>Not placed yet</h3><span class="aside">' + un.length + ' steps · ' + hm(un.reduce(function (s, u) { return s + E.remainingMins(act(u.id), state); }, 0)) + '</span></div>';
    if (!un.length) h += '<div class="card empty">Everything fits in the next 14 days.</div>';
    else {
      h += '<div class="card"><p class="soft-note" style="margin-bottom:8px;">What doesn’t fit in the next 14 days without overloading you. It gets added as you move forward. You can also give yourself more time per day in Settings, or place a step yourself with “+ Add”.</p>';
      Object.keys(bySub).forEach(function (sid) {
        var s = subj(sid), l = bySub[sid];
        h += '<div class="form-row"><label><b>' + esc(s.short) + '</b><small>' + l.length + ' steps, starting with “' + esc(l[0].title.slice(0, 48)) + '” (W' + l[0].week + ')</small></label><span class="load-txt">' + hm(l.reduce(function (x, a) { return x + E.remainingMins(a, state); }, 0)) + '</span></div>';
      });
      h += '</div>';
    }
    h += '</div><div>' + assessmentsBlock() + '</div></div>';
    return h;
  }

  function assessmentsBlock() {
    var exams = C.assessments.filter(function (x) { return !x.past; }).map(function (x) { return { x: x, date: E.examDate(settings, x) }; });
    var dated = exams.filter(function (e) { return e.date && e.date >= today; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var undated = exams.filter(function (e) { return !e.date; });
    var h = '<div class="section-h"><h3>Assessments</h3><span class="aside">' + dated.length + ' with a date</span></div><div class="card">';
    dated.forEach(function (e) {
      var s = subj(e.x.subject);
      h += '<div class="form-row"><label><b>' + esc(s.short) + '</b> · ' + esc(e.x.title) + '<small>' + E.niceDay(e.date, today) + (e.x.time ? ' · ' + e.x.time : '') + (e.x.weight != null ? ' · ' + e.x.weight + '%' : '') + '</small></label><span class="pill k-deadline">J-' + E.diffDays(today, e.date) + '</span></div>';
    });
    if (undated.length) h += '<p class="soft-note">' + undated.length + ' assessments have no date yet (midterms, presentations). <a href="#" class="btn-link" data-a="go" data-view="settings">Add them in Settings</a> when you know them: revision will be planned just before.</p>';
    return h + '</div>';
  }

  // ---------------------------------------------------------------- Carte
  var MAP_POS = { MA11: [88, 100], EC11: [214, 92], MG11: [80, 214], SK11: [214, 226], IR11: [350, 212], LE11: [88, 322], ZH: [352, 330], IT: [214, 372],
    ST11: [84, 124], LW11: [216, 108], AC11: [350, 140], PS11: [92, 238], SE11: [218, 224], CO11: [346, 260], ZH2: [98, 354], IT2: [310, 368] };
  function mapPos(id) { return MAP_POS[S2 && MAP_POS[id + '2'] ? id + '2' : id]; }
  var MAP_ROADS = [
    'M214 362C204 330 226 300 214 262C204 232 226 200 216 170C206 140 222 120 214 98',
    'M216 170C180 160 150 140 120 130C104 124 94 116 90 104',
    'M214 262C170 250 130 236 84 218',
    'M220 300C170 300 130 318 92 326',
    'M214 226C250 214 280 210 310 212C330 214 348 214 362 214',
    'M216 332C260 338 300 332 350 332'
  ];
  // Nom d'un village sur la carte (S2) : lettres ivoire, puis un filet fin qui se remplit avec l'avancement.
  function mapName(s, p, lines, r) {
    var w = Math.max.apply(null, lines.map(function (l) { return l.length; })) * 6.4, y = p[1] + 19, last = y + (lines.length - 1) * 11.5, lw = 30, x0 = p[0] - lw / 2 - 9;
    return '<ellipse cx="' + p[0] + '" cy="' + ((y + last) / 2 + 1) + '" rx="' + (w / 2 + 24) + '" ry="' + (19 + (lines.length - 1) * 8) + '" fill="url(#lb' + s.id + ')"/>' +
      '<text text-anchor="middle" class="map-label">' + lines.map(function (l, i) { return '<tspan x="' + p[0] + '" y="' + (y + i * 11.5) + '">' + esc(l) + '</tspan>'; }).join('') + '</text>' +
      '<path d="M' + x0 + ' ' + (last + 8) + 'h' + lw + '" stroke="#FFF9EC" stroke-opacity=".38" stroke-width="1.4" stroke-linecap="round"/>' +
      (r.pct ? '<path d="M' + x0 + ' ' + (last + 8) + 'h' + (lw * r.pct / 100) + '" stroke="#FFE3A0" stroke-width="1.6" stroke-linecap="round"/>' : '') +
      '<text x="' + (x0 + lw + 5) + '" y="' + (last + 10.6) + '" class="map-pct">' + r.pct + '%</text>';
  }
  function viewSubjects() {
    if (ui.subject) return subjectDetail(subj(ui.subject));
    var pr = E.progress(C, state, settings, today);
    var h = '<h2 class="title">My course map</h2><div class="subtitle">Each house ' + (S2 ? 'in the forest ' : '') + 'is a subject. Tap it to enter its village, open its weeks and tick what you have done.</div>';
    h += '<div class="grid-2"><div class="map-wrap grain"><svg viewBox="0 0 420 430" role="img" aria-label="Subject map">' + ART.mapScene(S2 ? C.subjects.map(function (s) { return { x: mapPos(s.id)[0], y: mapPos(s.id)[1], c: s.color, k: BUILDING[s.id] }; }) : MAP_ROADS);
    // S2 : un halo d'ombre très doux derrière chaque nom, pour l'écrire en ivoire sans contour.
    if (S2) h += '<defs>' + C.subjects.map(function (s) { return '<radialGradient id="lb' + s.id + '"><stop offset="0" stop-color="' + s.ink + '" stop-opacity=".88"/><stop offset=".5" stop-color="' + s.ink + '" stop-opacity=".62"/><stop offset="1" stop-color="' + s.ink + '" stop-opacity="0"/></radialGradient>'; }).join('') + '</defs>';
    C.subjects.forEach(function (s) {
      var p = mapPos(s.id), r = pr[s.id];
      // Un nom long (« International Relations ») passe sur deux lignes pour rester dans la carte.
      var words = s.short.split(' '), lines = s.short.length > 14 && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [s.short];
      h += '<g class="map-place" data-a="subject" data-id="' + s.id + '" role="button" tabindex="0" aria-label="' + esc(s.short) + '">' + (S2 ? '<rect x="' + (p[0] - 42) + '" y="' + (p[1] - 60) + '" width="84" height="104" rx="20" fill="transparent"/>' : '<g class="bld"><g transform="translate(' + p[0] + ' ' + p[1] + ') scale(.78)">' + ART.building(BUILDING[s.id], 0, 0, s.color, s.soft) + '</g></g>') +
        (S2 ? mapName(s, p, lines, r) :
        '<text x="' + p[0] + '" y="' + (p[1] + 18) + '" text-anchor="middle" class="map-label">' + lines.map(function (l, i) { return '<tspan x="' + p[0] + '" dy="' + (i ? 11 : 0) + '">' + esc(l) + '</tspan>'; }).join('') + '</text>' +
        '<text x="' + p[0] + '" y="' + (p[1] + 30 + (lines.length - 1) * 11) + '" text-anchor="middle" class="map-pct">' + (s.noSyllabus ? 'routines' : s.finished ? 'exam done' : r.pct + '% done') + '</text>') + '</g>';
    });
    h += '</svg></div><div class="subj-list">';
    C.subjects.forEach(function (s) {
      var r = pr[s.id], assessed = (state.assessed || {})[s.id];
      var sub = s.noSyllabus ? 'Followed through your habits' : r.done + ' steps done out of ' + r.total + (assessed ? (r.behindMins ? ' · ' + hm(r.behindMins) + ' to catch up' : ' · nothing to catch up') : '');
      h += '<button class="subj-card" style="' + vars(s) + '--p:' + (s.noSyllabus ? 0 : r.pct) + '" data-a="subject" data-id="' + s.id + '">' +
        '<div class="ring"><span>' + ART.symbol(s.id, s.color, 22) + '</span></div><div class="sc-main"><div class="sc-name">' + esc(s.short) + '</div><div class="sc-sub">' + sub + '</div></div>' + statusPill(s, r) + '</button>';
    });
    return h + '</div></div>' + (S2 ? '' : soloBlock() + revBlock());
  }

  // Mon planning de révision (solo) : le résumé du jour, sous la carte, avant les Révisions à deux.
  function soloCtx() {
    return { C: C, E: E, S: S, ART: ART, state: state, settings: settings, today: today, esc: esc, money: money, vars: vars, CHECK: CHECK,
      toast: toast, petals: petals, sheet: sheet, closeSheet: closeSheet, rerender: rerender, render: render };
  }
  function soloBlock() {
    if (!window.SoloView) return '';
    var x = SoloView.summary(soloCtx());
    return '<div class="section-h"><h3>My revision plan</h3><span class="aside">just for me</span></div>' +
      '<a class="card rev-link" href="#" data-a="go" data-view="revsolo">' + ART.icon('calendar', null, 30) + '<span><b>' +
      (x.today ? 'Today: ' + x.todayDone + '/' + x.today + ' revision task' + (x.today > 1 ? 's' : '') : 'Nothing planned today') + '</b>' +
      '<small>' + x.done + '/' + x.total + ' tasks done in Microeconomics, Business, International Relations and Maths · organise your days until the exams</small></span><span class="btn small">Open</span></a>';
  }

  // Révisions à deux : le planning partagé, sous la carte. Lit le résumé gardé par revisions/ (rev_cache).
  function revBlock() {
    var R = window.RevPlan, c = null;
    try { c = JSON.parse(localStorage.getItem('rev_cache') || 'null'); } catch (e) {}
    var h = '<div class="section-h"><h3>Revision for two</h3><span class="aside">shared plan</span></div>';
    if (!R || !c || !c.data) return h + '<a class="card rev-link" href="revisions/index.html">' + ART.icon('calendar', null, 30) + '<span><b>Open the revision plan</b><small>A plan shared with your friend: she only sees that, never the rest of your École OS.</small></span></a>';
    var mine = R.norm((c.progress || {})[c.me]), fr = (c.members || []).filter(function (m) { return m.user_id !== c.me; })[0];
    var fp = fr ? R.norm((c.progress || {})[fr.user_id]) : null, d = R.day(c.data, today);
    var line = function (p) { var n = d.tasks.filter(function (t) { return p.done[t.id]; }).length, r = d.routines[0], out = []; if (d.tasks.length) out.push(n + '/' + d.tasks.length + ' tasks'); if (r) out.push('maths ' + (R.routineDone(p, today, r.id) ? 'done' : 'not yet')); return out.join(', ') || 'nothing planned'; };
    var subs = []; d.tasks.forEach(function (t) { if (subs.indexOf(t.subject) === -1) subs.push(t.subject); }); d.routines.forEach(function (r) { if (subs.indexOf(r.subject) === -1) subs.push(r.subject); });
    h += '<a class="card rev-link" href="revisions/index.html">' + ART.icon('calendar', null, 30) + '<span><b>' + (subs.length ? 'Today: ' + subs.map(function (id) { return esc(R.subjectById(c.data, id).name); }).join(' + ') : 'No revision planned today') + '</b>' +
      '<small>' + (subs.length ? 'You: ' + line(mine) + (fp ? ' · ' + esc(fr.name || 'your friend') + ': ' + line(fp) : '') + ' · ' : '') + (fp ? '' : 'your friend hasn’t joined yet · ') + 'revision piggy bank ' + money(R.wallet(c.data, mine).total) + '</small></span><span class="btn small">Open</span></a>';
    return h;
  }
  function statusPill(s, r) {
    var map = { 'on-track': 'On track', watch: 'A little behind', attention: 'Needs attention', routine: 'Routines' };
    if (!s.noSyllabus && !(state.assessed || {})[s.id]) return '<span class="status routine">Check-in to do</span>';
    if (s.awaitingSyllabus) return '<span class="status routine">Syllabus coming</span>';
    return '<span class="status ' + r.status + '">' + map[r.status] + '</span>';
  }

  function defaultWeekFor(s) {
    var aw = E.academicWeekOf(C, today), cur = aw ? (aw.inBreak ? aw.n + 1 : aw.n) : 1, first = null;
    s.weeks.forEach(function (w) {
      if (first !== null) return;
      var pending = w.activities.some(function (a) { return !a.optional && stOf(a.id).s !== 'done'; });
      if (pending && w.n > 0 && (w.calWeek || w.n) <= cur) first = w.n;
    });
    var now = s.weeks.filter(function (w) { return holds(w, cur); })[0];
    return first !== null ? first : (now ? now.n : (s.weeks[0] ? s.weeks[0].n : null));
  }
  // Une case du village contient-elle cette semaine du calendrier ? (un chapitre peut en couvrir deux)
  function holds(w, n) { return w.span ? w.span.indexOf(n) !== -1 : w.n === n;
  }

  function subjectDetail(s) {
    var pr = E.progress(C, state, settings, today)[s.id];
    if (ui.week == null || !s.weeks.some(function (w) { return w.n === ui.week; })) ui.week = defaultWeekFor(s);
    var aw = E.academicWeekOf(C, today), curN = aw ? (aw.inBreak ? aw.n + 1 : aw.n) : null;
    var next = pr.upcoming[0];
    var exam = C.assessments.filter(function (x) { return x.subject === s.id && /final/.test(x.id) && E.examDate(settings, x); })[0];
    var h = '<section class="village-head" style="' + vars(s) + '">' +
      '<div class="vh-txt"><button class="chip-btn" data-a="subject" data-id="">' + ART.icon('back', null, 14) + ' The map</button>' +
      '<div class="vh-name"><span class="vh-ico">' + ART.symbol(s.id, s.color, 34) + '</span><h2>' + esc(s.short) + (S2 ? '' : ' village') + '</h2></div>' +
      '<div class="code">' + (s.ects ? s.id + ' · ' + esc(s.name) + ' · ' + s.ects + ' ECTS' : S2 && s.name === s.short ? 'Village' : (S2 ? 'Village · ' : '') + esc(s.name)) + '</div>';
    if (!s.noSyllabus) {
      h += '<div class="sh-stats"><div class="sh-stat"><b>' + pr.pct + '%</b>of the work done</div>' +
        '<div class="sh-stat"><b>' + (s.finished ? '—' : (state.assessed || {})[s.id] ? (pr.behind ? hm(pr.behindMins) : '0') : '—') + '</b>to catch up</div>' +
        (exam ? '<div class="sh-stat"><b>' + shortDate(E.examDate(settings, exam)) + '</b>final exam</div>' : '') +
        '<div class="sh-stat"><b>' + (next ? E.niceDay(next.due, today) : '—') + '</b>next deadline</div></div>';
    }
    h += '</div><div class="vh-scene">' + ART.village(s.id, s.color, s.soft) + '</div></section>';
    if (s.finished) h += '<div class="flag" style="margin-top:12px;">' + esc(s.finished) + '</div>';
    if (s.books) h += '<div class="books"><div style="font-size:12.5px;color:var(--ink-3);">The author names you see in the readings (e.g. “' + esc(s.books[0].split(' — ')[0]) + '”) come from ' + (s.books.length > 1 ? 'the official textbooks' : 'the official textbook') + ' listed in the syllabus:</div>' +
      s.books.map(function (b) { return '<div class="book">' + ART.icon('reading', s.soft, 20) + '<span>' + esc(b) + '</span></div>'; }).join('') + '</div>';
    h += '<p class="soft-note" style="margin-top:10px;">' + esc(s.prepNote) + (s.weeksEstimated ? ' Weeks are estimated (syllabus order).' : '') + '</p>';

    if (s.noSyllabus) {
      h += '<div class="section-h"><h3>Your habits</h3></div><div class="garden">';
      E.routineList(C, settings).filter(function (r) { return r.subject === s.id; }).forEach(function (r) {
        h += '<div class="sprout' + (r.kind === 'class' ? ' cls' : '') + '">' + (r.kind === 'class' ? ART.symbol(s.id, s.color, 34) : ART.pot(false, s.color)) + '<span>' + esc(r.title) + '</span><span class="min">' + r.days.map(function (d) { return DAYS[d].slice(0, 3); }).join(', ') + '</span></div>';
      });
      return h + '</div><p class="soft-note" style="margin-top:12px;">Send me a syllabus and I will add it here, week by week.</p>';
    }

    var assessed = (state.assessed || {})[s.id];
    if (!C.noBilan) h += '<div class="card" style="margin-top:12px;display:flex;align-items:center;gap:12px;"><div style="flex:1;font-size:13.5px;"><b>First check-in</b><br><span style="color:var(--ink-2);">' +
      (assessed ? 'Done. You can still change any box.' : 'Tick what you have already done in each week, then switch this on.') + '</span></div>' +
      '<button class="toggle' + (assessed ? ' on' : '') + '" data-a="assessed" data-id="' + s.id + '" aria-label="Check-in done"></button></div>';

    h += '<div class="week-chips" style="' + vars(s) + '">';
    s.weeks.forEach(function (w) {
      var list = w.activities.filter(function (a) { return !a.optional && !a.viaRoutine && !(state.removed || {})[a.id]; });
      var nDone = list.filter(function (a) { return stOf(a.id).s === 'done'; }).length;
      var full = list.length && nDone === list.length;
      var lvl = full ? 3 : !nDone ? 0 : nDone * 2 >= list.length ? 2 : 1;
      var ws = E.weekStart(C, w.calWeek || w.n);
      h += '<button class="wchip' + (w.n === ui.week ? ' on' : '') + (full ? ' full' : '') + (holds(w, curN) ? ' now' : '') + '" data-a="week" data-n="' + w.n + '" title="' + nDone + '/' + list.length + ' steps done">' +
        ART.plant(lvl, s.color) + '<b>' + (w.label || (w.n === 0 ? 'Before' : !isCourseWeek(w.n) ? 'Extra' : 'W' + w.n)) + '</b><small>' + (w.n === 0 ? 'the course' : !isCourseWeek(w.n) ? 'your pace' : shortDate(ws)) + '</small></button>';
    });
    h += '</div>';

    var wk = s.weeks.filter(function (w) { return w.n === ui.week; })[0];
    if (!wk) return h;
    var ws = E.weekStart(C, wk.calWeek || wk.n);
    var acts = E.activities(C, state, settings).filter(function (a) { return a.subject === s.id && a.unit === wk.n; });
    h += '<div class="card week-card meadow" style="margin-top:6px;' + vars(s) + '">';
    h += '<h3>' + esc(wk.title) + '</h3><div class="wk-date">' + (wk.n === 0 ? 'Before 7 September' : !isCourseWeek(wk.n) ? 'Self-study content' : (wk.span ? 'Week' + (wk.span.length > 1 ? 's ' + wk.span.join(' and ') : ' ' + wk.span[0]) : 'Week ' + wk.n) + ' · from Monday ' + shortDate(ws) + (holds(wk, curN) ? ' · this is now' : '')) + '</div>';
    (wk.flags || []).forEach(function (f) { h += '<div class="flag">' + esc(f) + '</div>'; });
    if (wk.note) h += '<div class="flag" style="background:var(--lilac-soft);color:#76579B;">' + esc(wk.note) + '</div>';
    if (wk.topics && wk.topics.length) h += '<details style="margin-top:10px;"><summary class="btn-link" style="cursor:pointer;">What we cover ' + (wk.span ? 'in this chapter' : 'this week') + ' (' + wk.topics.length + ')</summary><ul class="topics">' + wk.topics.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details>';

    var method = acts.filter(function (a) { return a.step; }).sort(function (x, y) { return x.step - y.step || x.seq - y.seq; });
    var syl = acts.filter(function (a) { return !a.step; });
    if (method.length) {
      h += '<div class="grp-h">My method</div><div class="grp-sub">In this order: each step unlocks the next. A step you don’t need? Open it (⋯) and remove it.</div>';
      h += method.map(function (a, i) { var it = plannedItem(a.id); return taskRow(a, it && it.item, { noSubject: true, stepN: S2 ? i + 1 : a.step, dayLabel: it ? E.niceDay(it.date, today) : '' }); }).join('');
    }
    if (syl.length || (wk.refs && wk.refs.length) || (wk.refsText && wk.refsText.length)) {
      h += '<div class="grp-h">Required by the syllabus</div>';
      h += syl.map(function (a) { var it = plannedItem(a.id); return taskRow(a, it && it.item, { noSubject: true, dayLabel: it ? E.niceDay(it.date, today) : '' }); }).join('');
      if ((wk.refs && wk.refs.length) || (wk.refsText && wk.refsText.length)) {
        h += '<div class="refs">';
        (wk.refs || []).forEach(function (r) { var a = act(r.id), done = stOf(r.id).s === 'done'; h += '<div class="ref">' + ART.icon('reading', s.soft, 18) + '<span>' + esc(a ? a.title : r.id) + ' — already planned in W' + r.week + (done ? ' (done)' : '') + '</span></div>'; });
        (wk.refsText || []).forEach(function (t) { h += '<div class="ref">' + ART.icon('reading', s.soft, 18) + '<span>' + esc(t) + '</span></div>'; });
        h += '</div>';
      }
    }
    if (isCourseWeek(wk.n)) {
      var mk = s.id + '-w' + pad(wk.n), mv = (state.mastery || {})[mk];
      h += '<div class="grp-h">How well I know it</div><div class="grp-sub">Your own feeling: ticking steps does not grow ' + (S2 ? 'the mushroom' : 'the flower') + '.</div><div class="mastery">' +
        MASTERY.map(function (m, i) { return '<button class="' + (mv === i ? 'on' : '') + '" data-a="mastery" data-k="' + mk + '" data-v="' + i + '" title="' + MASTERY_HINT[i] + '">' + ART.plant(i, s.color) + m + '</button>'; }).join('') + '</div>';
    }
    h += '<div class="row-actions"><button class="btn soft small" data-a="weekall" data-id="' + s.id + '" data-n="' + wk.n + '">' + (wk.span ? 'The whole chapter is already done' : 'The whole week is already done') + '</button>' +
      '<button class="btn soft small" data-a="add" data-id="' + s.id + '" data-n="' + wk.n + '">+ Add an activity</button></div></div>';
    return h;
  }
  function plannedItem(id) {
    for (var i = 0; i < plan.days.length; i++) {
      var d = plan.days[i];
      for (var j = 0; j < d.items.length; j++) if (d.items[j].id === id) return { date: d.date, item: d.items[j] };
    }
    return null;
  }

  // ---------------------------------------------------------------- Tirelire
  function viewProgress() {
    var w = E.wallet(C, state, settings);
    var pr = E.progress(C, state, settings, today);
    var subs = C.subjects.filter(function (s) { return !s.noSyllabus; });
    var h = '<h2 class="title">My piggy bank</h2><div class="subtitle">Each step you tick earns a few dollars: $5 for a small task, up to $10 for a big one. Goal: “Finance tycoon” ($7,300) ' + (C.goalText || 'by the December exams') + '.</div>';
    h += '<div class="card bank">' + ART.piggyBank(160) + '<div><div class="amount">' + money(w.total) + '</div><div class="lvl">Level ' + (w.level + 1) + ' · ' + esc(w.levelName) + '</div>' +
      (w.next ? '<div class="coins-bar"><i style="width:' + w.toNext + '%"></i></div><div style="font-size:12.5px;color:var(--ink-2);"><b>' + money(w.next.at - w.total) + '</b> to become “' + esc(w.next.name) + '”</div>' : '<div style="margin-top:8px;">You unlocked everything ✿</div>') +
      '<div class="earn" style="margin-top:12px;"><div><span>Course steps ($5 up to 20 min, $7 up to 40 min, $10 beyond)</span><b>' + money(w.work) + '</b></div>' +
      '<div><span>Garden habits</span><b>' + money(w.routines) + '</b></div>' + (S2 ? '' : '<div><span>My revision plan</span><b>' + money(w.revision) + '</b></div>') + '<div><span>Your own tasks</span><b>' + money(w.extras) + '</b></div>' +
      '<div><span>Full-week bonus (' + money(w.weekBonus) + ' each)</span><b>' + money(w.bonus) + '</b></div></div></div></div>';
    var taken = ((state.rewards || {}).taken) || {};
    var toTake = w.levels.map(function (l, i) { return i; }).filter(function (i) { return i > 0 && i <= w.level && !taken[i]; });
    h += '<div class="section-h"><h3>Levels and rewards</h3><span class="aside">' + (toTake.length ? toTake.length + ' treat' + (toTake.length > 1 ? 's' : '') + ' to claim' : 'a real treat at every level') + '</span></div>' +
      '<p class="soft-note" style="margin-bottom:10px;">At each level you reach, you buy yourself something real, within the budget shown (in euros). Tap “Edit” to choose your own reward.</p><div class="levels">' + w.levels.map(function (l, i) {
      var got = w.total >= l[0], rw = E.levelReward(state, i);
      var foot = i === 0 ? '<small>The starting point</small>' :
        taken[i] ? '<span class="rw-state ok">Claimed on ' + shortDate(taken[i]) + ' ✓</span>' :
        got ? '<button class="btn small" data-a="reward-take" data-l="' + i + '">Treat myself</button>' :
        '<small>' + money(l[0] - w.total) + ' to go</small>';
      return '<div class="level' + (got ? ' got' : '') + (i === w.level ? ' now' : '') + (got && i > 0 && !taken[i] ? ' ready' : '') + '">' +
        '<div class="lv-top">' + ART.icon('coin', got ? '#F5D27E' : S2 ? '#DDE0EE' : '#EFE6DA', 26) + '<span><b>' + esc(l[1]) + '</b>' + money(l[0]) + '</span></div>' +
        (i ? '<div class="rw"><span class="rw-txt">' + esc(rw.text) + '</span><span class="rw-budget">Budget:  ' + rw.budget + ' €</span></div>' : '') +
        '<div class="lv-foot">' + foot + (i ? '<button class="btn-link" data-a="reward-edit" data-l="' + i + '">Edit</button>' : '') + '</div></div>';
    }).join('') + '</div>';
    var mine = E.extraRewards(state);
    h += '<div class="section-h"><h3>My own rewards</h3><button class="btn soft small" data-a="xreward-edit" data-id="">+ Add a reward</button></div>' +
      (mine.length ? '<div class="levels">' + mine.map(function (rw) {
        var got = w.total >= rw.at;
        var foot = taken[rw.key] ? '<span class="rw-state ok">Claimed on ' + shortDate(taken[rw.key]) + ' ✓</span>' :
          got ? '<button class="btn small" data-a="reward-take" data-l="' + esc(rw.key) + '">Treat myself</button>' : '<small>' + money(rw.at - w.total) + ' to go</small>';
        return '<div class="level' + (got ? ' got' : '') + (got && !taken[rw.key] ? ' ready' : '') + '">' +
          '<div class="lv-top">' + ART.icon('coin', got ? '#F5D27E' : S2 ? '#DDE0EE' : '#EFE6DA', 26) + '<span><b>' + esc(rw.text) + '</b>' + money(rw.at) + '</span></div>' +
          '<div class="rw"><span class="rw-budget">Budget:  ' + rw.budget + ' €</span></div>' +
          '<div class="lv-foot">' + foot + '<button class="btn-link" data-a="xreward-edit" data-id="' + esc(rw.id) + '">Edit</button></div></div>';
      }).join('') + '</div>' : '<p class="soft-note">Add your own treats: choose the amount to reach in your piggy bank and your budget.</p>');

    if (!assessedCount().done) h += '<div class="banner"><div class="b-txt"><b>Your real position isn’t worked out yet</b>Until you tick what you have already done, everything shows as “to do”. Do your check-in on the map and the numbers below will become right.</div><button class="btn" data-a="go" data-view="subjects">Do the check-in</button></div>';

    h += '<div class="section-h"><h3>By subject</h3><span class="aside">weighted by the length of each step</span></div><div class="subj-list">';
    subs.forEach(function (s) {
      var r = pr[s.id];
      h += '<div class="card prog-card" style="' + vars(s) + '--p:' + r.pct + '">' +
        '<div class="prog-top"><div class="ring"><span>' + r.pct + '%</span></div><div class="sc-main"><div class="sc-name">' + esc(s.short) + '</div><div class="sc-sub">' + r.done + ' done · ' + (r.total - r.done) + ' left</div></div>' + statusPill(s, r) + '</div>' +
        '<div class="two-bars"><div class="tb"><span>Planned so far</span><span class="track"><i style="width:' + r.expectedPct + '%;background:var(--ink-3)"></i></span><span>' + r.expectedPct + '%</span></div>' +
        '<div class="tb"><span>Really done</span><span class="track"><i style="width:' + r.pct + '%;background:' + s.color + '"></i></span><span>' + r.pct + '%</span></div></div>';
      var ws = s.weeks.filter(function (x) { return isCourseWeek(x.n); });
      h += '<div class="bars">' + ws.map(function (x) { var q = r.weeks[x.n] || { totalMins: 0, doneMins: 0 }; var p = q.totalMins ? Math.round(100 * q.doneMins / q.totalMins) : 0; return '<div title="W' + x.n + ': ' + p + '%"><i style="height:' + p + '%"></i></div>'; }).join('') + '</div>' +
        '<div class="bars-lbl">' + ws.map(function (x) { return '<span>' + x.n + '</span>'; }).join('') + '</div>';
      h += '<div class="kv"><div><b>' + ((state.assessed || {})[s.id] ? (r.behind ? hm(r.behindMins) : '0') : '—') + '</b>to catch up</div>' +
        '<div><b>' + money(E.activities(C, state, settings).filter(function (a) { return a.subject === s.id && stOf(a.id).s === 'done'; }).reduce(function (t, a) { return t + E.reward(a); }, 0)) + '</b>earned here</div>' +
        '<div><b>' + (r.mastery != null ? MASTERY[Math.round(r.mastery)] : '—') + '</b>how it feels</div>' +
        '<div><b>' + (r.upcoming[0] ? E.niceDay(r.upcoming[0].due, today) : '—') + '</b>' + (r.upcoming[0] ? esc(r.upcoming[0].title.slice(0, 32)) : 'no deadline in 14 days') + '</div></div></div>';
    });
    h += '</div>';

    if (plan.missed.length) {
      h += '<div class="section-h"><h3>Past deadlines</h3><span class="aside">tick if it was done</span></div><div class="card">' +
        plan.missed.map(function (id) { var a = act(id), s = subj(a.subject); return '<div class="form-row"><label>' + esc(s.short) + ' W' + a.week + ' · ' + esc(a.title) + '<small>Deadline: ' + shortDate(a.due) + ((state.dismissed || {})[id] ? ' · let go' : '') + '</small></label><button class="btn soft small" data-a="set" data-s="done" data-id="' + esc(id) + '">Done</button></div>'; }).join('') + '</div>';
    }
    var hist = S.getHistory().slice(-14).reverse();
    var EV = { done: 'Done', todo: 'Unticked', doing: 'In progress', blocked: 'Not available', missed: 'Planned, not done' };
    h += '<div class="section-h"><h3>My log</h3><span class="aside">nothing is ever erased</span></div><div class="card hist">' +
      (hist.length ? hist.map(function (e) { var a = act(e.id); return '<div><time>' + (e.date || E.dayStr(new Date(e.t))).slice(5).split('-').reverse().join('/') + '</time><span><b>' + EV[e.ev] + '</b> · ' + esc(a ? subj(a.subject).short + ' · ' + a.title : e.id) + '</span>' + (e.ev === 'done' && a ? '<span class="m">+' + money(E.reward(a)) + '</span>' : '') + '</div>'; }).join('') : '<div>Nothing yet: tick your first step.</div>') + '</div>';
    return h;
  }

  // ---------------------------------------------------------------- Réglages
  function viewSettings() {
    var h = '<h2 class="title">Settings</h2><div class="subtitle">Your time, your timetable and your exam dates: the plan adapts right away.</div><div class="grid-2"><div>';
    h += '<div class="section-h"><h3>Work time per day</h3><span class="aside">habits included</span></div><div class="card">';
    WEEK_ORDER.forEach(function (d) {
      var rm = E.routineList(C, settings).filter(function (r) { return r.days.indexOf(d) !== -1 && !(settings.routinesOff || {})[r.id] && r.kind !== 'class' && !r.optional; }).reduce(function (s, r) { return s + r.mins; }, 0);
      h += '<div class="form-row"><label>' + DAYS[d] + '<small>including ' + hm(rm) + ' of habits, so ' + hm(Math.max(0, settings.capacity[d] - rm)) + ' for coursework</small></label><input class="inp num" type="number" min="0" step="15" value="' + settings.capacity[d] + '" data-set="capacity" data-d="' + d + '"> <span class="load-txt">min</span></div>';
    });
    h += '<div class="form-row"><label>Maximum share for catch-up<small>on days when there are also classes to prepare</small></label><input type="range" min="30" max="90" step="10" value="' + Math.round(settings.catchupShare * 100) + '" data-set="share" style="width:120px;"> <span class="load-txt">' + Math.round(settings.catchupShare * 100) + '%</span></div></div>';

    if (C.sessions) h += sessionsBlock();
    else {
    h += '<div class="section-h"><h3>Timetable</h3></div><div class="card"><p class="soft-note">Taken from your ESCP calendar. The “in class” exercises of your method are placed automatically on your <b>seminars</b>, <b>follow-up sessions</b> and <b>workshops</b>. Change it here if a class moves.</p>';
    (settings.timetable || []).forEach(function (t, i) {
      h += '<div class="tt-row"><select class="inp" data-set="tt" data-i="' + i + '" data-f="subject">' + C.subjects.map(function (s) { return '<option value="' + s.id + '"' + (s.id === t.subject ? ' selected' : '') + '>' + esc(s.short) + '</option>'; }).join('') + '</select>' +
        '<select class="inp" data-set="tt" data-i="' + i + '" data-f="kind">' + [['followup', 'Follow-up session'], ['seminar', 'Seminar'], ['workshop', 'Workshop'], ['language', 'Language class']].map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === t.kind ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select>' +
        '<select class="inp" data-set="tt" data-i="' + i + '" data-f="day">' + WEEK_ORDER.map(function (d) { return '<option value="' + d + '"' + (d === t.day ? ' selected' : '') + '>' + DAYS[d] + '</option>'; }).join('') + '</select>' +
        '<input class="inp" type="time" value="' + esc(t.start) + '" data-set="tt" data-i="' + i + '" data-f="start"><input class="inp" type="time" value="' + esc(t.end) + '" data-set="tt" data-i="' + i + '" data-f="end">' +
        '<button class="btn soft small" data-a="tt-del" data-i="' + i + '">Remove</button></div>';
    });
    h += '<div class="row-actions"><button class="btn soft small" data-a="tt-add" data-k="seminar">+ Seminar</button><button class="btn soft small" data-a="tt-add" data-k="followup">+ Follow-up session</button><button class="btn soft small" data-a="tt-add" data-k="workshop">+ Workshop</button></div></div>';
    }
    h += '</div><div>';

    h += '<div class="section-h"><h3>Assessment dates</h3></div><div class="card"><p class="soft-note">' + (S2 ? 'For now, only the Italian exam is in the ESCP calendar. The others will come with the syllabi.' : 'Final exams come from the official end-of-semester exam calendar (B1).') + ' For each date, revision is planned just before (3 sessions for a midterm, 4 for a final exam).</p>';
    C.assessments.forEach(function (x) {
      h += '<div class="form-row"><label><b>' + esc(subj(x.subject).short) + '</b> · ' + esc(x.title) + '<small>' + (x.weight != null ? x.weight + '% · ' : '') + esc(x.when) + '</small></label>' + (x.past ? '<span class="pill">past</span>' : '<input class="inp" type="date" value="' + (E.examDate(settings, x) || '') + '" data-set="exam" data-id="' + x.id + '">') + '</div>';
    });
    h += '</div><div class="section-h"><h3>Routines</h3></div><div class="card">';
    E.routineList(C, settings).forEach(function (r) {
      var on = !(settings.routinesOff || {})[r.id];
      h += '<div class="form-row"><label>' + esc(r.title) + '<small>' + daysText(r.days) + (r.mins ? ' · ' + r.mins + ' min' : '') + '</small></label><button class="toggle' + (on ? ' on' : '') + '" data-a="routine-off" data-r="' + r.id + '"></button></div>';
    });
    h += '</div><div class="row-actions"><button class="btn soft small" data-a="replan">Replan from scratch</button><a class="btn soft small" href="tests.html" style="text-decoration:none;">Engine tests</a><button class="btn soft small" data-a="reset" style="color:#B35A6E;">Untick everything</button></div>';
    h += '<p class="soft-note" style="margin-top:12px;">Calendar: ' + esc(C.calendar.source) + '. ' + esc(C.calendar.breaks[0].label) + '.</p></div></div>';
    return h;
  }

  // Semestre 2 : les séances sont datées une par une (agenda ESCP), pas répétées chaque semaine.
  function sessionsBlock() {
    var KINDS = { followup: 'Follow-up session', seminar: 'Seminar', language: 'Language class' };
    var list = C.sessions.filter(function (x) { return x.date >= today; }).sort(function (a, b) { return a.date + a.start < b.date + b.start ? -1 : 1; });
    var h = '<div class="section-h"><h3>Timetable</h3><span class="aside">' + list.length + ' sessions to come</span></div><div class="card"><p class="soft-note">Taken from your ESCP calendar, Paris time. A class is cancelled? Open it on your path or in your week and remove it.</p>';
    Object.keys(C.calendar.weeks).map(Number).forEach(function (n) {
      var l = list.filter(function (x) { return x.week === n; });
      if (!l.length) return;
      h += '<details style="margin-top:10px;"' + (l[0] === list[0] ? ' open' : '') + '><summary class="btn-link" style="cursor:pointer;">Week ' + n + ' · from ' + shortDate(C.calendar.weeks[n]) + '</summary>' + l.map(function (x) {
        return '<div class="form-row"><label><b>' + esc(subj(x.subject).short) + '</b><small>' + KINDS[x.kind] + ' · ' + longDate(x.date) + '</small></label><span class="load-txt">' + x.start + ' – ' + x.end + '</span></div>';
      }).join('') + '</details>';
    });
    return h + '</div>';
  }

  // ---------------------------------------------------------------- Feuilles
  var timer = { int: null };
  function sheet(html, onMount) {
    closeSheet();
    var bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'sheet';
    bg.innerHTML = '<div class="sheet grain">' + html + '</div>';
    bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
    if (onMount) onMount(bg);
  }
  function closeSheet() { var s = document.getElementById('sheet'); if (s) s.remove(); if (timer.int) { clearInterval(timer.int); timer.int = null; } }
  function dayChoices(selected) {
    return '<div class="day-pick">' + plan.days.map(function (d) { return '<button data-day="' + d.date + '" class="' + (d.date === selected ? 'on' : '') + '">' + (d.date === today ? 'Today' : DAYS[d.weekday].slice(0, 3) + ' ' + E.parseDay(d.date).getDate()) + '</button>'; }).join('') + '</div>';
  }

  function openActivity(id) {
    var a = act(id); if (!a) return;
    var s = subj(a.subject), st = stOf(id), pi = plannedItem(id), pinned = (state.pins || {})[id];
    var cur = st.s === 'todo' && a.blocked ? 'blocked' : st.s;
    var h = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;' + vars(s) + '"><span class="pill subj">' + esc(s.short) + (a.unitLabel ? ' · ' + a.unitLabel : a.week ? ' · W' + a.week : '') + '</span><span class="pill">' + typeOf(a) + '</span><span class="pill money">' + gain(a) + '</span></div>' +
      '<h3>' + esc(a.title) + '</h3><div class="s-sub">' + esc(a.weekTitle || '') + '</div>';
    if (pi) h += '<div class="soft-note">Planned <b>' + E.niceDay(pi.date, today) + '</b>: ' + esc(pi.item.reason) + '</div>';
    h += '<div class="field"><label>Task name</label><input class="inp" id="ftitle" value="' + esc(a.title) + '"><small>' + (a.originalTitle ? 'Original name: ' + esc(a.originalTitle) + '. Empty the box to get it back.' : 'You can rename it as you like.') + '</small></div>';
    h += '<div class="field"><label>Where I am</label><div class="seg">' +
      [['todo', 'Not started'], ['doing', 'In progress'], ['done', 'Done'], ['blocked', 'Not available yet']].map(function (o) { return '<button data-st="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field" id="pfield" style="' + (cur === 'doing' ? '' : 'display:none') + '"><label>Progress: <span id="pval">' + (st.p || 0) + '</span>%</label><input type="range" min="0" max="95" step="5" value="' + (st.p || 0) + '" id="prange"></div>';
    if (!a.inClass || E.classify(a, state, today) !== 'inclass') {
      h += '<div class="field"><label>Which day?</label>' + dayChoices(pinned || null) + '<small>' + (pinned ? 'You placed it yourself. <a href="#" class="btn-link" data-x="unpin">Let the app choose</a>' : 'Pick a day to place it yourself, or the app chooses.') + '</small></div>';
    }
    var canPay = a.week != null && E.weekIsPast(C, a.week, today);
    if (canPay) h += '<div class="field"><label>Count it in my piggy bank?</label><div class="seg"><button data-pay="1" class="' + (a.paid !== false ? 'on' : '') + '">Yes, I earn ' + money(E.rewardMins(a.mins)) + '</button><button data-pay="0" class="' + (a.paid === false ? 'on' : '') + '">No, I earn nothing</button></div><small>Choose “No” for things you did in the past.</small></div>';
    h += '<div class="field"><label>Estimated time (minutes)</label><input class="inp" type="number" min="5" step="5" id="fmins" value="' + a.mins + '"></div>' +
      '<div class="field"><label>Real deadline</label><input class="inp" type="date" id="fdue" value="' + (a.due || '') + '"><small>' + esc(a.due ? (a.dueSrc || '') : 'No deadline in the syllabus: only add one if the professor gave it.') + '</small></div>';
    if (a.src) h += '<p style="font-size:12px;color:var(--ink-3);margin-top:12px;">Source: ' + esc(a.src) + '</p>';
    h += '<div class="sheet-actions">' + (a.custom ? '<button class="btn soft" data-x="del" style="margin-right:auto;color:#B35A6E;">Remove</button>' :
      a.removed ? '<button class="btn soft" data-x="restore" style="margin-right:auto;">Put back in my plan</button>' :
      '<button class="btn soft" data-x="remove" style="margin-right:auto;color:#B35A6E;">Remove from my plan</button>') + '<button class="btn soft" data-x="close">Cancel</button><button class="btn" data-x="save">Save</button></div>';
    sheet(h, function (root) {
      var chosen = cur, day = pinned || null, unpin = false, paid = a.paid !== false;
      root.querySelectorAll('[data-pay]').forEach(function (b) {
        b.onclick = function () {
          paid = b.dataset.pay === '1';
          root.querySelectorAll('[data-pay]').forEach(function (x) { x.classList.toggle('on', x === b); });
        };
      });
      root.querySelectorAll('[data-st]').forEach(function (b) {
        b.onclick = function () {
          chosen = b.dataset.st;
          root.querySelectorAll('[data-st]').forEach(function (x) { x.classList.toggle('on', x === b); });
          root.querySelector('#pfield').style.display = chosen === 'doing' ? '' : 'none';
        };
      });
      root.querySelectorAll('[data-day]').forEach(function (b) {
        b.onclick = function () { day = day === b.dataset.day ? null : b.dataset.day; unpin = !day; root.querySelectorAll('[data-day]').forEach(function (x) { x.classList.toggle('on', x.dataset.day === day); }); };
      });
      var up = root.querySelector('[data-x="unpin"]'); if (up) up.onclick = function (e) { e.preventDefault(); unpin = true; day = null; root.querySelectorAll('[data-day]').forEach(function (x) { x.classList.remove('on'); }); };
      var pr = root.querySelector('#prange'); pr.oninput = function () { root.querySelector('#pval').textContent = pr.value; };
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      var rm = root.querySelector('[data-x="remove"]'); if (rm) rm.onclick = function () { closeSheet(); removeTask(id); };
      var rs = root.querySelector('[data-x="restore"]'); if (rs) rs.onclick = function () { closeSheet(); restoreTask(id); };
      var del = root.querySelector('[data-x="del"]');
      if (del) del.onclick = function () { S.updateState(function (st) { st.custom = (st.custom || []).filter(function (c) { return c.id !== id; }); delete st.acts[id]; if (st.pins) delete st.pins[id]; }); closeSheet(); rerender(); toast('Activity removed'); };
      root.querySelector('[data-x="save"]').onclick = function () {
        var mins = +root.querySelector('#fmins').value, due = root.querySelector('#fdue').value || null, title = root.querySelector('#ftitle').value.trim();
        S.updateState(function (st) {
          st.overrides = st.overrides || {};
          var o = st.overrides[id] || {};
          if (mins && mins !== a.mins) o.mins = mins;
          if ((due || null) !== (a.due || null)) o.due = due;
          if (canPay && paid !== (a.paid !== false)) o.pay = paid;
          if (!a.custom) { if (!title || title === a.originalTitle) delete o.title; else if (title !== a.title) o.title = title; }
          if (Object.keys(o).length) st.overrides[id] = o; else delete st.overrides[id];
          if (a.custom) (st.custom || []).forEach(function (c) { if (c.id === id) { c.mins = mins || c.mins; c.title = title || c.title; c.due = due; c.dueSrc = due ? 'Added by you' : null; } });
          st.pins = st.pins || {};
          if (day) st.pins[id] = day; else if (unpin) delete st.pins[id];
        });
        if (chosen !== stOf(id).s || chosen === 'doing') S.setActivity(id, chosen, chosen === 'doing' ? +pr.value : null);
        closeSheet(); rerender(); toast(day && day !== pinned ? 'Placed ' + E.niceDay(day, today) + ' · the rest has rearranged itself' : 'Saved · plan updated');
      };
    });
  }

  function openDayAdd(date) {
    var cands = E.activities(C, state, settings).filter(function (a) {
      var c = E.classify(a, state, today);
      return (c === 'behind' || c === 'current' || c === 'upcoming' || c === 'future' || c === 'open' || c === 'waiting') && !(state.pins || {})[a.id];
    }).sort(function (x, y) { return x.seq - y.seq; });
    var subs = C.subjects.filter(function (s) { return !s.noSyllabus; });
    var h = '<div class="s-title">' + (date === today ? 'Today' : longDate(date)) + '</div><div class="s-sub">Add a task of your own, or pick a course step to do that day.</div>' +
      '<div class="grp-h" style="margin-top:4px;">A task of mine</div>' +
      '<div class="field" style="margin-top:0;"><input class="inp" id="xtitle" placeholder="e.g. Reread my notes at the café"></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px;"><input class="inp" id="xmins" type="number" min="5" step="5" value="30" style="width:90px;"><select class="inp" id="xsub" style="flex:1;"><option value="">No subject</option>' + C.subjects.map(function (s) { return '<option value="' + s.id + '">' + esc(s.short) + '</option>'; }).join('') + '</select><button class="btn" data-x="addx">Add</button></div>' +
      '<div class="grp-h">A course step</div><select class="inp" id="psub" style="width:100%;">' + subs.map(function (s) { return '<option value="' + s.id + '">' + esc(s.short) + '</option>'; }).join('') + '</select><div class="pick-list" id="plist"></div>' +
      '<div class="sheet-actions"><button class="btn soft" data-x="close">Close</button></div>';
    sheet(h, function (root) {
      function fill() {
        var sid = root.querySelector('#psub').value, s = subj(sid);
        var l = cands.filter(function (a) { return a.subject === sid; }).slice(0, 40);
        root.querySelector('#plist').innerHTML = l.length ? l.map(function (a) { return '<button data-pick="' + esc(a.id) + '" style="' + vars(s) + '">' + ART.icon(a.type, s.color, 18) + '<span><b>W' + a.week + '</b> · ' + esc(a.title) + ' <span style="color:var(--ink-3)">· ' + hm(a.mins) + '</span></span></button>'; }).join('') : '<div class="empty">Nothing to place for this subject.</div>';
        root.querySelectorAll('[data-pick]').forEach(function (b) {
          b.onclick = function () { var id = b.dataset.pick; S.updateState(function (st) { st.pins = st.pins || {}; st.pins[id] = date; }); closeSheet(); rerender(); toast('Placed ' + E.niceDay(date, today) + ' · the rest has rearranged itself'); };
        });
      }
      root.querySelector('#psub').onchange = fill; fill();
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      root.querySelector('[data-x="addx"]').onclick = function () {
        var t = root.querySelector('#xtitle').value.trim();
        if (!t) { root.querySelector('#xtitle').focus(); return; }
        S.updateState(function (st) { st.extras = st.extras || []; st.extras.push({ id: 'x-' + Date.now().toString(36), date: date, title: t, mins: +root.querySelector('#xmins').value || 30, subject: root.querySelector('#xsub').value || null, done: false }); });
        closeSheet(); rerender(); toast('Added ' + E.niceDay(date, today));
      };
    });
  }

  function openAdd(sid, n) {
    var s = subj(sid);
    var h = '<div class="s-title">New activity</div><div class="s-sub">' + esc(s.short) + ' · week ' + n + ': homework or content published during the semester.</div>' +
      '<div class="field"><label>Title</label><input class="inp" id="atitle" placeholder="e.g. Problem set 3"></div>' +
      '<div class="field"><label>Type</label><select class="inp" id="atype">' + ['practice', 'reading', 'test', 'project', 'revision', 'video', 'write'].map(function (t) { return '<option value="' + t + '">' + TYPE[t] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Estimated time (minutes)</label><input class="inp" id="amins" type="number" value="30" min="5" step="5"></div>' +
      '<div class="field"><label>Deadline (if the professor gave one)</label><input class="inp" id="adue" type="date"></div>' +
      '<div class="sheet-actions"><button class="btn soft" data-x="close">Cancel</button><button class="btn" data-x="save">Add</button></div>';
    sheet(h, function (root) {
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      root.querySelector('[data-x="save"]').onclick = function () {
        var title = root.querySelector('#atitle').value.trim();
        if (!title) { root.querySelector('#atitle').focus(); return; }
        var due = root.querySelector('#adue').value || null;
        S.updateState(function (st) {
          st.custom = st.custom || [];
          st.custom.push({ id: 'custom-' + sid + '-' + Date.now().toString(36), subject: sid, week: n, type: root.querySelector('#atype').value, title: title, mins: +root.querySelector('#amins').value || 30, due: due, dueSrc: due ? 'Added by you' : null, syllabus: true });
        });
        closeSheet(); rerender(); toast('Added and placed in your plan');
      };
    });
  }

  // Le petit jardin : ajouter une habitude, la modifier, la supprimer (réglage `habits`, voir E.routineList).
  function habits(fn) {
    S.updateSettings(function (s) { var h = s.habits = s.habits || {}; h.edits = h.edits || {}; h.removed = h.removed || {}; h.mine = h.mine || []; fn(h); });
    rerender();
  }
  function openHabit(id) {
    var all = E.routineList(C, settings), r = all.filter(function (x) { return x.id === id; })[0];
    var kinds = Object.keys(ART.PLANTS), usedP = all.map(plantOf);
    var plantK = r ? plantOf(r, all.indexOf(r)) : kinds.filter(function (k) { return usedP.indexOf(k) === -1; })[0] || kinds[0], days = r ? r.days.slice() : WEEK_ORDER.slice();
    var gone = r ? [] : C.routines.filter(function (x) { return x.kind !== 'class' && ((settings.habits || {}).removed || {})[x.id]; });
    var h = '<div class="s-title">' + (r ? 'Change this habit' : 'New habit') + '</div><div class="s-sub">A small thing you want to do regularly. It gets its own plant in your garden.</div>' +
      (gone.length ? '<div class="field"><label>Bring one back</label><div class="row-actions" style="margin-top:0;">' + gone.map(function (x) { return '<button class="btn soft small" data-back="' + x.id + '">+ ' + esc(x.title) + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="field"><label for="htitle">Name</label><input class="inp" id="htitle" value="' + esc(r ? r.title : '') + '" placeholder="e.g. Read 10 pages"></div>' +
      '<div class="field"><label for="hmins">Minutes</label><input class="inp" id="hmins" type="number" min="5" step="5" value="' + (r ? r.mins : 15) + '"></div>' +
      '<div class="field"><label>Days</label><div class="wd-pick">' + WEEK_ORDER.map(function (d) { return '<button data-wd="' + d + '" aria-label="' + DAYS[d] + '">' + DAYS[d].slice(0, 2) + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>Plant</label><div class="plant-pick">' + kinds.map(function (k) { return '<button data-plant="' + k + '">' + ART.gardenPlant(k, true) + ART.PLANTS[k].name + '</button>'; }).join('') + '</div></div>' +
      '<div class="sheet-actions">' + (r ? '<button class="btn soft" data-x="del" style="margin-right:auto;color:#B35A6E;">Remove</button>' : '') + '<button class="btn soft" data-x="close">Cancel</button><button class="btn" data-x="save">' + (r ? 'Save' : 'Add') + '</button></div>';
    sheet(h, function (root) {
      function paint() {
        root.querySelectorAll('[data-wd]').forEach(function (b) { var on = days.indexOf(+b.dataset.wd) !== -1; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        root.querySelectorAll('[data-plant]').forEach(function (b) { b.classList.toggle('on', b.dataset.plant === plantK); b.setAttribute('aria-pressed', b.dataset.plant === plantK); });
      }
      root.querySelectorAll('[data-wd]').forEach(function (b) { b.onclick = function () { var d = +b.dataset.wd, k = days.indexOf(d); if (k === -1) days.push(d); else if (days.length > 1) days.splice(k, 1); paint(); }; });
      root.querySelectorAll('[data-plant]').forEach(function (b) { b.onclick = function () { plantK = b.dataset.plant; paint(); }; });
      root.querySelectorAll('[data-back]').forEach(function (b) { b.onclick = function () { closeSheet(); habits(function (x) { delete x.removed[b.dataset.back]; }); toast('Back in your garden'); }; });
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      if (r) root.querySelector('[data-x="del"]').onclick = function () { closeSheet(); removeHabit(id); };
      root.querySelector('[data-x="save"]').onclick = function () {
        var title = root.querySelector('#htitle').value.trim(), v = { title: title, mins: Math.max(1, +root.querySelector('#hmins').value || 15), days: days.slice().sort(), plant: plantK };
        if (!title) { root.querySelector('#htitle').focus(); return; }
        closeSheet();
        habits(function (x) {
          var m = x.mine.filter(function (y) { return y.id === id; })[0];
          if (m) Object.keys(v).forEach(function (k) { m[k] = v[k]; });
          else if (r) x.edits[id] = v;
          else { v.id = 'h-' + Date.now().toString(36); v.daily = true; x.mine.push(v); }
        });
        toast(r ? 'Habit saved' : 'Planted' + (v.days.indexOf(E.parseDay(today).getDay()) === -1 ? ' · you will see it on ' + daysText(v.days) : ''));
      };
      paint();
    });
  }
  function removeHabit(id) {
    var r = E.routineList(C, settings).filter(function (x) { return x.id === id; })[0]; if (!r) return;
    habits(function (x) { x.removed[id] = true; });
    toast('“' + r.title.slice(0, 40) + '” removed · the money you earned stays', function () { habits(function (x) { delete x.removed[id]; }); });
  }

  function openHelper() {
    var it = plan.days[0].items.filter(function (i) { return act(i.id) && stOf(i.id).s !== 'done' && !i.inClass; })[0];
    if (!it) return;
    var a = act(it.id), s = subj(a.subject), left = 5 * 60, running = false;
    var row = document.getElementById('t-' + a.id);
    if (row) { row.classList.add('highlight'); row.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    var h = '<div class="timer"><div class="s-sub" style="margin:0;">Your next step</div><div class="s-title">' + esc(a.title) + '</div>' +
      '<div class="s-sub">' + esc(s.short) + (a.week ? ' · week ' + a.week : '') + ' · ' + hm(it.mins) + ' · ' + gain(a) + '</div>' +
      '<div class="t-big" id="tclock">5:00</div><p>Just 5 minutes to get going. Then keep going if it flows, or stop: it already counts.</p>' +
      '<div class="sheet-actions" style="justify-content:center;"><button class="btn soft" data-x="close">Later</button><button class="btn soft" data-x="go">Let’s go</button><button class="btn" data-x="done">I’m done</button></div></div>';
    sheet(h, function (root) {
      var clock = root.querySelector('#tclock');
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      root.querySelector('[data-x="go"]').onclick = function () {
        var b = this; running = !running; b.textContent = running ? 'Pause' : 'Resume';
        if (running) timer.int = setInterval(function () {
          left = Math.max(0, left - 1);
          clock.textContent = Math.floor(left / 60) + ':' + pad(left % 60);
          if (!left) { clearInterval(timer.int); timer.int = null; clock.textContent = '5 min ✿'; }
        }, 1000);
        else { clearInterval(timer.int); timer.int = null; }
      };
      root.querySelector('[data-x="done"]').onclick = function () { closeSheet(); S.setActivity(a.id, 'done'); rerender(); toast(E.reward(a) ? 'Well done! +' + money(E.reward(a)) + ' in your piggy bank' : 'Well done! That’s done'); };
    });
  }

  // ---------------------------------------------------------------- Supprimer une tâche (« je ne la fais pas »)
  function removeTask(id) {
    var a = act(id);
    S.updateState(function (st) { st.removed = st.removed || {}; st.removed[id] = new Date().toISOString(); if (st.pins) delete st.pins[id]; });
    rerender();
    toast('“' + (a ? a.title.slice(0, 40) : 'Task') + '” removed · your plan has rearranged itself', function () { restoreTask(id, true); });
  }
  function restoreTask(id, quiet) {
    S.updateState(function (st) { if (st.removed) delete st.removed[id]; });
    rerender();
    if (!quiet) toast('Back in your plan');
  }

  // ---------------------------------------------------------------- Récompenses de niveau
  function checkRewards() {
    if (document.getElementById('sheet')) return;
    var w = E.wallet(C, state, settings), list = E.newRewards(state, w);
    S.updateState(function (st) {
      st.rewards = st.rewards || { seen: 0, taken: {}, custom: {} };
      if ((st.rewards.seen || 0) < w.level) st.rewards.seen = w.level;
      st.rewards.extraSeen = st.rewards.extraSeen || {};
      list.forEach(function (r) { if (r.extra) st.rewards.extraSeen[r.id] = true; });
    });
    if (!list.length) return;
    state = S.getState();
    var last = list[list.length - 1];
    var lvl = list.filter(function (r) { return !r.extra; }).pop();
    var h = '<div class="celebrate">' + ART.piggyBank(120) + '<div class="s-title">' + (lvl ? 'Level ' + (lvl.level + 1) + ' reached!' : 'Reward unlocked!') + '</div>' +
      '<div class="s-sub">' + (lvl ? 'You are now “' + esc(lvl.name) + '”. ' : '') + 'You have earned a real reward:</div>' +
      list.map(function (r) { return '<div class="rw big"><span class="rw-txt">' + esc(r.text) + '</span><span class="rw-budget">Budget:  ' + r.budget + ' €</span><small>' + esc(r.name) + ' · ' + money(r.at) + '</small></div>'; }).join('') +
      '<div class="sheet-actions" style="justify-content:center;"><button class="btn soft" data-x="close">Later</button><button class="btn" data-x="take">Treat myself now</button></div>' +
      '<p class="soft-note" style="text-align:center;margin-top:10px;">“Later”: it waits for you in your piggy bank.</p></div>';
    sheet(h, function (root) {
      petals(root.querySelector('.piggy'));
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      root.querySelector('[data-x="take"]').onclick = function () {
        S.updateState(function (st) { st.rewards.taken = st.rewards.taken || {}; list.forEach(function (r) { st.rewards.taken[r.key] = today; }); });
        closeSheet(); rerender(); toast('Enjoy it, you earned it ✿');
      };
    });
  }
  function openRewardEdit(i) {
    var rw = E.levelReward(state, i);
    var h = '<div class="s-title">My reward</div><div class="s-sub">Level “' + esc(rw.name) + '” · ' + money(rw.at) + '</div>' +
      '<div class="field"><label>My treat</label><input class="inp" id="rwtext" value="' + esc(rw.text) + '"></div>' +
      '<div class="field"><label>Budget (in euros)</label><input class="inp" id="rwbudget" type="number" min="0" step="1" value="' + rw.budget + '"></div>' +
      '<div class="sheet-actions"><button class="btn soft" data-x="close">Cancel</button><button class="btn" data-x="save">Save</button></div>';
    sheet(h, function (root) {
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      root.querySelector('[data-x="save"]').onclick = function () {
        var t = root.querySelector('#rwtext').value.trim(), b = +root.querySelector('#rwbudget').value;
        S.updateState(function (st) { st.rewards = st.rewards || { seen: 0, taken: {}, custom: {} }; st.rewards.custom = st.rewards.custom || {}; st.rewards.custom[i] = { text: t || null, budget: isNaN(b) ? null : b }; });
        closeSheet(); rerender(); toast('Reward saved');
      };
    });
  }

  function openExtraReward(id) {
    var rw = E.extraRewards(state).filter(function (x) { return x.id === id; })[0] || { text: '', at: Math.ceil((E.wallet(C, state, settings).total + 100) / 50) * 50, budget: 10 };
    var h = '<div class="s-title">' + (id ? 'My reward' : 'New reward') + '</div><div class="s-sub">It unlocks when your piggy bank reaches the amount you choose.</div>' +
      '<div class="field"><label>My treat</label><input class="inp" id="xrtext" value="' + esc(rw.text) + '" placeholder="e.g. A trip to the cinema"></div>' +
      '<div class="field"><label>When my piggy bank reaches ($)</label><input class="inp" id="xrat" type="number" min="1" step="10" value="' + rw.at + '"></div>' +
      '<div class="field"><label>Budget (in euros)</label><input class="inp" id="xrbudget" type="number" min="0" step="1" value="' + rw.budget + '"></div>' +
      '<div class="sheet-actions">' + (id ? '<button class="btn soft" data-x="del" style="margin-right:auto;color:#B35A6E;">Remove</button>' : '') +
      '<button class="btn soft" data-x="close">Cancel</button><button class="btn" data-x="save">Save</button></div>';
    sheet(h, function (root) {
      root.querySelector('[data-x="close"]').onclick = closeSheet;
      var del = root.querySelector('[data-x="del"]');
      if (del) del.onclick = function () {
        S.updateState(function (st) { st.rewards.extra = (st.rewards.extra || []).filter(function (x) { return x.id !== id; }); });
        closeSheet(); rerender(); toast('Reward removed');
      };
      root.querySelector('[data-x="save"]').onclick = function () {
        var t = root.querySelector('#xrtext').value.trim(), at = +root.querySelector('#xrat').value, b = +root.querySelector('#xrbudget').value;
        if (!t) { root.querySelector('#xrtext').focus(); return; }
        if (!(at > 0)) { root.querySelector('#xrat').focus(); return; }
        var total = E.wallet(C, state, settings).total;
        S.updateState(function (st) {
          st.rewards = st.rewards || { seen: 0, taken: {}, custom: {} };
          st.rewards.extra = st.rewards.extra || [];
          st.rewards.extraSeen = st.rewards.extraSeen || {};
          var x = id ? st.rewards.extra.filter(function (r) { return r.id === id; })[0] : null;
          if (!x) { x = { id: 'r-' + Date.now().toString(36) }; st.rewards.extra.push(x); }
          x.text = t; x.at = at; x.budget = isNaN(b) ? 0 : b;
          // Déjà atteinte au moment où tu la crées : pas besoin de fenêtre de fête, elle est prête dans la liste.
          if (total >= at) st.rewards.extraSeen[x.id] = true; else delete st.rewards.extraSeen[x.id];
        });
        closeSheet(); rerender(); toast('Reward saved');
      };
    });
  }

  // ---------------------------------------------------------------- Le chemin qui serpente
  // Les pierres alternent à gauche et à droite ; on trace une route pavée qui ondule de l'une à l'autre.
  var trailObs = null;
  function drawTrails() {
    if (trailObs) { trailObs.disconnect(); trailObs = null; }
    var trails = document.querySelectorAll('.trail.snake');
    function draw(tr) {
      var old = tr.querySelector('svg.road'); if (old) old.remove();
      var box = tr.getBoundingClientRect(), pts = [];
      tr.querySelectorAll(':scope > .task > .stone').forEach(function (b) { var r = b.getBoundingClientRect(); pts.push([r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]); });
      if (!pts.length) return;
      var d = 'M' + (pts[0][0] + 14) + ' ' + Math.max(0, pts[0][1] - 26) + ' Q' + pts[0][0] + ' ' + (pts[0][1] - 12) + ' ' + pts[0][0] + ' ' + pts[0][1], deco = '';
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], dy = b[1] - a[1], sw = (a[0] - b[0]) * 0.9 || (i % 2 ? 22 : -22);
        d += ' C' + (a[0] + sw) + ' ' + (a[1] + dy * 0.5) + ' ' + (b[0] - sw) + ' ' + (b[1] - dy * 0.5) + ' ' + b[0] + ' ' + b[1];
        var mx = (a[0] + b[0]) / 2 + (i % 2 ? -18 : 18), my = (a[1] + b[1]) / 2;
        deco += i % 2 ? '<circle cx="' + mx + '" cy="' + my + '" r="2.6" fill="' + ['#F2B6C8', '#F5D27E', '#C4ADE0', '#A9D2EA'][i % 4] + '" stroke="#8A6A5C" stroke-width=".8"/>' :
          '<path d="M' + (mx - 4) + ' ' + (my + 3) + 'c1-3 1.5-5 1-7M' + mx + ' ' + (my + 3) + 'c0-3 .5-6 2-8M' + (mx + 4) + ' ' + (my + 3) + 'c.5-2 2-4 4-5" stroke="#86B97F" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
      }
      var L = pts[pts.length - 1];
      d += ' Q' + L[0] + ' ' + (L[1] + 20) + ' ' + (L[0] + (pts.length % 2 ? 16 : -16)) + ' ' + (L[1] + 34);
      var svgEl = '<svg class="road" width="' + box.width + '" height="' + (box.height + 40) + '" aria-hidden="true">' +
        '<path d="' + d + '" stroke="' + (S2 ? '#C9DDD2' : '#F4DCE3') + '" stroke-width="20" fill="none" stroke-linecap="round"/>' +
        '<path d="' + d + '" stroke="' + (S2 ? '#8FB5A6' : '#A7B8CE') + '" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="0.1 12"/>' +
        '<path d="' + d + '" stroke="' + (S2 ? '#FFFFFF' : '#C9D5E3') + '" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-dasharray="0.1 12" stroke-dashoffset="-6"/>' + deco + '</svg>';
      tr.insertAdjacentHTML('afterbegin', svgEl);
    }
    trails.forEach(draw);
    if (trails.length && window.ResizeObserver) {
      var lastW = {};
      trailObs = new ResizeObserver(function (entries) {
        entries.forEach(function (en) { var w = Math.round(en.contentRect.width); if (lastW[w] && en.target.__w === w) return; en.target.__w = w; lastW[w] = 1; draw(en.target); });
      });
      trails.forEach(function (t) { trailObs.observe(t); });
    }
  }

  // ---------------------------------------------------------------- Rendu + événements
  function render() {
    var v = document.getElementById('view');
    var html = ui.view === 'today' ? viewToday() : ui.view === 'week' ? viewWeek() : ui.view === 'subjects' ? viewSubjects() : ui.view === 'progress' ? viewProgress() : ui.view === 'revsolo' && !S2 && window.SoloView ? SoloView.render(soloCtx()) : viewSettings();
    var here = S2 && ui.view === 'subjects' && ui.subject ? subj(ui.subject) : null;
    if (ART.mood) ART.mood(here ? here.color : null);
    v.innerHTML = '<div class="view' + (here ? ' in-village' : '') + '"' + (here ? ' style="' + vars(here) + '"' : '') + '>' + html + '</div>';
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('on', t.dataset.view === ui.view || (ui.view === 'revsolo' && t.dataset.view === 'subjects')); });
    if (ui.view === 'revsolo' && window.SoloView) SoloView.mount(soloCtx());
    drawTrails();
  }
  function rerender() { load(); render(); checkRewards(); }
  function go(view) { ui.view = view; if (view !== 'subjects') ui.subject = null; render(); window.scrollTo(0, 0); try { localStorage.setItem(VIEW_KEY, view); } catch (e) {} }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a], .tab');
    if (!t) return;
    if (t.classList.contains('tab')) { go(t.dataset.view); return; }
    var a = t.dataset.a, id = t.dataset.id;
    if (t.tagName === 'A') e.preventDefault();
    if (a && a.indexOf('solo-') === 0 && window.SoloView) { SoloView.click(a, t, soloCtx()); return; }
    switch (a) {
      case 'go': go(t.dataset.view); break;
      case 'toggle': {
        var cur = stOf(id).s, x = act(id);
        if (cur === 'done') S.setActivity(id, 'todo');
        else { S.setActivity(id, 'done'); petals(t); }
        setTimeout(rerender, cur === 'done' ? 0 : 300);
        if (cur !== 'done' && x && E.reward(x)) toast('+' + money(E.reward(x)) + ' in your piggy bank');
        break;
      }
      case 'open': openActivity(id); break;
      case 'set': S.setActivity(id, t.dataset.s); rerender(); break;
      case 'dismiss': S.updateState(function (st) { st.dismissed = st.dismissed || {}; st.dismissed[id] = true; }); rerender(); break;
      case 'routine': {
        var done = ((state.routineLog || {})[today] || {})[t.dataset.r];
        S.toggleRoutine(today, t.dataset.r);
        if (!done) petals(t);
        setTimeout(rerender, done ? 0 : 280);
        break;
      }
      case 'garden-edit': ui.gardenEdit = !ui.gardenEdit; render(); break;
      case 'habit': openHabit(t.dataset.r || null); break;
      case 'habit-del': removeHabit(t.dataset.r); break;
      case 'routine-link': {
        var log = ((state.routineLog || {})[today] || {});
        if (log[t.dataset.r]) S.toggleRoutine(today, t.dataset.r);
        S.toggleRoutine(today, t.dataset.r, id);
        S.setActivity(id, 'done');
        rerender(); toast('Habit done and step ticked');
        break;
      }
      case 'extra-toggle': {
        var wasDone = false;
        S.updateState(function (st) { (st.extras || []).forEach(function (x) { if (x.id === id) { wasDone = x.done; x.done = !x.done; } }); });
        if (!wasDone) petals(t);
        setTimeout(rerender, wasDone ? 0 : 280);
        break;
      }
      case 'extra-del': {
        var gone = null;
        S.updateState(function (st) { st.extras = (st.extras || []).filter(function (x) { if (x.id === id) gone = x; return x.id !== id; }); });
        rerender();
        if (gone) toast('“' + gone.title.slice(0, 40) + '” removed', function () { S.updateState(function (st) { st.extras = st.extras || []; st.extras.push(gone); }); rerender(); });
        break;
      }
      case 'remove': removeTask(id); break;
      case 'restore': restoreTask(id); break;
      case 'reward-take': S.updateState(function (st) { st.rewards = st.rewards || { seen: 0, taken: {}, custom: {} }; st.rewards.taken = st.rewards.taken || {}; st.rewards.taken[t.dataset.l] = today; }); rerender(); toast('Enjoy it, you earned it ✿'); break;
      case 'reward-edit': openRewardEdit(+t.dataset.l); break;
      case 'xreward-edit': openExtraReward(t.dataset.id || null); break;
      case 'day-add': openDayAdd(t.dataset.date); break;
      case 'helper': openHelper(); break;
      case 'wpage': ui.weekPage = Math.max(0, Math.min(1, ui.weekPage + +t.dataset.d)); render(); break;
      case 'subject': ui.subject = id || null; ui.week = null; ui.view = 'subjects'; render(); window.scrollTo(0, 0); break;
      case 'week': ui.week = +t.dataset.n; render(); break;
      case 'assessed': S.updateState(function (st) { st.assessed = st.assessed || {}; if (st.assessed[id]) delete st.assessed[id]; else st.assessed[id] = true; }); rerender(); break;
      case 'mastery': S.updateState(function (st) { st.mastery = st.mastery || {}; if (st.mastery[t.dataset.k] === +t.dataset.v) delete st.mastery[t.dataset.k]; else st.mastery[t.dataset.k] = +t.dataset.v; }); rerender(); break;
      case 'weekall': {
        var n = +t.dataset.n, before = JSON.parse(JSON.stringify(S.getState()));
        var ids = E.activities(C, state, settings).filter(function (x) { return x.subject === id && x.unit === n && !x.optional; }).map(function (x) { return x.id; });
        S.setMany(ids, 'done'); rerender();
        toast('Week ' + n + ' ticked', function () { S.saveState(before); rerender(); });
        break;
      }
      case 'add': openAdd(id, +t.dataset.n); break;
      case 'tt-add': S.updateSettings(function (s) { s.timetable.push({ id: 'tt-' + Date.now().toString(36), subject: 'EC11', kind: t.dataset.k, day: 3, start: '', end: '' }); }); rerender(); break;
      case 'tt-del': S.updateSettings(function (s) { s.timetable.splice(+t.dataset.i, 1); }); rerender(); break;
      case 'routine-off': S.updateSettings(function (s) { s.routinesOff = s.routinesOff || {}; if (s.routinesOff[t.dataset.r]) delete s.routinesOff[t.dataset.r]; else s.routinesOff[t.dataset.r] = true; }); rerender(); break;
      case 'replan': S.recompute({ reset: true }); rerender(); toast('Plan rebuilt from scratch'); break;
      case 'reset':
        if (window.confirm('Untick everything? Your progress, your own tasks and your ticked habits go back to zero. Your settings are kept.')) {
          var keep = S.getState();
          S.saveState({ v: 1, acts: {}, mastery: {}, assessed: {}, custom: keep.custom || [], overrides: keep.overrides || {}, routineLog: {}, pins: {}, extras: [], removed: {}, rewards: { seen: 0, taken: {}, custom: (keep.rewards || {}).custom || {} } });
          S.recompute({ reset: true }); rerender(); toast('Everything is empty: over to you');
        }
        break;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSheet();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('map-place')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, k = t.dataset && t.dataset.set; if (!k) return;
    S.updateSettings(function (s) {
      if (k === 'capacity') s.capacity[t.dataset.d] = Math.max(0, +t.value || 0);
      if (k === 'share') s.catchupShare = (+t.value) / 100;
      if (k === 'exam') { s.exams = s.exams || {}; if (t.value) s.exams[t.dataset.id] = t.value; else delete s.exams[t.dataset.id]; }
      if (k === 'tt') { var row = s.timetable[+t.dataset.i]; row[t.dataset.f] = t.dataset.f === 'day' ? +t.value : t.value; }
    });
    rerender(); toast('Setting saved · plan updated');
  });

  // Habillage : grain de papier, icônes dessinées des onglets et du titre.
  document.documentElement.style.setProperty('--grain', ART.GRAIN);
  document.documentElement.style.setProperty('--grass', ART.GRASS);
  document.body.style.backgroundImage = ART.GRAIN;
  document.querySelectorAll('.tab').forEach(function (t) { t.insertAdjacentHTML('afterbegin', ART.icon(t.dataset.ico, null, 20)); });
  var brand = document.getElementById('brand-art');
  if (brand) brand.innerHTML = ART.brandMark();

  document.querySelectorAll('.semesters a').forEach(function (a) { var on = +a.dataset.sem === C.semester; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); });
  document.getElementById('brand-tag').textContent = 'ESCP · B1 · ' + (C.term || 'autumn 2026') + ' · in Plan the Day';

  try { var v = localStorage.getItem(VIEW_KEY); if (v) ui.view = v; } catch (e) {}
  if (/[?&]view=(\w+)/.test(location.search)) ui.view = RegExp.$1;
  rerender();
})();
