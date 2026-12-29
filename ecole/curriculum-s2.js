// École OS — semestre 2 (hiver / printemps 2027). À charger juste après curriculum.js (semestre 1).
//
// Ce fichier choisit aussi le semestre affiché : le 2 par défaut, le 1 avec « ?semestre=1 ».
// Chaque semestre a ses propres clés de stockage (voir store.js) : rien du semestre 1 n'est touché.
//
// Règles suivies :
//  - Les séances viennent de l'agenda officiel ESCP (relevé le 29/12/2026) : dates et heures de Paris.
//  - Pas encore de syllabus : aucun chapitre ni aucune échéance inventés. Une matière marquée
//    `awaitingSyllabus` garde ses étapes dans son village, mais seuls ses cours et la reprise du
//    séminaire entrent dans le chemin du jour. Retirer la ligne quand son syllabus est importé.
//  - Les durées (`MINS`) sont des estimations, modifiables tâche par tâche dans l'app.
(function (root) {
  'use strict';

  var CALENDAR = {
    source: 'Agenda ESCP (semestre 2, relevé le 29 décembre 2026)',
    weeks: {
      1: '2027-01-04', 2: '2027-01-11', 3: '2027-01-18', 4: '2027-01-25', 5: '2027-02-01', 6: '2027-02-08',
      7: '2027-03-01', 8: '2027-03-08', 9: '2027-03-15', 10: '2027-03-22', 11: '2027-03-29', 12: '2027-04-05', 13: '2027-04-12'
    },
    breaks: [{ from: '2027-02-15', to: '2027-02-28', label: 'Deux semaines sans cours entre S6 et S7 (15 au 28 février)' }]
  };

  // ---------------------------------------------------------------- Séances, matière par matière
  // [début, fin, dates 'MM-JJ'] : une ligne par horaire différent.
  var SESSIONS = {
    ST11: {
      followup: [['14:15', '15:15', '01-04 01-11 01-18 01-25 02-01 02-08 03-01 03-08 03-15 03-22 04-05 04-12']],
      seminar: [['10:15', '11:45', '01-06 01-13 01-20 01-27 02-03 02-10 03-03 03-10 03-17 03-24 04-07 04-14']]
    },
    LW11: {
      followup: [['16:45', '17:45', '01-04 01-11 01-18 01-25 02-01 02-08 03-01 03-08 03-15 03-22 04-05']],
      seminar: [['10:15', '11:45', '01-15 01-22 01-29 02-05 02-12 03-05 03-12 03-19 03-26 04-02 04-09'], ['08:30', '10:00', '01-21']]
    },
    AC11: {
      followup: [['10:30', '11:30', '01-05 01-12 01-19 01-26 02-02 02-09 03-02 03-09 03-16 03-23 03-30 04-06']],
      seminar: [['13:00', '14:30', '01-06 01-13 01-20 01-27 02-03 02-10 03-03 03-10 03-17 03-24 03-31 04-07']]
    },
    PS11: {
      followup: [['11:45', '12:45', '01-05 01-12 01-19 01-26 02-02 02-09 03-02 03-09 03-16 03-23 03-30 04-06']],
      seminar: [['14:45', '16:15', '01-06 01-13 02-03 03-03 03-10 03-17 03-24 03-31 04-07'], ['10:15', '11:45', '01-21'], ['08:30', '10:00', '01-29'], ['10:00', '11:30', '02-11']]
    },
    SE11: { seminar: [['13:00', '14:30', '01-08 01-15 01-22 01-29 02-12 03-05 03-12 03-19 04-02 04-09']] },
    CO11: { seminar: [['14:45', '16:15', '01-15 01-29 02-12 03-12 03-26 04-09']] },
    IT: { language: [['08:15', '10:15', '01-04 01-11 01-18 01-25 02-01 02-08 03-01 03-08 03-15']] },
    ZH: { language: [['13:30', '15:30', '01-05 01-12 01-19 01-26 02-02 02-09 03-02 03-09 03-16']] }
  };

  function toMins(h) { var p = h.split(':'); return +p[0] * 60 + +p[1]; }
  function weekOf(date) { var best = 0; for (var n in CALENDAR.weeks) if (CALENDAR.weeks[n] <= date) best = +n; return best; }
  function plusDays(s, n) { var p = s.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.toISOString().slice(0, 10); }
  function sessionsOf(code) {
    var out = [], src = SESSIONS[code];
    Object.keys(src).forEach(function (kind) {
      src[kind].forEach(function (row) {
        row[2].split(' ').forEach(function (d) {
          var date = '2027-' + d;
          out.push({ subject: code, kind: kind, date: date, start: row[0], end: row[1], week: weekOf(date), mins: toMins(row[1]) - toMins(row[0]) });
        });
      });
    });
    return out.sort(function (a, b) { return a.date + a.start < b.date + b.start ? -1 : 1; });
  }

  // ---------------------------------------------------------------- Ta méthode du semestre 2
  var MINS = { video: 60, sheet: 45, podcast: 15, gizmo: 20, short: 20, summary: 40, review: 60, quiz: 20, understood: 5 };

  function A(id, type, typeLabel, title, mins, extra) {
    var a = { id: id, type: type, typeLabel: typeLabel, title: title, mins: mins };
    for (var k in extra || {}) a[k] = extra[k];
    return a;
  }
  function wid(code, n) { return code + '-s2-w' + (n < 10 ? '0' : '') + n; }
  function classTask(p, s, i, step) {
    var name = s.kind === 'followup' ? 'la séance de suivi' : s.kind === 'seminar' ? 'le séminaire' : 'le cours';
    return A(p + '-' + s.kind + (i ? i + 1 : ''), 'inclass', s.kind === 'followup' ? 'Séance de suivi' : s.kind === 'seminar' ? 'Séminaire' : 'Cours de langue', 'Suivre ' + name + ' et prendre des notes', s.mins,
      { step: step, session: s.kind, inClass: true, attend: true, date: s.date, start: s.start, end: s.end, src: 'Agenda ESCP' });
  }

  function courseWeek(code, n, sessions) {
    var p = wid(code, n), list = [];
    var fu = sessions.filter(function (s) { return s.kind === 'followup'; }), sem = sessions.filter(function (s) { return s.kind === 'seminar'; });
    function step(id, type, label, title, mins, num, extra) {
      extra = extra || {}; extra.step = num;
      list.push(A(p + '-' + id, type, label, title, mins, extra));
      return p + '-' + id;
    }
    var video = step('video', 'video', 'Vidéo', 'Regarder la vidéo et prendre des notes', MINS.video, 1);
    fu.forEach(function (s, i) { list.push(classTask(p, s, i, 2)); });
    var sheet = step('fiche', 'write', 'Fiche de cours', 'Faire ma fiche de cours à partir de mes notes', MINS.sheet, 3, { prereq: [video] });
    step('podcast', 'notebooklm', 'Podcast', 'Faire le podcast à partir de ma fiche', MINS.podcast, 4, { prereq: [sheet] });
    step('gizmo', 'aiquiz', 'Quiz Gizmo', 'Faire le quiz Gizmo à partir de ma fiche', MINS.gizmo, 5, { prereq: [sheet] });
    var short = step('courtes', 'fiches', 'Notes courtes', 'Écrire mes notes courtes et les imprimer', MINS.short, 6, { prereq: [sheet] });
    step('resume', 'film', 'Résumé et vidéo', 'Lire mes notes, apprendre mon petit résumé par cœur et me filmer', MINS.summary, 7, { prereq: [short] });
    sem.forEach(function (s, i) {
      list.push(classTask(p, s, i, 8));
      // La reprise s'ouvre le jour du séminaire, à finir avant la fin de la semaine.
      list.push(A(p + '-reprise' + (i ? i + 1 : ''), 'practice', 'Après le séminaire', 'Revoir les slides du séminaire et faire les exercices', MINS.review,
        { step: 9, availableFrom: s.date, scheduled: true, src: 'Ta méthode : après chaque séminaire' }));
    });
    step('quizprof', 'test', 'Quiz du prof', 'Faire le quiz du cours, dans les temps et sans IA', MINS.quiz, 10);
    step('compris', 'understand', 'Compris', 'J’ai tout compris avant la fin de la semaine', MINS.understood, 11, { understood: true });
    return list;
  }

  // Langues : les étapes du semestre 1 (cours, notes, révision et quiz du dimanche, Speexx / YouTube),
  // plus la préparation le samedi d'avant, une revue après chaque cours et un quiz Gizmo.
  var LANG = {
    IT: { offset: 0, extra: ['speexx', 'practice', 'Speexx', 'Faire 1 h de Speexx', 60] },
    ZH: { offset: 1, extra: ['youtube', 'video', 'YouTube', 'Faire une recherche YouTube', 30] }
  };
  function languageWeek(code, n, sessions) {
    var p = wid(code, n), L = LANG[code], src = 'Ton rythme', monday = CALENDAR.weeks[n], x = L.extra;
    var list = [A(p + '-prep', 'prep', 'Préparation', 'Préparer le cours de la semaine ' + n, 30, { step: 1, dayOffset: -2, src: src + ' : le samedi d’avant' })];
    sessions.forEach(function (s, i) { list.push(classTask(p, s, i, 2)); });
    list.push(A(p + '-notes', 'write', 'Notes', 'Faire le cours (les notes)', 30, { step: 3, dayOffset: L.offset, src: src }));
    list.push(A(p + '-revue', 'read', 'Revue', 'Faire une revue du cours', 15, { step: 4, dayOffset: L.offset, prereq: [p + '-notes'], src: src + ' : après chaque cours' }));
    list.push(A(p + '-gizmo', 'aiquiz', 'Quiz Gizmo', 'Faire le quiz Gizmo du cours', 20, { step: 5, keepInWeek: true, availableFrom: plusDays(monday, L.offset + 1), prereq: [p + '-notes'], src: src }));
    list.push(A(p + '-' + x[0], x[1], x[2], x[3], x[4], { step: 6, keepInWeek: true, src: src }));
    list.push(A(p + '-review', 'read', 'Révision', 'Réviser le cours', 30, { step: 7, dayOffset: 6, prereq: [p + '-notes'], src: src + ' : le dimanche' }));
    list.push(A(p + '-quiz', 'aiquiz', 'Quiz', 'Faire le quiz', 15, { step: 8, dayOffset: 6, prereq: [p + '-review'], src: src + ' : le dimanche' }));
    return list;
  }

  var WAIT = 'Syllabus pas encore reçu. Tes cours et la reprise après le séminaire sont déjà dans ton chemin du jour ; les autres étapes s’y placeront quand le syllabus sera ajouté. Tu peux déjà les cocher, ou les poser toi-même sur un jour.';
  function buildWeeks(s) {
    var all = sessionsOf(s.id), weeks = [];
    Object.keys(CALENDAR.weeks).map(Number).forEach(function (n) {
      var mine = all.filter(function (x) { return x.week === n; });
      if (!mine.length) return;
      weeks.push({
        n: n, title: s.short + ' — semaine ' + n, topics: [], flags: s.awaitingSyllabus ? [WAIT] : [],
        activities: s.language ? languageWeek(s.id, n, mine) : courseWeek(s.id, n, mine)
      });
    });
    return weeks;
  }

  // ---------------------------------------------------------------- Matières (ta palette)
  // color = ta couleur, soft = fond de nuit teinté, ink = version claire, lisible sur ces fonds.
  var LATER = 'Le programme semaine par semaine arrivera avec le syllabus.';
  var SUBJECTS = [
    { id: 'ST11', name: 'Statistics and Probability', short: 'Statistics and Probability', color: '#A3BBDB', soft: '#36415D', ink: '#C6D5E9', prepNote: LATER },
    { id: 'LW11', name: 'European Institutions and Comparative Political Systems', short: 'European Institutions', color: '#9693D6', soft: '#32385C', ink: '#BEBCE6', prepNote: LATER },
    { id: 'AC11', name: 'Managerial Accounting', short: 'Managerial Accounting', color: '#CB96BA', soft: '#3F3955', ink: '#DFBED4', prepNote: LATER },
    { id: 'PS11', name: 'Applied Social Psychology for Managers', short: 'Psychology and Sociology', color: '#AEC891', soft: '#38454B', ink: '#CDDDBB', prepNote: LATER },
    { id: 'SE11', name: 'Sustainability Seminar', short: 'Sustainability', color: '#9BBCAC', soft: '#344252', ink: '#C1D5CC', prepNote: LATER },
    { id: 'CO11', name: 'Computer Skills', short: 'Computer Skills', color: '#775B89', soft: '#40385B', ink: '#C2B5CA', prepNote: LATER + ' Six séances, une semaine sur deux environ.' },
    { id: 'ZH', name: 'Mandarin Chinese', short: 'Chinese', language: true, color: '#F7A97B', soft: '#4A3D46', ink: '#FACAAD', prepNote: 'Ton rythme : préparation le samedi, cours, notes et revue le mardi, révision et quiz le dimanche. Un quiz Gizmo et une recherche YouTube chaque semaine.' },
    { id: 'IT', name: 'Italian', short: 'Italian', language: true, color: '#C7D9E6', soft: '#3E495F', ink: '#DCE7F0', prepNote: 'Ton rythme : préparation le samedi, cours, notes et revue le lundi, révision et quiz le dimanche. Un quiz Gizmo et 1 h de Speexx chaque semaine.' }
  ];
  SUBJECTS.forEach(function (s) {
    s.prepOffset = 6; s.prepDays = [];
    if (!s.language) s.awaitingSyllabus = true;
    s.weeks = buildWeeks(s);
  });

  // ---------------------------------------------------------------- Le petit jardin
  var EVERY = [0, 1, 2, 3, 4, 5, 6];
  var ROUTINES = [
    { id: 's2-maths', title: 'Maths du jour', subject: 'ST11', mins: 30, days: EVERY, daily: true },
    { id: 's2-mandarin', title: 'Mandarin du jour', subject: 'ZH', mins: 20, days: EVERY, daily: true },
    { id: 's2-quiz', title: 'Quiz du jour', mins: 15, days: EVERY, daily: true }
  ];

  var S2 = {
    version: 1, semester: 2, storage: 'school2', term: 'hiver / printemps 2027', noBilan: true,
    goalText: 'd’ici la fin du semestre',
    calendar: CALENDAR, subjects: SUBJECTS, routines: ROUTINES, timetable: [], timetableVersion: 1,
    // Temps d'étude possible par jour, une fois les cours passés (dimanche = 0). Modifiable dans Réglages.
    capacity: { 0: 300, 1: 210, 2: 180, 3: 180, 4: 330, 5: 210, 6: 330 },
    sessions: SUBJECTS.reduce(function (l, s) { return l.concat(sessionsOf(s.id)); }, []),
    assessments: [
      { id: 'IT-s2-exam', subject: 'IT', title: 'Examen final d’italien', weight: null, when: 'Lundi 22 mars · 8 h 15 à 10 h 15 (agenda ESCP)', date: '2027-03-22', time: '08:15' }
    ]
  };

  var S1 = root.SCHOOL_CURRICULUM;
  S1.semester = 1;
  root.SCHOOL_CURRICULA = { 1: S1, 2: S2 };
  var q = root.location ? String(root.location.search || '') : '';
  root.SCHOOL_CURRICULUM = /[?&]semestre=1\b/.test(q) ? S1 : S2;
})(typeof window !== 'undefined' ? window : globalThis);
