// École OS — persistance. Tout passe par localStorage, donc par la synchro Supabase de sync.js
// (chaque clé est poussée vers le cloud automatiquement). Partagé par ecole/index.html et par
// le Daily Planning de Plan the Day : une seule fiche par activité, lue partout.
//
// Clés :
//   school_state     ta progression (statuts, maîtrise, bilan, activités ajoutées, dates modifiées, routines cochées)
//   school_settings  tes préférences (capacité, emploi du temps, dates d'examens…)
//   school_plan      dernier planning généré (instantané, pour garder la journée stable)
//   school_history   journal : fait / défait / manqué — jamais effacé par le planning
(function (root) {
  'use strict';
  var E = root.SchoolEngine, CUR = root.SCHOOL_CURRICULUM;
  // Semestre 1 : school_* · semestre 2 : school2_* (préfixe donné par le curriculum affiché).
  var P = CUR.storage || 'school';
  var KEYS = { state: P + '_state', settings: P + '_settings', plan: P + '_plan', history: P + '_history' };

  // `__schoolStorage` permet aux tests de travailler sur un stockage isolé, jamais sur tes vraies données.
  function ls() { return root.__schoolStorage || root.localStorage; }
  function read(k, def) { try { var v = ls().getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function write(k, v) { try { ls().setItem(k, JSON.stringify(v)); } catch (e) {} }

  function today() { return E.dayStr(new Date()); }
  function getState() { var s = read(KEYS.state, null); var d = E.emptyState(); if (s) for (var k in s) d[k] = s[k]; return d; }
  function saveState(s) { write(KEYS.state, s); }
  function getSettings() {
    var raw = read(KEYS.settings, null);
    // Ancien emploi du temps de départ (jours sans horaires) → ton vrai emploi du temps ESCP.
    // Ce que tu avais ajouté toi-même est gardé, sauf s'il fait doublon.
    if (raw && raw.timetable && (raw.ttVersion || 1) < (CUR.timetableVersion || 1)) {
      var tt = JSON.parse(JSON.stringify(CUR.timetable)), old = CUR.timetableV1Ids || [];
      raw.timetable.forEach(function (t) {
        if (old.indexOf(t.id) !== -1) return;
        if (tt.some(function (u) { return u.subject === t.subject && u.kind === t.kind && u.day === t.day; })) return;
        tt.push(t);
      });
      raw.timetable = tt; raw.ttVersion = CUR.timetableVersion;
      write(KEYS.settings, raw);
    }
    return E.withDefaults(CUR, raw);
  }
  function saveSettings(s) { write(KEYS.settings, s); }
  function getHistory() { return read(KEYS.history, []); }
  function log(ev) {
    var h = getHistory();
    h.push(ev);
    if (h.length > 3000) h = h.slice(h.length - 3000);
    write(KEYS.history, h);
  }

  // Recalcule le planning. Ce qui était prévu un jour passé et pas fait est journalisé « manqué »
  // (une fois), puis replanifié par le moteur — jamais recopié sur plusieurs jours.
  function recompute(opts) {
    opts = opts || {};
    var t = opts.today || today();
    var state = getState(), settings = getSettings();
    var prev = read(KEYS.plan, null);
    if (prev && prev.today && prev.today < t) {
      var missed = E.detectMissed(prev, state, t);
      var hist = getHistory(), seen = {};
      hist.forEach(function (h) { if (h.ev === 'missed') seen[h.id + '@' + h.date] = 1; });
      missed.forEach(function (m) { if (!seen[m.id + '@' + m.date]) log({ t: new Date().toISOString(), ev: 'missed', id: m.id, date: m.date }); });
    }
    var plan = E.buildPlan(CUR, state, settings, t, opts.reset || (prev && prev.lang !== 'en') ? null : (prev && { today: prev.today, days: prev.days }));
    // lang : une journée enregistrée avant le passage à l'anglais est recalculée une fois.
    write(KEYS.plan, { today: t, lang: 'en', generatedAt: plan.generatedAt, days: plan.byDate });
    return plan;
  }

  function setActivity(id, s, p) {
    var before = E.statusOf(getState(), id);
    var next = E.setStatus(getState(), id, s, p);
    saveState(next);
    if (before !== s) log({ t: new Date().toISOString(), ev: s, id: id, p: p || null });
  }
  function setMany(ids, s) {
    var st = getState();
    ids.forEach(function (id) { if (E.statusOf(st, id) !== s) { st = E.setStatus(st, id, s); log({ t: new Date().toISOString(), ev: s, id: id }); } });
    saveState(st);
  }
  function updateState(fn) { var s = getState(); fn(s); saveState(s); }
  function updateSettings(fn) { var s = getSettings(); fn(s); saveSettings(s); }

  function toggleRoutine(date, rid, linkedId) {
    updateState(function (s) {
      s.routineLog = s.routineLog || {};
      var d = s.routineLog[date] || (s.routineLog[date] = {});
      if (d[rid]) { delete d[rid]; return; }
      var r = E.routineList(CUR, getSettings()).filter(function (x) { return x.id === rid; })[0];
      d[rid] = { done: true };
      if (r && r.mins) d[rid].pay = E.rewardMins(r.mins);
      if (linkedId) d[rid].linked = linkedId;
    });
  }

  root.SchoolStore = {
    KEYS: KEYS, today: today, getState: getState, saveState: saveState, getSettings: getSettings, saveSettings: saveSettings,
    getHistory: getHistory, recompute: recompute, setActivity: setActivity, setMany: setMany,
    updateState: updateState, updateSettings: updateSettings, toggleRoutine: toggleRoutine
  };
})(typeof window !== 'undefined' ? window : globalThis);
