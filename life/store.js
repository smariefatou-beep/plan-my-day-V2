// Life planner: the shared data behind the day, week, month and year pages of Plan the Day.
// Everything goes through localStorage, which sync.js mirrors between devices, newest version first, key by key.
// So each record has its own key and editing one never overwrites another:
//   life_day_2026-12-29   { morning:{habit:true}, evening:{habit:true}, day:{habit:true}, night (evening review finished at), review:{day,energy,good,hard,lesson,thanks,liked}, goals:[{id,text,done}], motivation, signature, signedAt, flow }
//   life_week_2026-12-28  { review:{step:{…}}, plan:{cat:{…}}, items:[…], shopping:[…], finance:{spent,earned}, ok:{step:true} }   key = Monday
//   life_month_2027-01    { review:{step:{…}}, plan:{overview:{…}}, ok:{step:true}, dates:[{id,d,t}] }   dates = important days of that month
//   life_year_2027        { vision:{'2027-01':{experience,focus}} }
//   life_goal_<id>        one goal, whatever the pages that show it (yearly, months:['2027-01'])
//   life_book_<id>        one book; assigned to a month, it IS that month's reading goal (id 'book:<id>')
//   life_jar_2026-12-29   { completionId:{t,at} }   piggy bank: one dollar per completion, so a second click adds nothing
//   life_earned_2026-12   { id:{d,n,t} }            money jar: real money earned, n in her currency
// A review is stored in the period it talks about, not in the one where it is written.
(function (root) {
  'use strict';
  var CATS = [['meal', 'Meal Prep'], ['out', 'Going Out'], ['work', 'Work'], ['projects', 'Personal Projects'], ['school', 'School'], ['sport', 'Sport'],
    ['sleep', 'Sleep'], ['reading', 'Reading'], ['finance', 'Finance'], ['growth', 'Personal Growth']].map(function (c) { return { id: c[0], name: c[1] }; });
  var STATUS = ['Not Started', 'In Progress', 'Completed'], BOOK_STATUS = ['To Read', 'Currently Reading', 'Completed'];
  var MORNING = ['Woke up at 7 AM', 'Did yoga', 'Meditated', 'Got ready while listening to my course podcast', 'Planned my day'];
  var EVENING = ['Stopped working at 9 PM', 'Tidied up my space', 'Completed my skincare routine', 'Read', 'Journaled'];
  // Habits of the day, looked at in the evening review. A finished sport session ticks MOVE by itself.
  var MOVE = 'Moved: abs, gym or another sport', DAYTIME = ['Painted or did something creative, 30 min', MOVE, 'Answered all my messages, 10 min'];

  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function keys(prefix) { var o = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(prefix) === 0) o.push(k); } return o.sort(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function catName(id) { return (CATS.filter(function (c) { return c.id === id; })[0] || { name: id }).name; }

  // ---- Dates: local, 'YYYY-MM-DD' and 'YYYY-MM'
  function p2(n) { return ('0' + n).slice(-2); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function date(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +(p[2] || 1), 12); }
  function add(s, n) { var d = date(s); d.setDate(d.getDate() + n); return iso(d); }
  function monday(s) { return add(s, -((date(s).getDay() + 6) % 7)); }
  function days(mon) { return [0, 1, 2, 3, 4, 5, 6].map(function (n) { return add(mon, n); }); }
  function addMonth(m, n) { var d = date(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); }
  // A week belongs to the month that holds most of its days, i.e. the month of its Thursday.
  function monthOf(mon) { return add(mon, 3).slice(0, 7); }
  function weeksOf(m) { var w = monday(m + '-01'), o = []; if (monthOf(w) !== m) w = add(w, 7); while (monthOf(w) === m) { o.push(w); w = add(w, 7); } return o; }

  // ---- Day, week, month and year records
  function rec(kind, id) { return get('life_' + kind + '_' + id, {}); }
  function edit(kind, id, fn) { var r = rec(kind, id); fn(r); set('life_' + kind + '_' + id, r); return r; }
  function read(r, path) { return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, r); }
  function write(kind, id, path, v) {
    return edit(kind, id, function (r) {
      var ks = path.split('.'), last = ks.pop(), o = r;
      ks.forEach(function (k) { o = o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {}; });
      if (v === '' || v == null) delete o[last]; else o[last] = v;
    });
  }

  // ---- Goals and books
  function book(id) { return get('life_book_' + id, null); }
  function books() { return keys('life_book_').map(function (k) { return get(k, null); }).filter(Boolean).sort(function (a, b) { return a.title.localeCompare(b.title); }); }
  function settle(o, f, first, last) {
    // Status and progress always tell the same story.
    if (f.status !== undefined && f.status !== o.status) {
      if (f.status === last) f.progress = 100;
      else if (f.status === first) f.progress = 0;
      else if ((f.progress === undefined ? o.progress : f.progress) === 100) f.progress = 90;
    } else if (f.progress !== undefined && f.progress !== o.progress) f.status = f.progress >= 100 ? last : f.progress > 0 ? undefined : first;
    if (f.status === undefined) delete f.status;
    if (f.progress > 0 && f.progress < 100) f.status = first === 'To Read' ? 'Currently Reading' : 'In Progress';
    Object.keys(f).forEach(function (k) { o[k] = f[k]; });
    if (o.status === last) o.completedAt = o.completedAt || new Date().toISOString(); else delete o.completedAt;
    return o;
  }
  function saveBook(id, f) {
    var b = id ? book(id) : { id: uid(), title: '', author: '', notes: '', status: 'To Read', progress: 0, month: '', year: 0 }; if (!b) return null;
    f = Object.assign({}, f); if (f.month) f.year = +f.month.slice(0, 4);
    settle(b, f, 'To Read', 'Completed'); set('life_book_' + b.id, b); return b;
  }
  function bookGoal(b) {
    return { id: 'book:' + b.id, book: b.id, cat: 'reading', name: 'Read "' + b.title + '"', why: b.why || '', expected: b.expected || '', priority: b.priority || 'Medium',
      status: b.status === 'To Read' ? 'Not Started' : b.status === 'Completed' ? 'Completed' : 'In Progress', progress: b.progress || 0, months: b.month ? [b.month] : [],
      year: b.year || 0, closed: b.closed || {}, completedAt: b.completedAt };
  }
  function goal(id) { if (String(id).indexOf('book:') === 0) { var b = book(id.slice(5)); return b && bookGoal(b); } return get('life_goal_' + id, null); }
  function goals() { return keys('life_goal_').map(function (k) { return get(k, null); }).filter(Boolean).concat(books().map(bookGoal)); }
  function saveGoal(id, f) {
    if (id && String(id).indexOf('book:') === 0) {
      var m = { 'Not Started': 'To Read', 'In Progress': 'Currently Reading', Completed: 'Completed' }, g = {};
      ['progress', 'why', 'expected', 'priority', 'closed'].forEach(function (k) { if (f[k] !== undefined) g[k] = f[k]; });
      if (f.status) g.status = m[f.status];
      return bookGoal(saveBook(id.slice(5), g));
    }
    var o = id ? goal(id) : { id: uid(), cat: 'growth', name: '', why: '', expected: '', priority: 'Medium', status: 'Not Started', progress: 0, year: 0, yearly: false, months: [], closed: {}, created: new Date().toISOString() };
    if (!o) return null;
    settle(o, Object.assign({}, f), 'Not Started', 'Completed'); set('life_goal_' + o.id, o); return o;
  }
  function removeGoal(id) {
    var isBook = String(id).indexOf('book:') === 0;
    localStorage.removeItem(isBook ? 'life_book_' + id.slice(5) : 'life_goal_' + id);
    keys('life_week_').forEach(function (k) { var w = get(k, {}); if (!(w.items || []).some(function (i) { return i.goal === id; })) return; w.items.forEach(function (i) { if (i.goal === id) delete i.goal; }); set(k, w); });
  }
  function rank(g) { return ['High', 'Medium', 'Low'].indexOf(g.priority); }
  // A closed month keeps the state its goals had at that time, even when they go on afterwards.
  function goalsOfMonth(m) {
    return goals().filter(function (g) { return g.months.indexOf(m) >= 0 || (g.closed || {})[m]; }).map(function (g) {
      var c = (g.closed || {})[m]; return c ? Object.assign({}, g, { status: c.status, progress: c.progress, decision: c.decision }) : g;
    }).sort(function (a, b) { return rank(a) - rank(b); });
  }
  function goalsOfYear(y) { return goals().filter(function (g) { return !g.book && g.yearly && g.year === y; }).sort(function (a, b) { return rank(a) - rank(b); }); }
  function outcome(g) { return g.status === 'Completed' ? 'Completed' : g.progress > 0 || g.status === 'In Progress' ? 'Partially completed' : 'Not completed'; }
  function inMonth(id, m, on) {
    if (String(id).indexOf('book:') === 0) return saveBook(id.slice(5), { month: on ? m : '' });
    var g = goal(id), l = g.months.filter(function (x) { return x !== m; }); if (on) l.push(m);
    return saveGoal(id, { months: l.sort() });
  }
  function closeGoal(id, m, carry) {
    var g = goal(id), c = Object.assign({}, g.closed); c[m] = { status: g.status, progress: g.progress, decision: carry ? 'carry' : 'leave' };
    saveGoal(id, { closed: c }); if (carry) inMonth(id, addMonth(m, 1), true);
  }
  function reopenGoal(id, m) {
    var g = goal(id), c = Object.assign({}, g.closed), was = c[m]; delete c[m]; saveGoal(id, { closed: c });
    if (!was || was.decision !== 'carry') return;
    if (g.book) saveBook(g.book, { month: m }); else inMonth(id, addMonth(m, 1), false);
  }

  // ---- Weekly actions: { id, cat, q, text, days:['2026-12-29'], done:{date|'any':true}, goal }
  function items(mon) { return rec('week', mon).items || []; }
  function addItem(mon, f) { var it = Object.assign({ id: uid(), days: [], done: {} }, f); edit('week', mon, function (w) { (w.items = w.items || []).push(it); }); return it; }
  function editItem(mon, id, fn) { edit('week', mon, function (w) { (w.items || []).forEach(function (i) { if (i.id === id) fn(i); }); }); }
  // Deleting something already done keeps its dollar: it was earned.
  function removeItem(mon, id) {
    edit('week', mon, function (w) { w.items = (w.items || []).filter(function (i) { return i.id !== id; }); });
  }
  function itemDay(mon, id, d) {
    editItem(mon, id, function (i) {
      var on = i.days.indexOf(d) >= 0; i.days = i.days.filter(function (x) { return x !== d; }); if (!on) i.days.push(d); i.days.sort();
      // What is no longer planned that day is no longer done that day either.
      Object.keys(i.done).forEach(function (x) { if (x === 'any' ? i.days.length : i.days.indexOf(x) < 0) { delete i.done[x]; reward('item:' + id + '@' + x, false); } });
    });
  }
  function itemDone(mon, id, d, on) { var t; editItem(mon, id, function (i) { t = i.text; if (on) i.done[d] = true; else delete i.done[d]; }); return reward('item:' + id + '@' + d, on, t); }
  function itemsOn(d) { return items(monday(d)).filter(function (i) { return i.days.indexOf(d) >= 0; }); }

  // Another day: the goal or the action keeps its id, so it is never counted twice.
  function moveGoal(d, id, to) {
    if (d === to) return; var g; edit('day', d, function (r) { r.goals = (r.goals || []).filter(function (x) { if (x.id === id) g = x; return x.id !== id; }); });
    // Its place in the old morning plan (main goal, small task…) stays behind: it is chosen again on the new day.
    if (g) delete g.kind;
    if (g) edit('day', to, function (r) { (r.goals = r.goals || []).push(g); });
  }
  function moveItem(mon, id, from, to) {
    var i = items(mon).filter(function (x) { return x.id === id; })[0], w = monday(to); if (!i || from === to) return;
    if (w === mon) return editItem(mon, id, function (x) { x.days = x.days.filter(function (d) { return d !== from && d !== to; }).concat(to).sort(); });
    var left = i.days.filter(function (d) { return d !== from; });
    if (left.length || Object.keys(i.done).length) editItem(mon, id, function (x) { x.days = left; }); else removeItem(mon, id);
    addItem(w, { cat: i.cat, q: i.q, goal: i.goal, text: i.text, days: [to] });
  }
  // What was planned in the last seven days and not done: [{ d, text, goal | item + mon }]
  function openBefore(today) {
    var o = []; for (var n = 7; n > 0; n--) { var d = add(today, -n), mon = monday(d);
      (rec('day', d).goals || []).forEach(function (g) { if (!g.done) o.push({ d: d, text: g.text, goal: g.id }); });
      itemsOn(d).forEach(function (i) { if (!i.done[d]) o.push({ d: d, text: i.text, item: i.id, mon: mon }); }); }
    return o;
  }
  // The days on which something is planned for a goal, from one date on.
  function goalDays(id, from) {
    var o = []; keys('life_week_').forEach(function (k) { (get(k, {}).items || []).forEach(function (i) { if (i.goal === id) i.days.forEach(function (d) { if (d >= from && !i.done[d]) o.push(d); }); }); });
    return o.sort();
  }

  // ---- Important dates, kept in the month they fall in
  function datesOf(m) { return (rec('month', m).dates || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }); }
  function addDate(d, text) { edit('month', d.slice(0, 7), function (r) { (r.dates = r.dates || []).push({ id: uid(), d: d, t: text }); }); }
  function removeDate(m, id) { edit('month', m, function (r) { r.dates = (r.dates || []).filter(function (x) { return x.id !== id; }); }); }

  // ---- To-do list and projects, seen from a day. Nothing is copied: ticking here ticks there.
  // [{ kind: todo | step, id, d (its day), text, sub, done, at (day it was ticked) }]; a step's id is project|list|position.
  var LISTS = ['steps', 'keySteps', 'mainSteps', 'milestones'], DAY = /^\d{4}-\d\d-\d\d$/, OVER = ['Done', 'Terminé'];
  function projects() {
    var l = get('projects', []), n = 0; l.forEach(function (p) { if (p && !p.id) { p.id = 'proj_' + uid(); n++; } }); if (n) set('projects', l); return l;
  }
  function stepOver(k, s) { return k === 'milestones' ? s.status === 'Terminé' : !!s.done; }
  function dayOf(x) { return x ? iso(new Date(x)) : ''; }
  function tasks(today) {
    var o = [], ev = {}; get('planner_events', []).forEach(function (e) { if (e && e.id) ev[e.id] = e; });
    get('todo_tasks', []).forEach(function (t) {
      var d = t.scheduledScope === 'day' ? t.scheduledKey : t.dueDate, e = ev[t.scheduledEventId]; if (!t.title) return;
      // On the calendar with its own line, unless that day went by without it.
      if (e && (e.done || !today || iso(new Date(e.date)) >= today)) return;
      if (e) d = iso(new Date(e.date));
      if (DAY.test(d || '')) o.push({ kind: 'todo', id: t.id, d: d, text: t.title, sub: 'To-do', done: !!t.done, at: t.done ? dayOf(t.updatedAt) : '' });
      else if (t.scheduledScope === 'week' && t.scheduledKey) o.push({ kind: 'todo', id: t.id, week: t.scheduledKey, text: t.title, sub: 'To-do', done: !!t.done });
    });
    projects().forEach(function (p) {
      LISTS.forEach(function (k) { (p[k] || []).forEach(function (s, i) {
        var d = k === 'milestones' ? s.date : s.dueDate, done = stepOver(k, s); if (!s.name || !DAY.test(d || '') || (OVER.indexOf(p.status) >= 0 && !done)) return;
        o.push({ kind: 'step', id: p.id + '|' + k + '|' + i, d: d, text: s.name, sub: p.name || 'Project', done: done, at: s.doneAt || '', dur: parseInt(s.duration, 10) || '' });
      }); });
    });
    return o;
  }
  // Planned that day, or older and ticked that day.
  function tasksOn(d, today, l) { return (l || tasks(today)).filter(function (t) { return t.d === d || (t.done && t.d && t.d < d && t.at === d); }); }
  function lateTasks(today) { return tasks(today).filter(function (t) { return t.d && t.d < today && !t.done; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; }); }
  function onStep(id, fn) {
    var a = id.split('|'), l = projects(), p = l.filter(function (x) { return x.id === a[0]; })[0], s = p && (p[a[1]] || [])[+a[2]]; if (!s) return 0;
    var r = fn(s, a[1], p); set('projects', l); return r || 0;
  }
  function stepDone(id, on, today) {
    var t = onStep(id, function (s, k) { if (k === 'milestones') s.status = on ? 'Terminé' : 'À venir'; else s.done = on; if (on) s.doneAt = today; else delete s.doneAt; return (k === 'milestones' ? 'milestone:' : 'step:') + id.split('|')[0] + '|' + s.name; });
    return t ? reward(t, on, t.split('|').slice(1).join('|')) : 0;
  }
  // to = '' takes the date off: the task stays in its list.
  function moveTask(kind, id, to) {
    if (kind === 'step') return onStep(id, function (s, k) { s[k === 'milestones' ? 'date' : 'dueDate'] = to; });
    var l = get('todo_tasks', []); l.forEach(function (t) { if (t.id !== id) return; t.dueDate = to || null; t.scheduledScope = t.scheduledKey = t.scheduledEventId = null; t.updatedAt = new Date().toISOString(); }); set('todo_tasks', l);
  }
  function deadlines(d) { return projects().filter(function (p) { return p.deadline === d && OVER.indexOf(p.status) < 0; }).map(function (p) { return 'Deadline: ' + p.name; }); }

  // ---- Quarters
  function goalsOfQuarter(y, q) {
    var seen = {}, o = []; [q * 3 - 2, q * 3 - 1, q * 3].forEach(function (n) { goalsOfMonth(y + '-' + p2(n)).forEach(function (g) { if (!seen[g.id]) { seen[g.id] = 1; o.push(goal(g.id) || g); } }); }); return o;
  }

  // ---- Meals of a day: l = lunch, d = dinner; li / di = the recipe chosen in Meal prep, lw = where lunch is eaten.
  function mealsOf(d) {
    var m = (rec('week', monday(d)).meals || {})[d] || {}, M = root.Meal;
    return [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner']].map(function (x) {
      var k = x[0], id = m[k + 'i'], r = id && M && M.recette(id), w = k === 'l' ? m.lw : '';
      return { k: k, name: w === 'School' ? 'Lunch at school' : w === 'Home' ? 'Lunch at home' : x[1], dish: r ? id : '', text: r ? r.t : m[k] || '', where: w || '', eaten: !!(M && M.mange && M.mange(d, k)) };
    }).filter(function (x) { return x.text || x.where; });
  }
  function setMeal(d, k, id, text) { edit('week', monday(d), function (w) { var a = w.meals = w.meals || {}, m = a[d] = a[d] || {}; delete m[k]; delete m[k + 'i']; if (id) m[k + 'i'] = id; else if (text) m[k] = text; if (!Object.keys(m).length) delete a[d]; }); }
  // Portions nobody has claimed yet: in the freezer, plus what will be cooked that week, minus the meals already planned.
  function portionsFree(id, mon, today) {
    var M = root.Meal, n = M.reste(id), s = M.semaine(mon); if (s.plats.indexOf(id) >= 0 && !M.cuisine(mon, id)) n += M.prevu(mon, id);
    var from = monday(today) < mon ? monday(today) : mon;
    for (var d = from; d <= add(mon, 6); d = add(d, 1)) if (d >= today) mealsOf(d).forEach(function (x) { if (x.dish === id && !x.eaten) n--; });
    return Math.max(0, n);
  }

  // extra(date) adds what other modules already planned: [{cat, text, done}]
  function overview(mon, extra) {
    var w = rec('week', mon), plan = w.plan || {}, order = CATS.map(function (c) { return c.id; });
    function group(l) { return order.map(function (c) { return { cat: c, lines: l.filter(function (x) { return x.cat === c; }) }; }).filter(function (g) { return g.lines.length; }); }
    return {
      days: days(mon).map(function (d) {
        var l = (extra ? extra(d) : []).slice(), s = ((plan.sleep || {}).times || {})[d] || {};
        mealsOf(d).forEach(function (x) { l.push({ cat: 'meal', text: x.name + (x.text ? ': ' + x.text : ''), done: x.eaten }); });
        items(mon).forEach(function (i) { if (i.days.indexOf(d) >= 0) l.push({ cat: i.cat, text: i.text, item: i.id, done: !!i.done[d] }); });
        ((plan.work || {}).days || []).forEach(function (x) { if (x === d && !l.some(function (y) { return y.cat === 'work'; })) l.push({ cat: 'work', text: 'Work day' }); });
        if (s.bed || s.wake) l.push({ cat: 'sleep', text: [s.wake && 'up at ' + s.wake, s.bed && 'in bed at ' + s.bed].filter(Boolean).join(', ').replace(/^./, function (c) { return c.toUpperCase(); }) });
        return { date: d, groups: group(l) };
      }),
      any: group(items(mon).filter(function (i) { return !i.days.length; }).map(function (i) { return { cat: i.cat, text: i.text, item: i.id, done: !!i.done.any }; }))
    };
  }

  // ---- Piggy bank
  function jar() {
    var all = {}; keys('life_jar_').forEach(function (k) { var d = k.slice(9), l = get(k, {}); Object.keys(l).forEach(function (id) { if (!all[id]) all[id] = { id: id, date: d, t: l[id].t, at: l[id].at }; }); });
    return Object.keys(all).map(function (id) { return all[id]; });
  }
  // Returns +1, -1 or 0: what really changed in the jar.
  function reward(id, on, label, d) {
    var had = keys('life_jar_').filter(function (k) { return get(k, {})[id]; });
    if (on) {
      if (had.length) return 0;
      var k = 'life_jar_' + (d || iso(new Date())), l = get(k, {}); l[id] = { t: label || '', at: new Date().toISOString() }; set(k, l); return 1;
    }
    had.forEach(function (k) { var l = get(k, {}); delete l[id]; if (Object.keys(l).length) set(k, l); else localStorage.removeItem(k); });
    return had.length ? -1 : 0;
  }
  function jarStats(today) {
    var l = jar(), mon = monday(today), by = {}; l.forEach(function (e) { var m = e.date.slice(0, 7); by[m] = (by[m] || 0) + 1; });
    function n(f) { return l.filter(f).length; }
    return { total: l.length, today: n(function (e) { return e.date === today; }), week: n(function (e) { return e.date >= mon && e.date <= add(mon, 6); }), month: by[today.slice(0, 7)] || 0, byMonth: by, list: l.sort(function (a, b) { return a.at < b.at ? 1 : -1; }) };
  }

  // ---- Money jar: what she writes down as she earns it, plus the weekly amounts typed in the reviews
  function cents(n) { return Math.round(n * 100) / 100; }
  function sum(l) { return cents(l.reduce(function (s, e) { return s + e.n; }, 0)); }
  function earn(o, id) {
    var n = cents(+o.n); if (!(n > 0) || !/^\d{4}-\d\d-\d\d$/.test(o.d || '')) return null;
    if (id) unearn(id); id = id || uid(); var k = 'life_earned_' + o.d.slice(0, 7), l = get(k, {}); l[id] = { d: o.d, n: n, t: o.t || '' }; set(k, l); return id;
  }
  function unearn(id) { keys('life_earned_').forEach(function (k) { var l = get(k, {}); if (!l[id]) return; delete l[id]; if (Object.keys(l).length) set(k, l); else localStorage.removeItem(k); }); }
  function entries() { var o = []; keys('life_earned_').forEach(function (k) { var l = get(k, {}); Object.keys(l).forEach(function (id) { o.push({ id: id, d: l[id].d, n: +l[id].n || 0, t: l[id].t }); }); }); return o; }
  function earnings() {
    var w = keys('life_week_').map(function (k) { return { week: k.slice(10), d: k.slice(10), n: +((get(k, {}).finance || {}).earned || 0) }; }).filter(function (e) { return e.n > 0; });
    return entries().concat(w).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
  }
  function earnedTotal() { return sum(earnings()); }
  function earnedNotes(mon) { return sum(entries().filter(function (e) { return e.d >= mon && e.d <= add(mon, 6); })); }

  // ---- Habits and today's goals
  function habits(part) { return get('habits_' + part, part === 'morning' ? MORNING : part === 'day' ? DAYTIME : EVENING); }
  function habit(d, part, name, on) { edit('day', d, function (r) { var h = r[part] = r[part] || {}; if (on) h[name] = true; else delete h[name]; }); return reward('habit:' + part + ':' + name + '@' + d, on, name); }
  function habitCount(d) { var r = rec('day', d); return Object.keys(r.morning || {}).length + Object.keys(r.evening || {}).length + Object.keys(r.day || {}).length; }
  function dayGoal(d, id, on) { var t; edit('day', d, function (r) { (r.goals || []).forEach(function (g) { if (g.id === id) { g.done = on; t = g.text; } }); }); return reward('goal:' + id, on, t); }
  function addDayGoal(d, text) { edit('day', d, function (r) { (r.goals = r.goals || []).push({ id: uid(), text: text, done: false }); }); }
  function removeDayGoal(d, id) { edit('day', d, function (r) { r.goals = (r.goals || []).filter(function (g) { return g.id !== id; }); }); }

  // ---- Deep work: the hours of her tracking app, { h, m } in the day. Without them, the focus timer of this app.
  function deep(d) { var x = rec('day', d).deep || {}; return x.h == null && x.m == null ? null : Math.round((+x.h || 0) * 60 + (+x.m || 0)); }
  function focus(d) {
    var x = deep(d); if (x != null) return x;
    var l = get('work_sessions', []).filter(function (s) { return iso(new Date(s.date)) === d; }); return l.length ? l.reduce(function (a, s) { return a + (parseInt(s.duration, 10) || 0); }, 0) : null;
  }
  // Only the days that hold something: a long period stays quick.
  function focusSum(from, to) {
    var days = {}, o = null; keys('life_day_').forEach(function (k) { days[k.slice(9)] = 1; }); get('work_sessions', []).forEach(function (s) { days[iso(new Date(s.date))] = 1; });
    Object.keys(days).forEach(function (d) { if (d < from || d > to) return; var x = focus(d); if (x != null) o = (o || 0) + x; }); return o;
  }

  // ---- Figures. No data gives null, never an invented zero.
  function hoursBetween(a, b) { var x = a.split(':'), y = b.split(':'), h = +y[0] + y[1] / 60 - x[0] - x[1] / 60; return h < 0 ? h + 24 : h; }
  function sleepAvg(from, to) {
    var l = get('sleep_log', []).filter(function (e) { var d = String(e.date || e.timestamp || '').slice(0, 10); return d >= from && d <= to && e.hours > 0; });
    return l.length ? l.reduce(function (s, e) { return s + e.hours; }, 0) / l.length : null;
  }
  function sportCount(from, to) {
    var n = root.Sport ? root.Sport.historique().filter(function (o) { return o.fini && o.date >= from && o.date <= to; }).length : 0;
    keys('life_week_').forEach(function (k) { (get(k, {}).items || []).forEach(function (i) { if (i.cat === 'sport') Object.keys(i.done).forEach(function (d) { var x = d === 'any' ? k.slice(10) : d; if (x >= from && x <= to) n++; }); }); });
    get('planner_events', []).forEach(function (e) { if (!e || !e.done || e.sportKey || e.category !== 'Sport') return; var d = iso(new Date(e.date)); if (d >= from && d <= to) n++; });
    return n;
  }
  function metrics(from, to) {
    var h = 0; keys('life_day_').forEach(function (k) { var d = k.slice(9); if (d >= from && d <= to) h += habitCount(d); });
    return { sleep: sleepAvg(from, to), sport: sportCount(from, to), habits: h,
      goals: goals().filter(function (g) { var d = g.completedAt && iso(new Date(g.completedAt)); return d && d >= from && d <= to; }).length };
  }
  function monthRange(m) { return [m + '-01', add(addMonth(m, 1) + '-01', -1)]; }
  function monthMetrics(m) { var r = monthRange(m); return metrics(r[0], r[1]); }
  function money(mon) { var f = rec('week', mon).finance || {}, x = earnedNotes(mon); return { earned: f.earned == null ? x || null : cents(+f.earned + x), spent: f.spent == null ? null : +f.spent }; }
  function monthMoney(m) {
    var o = { earned: null, spent: null }, x = sum(entries().filter(function (e) { return e.d.slice(0, 7) === m; }));
    weeksOf(m).forEach(function (w) { var f = rec('week', w).finance || {}; ['earned', 'spent'].forEach(function (k) { if (f[k] != null) o[k] = cents((o[k] || 0) + +f[k]); }); });
    if (x) o.earned = cents((o.earned || 0) + x);
    return o;
  }

  // ---- First run: her habit lists, and the older "life pillar" goals, brought into the shared goals. The old keys are kept.
  var OLD = { morning: ['Wake up early', 'Drink water', 'Meditate 5min', 'No phone first 30min'], evening: ['No screens after 10pm', 'Journal', 'Prepare tomorrow', 'Lights out before midnight'] };
  var PILLAR = { Business: 'work', Studies: 'school', Health: 'sport', Finance: 'finance', Creation: 'projects', Relationships: 'out', 'Personal Development': 'growth' };
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function setup(today) {
    var s = get('life_setup', {});
    if (!s.habits) {
      ['morning', 'evening'].forEach(function (p) {
        var mine = p === 'morning' ? MORNING : EVENING, cur = get('habits_' + p, []);
        set('habits_' + p, mine.concat(cur.filter(function (h) { return OLD[p].indexOf(h) < 0 && mine.indexOf(h) < 0; })));
      });
      s.habits = true; s.since = today; set('life_setup', s);
    }
    // Painting moved from the evening routine to the habits of the day. The days already ticked keep it.
    if (!s.dayHabits) {
      if (!get('habits_day', null)) set('habits_day', DAYTIME);
      set('habits_evening', habits('evening').filter(function (h) { return h !== 'Painted'; }));
      s.dayHabits = today; set('life_setup', s);
    }
    if (!s.goals && (localStorage.getItem('annual_plans') || localStorage.getItem('monthly_plans') || localStorage.getItem('quarter_plans'))) {
      var take = function (year, plan, month) {
        Object.keys((plan || {}).pillarGoals || {}).forEach(function (p) {
          plan.pillarGoals[p].forEach(function (g) {
            if (!g || !g.text) return;
            var id = 'old' + hash(year + p + g.text), o = goal(id), pr = g.target > 0 ? Math.min(100, Math.round(100 * (g.current || 0) / g.target)) : 0;
            if (!o) {
              o = { id: id, cat: PILLAR[p] || 'growth', name: g.text, why: '', expected: g.target ? 'Target: ' + g.target : '', priority: 'Medium', status: 'Not Started', progress: 0, year: year, yearly: !month, months: [], closed: {} };
              set('life_goal_' + id, settle(o, { progress: pr }, 'Not Started', 'Completed'));
            } else if (pr > o.progress) saveGoal(id, { progress: pr });
            if (month && month < today.slice(0, 7)) { o = goal(id); o.closed[month] = { status: pr >= 100 ? 'Completed' : pr ? 'In Progress' : 'Not Started', progress: pr, decision: 'leave' }; set('life_goal_' + id, o); }
            else if (month) inMonth(id, month, true);
          });
        });
      };
      var a = get('annual_plans', {}), q = get('quarter_plans', {}), m = get('monthly_plans', {});
      Object.keys(a).forEach(function (y) { take(+y, a[y]); });
      Object.keys(q).forEach(function (k) { take(parseInt(k, 10), q[k]); });
      Object.keys(m).forEach(function (k) { var p = k.split('-M'); take(+p[0], m[k], p[0] + '-' + p2(+p[1])); });
      s.goals = true; set('life_setup', s);
    }
    return s;
  }
  // Meals, sport and content are ticked in their own pages too: bring the jar in line with them.
  function syncMeals(since) {
    var n = 0, m = get('repas_manges', {}); Object.keys(m).forEach(function (k) { var d = k.slice(0, 10); if (d >= since) n += reward('meal:' + k, true, 'Meal', d); });
    jar().forEach(function (e) { if (e.id.indexOf('meal:') === 0 && !m[e.id.slice(5)]) n += reward(e.id, false); }); return n;
  }
  function syncContent(since) {
    var n = 0, had = {}; jar().forEach(function (e) { had[e.id] = 1; });
    get('contentos_workspaces', []).forEach(function (w) {
      function each(k, pre, over, when) { get('contentos_ws_' + w.id + '_' + k, []).forEach(function (x) {
        var id = pre + x.id, on = over(x), d = on && dayOf(when(x)); if (on && !had[id] && d >= since) n += reward(id, true, x.title, d); else if (!on && had[id]) n += reward(id, false); }); }
      each('ideas', 'content:', function (x) { return x.status === 'done'; }, function (x) { return x.updatedAt; });
      each('videos', 'video:', function (x) { return x.stage === 'published'; }, function (x) { return x.publishedDate ? x.publishedDate + 'T12:00:00' : x.updatedAt; });
    });
    return n;
  }
  function syncSport() {
    var n = 0, since = get('life_setup', {}).since; if (!since) return 0;
    n = syncMeals(since) + syncContent(since); if (!root.Sport) return n;
    root.Sport.historique().forEach(function (o) { if (o.fini && o.date >= since) n += reward('sport:' + o.cle, true, 'Sport: ' + o.seance.t, o.date); });
    jar().forEach(function (e) { if (e.id.indexOf('sport:') !== 0) return; var o = root.Sport.occ(e.id.slice(6)); if (!o || !o.fini) n += reward(e.id, false); }); return n;
  }

  // ---- Treats she promises herself, reached with the piggy bank
  function treats() { var t = get('life_treats', {}); return Object.keys(t).map(function (id) { return Object.assign({ id: id }, t[id]); }).sort(function (a, b) { return a.at - b.at; }); }
  function saveTreat(id, f) { var t = get('life_treats', {}); id = id || uid(); if (f) t[id] = Object.assign(t[id] || {}, f); else delete t[id]; set('life_treats', t); return id; }

  root.Life = { MOVE: MOVE, DAYTIME: DAYTIME, tasks: tasks, tasksOn: tasksOn, lateTasks: lateTasks, stepDone: stepDone, moveTask: moveTask, deadlines: deadlines, treats: treats, saveTreat: saveTreat, moveGoal: moveGoal, moveItem: moveItem, openBefore: openBefore, goalDays: goalDays, datesOf: datesOf, addDate: addDate, removeDate: removeDate, goalsOfQuarter: goalsOfQuarter, uid: uid, mealsOf: mealsOf, setMeal: setMeal, portionsFree: portionsFree, CATS: CATS, STATUS: STATUS, BOOK_STATUS: BOOK_STATUS, MORNING: MORNING, EVENING: EVENING, get: get, set: set, keys: keys, catName: catName,
    iso: iso, date: date, add: add, monday: monday, days: days, addMonth: addMonth, monthOf: monthOf, weeksOf: weeksOf, rec: rec, edit: edit, read: read, write: write,
    book: book, books: books, saveBook: saveBook, goal: goal, goals: goals, saveGoal: saveGoal, removeGoal: removeGoal, goalsOfMonth: goalsOfMonth, goalsOfYear: goalsOfYear, outcome: outcome,
    inMonth: inMonth, closeGoal: closeGoal, reopenGoal: reopenGoal, items: items, addItem: addItem, editItem: editItem, removeItem: removeItem, itemDay: itemDay, itemDone: itemDone, itemsOn: itemsOn, overview: overview,
    deep: deep, focus: focus, focusSum: focusSum, earn: earn, unearn: unearn, earnings: earnings, earnedTotal: earnedTotal, earnedNotes: earnedNotes, jar: jar, reward: reward, jarStats: jarStats, habits: habits, habit: habit, habitCount: habitCount, dayGoal: dayGoal, addDayGoal: addDayGoal, removeDayGoal: removeDayGoal,
    hoursBetween: hoursBetween, sleepAvg: sleepAvg, metrics: metrics, monthMetrics: monthMetrics, money: money, monthMoney: monthMoney, setup: setup, syncSport: syncSport };
})(typeof window !== 'undefined' ? window : globalThis);
