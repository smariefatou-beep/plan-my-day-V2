// École OS — tests du semestre 2. Terminal (macOS), depuis ecole/ :
//   jsc curriculum.js curriculum-s2.js engine.js store.js tests-s2.js
(function (root) {
  'use strict';
  var C = root.SCHOOL_CURRICULUM, C1 = root.SCHOOL_CURRICULA[1], E = root.SchoolEngine, S = root.SchoolStore, fails = 0, n = 0;
  var say = root.print || function (s) { console.log(s); };
  function ok(c, name, d) { n++; if (!c) fails++; say((c ? '✅ ' : '❌ ') + name + (c || d === undefined ? '' : '  → ' + JSON.stringify(d))); }
  var st = E.emptyState(), set = E.defaultSettings(C), acts = E.activities(C, st, set), by = {};
  acts.forEach(function (a) { by[a.id] = a; });
  function plan(day, state) { return E.buildPlan(C, state || st, set, day, null); }
  function dayOf(p, id) { var r = null; p.days.forEach(function (d) { d.items.forEach(function (i) { if (i.id === id) r = d.date; }); }); return r; }

  ok(C.semester === 2 && C1.semester === 1 && S.KEYS.state === 'school2_state', '1. Semestre 2 par défaut, avec ses propres clés de stockage');
  ok(Object.keys(by).length === acts.length, '2. Aucun identifiant en double (' + acts.length + ' étapes)');
  var WD = { followup: { ST11: 1, LW11: 1, AC11: 2, PS11: 2 }, language: { IT: 1, ZH: 2 } };
  ok(C.sessions.every(function (s) { var d = E.weekday(s.date); return d >= 1 && d <= 5 && (!WD[s.kind] || WD[s.kind][s.subject] === d) && !(s.date >= '2027-02-15' && s.date <= '2027-02-28'); }), '3. ' + C.sessions.length + ' séances datées, aux bons jours, aucune pendant la pause');

  var p0 = plan('2026-12-29');
  ok(p0.days[0].items.length === 0, '4. Aujourd’hui (29/12) : chemin vide', p0.days[0].items);
  ok(dayOf(p0, 'IT-s2-w01-prep') === '2027-01-02' && dayOf(p0, 'ZH-s2-w01-prep') === '2027-01-02', '5. Italien et chinois : préparation le samedi 2 janvier');
  ok(dayOf(p0, 'ST11-s2-w01-video') === null && by['ST11-s2-w01-video'].waiting, '6. Étapes sans syllabus : visibles, pas planifiées');

  var p1 = plan('2027-01-11');
  ok(p1.days.every(function (d) { return C.sessions.filter(function (s) { return s.date === d.date; }).length === d.items.filter(function (i) { return i.inClass; }).length; }), '7. Chaque séance de l’agenda est sur le chemin, le bon jour');
  var late = [];
  acts.forEach(function (a) { if (/-reprise/.test(a.id) && (a.week === 2 || a.week === 3)) { var d = dayOf(p1, a.id), sun = E.addDays(C.calendar.weeks[a.week], 6); if (!d || d < a.release || d > sun) late.push([a.id, a.release, d]); } });
  ok(!late.length, '8. La reprise tombe après le séminaire et avant la fin de la semaine', late);
  ok(dayOf(p1, 'IT-s2-w02-notes') === '2027-01-11' && dayOf(p1, 'IT-s2-w02-revue') === '2027-01-11' && dayOf(p1, 'ZH-s2-w02-revue') === '2027-01-12' && dayOf(p1, 'ZH-s2-w02-quiz') === '2027-01-17', '9. Langues : notes et revue le jour du cours, quiz le dimanche');
  ok(dayOf(p1, 'ZH-s2-w02-gizmo') > '2027-01-12' && dayOf(p1, 'IT-s2-w02-gizmo') > '2027-01-11', '10. Le quiz Gizmo vient après le cours');
  p1.days.forEach(function (d) { if (d.load > d.studyCap) say('   (journée pleine : ' + d.date + ' ' + d.load + '/' + d.studyCap + ' min)'); });

  var pin = E.emptyState(); pin.pins = { 'ST11-s2-w02-video': '2027-01-14' };
  ok(dayOf(plan('2027-01-11', pin), 'ST11-s2-w02-video') === '2027-01-14', '11. Une étape en attente peut être posée à la main sur un jour');

  function rem(day, s) { return E.understandReminders(C, s || st, set, day).map(function (a) { return a.id; }); }
  ok(rem('2027-01-08').length === 0, '12. Vendredi : pas encore de rappel');
  ok(rem('2027-01-09').length === 5, '12b. Samedi : un rappel par matière de la semaine', rem('2027-01-09'));
  var done = E.setStatus(st, 'ST11-s2-w01-compris', 'done');
  ok(rem('2027-01-12', done).length === 4 && rem('2027-01-12', done).indexOf('ST11-s2-w01-compris') === -1, '13. Le rappel reste la semaine suivante et disparaît une fois coché');
  ok(plan('2027-01-20').days.every(function (d) { return d.items.every(function (i) { return !by[i.id].understood && !(by[i.id].attend && by[i.id].date < '2027-01-20'); }); }), '14. Ni rappel ni cours passé remis dans le chemin');
  ok(acts.every(function (a) { return a.mins > 0; }), '15. Chaque étape a une durée');
  ok(acts.every(function (a) { return a.due == null || a.type === 'revision'; }), '16. Aucune échéance inventée');
  ok(E.academicWeekOf(C, '2027-02-20').inBreak && E.academicWeekOf(C, '2027-04-13').n === 13, '17. Pause de février et semaine 13 reconnues');

  var all = E.emptyState(); acts.forEach(function (a) { all.acts[a.id] = { s: 'done', p: 100 }; });
  say('   Tirelire maximale (hors jardin) : ' + E.wallet(C, all, set).total + ' $');
  ok(E.wallet(C, st, set).total === 0, '18. La tirelire du semestre 2 commence à 0 $');
  var mem = {}; root.__schoolStorage = { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = v; } };
  mem.school_state = '{"acts":{"EC11-w01-video":{"s":"done"}}}';
  S.setActivity('IT-s2-w01-prep', 'done'); S.recompute({ today: '2027-01-02' });
  ok(mem.school_state === '{"acts":{"EC11-w01-video":{"s":"done"}}}' && Object.keys(mem).every(function (k) { return k === 'school_state' || /^school2_/.test(k); }), '19. Cocher au semestre 2 ne touche pas au semestre 1');
  // Petit jardin : ajouter, modifier, supprimer.
  var D = '2027-01-18', ids = function () { return E.routinesFor(C, S.getSettings(), D).map(function (r) { return r.id; }); };
  S.toggleRoutine(D, 's2-quiz');
  var paid = E.wallet(C, S.getState(), S.getSettings()).routines;
  S.updateSettings(function (s) { s.habits = { edits: { 's2-maths': { title: 'Maths, twice', mins: 60 } }, removed: { 's2-quiz': true }, mine: [{ id: 'h-1', title: 'Read', mins: 10, days: [1] }, { id: 'h-2', title: 'Run', mins: 10, days: [2] }] }; });
  ok(ids().join() === 's2-maths,s2-mandarin,h-1', '20. Jardin : habitude ajoutée visible son jour, habitude supprimée absente', ids());
  ok(E.routinesFor(C, S.getSettings(), D)[0].title === 'Maths, twice' && C.routines[0].mins === 30, '21. Jardin : une habitude modifiée ne change pas le programme d’origine');
  ok(paid > 0 && E.wallet(C, S.getState(), S.getSettings()).routines === paid, '22. Jardin : supprimer une habitude garde l’argent gagné', paid);
  S.toggleRoutine(D, 'h-1'); var two = E.wallet(C, S.getState(), S.getSettings()).routines; S.toggleRoutine(D, 'h-1');
  ok(two === paid + E.rewardMins(10) && E.wallet(C, S.getState(), S.getSettings()).routines === paid, '23. Jardin : cocher une habitude à toi paie, décocher reprend', two);
  delete root.__schoolStorage;
  say(fails ? '\n' + fails + ' échec(s) sur ' + n : '\nTous les tests passent (' + n + ' vérifications).');
})(typeof window !== 'undefined' ? window : globalThis);
