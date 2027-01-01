// From life/: jsc ../meal-prep/recettes.js ../meal-prep/store.js store.js steps.js tests.js   (the storage is replaced by a plain object)
(function () {
  var out = typeof print === 'function' ? print : console.log, L = globalThis.Life, ok = 0, ko = 0, mem = {};
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { get length() { return Object.keys(mem).length; }, key: function (i) { return Object.keys(mem)[i]; },
    getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } } });
  function t(n, fn) { mem = {}; try { fn(); ok++; } catch (e) { ko++; out('FAIL ' + n + ': ' + e.message); } }
  function eq(a, b) { a = JSON.stringify(a); b = JSON.stringify(b); if (a !== b) throw new Error(a + ' instead of ' + b); }

  t('weeks: every Monday belongs to one month only', function () {
    var all = []; for (var m = '2026-01'; m < '2028-01'; m = L.addMonth(m, 1)) all = all.concat(L.weeksOf(m));
    for (var i = 1; i < all.length; i++) eq(all[i], L.add(all[i - 1], 7));
    eq(L.weeksOf('2027-01'), ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']); eq(L.monthOf('2026-12-28'), '2026-12');
  });
  t('jar: one dollar per completion, taken back when unchecked', function () {
    eq(L.habit('2026-12-29', 'morning', 'Did yoga', true), 1); eq(L.habit('2026-12-29', 'morning', 'Did yoga', true), 0); eq(L.jar().length, 1);
    eq(L.habit('2026-12-29', 'morning', 'Did yoga', false), -1); eq(L.habit('2026-12-29', 'morning', 'Did yoga', false), 0); eq(L.jar().length, 0);
  });
  t('jar: taken back even another day, and never counted twice between two devices', function () {
    L.reward('x', true, 'X', '2026-12-28'); eq(L.reward('x', true, 'X', '2026-12-29'), 0);
    L.set('life_jar_2026-12-29', { x: { t: 'X', at: '' } }); eq(L.jarStats('2026-12-29').total, 1); eq(L.reward('x', false), -1); eq(L.jar().length, 0);
  });
  t('jar: day, week and month totals', function () {
    L.reward('a', true, '', '2026-12-29'); L.reward('b', true, '', '2026-12-28'); L.reward('c', true, '', '2026-12-01'); var s = L.jarStats('2026-12-29'); eq([s.today, s.week, s.month, s.total], [1, 2, 3, 3]);
  });
  t('goal set for January in the year plan shows up in January, once', function () {
    var g = L.saveGoal(null, { name: 'Run 5 km', cat: 'sport', year: 2027, yearly: true, months: ['2027-01'] });
    eq(L.goalsOfMonth('2027-01').length, 1); eq(L.goalsOfMonth('2027-02').length, 0); L.saveGoal(g.id, { progress: 50 });
    eq(L.goalsOfYear(2027)[0].status, 'In Progress'); eq(L.goalsOfMonth('2027-01')[0].progress, 50); eq(L.keys('life_goal_').length, 1);
  });
  t('status and progress agree', function () {
    var g = L.saveGoal(null, { name: 'A' }); eq(L.saveGoal(g.id, { status: 'Completed' }).progress, 100); eq(!!L.goal(g.id).completedAt, true);
    eq(L.saveGoal(g.id, { status: 'In Progress' }).progress, 90); eq(L.goal(g.id).completedAt, undefined); eq(L.saveGoal(g.id, { progress: 0 }).status, 'Not Started');
    eq(L.saveGoal(g.id, { status: 'In Progress' }).status, 'In Progress'); eq(L.goal(g.id).progress, 0); eq(L.saveGoal(g.id, { progress: 100 }).status, 'Completed');
    eq(L.saveGoal(g.id, { status: 'Not Started', progress: 100 }).progress, 0);
  });
  t('book: the month assigned makes the reading goal, both ways', function () {
    var b = L.saveBook(null, { title: 'Atomic Habits', month: '2027-01' }), g = L.goalsOfMonth('2027-01')[0];
    eq(g.name, 'Read "Atomic Habits"'); eq(b.year, 2027); eq(L.keys('life_goal_').length, 0);
    L.saveGoal(g.id, { status: 'Completed' }); eq(L.book(b.id).status, 'Completed'); eq(L.monthMetrics(L.iso(new Date()).slice(0, 7)).goals, 1);
    L.saveBook(b.id, { month: '2027-03' }); eq(L.goalsOfMonth('2027-01').length, 0); eq(L.goalsOfMonth('2027-03').length, 1);
  });
  t('unfinished goal: carried over or left, the closed month keeps its state', function () {
    var g = L.saveGoal(null, { name: 'A', months: ['2027-01'], progress: 25 }); L.closeGoal(g.id, '2027-01', true); L.saveGoal(g.id, { status: 'Completed' });
    eq(L.outcome(L.goalsOfMonth('2027-01')[0]), 'Partially completed'); eq(L.goalsOfMonth('2027-02')[0].status, 'Completed');
    L.reopenGoal(g.id, '2027-01'); eq(L.goalsOfMonth('2027-02').length, 0); eq(L.goalsOfMonth('2027-01')[0].status, 'Completed');
    var b = L.saveBook(null, { title: 'B', month: '2027-01' }); L.closeGoal('book:' + b.id, '2027-01', true); eq(L.book(b.id).month, '2027-02'); eq(L.goalsOfMonth('2027-01').length, 2);
    L.reopenGoal('book:' + b.id, '2027-01'); eq(L.book(b.id).month, '2027-01');
  });
  t('week action: same entry in the overview and in the day', function () {
    var mon = '2026-12-28', i = L.addItem(mon, { cat: 'school', text: 'Prepare Economics' }); eq(L.overview(mon).any[0].lines[0].text, 'Prepare Economics');
    L.itemDay(mon, i.id, '2026-12-29'); L.itemDay(mon, i.id, '2026-12-28'); eq(L.itemsOn('2026-12-29').length, 1); eq(L.itemDone(mon, i.id, '2026-12-29', true), 1);
    var o = L.overview(mon); eq(o.any, []); eq([o.days[0].groups[0].lines[0].done, o.days[1].groups[0].lines[0].done], [false, true]);
    L.itemDay(mon, i.id, '2026-12-29'); eq(L.jar().length, 0); L.itemDone(mon, i.id, '2026-12-28', true); L.removeItem(mon, i.id); eq(L.jar().length, 1); eq(L.items(mon), []);
  });
  t('overview: meals, work days and sleep times, Monday to Sunday', function () {
    var m = '2026-12-28'; L.write('week', m, 'meals.' + m + '.l', 'Fajitas'); L.write('week', m, 'plan.work.days', [m]); L.write('week', m, 'plan.sleep.times.' + m + '.bed', '22:30');
    var o = L.overview(m, function () { return [{ cat: 'sport', text: 'Legs' }]; }); eq(o.days.length, 7); eq(o.days[0].groups.map(function (g) { return g.cat; }), ['meal', 'work', 'sport', 'sleep']); eq(o.days[1].groups.length, 1);
  });
  t('money: the month adds up its weeks, and nothing recorded stays empty', function () {
    eq(L.monthMoney('2027-01'), { earned: null, spent: null }); L.write('week', '2027-01-04', 'finance.spent', 40.5); L.write('week', '2027-01-25', 'finance.spent', 10); L.write('week', '2027-02-01', 'finance.spent', 99);
    L.write('week', '2027-01-11', 'finance.earned', 0); eq(L.monthMoney('2027-01'), { earned: 0, spent: 50.5 });
  });
  t('figures', function () {
    eq(L.sleepAvg('2026-12-01', '2026-12-31'), null); L.set('sleep_log', [{ date: '2026-12-02', hours: 7 }, { date: '2026-12-03', hours: 8 }, { date: '2027-01-02', hours: 1 }]); eq(L.monthMetrics('2026-12').sleep, 7.5);
    L.habit('2026-12-02', 'evening', 'Read', true); eq(L.monthMetrics('2026-12').habits, 1); eq(L.hoursBetween('23:30', '07:00'), 7.5);
  });
  t('first run: her habits first, her own additions kept, defaults replaced', function () {
    L.set('habits_morning', ['Wake up early', 'Drink water', 'Stretch']); L.setup('2026-12-29'); eq(L.habits('morning'), L.MORNING.concat('Stretch')); eq(L.habits('evening'), L.EVENING);
    L.set('habits_morning', ['Stretch']); L.setup('2026-12-30'); eq(L.habits('morning'), ['Stretch']);
  });
  t('habits of the day: painting leaves the evening, her own lists stay', function () {
    L.set('life_setup', { habits: true, since: '2026-12-29' }); L.set('habits_evening', ['Painted', 'Read', 'Tea']); L.setup('2027-01-01');
    eq(L.habits('evening'), ['Read', 'Tea']); eq(L.habits('day'), L.DAYTIME); eq(L.get('life_setup', {}).dayHabits, '2027-01-01');
    L.set('habits_evening', ['Painted']); L.set('habits_day', ['Walk']); L.setup('2027-01-02'); eq(L.habits('evening'), ['Painted']); eq(L.habits('day'), ['Walk']);
    L.habit('2027-01-02', 'day', 'Walk', true); eq(L.habitCount('2027-01-02'), 1); eq(L.metrics('2027-01-01', '2027-01-03').habits, 1);
  });
  t('a goal moved to another day is free to take a new place', function () {
    L.edit('day', '2027-01-01', function (r) { r.goals = [{ id: 'a', text: 'Call', done: false, kind: 'main', dur: '1h' }]; }); L.moveGoal('2027-01-01', 'a', '2027-01-02');
    eq(L.rec('day', '2027-01-01').goals, []); eq(L.rec('day', '2027-01-02').goals, [{ id: 'a', text: 'Call', done: false, dur: '1h' }]);
  });
  t('first run: older goals become one goal, not one per level', function () {
    var pg = { Business: [{ text: 'Revenue', current: 50, target: 100 }] };
    L.set('annual_plans', { 2026: { pillarGoals: pg } }); L.set('quarter_plans', { '2026-Q4': { pillarGoals: pg } }); L.set('monthly_plans', { '2026-M11': { pillarGoals: pg }, '2026-M12': { pillarGoals: pg } });
    L.setup('2026-12-29'); eq(L.goals().length, 1); var g = L.goals()[0]; eq([g.cat, g.progress, g.yearly, g.months], ['work', 50, true, ['2026-12']]); eq(L.goalsOfMonth('2026-11').length, 1);
    L.removeGoal(g.id); L.setup('2026-12-29'); eq(L.goals().length, 0); eq(L.get('annual_plans')[2026].pillarGoals, pg);
  });
  t('deleting a goal keeps its actions', function () { var g = L.saveGoal(null, { name: 'A' }); L.addItem('2026-12-28', { cat: 'work', text: 'x', goal: g.id }); L.removeGoal(g.id); eq(L.items('2026-12-28')[0].goal, undefined); });
  t('steps: the asked order, and the reading page only when needed', function () {
    var S = globalThis.LifeSteps; eq(S.week('2027-01-04').map(function (s) { return s.id; }), ['r-general', 'r-meal', 'r-out', 'r-work', 'r-projects', 'r-school', 'r-sport', 'r-sleep', 'out', 'meal', 'outfits', 'work', 'projects', 'school', 'sport', 'sleep', 'finance', 'overview']);
    L.saveBook(null, { title: 'B', month: '2027-01' }); eq(S.week('2027-01-04').length, 19); eq(S.next('week', '2027-01-04').id, 'r-general');
    L.write('week', '2027-01-04', 'ok.r-general', true); eq(S.next('week', '2027-01-04').id, 'r-meal'); eq(S.month('2027-01').length, 15);
  });
  t('meals: planned meals claim portions, eaten ones leave the freezer', function () {
    var M = globalThis.Meal, w = '2026-12-28'; M.choisir(w, 'fajitas'); M.prevoir(w, 'fajitas', 3); eq(L.portionsFree('fajitas', w, w), 3);
    L.setMeal('2026-12-29', 'd', 'fajitas'); eq(L.portionsFree('fajitas', w, w), 2); M.cuisiner(w, 'fajitas', true); eq([L.portionsFree('fajitas', w, w), M.reste('fajitas')], [2, 3]);
    M.manger('2026-12-29', 'd', 'fajitas', true); eq([L.portionsFree('fajitas', w, w), M.reste('fajitas'), L.mealsOf('2026-12-29')[0].eaten], [2, 2, true]);
    eq(L.portionsFree('fajitas', '2027-01-04', '2026-12-30'), 2); L.setMeal('2026-12-29', 'd', '', 'Soup'); eq(L.mealsOf('2026-12-29')[0].text, 'Soup');
  });
  t('another day: goals and actions move without being doubled', function () {
    var w = '2027-03-01', i = L.addItem(w, { cat: 'out', text: 'Dinner', days: ['2027-03-02', '2027-03-04'] });
    L.moveItem(w, i.id, '2027-03-02', '2027-03-03'); eq(L.items(w)[0].days, ['2027-03-03', '2027-03-04']);
    L.moveItem(w, i.id, '2027-03-04', '2027-03-09'); eq([L.items(w)[0].days, L.itemsOn('2027-03-09').length], [['2027-03-03'], 1]);
    L.moveItem(w, i.id, '2027-03-03', '2027-03-10'); eq([L.items(w).length, L.itemsOn('2027-03-10').length], [0, 1]);
    L.addDayGoal('2027-03-02', 'Photos'); var g = L.rec('day', '2027-03-02').goals[0]; eq(L.openBefore('2027-03-05').map(function (x) { return x.text; }), ['Photos']);
    L.moveGoal('2027-03-02', g.id, '2027-03-05'); eq([L.rec('day', '2027-03-02').goals.length, L.rec('day', '2027-03-05').goals[0].id === g.id, L.openBefore('2027-03-05').length], [0, true, 0]);
  });
  t('dates of a month, goals of a quarter, days of a goal', function () {
    L.addDate('2027-05-20', 'Exam'); L.addDate('2027-05-03', 'Birthday'); eq(L.datesOf('2027-05').map(function (x) { return x.t; }), ['Birthday', 'Exam']);
    L.removeDate('2027-05', L.datesOf('2027-05')[0].id); eq(L.datesOf('2027-05').length, 1);
    var g = L.saveGoal(null, { name: 'Two months', months: ['2028-04', '2028-05'] }); eq([L.goalsOfQuarter(2028, 2).length, L.goalsOfQuarter(2028, 3).length], [1, 0]);
    L.addItem('2028-04-03', { cat: 'growth', goal: g.id, text: 'Step', days: ['2028-04-05'] }); eq([L.goalDays(g.id, '2028-04-01'), L.goalDays(g.id, '2028-04-06')], [['2028-04-05'], []]);
  });
  t('money jar: notes and weekly amounts add up, each in its month', function () {
    var before = L.earnedTotal(), id = L.earn({ d: '2029-01-31', n: '120.50', t: 'Website' }); L.earn({ d: '2029-02-01', n: 30 }); L.write('week', '2029-01-29', 'finance.earned', 10);
    eq([L.earnedTotal() - before, L.earnedNotes('2029-01-29'), L.money('2029-01-29').earned], [160.5, 150.5, 160.5]);
    eq([L.monthMoney('2029-01').earned, L.monthMoney('2029-02').earned], [120.5, 40]);
    eq([L.earn({ d: '2029-01-31', n: 0 }), L.earn({ d: '', n: 5 })], [null, null]);
    L.earn({ d: '2029-03-02', n: 100, t: 'Website' }, id); eq([L.earnedTotal() - before, L.monthMoney('2029-01').earned, L.monthMoney('2029-03').earned], [140, null, 100]);
    L.unearn(id); eq(L.earnedTotal() - before, 40);
  });
  t('deep work: hours typed by hand win over the timer, a week adds up, nothing typed stays empty', function () {
    L.set('work_sessions', [{ date: '2030-01-08T10:00:00', duration: 25 }, { date: '2030-01-09T10:00:00', duration: 40 }]);
    L.write('day', '2030-01-08', 'deep.h', 3); L.write('day', '2030-01-08', 'deep.m', 20); L.write('day', '2030-01-10', 'deep.h', 0);
    eq([L.focus('2030-01-08'), L.focus('2030-01-09'), L.focus('2030-01-10'), L.focus('2030-01-11')], [200, 40, 0, null]);
    eq([L.focusSum('2030-01-07', '2030-01-13'), L.focusSum('2030-02-01', '2030-02-03')], [240, null]);
    L.write('day', '2030-01-08', 'deep.h', ''); L.write('day', '2030-01-08', 'deep.m', ''); eq(L.focus('2030-01-08'), 25);
  });
  t('to-dos, project steps and milestones show on their day, are ticked there and pay once', function () {
    L.set('todo_tasks', [{ id: 'a', title: 'Call', dueDate: '2031-03-05' }, { id: 'b', title: 'Old', dueDate: '2031-03-01' }, { id: 'c', title: 'No date' }, { id: 'w', title: 'Week', scheduledScope: 'week', scheduledKey: '2031-03-03' }, { id: 'e', title: 'On calendar', dueDate: '2031-03-05', scheduledEventId: 'ev' }]);
    L.set('planner_events', [{ id: 'ev', name: 'On calendar', date: '2031-03-05T12:00:00' }]);
    L.set('projects', [{ id: 'p', name: 'Site', status: 'Active', deadline: '2031-03-20', steps: [{ name: 'Draft', dueDate: '2031-03-05', duration: '30' }], milestones: [{ name: 'Online', date: '2031-03-05', status: 'À venir' }] }, { id: 'q', name: 'Over', status: 'Done', steps: [{ name: 'Left', dueDate: '2031-03-01' }] }]);
    var d = '2031-03-05', names = function (l) { return l.map(function (x) { return x.text; }); };
    eq([names(L.tasksOn(d, d)), names(L.lateTasks(d)), L.tasks(d).filter(function (x) { return x.week; }).length, L.deadlines('2031-03-20')], [['Call', 'Draft', 'Online'], ['Old'], 1, ['Deadline: Site']]);
    eq([L.stepDone('p|steps|0', true, d), L.stepDone('p|steps|0', true, d), L.stepDone('p|milestones|0', true, d), L.jar().length], [1, 0, 1, 2]);
    eq([L.get('projects')[0].milestones[0].status, L.stepDone('p|milestones|0', false, d), L.get('projects')[0].milestones[0].status], ['Terminé', -1, 'À venir']);
    L.moveTask('todo', 'b', d); L.moveTask('step', 'p|steps|0', '2031-03-09'); eq([names(L.tasksOn(d, d)), L.lateTasks(d).length, L.get('projects')[0].steps[0].dueDate], [['Call', 'Old', 'Online'], 0, '2031-03-09']);
    L.moveTask('todo', 'a', ''); eq([L.get('todo_tasks').length, names(L.tasksOn(d, d))], [5, ['Old', 'Online']]);
  });
  t('meals and content ticked in their own pages reach the jar once, and leave it when unticked', function () {
    L.set('life_setup', { since: '2031-03-01' }); L.set('repas_manges', { '2031-03-02|d': 'x', '2031-02-02|d': 'x' });
    L.set('contentos_workspaces', [{ id: 'w' }]); L.set('contentos_ws_w_ideas', [{ id: 'i', title: 'Idea', status: 'done', updatedAt: '2031-03-02T10:00:00' }, { id: 'j', title: 'No', status: 'todo' }]);
    L.set('contentos_ws_w_videos', [{ id: 'v', title: 'Video', stage: 'published', publishedDate: '2031-03-03' }]);
    eq([L.syncSport(), L.syncSport(), L.jar().length], [3, 0, 3]); L.set('repas_manges', {}); eq([L.syncSport(), L.jar().length], [-1, 2]);
  });
  t('treats: kept in order of amount, marked when enjoyed, removed', function () {
    var a = L.saveTreat(null, { t: 'Brunch', at: 100 }), b = L.saveTreat(null, { t: 'Book', at: 50 }); L.saveTreat(b, { got: '2031-03-02' });
    eq(L.treats().map(function (x) { return x.t + (x.got || ''); }), ['Book2031-03-02', 'Brunch']); L.saveTreat(a, null); eq(L.treats().length, 1);
  });
  out(ok + ' ok, ' + ko + ' failed');
})();
