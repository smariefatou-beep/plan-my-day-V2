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
    source: 'ESCP calendar (semester 2, read on 29 December 2026)',
    weeks: {
      1: '2027-01-04', 2: '2027-01-11', 3: '2027-01-18', 4: '2027-01-25', 5: '2027-02-01', 6: '2027-02-08',
      7: '2027-03-01', 8: '2027-03-08', 9: '2027-03-15', 10: '2027-03-22', 11: '2027-03-29', 12: '2027-04-05', 13: '2027-04-12'
    },
    breaks: [{ from: '2027-02-15', to: '2027-02-28', label: 'Two weeks without classes between W6 and W7 (15 to 28 February)' }]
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
    var name = s.kind === 'followup' ? 'the follow-up session' : s.kind === 'seminar' ? 'the seminar' : 'class';
    return A(p + '-' + s.kind + (i ? i + 1 : ''), 'inclass', s.kind === 'followup' ? 'Follow-up session' : s.kind === 'seminar' ? 'Seminar' : 'Language class', 'Go to ' + name + ' and take notes', s.mins,
      { step: step, session: s.kind, inClass: true, attend: true, date: s.date, start: s.start, end: s.end, src: 'ESCP calendar' });
  }

  function courseWeek(code, n, sessions) {
    var p = wid(code, n), list = [];
    var fu = sessions.filter(function (s) { return s.kind === 'followup'; }), sem = sessions.filter(function (s) { return s.kind === 'seminar'; });
    function step(id, type, label, title, mins, num, extra) {
      extra = extra || {}; extra.step = num;
      list.push(A(p + '-' + id, type, label, title, mins, extra));
      return p + '-' + id;
    }
    var video = step('video', 'video', 'Video', 'Watch the video and take notes', MINS.video, 1);
    fu.forEach(function (s, i) { list.push(classTask(p, s, i, 2)); });
    var sheet = step('fiche', 'write', 'Course sheet', 'Make my course sheet from my notes', MINS.sheet, 3, { prereq: [video] });
    step('podcast', 'notebooklm', 'Podcast', 'Make the podcast from my course sheet', MINS.podcast, 4, { prereq: [sheet] });
    step('gizmo', 'aiquiz', 'Gizmo quiz', 'Do the Gizmo quiz from my course sheet', MINS.gizmo, 5, { prereq: [sheet] });
    var short = step('courtes', 'fiches', 'Short notes', 'Write my short notes and print them', MINS.short, 6, { prereq: [sheet] });
    step('resume', 'film', 'Summary and video', 'Read my notes, learn my short summary by heart and film myself', MINS.summary, 7, { prereq: [short] });
    sem.forEach(function (s, i) {
      list.push(classTask(p, s, i, 8));
      // La reprise s'ouvre le jour du séminaire, à finir avant la fin de la semaine.
      list.push(A(p + '-reprise' + (i ? i + 1 : ''), 'practice', 'After the seminar', 'Review the seminar slides and do the exercises', MINS.review,
        { step: 9, availableFrom: s.date, scheduled: true, src: 'Your method: after each seminar' }));
    });
    step('quizprof', 'test', 'Professor’s quiz', 'Do the course quiz, on time and without AI', MINS.quiz, 10);
    step('compris', 'understand', 'Understood', 'I understand everything before the end of the week', MINS.understood, 11, { understood: true });
    return list;
  }

  // Langues : les étapes du semestre 1 (cours, notes, révision et quiz du dimanche, Speexx / YouTube),
  // plus la préparation le samedi d'avant, une revue après chaque cours et un quiz Gizmo.
  var LANG = {
    IT: { offset: 0, extra: ['speexx', 'practice', 'Speexx', 'Do 1 h of Speexx', 60] },
    ZH: { offset: 1, extra: ['youtube', 'video', 'YouTube', 'Do some YouTube research', 30] }
  };
  function languageWeek(code, n, sessions) {
    var p = wid(code, n), L = LANG[code], src = 'Your rhythm', monday = CALENDAR.weeks[n], x = L.extra;
    var list = [A(p + '-prep', 'prep', 'Preparation', 'Prepare the lesson for week ' + n, 30, { step: 1, dayOffset: -2, src: src + ': the Saturday before' })];
    sessions.forEach(function (s, i) { list.push(classTask(p, s, i, 2)); });
    list.push(A(p + '-notes', 'write', 'Notes', 'Write up the lesson (notes)', 30, { step: 3, dayOffset: L.offset, src: src }));
    list.push(A(p + '-revue', 'read', 'Review', 'Review the lesson', 15, { step: 4, dayOffset: L.offset, prereq: [p + '-notes'], src: src + ': after each class' }));
    list.push(A(p + '-gizmo', 'aiquiz', 'Gizmo quiz', 'Do the Gizmo quiz on the lesson', 20, { step: 5, keepInWeek: true, availableFrom: plusDays(monday, L.offset + 1), prereq: [p + '-notes'], src: src }));
    list.push(A(p + '-' + x[0], x[1], x[2], x[3], x[4], { step: 6, keepInWeek: true, src: src }));
    list.push(A(p + '-review', 'read', 'Revision', 'Revise the lesson', 30, { step: 7, dayOffset: 6, prereq: [p + '-notes'], src: src + ': Sunday' }));
    list.push(A(p + '-quiz', 'aiquiz', 'Quiz', 'Do the quiz', 15, { step: 8, dayOffset: 6, prereq: [p + '-review'], src: src + ': Sunday' }));
    return list;
  }

  var WAIT = 'Syllabus not received yet. Your classes and the review after each seminar are already on your path; the other steps will join them once the syllabus is added. You can already tick them, or place them on a day yourself.';
  function buildWeeks(s) {
    var all = sessionsOf(s.id), weeks = [];
    Object.keys(CALENDAR.weeks).map(Number).forEach(function (n) {
      var mine = all.filter(function (x) { return x.week === n; });
      if (!mine.length) return;
      weeks.push({
        n: n, title: s.short + ' — week ' + n, topics: [], flags: s.awaitingSyllabus ? [WAIT] : [],
        activities: s.language ? languageWeek(s.id, n, mine) : courseWeek(s.id, n, mine)
      });
    });
    return weeks;
  }

  // ---------------------------------------------------------------- Matières (ta palette)
  // color = ta couleur, soft = teinte claire pour les fonds, ink = version foncée, lisible dessus.
  var LATER = 'The week-by-week programme will come with the syllabus.';
  var SUBJECTS = [
    { id: 'ST11', name: 'Statistics and Probability', short: 'Statistics and Probability', color: '#A3BBDB', soft: '#DBE4F0', ink: '#284367', prepNote: LATER },
    { id: 'LW11', name: 'European Institutions and Comparative Political Systems', short: 'European Institutions', color: '#9693D6', soft: '#DCDBF0', ink: '#2A2768', prepNote: LATER },
    { id: 'AC11', name: 'Managerial Accounting', short: 'Managerial Accounting', color: '#CB96BA', soft: '#EEDDE9', ink: '#602F50', prepNote: LATER },
    { id: 'PS11', name: 'Applied Social Psychology for Managers', short: 'Psychology and Sociology', color: '#AEC891', soft: '#E6EEDD', ink: '#3F5329', prepNote: LATER },
    { id: 'SE11', name: 'Sustainability Seminar', short: 'Sustainability', color: '#9BBCAC', soft: '#DDEEE6', ink: '#28503D', prepNote: LATER },
    { id: 'CO11', name: 'Computer Skills', short: 'Computer Skills', color: '#775B89', soft: '#E7DDEE', ink: '#4C325D', prepNote: LATER + ' Six sessions, about every other week.' },
    { id: 'ZH', name: 'Mandarin Chinese', short: 'Chinese', language: true, color: '#F7A97B', soft: '#FBE0D0', ink: '#6B3E24', prepNote: 'Your rhythm: preparation on Saturday; class, notes and review on Tuesday; revision and quiz on Sunday. One Gizmo quiz and one YouTube research every week.' },
    { id: 'IT', name: 'Italian', short: 'Italian', language: true, color: '#C7D9E6', soft: '#DCE7EF', ink: '#2C4C63', prepNote: 'Your rhythm: preparation on Saturday; class, notes and review on Monday; revision and quiz on Sunday. One Gizmo quiz and 1 h of Speexx every week.' }
  ];
  SUBJECTS.forEach(function (s) {
    s.prepOffset = 6; s.prepDays = [];
    if (!s.language) s.awaitingSyllabus = true;
    s.weeks = buildWeeks(s);
  });

  // ---------------------------------------------------------------- Le petit jardin
  var EVERY = [0, 1, 2, 3, 4, 5, 6];
  var ROUTINES = [
    { id: 's2-maths', title: 'Maths of the day', subject: 'ST11', mins: 30, days: EVERY, daily: true },
    { id: 's2-mandarin', title: 'Mandarin of the day', subject: 'ZH', mins: 20, days: EVERY, daily: true },
    { id: 's2-quiz', title: 'Quiz of the day', mins: 15, days: EVERY, daily: true }
  ];

  var S2 = {
    version: 1, semester: 2, storage: 'school2', term: 'winter / spring 2027', noBilan: true,
    goalText: 'by the end of the semester',
    calendar: CALENDAR, subjects: SUBJECTS, routines: ROUTINES, timetable: [], timetableVersion: 1,
    // Temps d'étude possible par jour, une fois les cours passés (dimanche = 0). Modifiable dans Réglages.
    capacity: { 0: 300, 1: 210, 2: 180, 3: 180, 4: 330, 5: 210, 6: 330 },
    sessions: SUBJECTS.reduce(function (l, s) { return l.concat(sessionsOf(s.id)); }, []),
    assessments: [
      { id: 'IT-s2-exam', subject: 'IT', title: 'Italian final exam', weight: null, when: 'Monday 22 March · 8:15 to 10:15 (ESCP calendar)', date: '2027-03-22', time: '08:15' }
    ]
  };

  var S1 = root.SCHOOL_CURRICULUM;
  S1.semester = 1;
  root.SCHOOL_CURRICULA = { 1: S1, 2: S2 };
  var q = root.location ? String(root.location.search || '') : '';
  root.SCHOOL_CURRICULUM = /[?&]semestre=1\b/.test(q) ? S1 : S2;
})(typeof window !== 'undefined' ? window : globalThis);
