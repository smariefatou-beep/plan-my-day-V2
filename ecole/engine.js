// École OS — moteur de planification. Logique pure : aucune lecture du DOM ni de localStorage.
// Entrées : curriculum (curriculum.js), state (ta progression), settings (tes préférences), today.
// Sorties : liste d'activités classées, planning sur N jours, statistiques de progression.
// Chargé tel quel par le navigateur (window.SchoolEngine) et par les tests (globalThis).
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- Dates (chaînes 'YYYY-MM-DD', heure locale)
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDay(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function addDays(s, n) { var d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); }
  function weekday(s) { return parseDay(s).getDay(); }
  function diffDays(a, b) { return Math.round((parseDay(b) - parseDay(a)) / 86400000); }
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function niceDay(s, today) {
    if (today) {
      var d = diffDays(today, s);
      if (d === 0) return 'today';
      if (d === 1) return 'tomorrow';
      if (d === -1) return 'yesterday';
    }
    var x = parseDay(s);
    return WD[x.getDay()] + ' ' + x.getDate() + ' ' + MONTHS[x.getMonth()];
  }

  // ---------------------------------------------------------------- Réglages par défaut
  // capacity = minutes de travail possibles ce jour-là, routines comprises.
  function defaultSettings(cur) {
    return {
      v: 1,
      capacity: JSON.parse(JSON.stringify(cur.capacity || { 0: 330, 1: 300, 2: 270, 3: 270, 4: 360, 5: 360, 6: 360 })),
      catchupShare: 0.6,      // part max de la capacité restante donnée au rattrapage quand il y a des cours à préparer
      catchupPerSubject: 120, // minutes max de rattrapage d'une même matière par jour
      horizon: 14,
      timetable: JSON.parse(JSON.stringify(cur.timetable)),
      ttVersion: cur.timetableVersion || 1,
      exams: {},              // assessmentId -> 'YYYY-MM-DD' (remplace la date du calendrier d'examens)
      routinesOff: {},        // routineId -> true
      prepDays: {}            // subjectId -> [weekday, …] (remplace les préférences par défaut)
    };
  }
  function withDefaults(cur, settings) {
    var d = defaultSettings(cur), s = settings || {};
    for (var k in s) if (s[k] !== undefined) d[k] = s[k];
    return d;
  }
  function emptyState() {
    return { v: 1, acts: {}, mastery: {}, assessed: {}, custom: [], overrides: {}, routineLog: {}, pins: {}, extras: [], removed: {}, rewards: { seen: 0, taken: {}, custom: {} } };
  }

  // Date d'une évaluation : celle que tu as saisie, sinon celle du calendrier officiel (curriculum).
  function examDate(settings, ex) {
    if (ex.past) return null;
    return ((settings && settings.exams) || {})[ex.id] || ex.date || null;
  }

  // ---------------------------------------------------------------- Calendrier académique
  function weekStart(cur, n) {
    if (n === 0) return addDays(cur.calendar.weeks[1], -7);
    return cur.calendar.weeks[n] || null;
  }
  // Semaine académique contenant `date` (null avant S1, inBreak pendant une pause).
  function academicWeekOf(cur, date) {
    var best = null;
    for (var n = 1; cur.calendar.weeks[n]; n++) {
      var ws = cur.calendar.weeks[n];
      if (ws && ws <= date) best = n;
    }
    if (best === null) return null;
    var inBreak = diffDays(cur.calendar.weeks[best], date) >= 7;
    return { n: best, inBreak: inBreak };
  }

  // ---------------------------------------------------------------- Activités
  function subjectById(cur, id) {
    for (var i = 0; i < cur.subjects.length; i++) if (cur.subjects[i].id === id) return cur.subjects[i];
    return null;
  }

  // Liste à plat de toutes les activités, avec leurs dates calculées. Une seule fiche par activité :
  // c'est elle qu'affichent la checklist, la semaine, la journée et le Daily de Plan the Day.
  function activities(cur, state, settings) {
    state = state || emptyState();
    settings = withDefaults(cur, settings);
    var out = [], seq = 0;
    var ov = state.overrides || {};
    function finish(a, subj, wk) {
      var o = ov[a.id] || {};
      // `unit` = la case du village (une semaine, ou un chapitre en maths) ; `week` = la semaine
      // du calendrier où la tâche est prévue (`calWeek` d'une tâche ou de son chapitre).
      var wn = a.calWeek || wk.calWeek || wk.n;
      var ws = weekStart(cur, wn);
      a.subject = subj.id;
      a.unit = wk.n;
      a.unitLabel = wk.label || null;
      a.week = wn;
      a.weekTitle = wk.title;
      a.seq = seq++;
      if (o.mins != null) a.mins = o.mins;
      if (o.title) { a.originalTitle = a.title; a.title = o.title; }
      // Tirelire : `paid` = la tâche rapporte-t-elle ? Ton choix prime sur la règle de la matière.
      a.paid = o.pay !== undefined ? o.pay : !(subj.payFromWeek && wk.n < subj.payFromWeek);
      // Retirée par toi (« je ne la fais pas ») : gardée dans la liste, jamais planifiée.
      if ((state.removed || {})[a.id]) a.removed = true;
      // Matière dont l'examen final est passé : ce qui reste devient facultatif.
      if (subj.finished && !a.optional) { a.optional = true; a.finished = true; }
      a.target = ws ? addDays(ws, wn === 0 ? 7 : (subj.prepOffset || 0)) : null;
      if (a.dueOffset != null && ws) a.due = addDays(ws, a.dueOffset);
      if (o.due !== undefined) { a.due = o.due || null; a.dueSrc = o.due ? 'Date entered by you' : a.dueSrc; }
      if (a.due && a.target && a.target > a.due) a.target = a.due;
      // Tâche à jour fixe : prévue ce jour-là, pas avant.
      a.fixedDate = a.dayOffset != null && ws ? addDays(ws, a.dayOffset) : null;
      if (a.fixedDate) a.target = a.fixedDate;
      // Mise à disposition : les manuels sont toujours disponibles ; vidéos, tests et devoirs
      // sont supposés publiés le lundi de leur semaine (la semaine d'avant pour un cours du lundi,
      // préparé le jeudi/dimanche précédent). Marque « bloqué » ce qui n'est pas encore en ligne.
      var online = a.type === 'video' || a.type === 'test' || a.inClass;
      a.release = o.release !== undefined ? o.release :
        (a.fixedDate || (online && ws && wn > 0 ? addDays(ws, subj.prepOffset === 0 ? -7 : 0) : null));
      // Séance en classe (follow-up, séminaire, atelier) : son jour vient de ton emploi du temps.
      a.classDate = null;
      if (a.inClass && ws && wn > 0) {
        (settings.timetable || []).forEach(function (t) {
          if (t.subject === subj.id && t.kind === a.session && t.day != null) {
            var d = addDays(ws, (t.day + 6) % 7);
            if (!a.classDate || d < a.classDate) a.classDate = d;
          }
        });
        if (a.classDate) { a.target = a.classDate; if (a.release > a.classDate) a.release = a.classDate; }
      }
      // Séance datée (semestre 2) : le jour exact vient de l'agenda ESCP.
      if (a.date) { a.classDate = a.target = a.date; a.release = null; }
      if (a.availableFrom && o.release === undefined) a.release = a.availableFrom;
      // Matière sans syllabus : l'étape reste cochable dans son village, sans être planifiée,
      // sauf si tu l'as posée toi-même sur un jour.
      if (subj.awaitingSyllabus && !a.inClass && !a.scheduled && !a.custom && !a.understood && !a.due && !(state.pins || {})[a.id]) {
        a.waiting = true; a.target = null;
      }
      out.push(a);
    }
    cur.subjects.forEach(function (subj) {
      subj.weeks.forEach(function (wk) {
        wk.activities.forEach(function (raw) {
          var a = {}; for (var k in raw) a[k] = raw[k];
          finish(a, subj, wk);
        });
        (state.custom || []).forEach(function (c) {
          if (c.subject === subj.id && c.week === wk.n) {
            var a = {}; for (var k in c) a[k] = c[k];
            a.custom = true;
            finish(a, subj, wk);
          }
        });
      });
    });
    // Révisions d'examen : générées seulement quand tu as saisi la date de l'évaluation.
    cur.assessments.forEach(function (ex) {
      var date = examDate(settings, ex);
      if (!date) return;
      var n = /final/.test(ex.id) ? 4 : (/mid|essay/.test(ex.id) ? 3 : 0);
      for (var k = 1; k <= n; k++) {
        out.push({
          id: 'rev-' + ex.id + '-' + k, type: 'revision', subject: ex.subject, week: null, weekTitle: ex.title,
          title: 'Revision — ' + ex.title + ' (' + k + '/' + n + ')', mins: 45, seq: seq++,
          target: addDays(date, -1), due: addDays(date, -1), dueSrc: 'Before the exam on ' + date,
          release: addDays(date, -10), exam: ex.id, prereq: k > 1 ? ['rev-' + ex.id + '-' + (k - 1)] : []
        });
        if ((state.removed || {})[out[out.length - 1].id]) out[out.length - 1].removed = true;
      }
    });
    return out;
  }

  function indexById(list) { var m = {}; list.forEach(function (a) { m[a.id] = a; }); return m; }

  function statusOf(state, id) {
    var r = (state.acts || {})[id];
    return r ? r.s : 'todo';
  }
  function remainingMins(a, state) {
    var r = (state.acts || {})[a.id];
    if (!r || r.s === 'todo' || r.s === 'blocked') return a.mins;
    if (r.s === 'done') return 0;
    return Math.max(5, Math.round(a.mins * (1 - (r.p || 0) / 100)));
  }

  // Catégorie d'une activité à une date donnée. Jamais « en retard » sans vraie échéance :
  //  missed  = échéance réelle dépassée (test fermé ?) → à vérifier, pas replanifié
  //  behind  = semaine prévue passée, sans échéance dépassée → rattrapage
  function classify(a, state, today) {
    var s = statusOf(state, a.id);
    if (s === 'done') return 'done';
    if (a.removed) return 'removed';
    // Un cours passé ne se rattrape pas : on peut seulement le cocher.
    if (a.attend && a.target && a.target < today) return 'optional';
    // Exercices faits en classe : pas du temps d'étude à planifier, sauf s'ils sont passés (rattrapage).
    if (a.inClass && s !== 'blocked' && (!a.target || a.target >= today)) return 'inclass';
    if (s === 'blocked' || (a.blocked && s !== 'doing')) return 'blocked';
    if (a.viaRoutine) return 'routine';
    if (a.understood) return 'reminder'; // jamais planifiée : c'est le rappel de fin de semaine
    if (a.waiting) return 'waiting';
    if (a.optional) return 'optional';
    if (a.due && a.due < today) return 'missed';
    if (!a.target) return 'open';
    if (a.target < today) return 'behind';
    var d = diffDays(today, a.target);
    if (d <= 7) return 'current';
    if (d <= 14) return 'upcoming';
    return 'future';
  }

  // Rappels « J'ai tout compris » : à partir du samedi de la semaine, tant que la case n'est pas cochée.
  // La plus récente d'abord.
  function understandReminders(cur, state, settings, today) {
    return activities(cur, state, settings).filter(function (a) {
      if (!a.understood || a.removed || statusOf(state, a.id) === 'done') return false;
      return addDays(weekStart(cur, a.week), 5) <= today;
    }).sort(function (x, y) { return y.week - x.week || x.seq - y.seq; });
  }

  // ---------------------------------------------------------------- Routines du jour
  // Ton jardin : les habitudes du curriculum, avec tes changements, plus les tiennes.
  //   settings.habits = { edits: { id -> { title, mins, days, plant } }, removed: { id -> true }, mine: [habitude] }
  function routineList(cur, settings) {
    var h = (settings && settings.habits) || {}, ed = h.edits || {}, rm = h.removed || {};
    return cur.routines.map(function (r) {
      if (!ed[r.id]) return r;
      var o = {}, k; for (k in r) o[k] = r[k]; for (k in ed[r.id]) o[k] = ed[r.id][k]; return o;
    }).concat(h.mine || []).filter(function (r) { return !rm[r.id]; });
  }
  function routinesFor(cur, settings, date) {
    var wd = weekday(date), off = settings.routinesOff || {};
    return routineList(cur, settings).filter(function (r) { return !off[r.id] && r.days.indexOf(wd) !== -1; });
  }
  function routineMinutes(list) {
    return list.reduce(function (s, r) { return s + (r.kind === 'class' || r.optional ? 0 : r.mins); }, 0);
  }

  // Prochaine activité d'une matière dans l'ordre du syllabus (sert à la routine de maths adaptative).
  // `types` (facultatif) limite aux types utiles pour la routine, ex. ['practice', 'reading'].
  function nextInSequence(cur, state, settings, subjectId, today, types) {
    var list = activities(cur, state, settings).filter(function (a) {
      return a.subject === subjectId && !a.inClass && !a.optional && !a.removed && statusOf(state, a.id) !== 'done' &&
        (!types || types.indexOf(a.type) !== -1) &&
        (!a.release || a.release <= today) && a.week != null;
    });
    list.sort(function (x, y) { return x.seq - y.seq; });
    return list[0] || null;
  }

  // ---------------------------------------------------------------- Planificateur
  var TIER_LABEL = { 1: 'Deadline soon', 2: 'Next class', 3: 'Needed for what comes next', 4: 'Catch-up', 5: 'Revision', 6: 'Optional' };

  function buildPlan(cur, state, settings, today, prevPlan) {
    state = state || emptyState();
    settings = withDefaults(cur, settings);
    var H = settings.horizon || 14;
    var acts = activities(cur, state, settings);
    var byId = indexById(acts);
    var subjOf = function (a) { return subjectById(cur, a.subject) || {}; };

    var days = [], dayIdx = {};
    for (var i = 0; i < H; i++) {
      var date = addDays(today, i);
      var rts = routinesFor(cur, settings, date);
      var cap = (settings.capacity || {})[weekday(date)];
      if (cap == null) cap = 180;
      var aw = academicWeekOf(cur, date);
      var day = {
        date: date, weekday: weekday(date), routines: rts, routineMins: routineMinutes(rts),
        capacity: cap, studyCap: Math.max(0, cap - routineMinutes(rts)), load: 0, catchLoad: 0, catchBySubj: {},
        items: [], academicWeek: aw ? aw.n : null, inBreak: aw ? aw.inBreak : false, seminars: []
      };
      days.push(day); dayIdx[date] = i;
    }
    var horizonEnd = days[days.length - 1].date;
    var placedOn = {};   // id -> date
    var conflicts = [];

    var isCandidate = function (a) {
      var c = classify(a, state, today);
      return (c === 'behind' || c === 'current' || c === 'upcoming' || c === 'future' || c === 'open') && remainingMins(a, state) > 0;
    };
    var cls = {};
    acts.forEach(function (a) { cls[a.id] = classify(a, state, today); });

    // Un prérequis bloque tant qu'il est à faire et planifiable mais pas encore placé.
    function prereqReadyBy(a, date) {
      var ps = a.prereq || [];
      for (var i = 0; i < ps.length; i++) {
        var p = byId[ps[i]];
        if (!p) continue;
        var c = cls[p.id];
        if (c === 'done' || c === 'inclass' || c === 'optional' || c === 'routine' || c === 'missed' || c === 'removed') continue;
        if (c === 'blocked') return false;
        if (!placedOn[p.id] || placedOn[p.id] > date) return false;
      }
      return true;
    }
    function released(a, date) { return !a.release || a.release <= date; }
    function hasBlockedPrereq(a) {
      return (a.prereq || []).some(function (pid) { var p = byId[pid]; return p && (cls[p.id] === 'blocked' || hasBlockedPrereq(p)); });
    }
    function fits(day, mins, opts) {
      opts = opts || {};
      var free = day.studyCap - day.load;
      if (opts.catchup) {
        var cap = day.studyCap;
        if (opts.limitShare) cap = Math.floor(day.studyCap * settings.catchupShare);
        if (day.catchLoad + mins > cap && !(day.catchLoad === 0 && mins > cap && free >= mins)) return false;
        if ((day.catchBySubj[opts.subject] || 0) + mins > settings.catchupPerSubject && (day.catchBySubj[opts.subject] || 0) > 0) return false;
      }
      return mins <= free || (day.load === 0 && day.studyCap > 0 && mins > day.studyCap);
    }
    function put(a, day, kind, tier, reason, opts) {
      opts = opts || {};
      var mins = remainingMins(a, state);
      var cost = opts.free ? 0 : mins;
      day.items.push({ id: a.id, mins: mins, kind: kind, tier: tier, reason: reason, inClass: !!opts.free, pinned: !!opts.pinned });
      day.load += cost;
      if (kind === 'catchup') {
        day.catchLoad += cost;
        day.catchBySubj[a.subject] = (day.catchBySubj[a.subject] || 0) + cost;
      }
      placedOn[a.id] = day.date;
    }
    function windowDays(from, to) {
      var res = [];
      days.forEach(function (d) { if (d.date >= from && d.date <= to) res.push(d); });
      return res;
    }
    // Choisit un jour : d'abord les jours préférés de la matière, sinon le plus tôt possible.
    function pickDay(a, from, to, prefs, fitOpts) {
      var win = windowDays(from, to).filter(function (d) { return released(a, d.date) && prereqReadyBy(a, d.date); });
      var mins = remainingMins(a, state);
      if (prefs && prefs.length) {
        for (var i = 0; i < win.length; i++) if (prefs.indexOf(win[i].weekday) !== -1 && fits(win[i], mins, fitOpts)) return { day: win[i], pref: true };
      }
      for (var j = 0; j < win.length; j++) if (fits(win[j], mins, fitOpts)) return { day: win[j], pref: false };
      return null;
    }
    function prefsFor(a) {
      var s = subjOf(a);
      var custom = (settings.prepDays || {})[a.subject];
      if (a.type === 'test' && a.subject === 'EC11') return [6, 5];
      if (a.type === 'test' && a.subject === 'MA11') return [6, 0];
      if (a.subject === 'LE11' && a.type === 'video') return [6];
      return custom || s.prepDays || [];
    }
    function labelOf(a) { var s = subjOf(a); return s.short || a.subject; }

    // Place une activité et, avant elle, ses prérequis encore à faire.
    function placeWithPrereqs(a, from, to, kind, tier, reasonFn, depth) {
      if (placedOn[a.id] || !isCandidate(a)) return !!placedOn[a.id];
      if ((depth || 0) > 15) return false;
      (a.prereq || []).forEach(function (pid) {
        var p = byId[pid];
        if (p && isCandidate(p) && !placedOn[p.id]) {
          placeWithPrereqs(p, from, to, kind === 'deadline' ? 'current' : kind, Math.min(tier, 3), function () {
            return 'Needed for “' + shortTitle(a) + '”';
          }, (depth || 0) + 1);
        }
      });
      var pick = pickDay(a, from, to, prefsFor(a), kind === 'catchup' ? { catchup: true, subject: a.subject, limitShare: true } : null);
      if (!pick) return false;
      put(a, pick.day, kind, tier, reasonFn(pick.day, pick.pref));
      return true;
    }

    // 0a) Tes ajouts personnels : ils prennent leur place dans la journée choisie.
    days.forEach(function (d) {
      d.extras = (state.extras || []).filter(function (x) { return x.date === d.date; });
      d.extras.forEach(function (x) { if (!x.done) d.load += x.mins || 0; });
    });

    // 0b) Ce que tu as placé toi-même sur un jour (« ce mercredi je veux faire ça ») : respecté tel quel.
    Object.keys(state.pins || {}).forEach(function (id) {
      var date = state.pins[id], a = byId[id], i = dayIdx[date];
      if (!a || i == null || placedOn[id] || !isCandidate(a)) return;
      var c = cls[id];
      put(a, days[i], c === 'behind' ? 'catchup' : 'current', 2, 'You chose to do it that day', { pinned: true });
    });

    // 0c) Garder stable ce qui était déjà prévu aujourd'hui (le plan ne se réorganise pas sous tes yeux).
    if (prevPlan && prevPlan.today === today && prevPlan.days && prevPlan.days[today]) {
      prevPlan.days[today].forEach(function (it) {
        var a = byId[it.id];
        if (a && !it.inClass && isCandidate(a) && !placedOn[a.id] && released(a, today)) put(a, days[0], it.kind, it.tier, it.reason);
      });
    }

    // 1) Séances en classe (follow-up, séminaire, atelier) : les exercices se font sur place,
    //    le jour indiqué dans ton emploi du temps (temps de cours, pas d'étude en plus).
    var SESSION = { followup: 'follow-up session', seminar: 'seminar', workshop: 'workshop' };
    days.forEach(function (day) {
      (settings.timetable || []).forEach(function (t) {
        if (!SESSION[t.kind] || t.day !== day.weekday || day.inBreak || day.academicWeek == null) return;
        var subj = subjectById(cur, t.subject);
        if (!subj) return;
        var sem = acts.filter(function (a) { return a.subject === t.subject && a.inClass && a.session === t.kind && a.week === day.academicWeek; })[0];
        var info = { subject: t.subject, kind: t.kind, start: t.start, end: t.end, week: day.academicWeek, activity: sem ? sem.id : null, note: null };
        if (!sem) info.note = subj.byChapter ? null : 'The syllabus has no exercises for this week.';
        else if (cls[sem.id] === 'done') info.note = 'Exercises already done ✓';
        else if (cls[sem.id] === 'inclass' && !placedOn[sem.id]) {
          (sem.prereq || []).forEach(function (pid) {
            var p = byId[pid];
            if (p && isCandidate(p) && !placedOn[p.id]) {
              placeWithPrereqs(p, today, day.date, 'current', 2, function () {
                return 'To watch before your ' + subj.short + ' ' + SESSION[t.kind] + ' (' + niceDay(day.date, today) + ')';
              });
            }
          });
          put(sem, day, 'seminar', 2, 'During your ' + subj.short + ' ' + SESSION[t.kind] + ' — week ' + day.academicWeek, { free: true });
          if (!prereqReadyBy(sem, day.date)) info.note = 'Watch the week ' + day.academicWeek + ' lecture first: the exercises depend on it.';
        }
        day.seminars.push(info);
      });
    });

    // 1b) Cours de langue et tâches à jour fixe : toujours le jour que tu as choisi.
    days.forEach(function (day) {
      acts.forEach(function (a) {
        if (placedOn[a.id] || a.removed) return;
        if (a.attend && a.classDate === day.date && cls[a.id] === 'inclass') {
          put(a, day, 'seminar', 2, (a.start ? a.start + ' to ' + a.end + ' · ' : '') + 'Your ' + subjOf(a).short + ' class — week ' + a.week, { free: true });
        } else if (a.fixedDate === day.date && isCandidate(a)) {
          put(a, day, 'current', 2, 'Your ' + WD[day.weekday] + ' ' + subjOf(a).short + ' slot · week ' + a.week);
        }
      });
    });

    // 1c) Tâche à faire dans sa semaine, sans jour imposé : le jour le moins chargé de cette semaine.
    acts.filter(function (a) { return a.keepInWeek && !placedOn[a.id] && isCandidate(a) && a.target >= today; }).forEach(function (a) {
      var win = windowDays(addDays(a.target, -6), a.target).filter(function (d) { return released(a, d.date); });
      if (!win.length) return;
      win.sort(function (x, y) { return x.load - y.load; });
      put(a, win[0], 'current', 2, 'To do this week · ' + subjOf(a).short + ' week ' + a.week);
    });

    // 2) Échéances réelles dans l'horizon (tests, MyLab, révisions d'examen).
    acts.filter(function (a) { return a.due && a.due >= today && a.due <= horizonEnd && isCandidate(a); })
      .sort(function (x, y) { return x.due < y.due ? -1 : x.due > y.due ? 1 : x.seq - y.seq; })
      .forEach(function (a) {
        var tier = diffDays(today, a.due) <= 3 ? 1 : 2;
        var from = addDays(a.due, -6) > today ? addDays(a.due, -6) : today;
        var ok = placeWithPrereqs(a, from, a.due, 'deadline', tier, function (d, pref) {
          return 'Due ' + niceDay(a.due, today) + (pref ? ' · your usual slot' : '');
        });
        if (!ok && !placedOn[a.id] && hasBlockedPrereq(a)) {
          conflicts.push({ id: a.id, date: null, msg: '“' + shortTitle(a) + '” (' + labelOf(a) + ', due ' + niceDay(a.due, today) + ') is waiting for content marked “not available yet”. Check Blackboard / MyLab.' });
        } else if (!ok && !placedOn[a.id]) {
          // Pas de place : on le met quand même le jour le moins chargé avant l'échéance, et on le signale.
          var win = windowDays(today, a.due).filter(function (d) { return released(a, d.date); });
          if (win.length) {
            win.sort(function (x, y) { return (x.load - x.studyCap) - (y.load - y.studyCap); });
            put(a, win[0], 'deadline', 1, 'Due ' + niceDay(a.due, today) + ' — added even though the day is full');
            conflicts.push({ id: a.id, date: win[0].date, msg: 'Not enough free time before the deadline of “' + shortTitle(a) + '” (' + labelOf(a) + ', ' + niceDay(a.due, today) + '). It stays a priority: lighten that day or give yourself more time.' });
          } else {
            conflicts.push({ id: a.id, date: null, msg: '“' + shortTitle(a) + '” is not available yet before its deadline (' + niceDay(a.due, today) + '). Check Blackboard / MyLab.' });
          }
        }
      });

    // 3) Préparation des cours en cours et à venir — jamais repoussée par le rattrapage.
    acts.filter(function (a) { return (cls[a.id] === 'current' || cls[a.id] === 'upcoming') && isCandidate(a) && !placedOn[a.id]; })
      .sort(function (x, y) { return x.target < y.target ? -1 : x.target > y.target ? 1 : x.seq - y.seq; })
      .forEach(function (a) {
        var s = subjOf(a);
        var end = s.prepOffset === 0 ? addDays(a.target, -1) : a.target;
        if (end < today) end = today;
        // Juste à temps : dans la semaine qui précède l'objectif, pour laisser l'avance au rattrapage.
        var from = addDays(end, -6) > today ? addDays(end, -6) : today;
        var ok = placeWithPrereqs(a, from, end > horizonEnd ? horizonEnd : end, 'current', 2, function (d, pref) {
          return pref ? WD[d.weekday] + ' ' + labelOf(a) + ' block (your routine) · for week ' + a.week
            : labelOf(a) + ' prep, week ' + a.week + ' · target ' + niceDay(a.target, today);
        });
        if (!ok) {
          ok = placeWithPrereqs(a, addDays(end, 1), horizonEnd, 'current', 2, function () {
            return labelOf(a) + ' prep, week ' + a.week + ' — no room before the target, as early as possible after';
          });
        }
      });

    // 4) Rattrapage, réparti sur plusieurs jours et entre les matières.
    var behind = acts.filter(function (a) { return cls[a.id] === 'behind' && isCandidate(a) && !placedOn[a.id]; });
    behind.forEach(function (a) { a._tier = subjOf(a).sequential ? 3 : 4; });
    behind.sort(function (x, y) { return x._tier - y._tier || (x.target < y.target ? -1 : x.target > y.target ? 1 : x.seq - y.seq); });
    // Round-robin par matière pour ne pas faire 5 h de la même chose.
    var queues = {}, order = [];
    behind.forEach(function (a) { if (!queues[a.subject]) { queues[a.subject] = []; order.push(a.subject); } queues[a.subject].push(a); });
    order.sort(function (x, y) { return queues[x][0]._tier - queues[y][0]._tier; });
    days.forEach(function (day) {
      // La prépa des cours est déjà placée : le rattrapage remplit le reste. Les jours qui ont
      // déjà des cours à préparer, il ne prend qu'une part de la capacité, pour garder de l'air.
      var hasCurrentSoon = day.load - day.catchLoad > 0;
      var progress = true;
      while (progress) {
        progress = false;
        for (var q = 0; q < order.length; q++) {
          var queue = queues[order[q]];
          // Garder l'ordre du syllabus : seul le premier élément non placé de chaque matière est candidat…
          for (var k = 0; k < queue.length; k++) {
            var a = queue[k];
            if (placedOn[a.id]) continue;
            if (!released(a, day.date) || !prereqReadyBy(a, day.date)) { if (subjOf(a).sequential) break; continue; }
            if (!fits(day, remainingMins(a, state), { catchup: true, subject: a.subject, limitShare: hasCurrentSoon })) break;
            put(a, day, 'catchup', a._tier, (a._tier === 3 ? 'Catch-up — needed for what comes next (' : 'Catch-up (') + labelOf(a) + ' week ' + a.week + ')');
            progress = true;
            break; // …une activité par matière et par tour.
          }
        }
      }
    });

    // 5) Facultatif : seulement s'il n'y a plus de rattrapage en attente et qu'il reste de la place.
    var backlogLeft = behind.some(function (a) { return !placedOn[a.id]; });
    var opts = backlogLeft ? [] : acts.filter(function (a) { return cls[a.id] === 'optional' && !a.attend && remainingMins(a, state) > 0 && !placedOn[a.id]; });
    days.forEach(function (day) {
      if (day.studyCap - day.load < 40) return;
      for (var i = 0; i < opts.length; i++) {
        var a = opts[i];
        if (placedOn[a.id] || !released(a, day.date)) continue;
        if (remainingMins(a, state) <= day.studyCap - day.load) { put(a, day, 'optional', 6, 'Optional — you have time left that day'); break; }
      }
    });

    // Ordre d'affichage dans la journée : échéances, séminaire, cours, rattrapage, facultatif.
    var KORD = { deadline: 0, seminar: 1, current: 2, catchup: 3, optional: 4 };
    days.forEach(function (d) {
      d.items.sort(function (x, y) { return (KORD[x.kind] - KORD[y.kind]) || (x.tier - y.tier) || (byId[x.id].start && byId[y.id].start ? (byId[x.id].start < byId[y.id].start ? -1 : 1) : 0) || (byId[x.id].seq - byId[y.id].seq); });
      d.over = d.load > d.studyCap;
      delete d.catchBySubj;
    });

    var unscheduled = [];
    acts.forEach(function (a) {
      if (placedOn[a.id] || !isCandidate(a)) return;
      var c = cls[a.id];
      if (c === 'future') return; // pas encore d'actualité : normal
      var why = !released(a, horizonEnd) ? 'Not available yet' :
        (!prereqReadyBy(a, horizonEnd) ? 'Waiting for an earlier step' : 'No room left in the next ' + H + ' days');
      unscheduled.push({ id: a.id, why: why, kind: c });
    });

    var missed = acts.filter(function (a) { return cls[a.id] === 'missed'; }).map(function (a) { return a.id; });
    var blocked = acts.filter(function (a) { return cls[a.id] === 'blocked'; }).map(function (a) { return a.id; });

    var snapshot = {};
    days.forEach(function (d) { snapshot[d.date] = d.items.map(function (it) { return { id: it.id, kind: it.kind, tier: it.tier, reason: it.reason, inClass: it.inClass, pinned: it.pinned }; }); });

    return { today: today, generatedAt: new Date().toISOString(), days: days, byDate: snapshot, unscheduled: unscheduled, conflicts: conflicts, missed: missed, blocked: blocked, acts: byId };
  }

  function shortTitle(a) { var t = a.title || ''; return t.length > 48 ? t.slice(0, 46) + '…' : t; }

  // Activités prévues un jour passé et pas faites : à journaliser comme « manquées » (sans duplication).
  function detectMissed(prevSnapshot, state, today) {
    var out = [];
    if (!prevSnapshot || !prevSnapshot.days) return out;
    Object.keys(prevSnapshot.days).forEach(function (date) {
      if (date >= today) return;
      prevSnapshot.days[date].forEach(function (it) {
        if (statusOf(state, it.id) !== 'done' && !it.inClass) out.push({ id: it.id, date: date });
      });
    });
    return out;
  }

  // ---------------------------------------------------------------- Progression
  function progress(cur, state, settings, today) {
    state = state || emptyState();
    var acts = activities(cur, state, settings);
    var res = {};
    cur.subjects.forEach(function (s) {
      res[s.id] = { subject: s.id, totalMins: 0, doneMins: 0, total: 0, done: 0, doing: 0, behind: 0, behindMins: 0, missed: 0,
        expectedMins: 0, expectedDoneMins: 0, weeks: {}, upcoming: [], mastery: null };
    });
    acts.forEach(function (a) {
      var r = res[a.subject]; if (!r) return;
      var c = classify(a, state, today), st = statusOf(state, a.id);
      if (a.removed) return;
      if (a.optional || a.viaRoutine || a.week == null) {
        if (a.due && c !== 'done' && a.due >= today && diffDays(today, a.due) <= 14) r.upcoming.push(a);
        return;
      }
      var w = r.weeks[a.unit] || (r.weeks[a.unit] = { totalMins: 0, doneMins: 0, total: 0, done: 0 });
      var doneMins = a.mins - remainingMins(a, state);
      r.total++; w.total++;
      r.totalMins += a.mins; w.totalMins += a.mins;
      r.doneMins += doneMins; w.doneMins += doneMins;
      if (st === 'done') { r.done++; w.done++; }
      if (st === 'doing') r.doing++;
      if (c === 'behind') { r.behind++; r.behindMins += remainingMins(a, state); }
      if (c === 'missed') r.missed++;
      if ((a.target && a.target < today) || (a.due && a.due < today)) { r.expectedMins += a.mins; r.expectedDoneMins += doneMins; }
      if (a.due && c !== 'done' && a.due >= today && diffDays(today, a.due) <= 14) r.upcoming.push(a);
    });
    cur.subjects.forEach(function (s) {
      var r = res[s.id];
      r.pct = r.totalMins ? Math.round(100 * r.doneMins / r.totalMins) : 0;
      r.expectedPct = r.totalMins ? Math.round(100 * r.expectedMins / r.totalMins) : 0;
      r.gapMins = r.expectedMins - r.expectedDoneMins;
      r.status = s.noSyllabus ? 'routine' : (r.gapMins <= 30 ? 'on-track' : (r.gapMins <= 240 ? 'watch' : 'attention'));
      var ms = [];
      s.weeks.forEach(function (w) { var m = (state.mastery || {})[s.id + '-w' + pad(w.n)]; if (m != null) ms.push(m); });
      r.mastery = ms.length ? Math.round(10 * ms.reduce(function (x, y) { return x + y; }, 0) / ms.length) / 10 : null;
      r.masteryCount = ms.length;
      r.upcoming.sort(function (x, y) { return x.due < y.due ? -1 : 1; });
    });
    return res;
  }

  // ---------------------------------------------------------------- Tirelire
  // Chaque tâche cochée rapporte quelques dollars selon sa taille. Calculé à partir de ta progression
  // (pas stocké à part) : décocher une case retire ce qu'elle avait rapporté.
  var PAY = [[20, 5], [40, 7], [Infinity, 10]]; // jusqu'à 20 min : 5 $ · jusqu'à 40 min : 7 $ · au-delà : 10 $
  var WEEK_BONUS = 20;      // semaine d'une matière entièrement faite
  function rewardMins(m) { for (var i = 0; i < PAY.length; i++) if ((m || 0) <= PAY[i][0]) return PAY[i][1]; return 0; }
  // [seuil, nom, récompense à t'offrir en vrai, budget en euros]
  var LEVELS = [
    [0, 'Empty piggy bank', '', 0],
    [250, 'Pocket money', 'A small dessert or your favourite drink', 5],
    [600, 'First paycheck', 'A special snack: pastry, bubble tea or ice cream', 8],
    [1100, 'Saver', 'A pretty notebook, pens or a candle', 15],
    [1700, 'Investor', 'A book or magazine you want to read', 20],
    [2400, 'Homeowner', 'A brunch or a trip to the cinema', 25],
    [3200, 'Entrepreneur', 'An accessory or a small piece of clothing', 35],
    [4100, 'Living off investments', 'A self-care moment: manicure, mask, hairdresser', 45],
    [5100, 'Almost a millionaire', 'An outing of your choice with a friend', 60],
    [6200, 'Millionaire', 'The thing you have wanted for ages', 100],
    [7300, 'Finance tycoon', 'Your big end-of-semester reward', 150]
  ];
  // Récompense d'un niveau, avec tes modifications éventuelles (state.rewards.custom).
  function levelReward(state, i) {
    var l = LEVELS[i], c = (((state || {}).rewards || {}).custom || {})[i] || {};
    return { key: i, level: i, at: l[0], name: l[1], text: c.text || l[2], budget: c.budget != null ? c.budget : l[3] };
  }
  // Tes récompenses à toi, en plus de celles des niveaux : un montant à atteindre, un cadeau, un budget.
  function extraRewards(state) {
    return ((((state || {}).rewards || {}).extra) || []).slice().sort(function (x, y) { return x.at - y.at; })
      .map(function (x) { return { key: x.id, id: x.id, at: x.at, name: 'My reward', text: x.text, budget: x.budget, extra: true }; });
  }
  // Récompenses atteintes mais pas encore fêtées (pour la fenêtre « tu peux t'acheter une récompense »).
  function newRewards(state, w) {
    var rw = ((state || {}).rewards || {}), seen = rw.seen || 0, seenX = rw.extraSeen || {}, out = [];
    for (var i = seen + 1; i <= w.level; i++) if (LEVELS[i][2]) out.push(levelReward(state, i));
    extraRewards(state).forEach(function (x) { if (w.total >= x.at && !seenX[x.id]) out.push(x); });
    return out;
  }
  function wallet(cur, state, settings) {
    state = state || emptyState();
    var acts = activities(cur, state, settings);
    var work = 0, routines = 0, extras = 0, bonus = 0, weeks = {};
    acts.forEach(function (a) {
      var part = a.mins ? (a.mins - remainingMins(a, state)) / a.mins : (statusOf(state, a.id) === 'done' ? 1 : 0);
      work += Math.round(part * reward(a));
      if (a.week == null || a.optional || a.viaRoutine || a.removed) return;
      var k = a.subject + '-' + a.unit;
      if (!weeks[k]) weeks[k] = { all: true, any: false };
      // Une tâche sans gain dans la semaine : pas de bonus de semaine complète.
      if (statusOf(state, a.id) !== 'done' || a.paid === false) weeks[k].all = false; else weeks[k].any = true;
    });
    Object.keys(weeks).forEach(function (k) { if (weeks[k].all && weeks[k].any) bonus += WEEK_BONUS; });
    var rmins = {}; cur.routines.forEach(function (r) { rmins[r.id] = r.mins; });
    Object.keys(cur.retiredRoutines || {}).forEach(function (id) { rmins[id] = cur.retiredRoutines[id]; });
    Object.keys(state.routineLog || {}).forEach(function (d) {
      // Le gain est gardé le jour où tu coches (`pay`) : modifier ou supprimer une habitude ne le change pas.
      Object.keys(state.routineLog[d]).forEach(function (rid) { var e = state.routineLog[d][rid]; if (e && e.pay != null) routines += e.pay; else if (rmins[rid] != null) routines += rewardMins(rmins[rid]); });
    });
    (state.extras || []).forEach(function (x) { if (x.done) extras += rewardMins(x.mins); });
    // Mon planning de révision : chaque tâche cochée garde ce qu'elle a rapporté (state.solo.done).
    var revision = 0, sd = (state.solo || {}).done || {};
    Object.keys(sd).forEach(function (k) { revision += (sd[k] && sd[k].pay) || 0; });
    var total = work + routines + extras + bonus + revision, lvl = 0;
    for (var i = 0; i < LEVELS.length; i++) if (total >= LEVELS[i][0]) lvl = i;
    var next = LEVELS[lvl + 1] || null;
    return {
      total: total, work: work, routines: routines, extras: extras, bonus: bonus, revision: revision, weekBonus: WEEK_BONUS,
      level: lvl, levelName: LEVELS[lvl][1], next: next ? { at: next[0], name: next[1] } : null,
      toNext: next ? Math.round(100 * (total - LEVELS[lvl][0]) / (next[0] - LEVELS[lvl][0])) : 100, levels: LEVELS
    };
  }
  function reward(a) { return a.paid === false ? 0 : rewardMins(a.mins); }
  // Semaine terminée : c'est seulement là qu'on peut choisir de ne rien gagner sur une tâche.
  function weekIsPast(cur, n, today) {
    if (n === 0) return true;
    var ws = weekStart(cur, n);
    return !!ws && addDays(ws, 6) < today;
  }

  // ---------------------------------------------------------------- Mutations (pures : renvoient un nouvel état)
  function setStatus(state, id, s, p) {
    var next = JSON.parse(JSON.stringify(state || emptyState()));
    next.acts = next.acts || {};
    if (s === 'todo') delete next.acts[id];
    else next.acts[id] = { s: s, p: s === 'doing' ? (p || 0) : (s === 'done' ? 100 : 0), at: new Date().toISOString() };
    return next;
  }

  root.SchoolEngine = {
    dayStr: dayStr, parseDay: parseDay, addDays: addDays, weekday: weekday, diffDays: diffDays, niceDay: niceDay, WD: WD,
    defaultSettings: defaultSettings, withDefaults: withDefaults, emptyState: emptyState,
    weekStart: weekStart, academicWeekOf: academicWeekOf, subjectById: subjectById,
    activities: activities, statusOf: statusOf, remainingMins: remainingMins, classify: classify,
    routinesFor: routinesFor, routineList: routineList, understandReminders: understandReminders, nextInSequence: nextInSequence,
    buildPlan: buildPlan, detectMissed: detectMissed, progress: progress, setStatus: setStatus, TIER_LABEL: TIER_LABEL,
    wallet: wallet, reward: reward, weekIsPast: weekIsPast, rewardMins: rewardMins, levelReward: levelReward, extraRewards: extraRewards, newRewards: newRewards, examDate: examDate
  };
})(typeof window !== 'undefined' ? window : globalThis);
