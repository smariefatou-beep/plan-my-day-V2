// École OS — curriculum structuré, extrait des syllabus officiels ESCP BIM B1 Fall 2026/2027.
// C'est la SOURCE DE VÉRITÉ de ce qu'il faut apprendre. On n'y stocke jamais de progression :
// la progression vit dans localStorage ('school_state'), le planning est recalculé par engine.js.
//
// Règles suivies :
//  - Chapitres et ordre repris des syllabus, intitulés traduits en français (titres de livres gardés).
//  - Aucune échéance inventée : `due` n'existe que si le syllabus (ou ta routine, quand tu l'as
//    explicitement donnée) la fixe. Sinon l'activité a seulement une semaine prévue.
//  - Les durées (`mins`) sont des estimations, sauf mention du syllabus (vidéo ~30 min, MyLab 30–60 min…).
//  - `flags` signale ce qui reste à confirmer (date, répartition, disponibilité).
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- Calendrier
  // Seul le syllabus IR11 donne les dates des semaines (lundis). Tous les cours BIM B1 Fall
  // suivent la même grille de 11 semaines ; on réutilise donc ces dates pour toutes les matières.
  // Entre S6 (12/10) et S7 (02/11) : deux semaines sans cours (midterms / vacances).
  var CALENDAR = {
    source: 'IR11 syllabus (dates of weeks 1 to 11)',
    weeks: {
      1: '2026-09-07', 2: '2026-09-14', 3: '2026-09-21', 4: '2026-09-28', 5: '2026-10-05',
      6: '2026-10-12', 7: '2026-11-02', 8: '2026-11-09', 9: '2026-11-16', 10: '2026-11-23', 11: '2026-11-30'
    },
    breaks: [{ from: '2026-10-19', to: '2026-11-01', label: 'Break between W6 and W7 (midterms / holidays)' }]
  };

  // ---------------------------------------------------------------- Helpers
  var acts;
  function A(id, type, title, mins, extra) {
    var a = { id: id, type: type, title: title, mins: mins };
    if (extra) for (var k in extra) a[k] = extra[k];
    return a;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function wid(code, w) { return code + '-w' + pad(w); }

  // Ta méthode, la même pour chaque cours (dans cet ordre) :
  //  1 comprendre le sujet avec ChatGPT · 2 vidéo · 3 écrire le cours · 4 lire le cours · 5 discuter avec ChatGPT
  //  6 quiz avec l'IA · 7 NotebookLM · 8 fiches · 9 exercices en séance de suivi · 10 exercices en séminaire
  //  11 test hebdomadaire en ligne (seulement si le syllabus en prévoit un) · 12 exercices d'entraînement.
  // opts.videos : liste de vidéos (SK11) au lieu d'une seule vidéo ; opts.video === false : pas de vidéo.
  // opts.inClass : séances en classe ('followup', 'seminar', 'workshop') ; opts.test : activité de test.
  function workflow(p, opts) {
    var list = [], prev;
    function step(id, type, title, mins, extra) {
      var x = A(p + '-' + id, type, title, mins, extra || {});
      if (!x.prereq && prev) x.prereq = [prev];
      list.push(x); prev = x.id; return x;
    }
    step('understand', 'understand', 'Understand the topic — research with ChatGPT', 15, { step: 1, prereq: [] });
    var videoIds = [];
    if (opts.videos) opts.videos.forEach(function (v, i) { videoIds.push(step('v' + (i + 1), 'video', 'Video ' + v, 9, { step: 2, group: 'Videos to watch' }).id); });
    else if (opts.video !== false) videoIds.push(step('video', 'video', 'Watch the pre-recorded lecture (~30 min)', 35, { step: 2, src: 'Syllabus: pre-recorded lecture to watch before the session' }).id);
    step('write', 'write', 'Write up the lecture', 45, { step: 3 });
    var readId = step('read', 'read', 'Read the lecture (reread what you wrote)', 15, { step: 4 }).id;
    step('chat', 'chat', 'Discuss the lecture with ChatGPT until it is clear', 15, { step: 5 });
    step('aiquiz', 'aiquiz', 'Quiz — give the lecture to the AI and do the quiz', 15, { step: 6 });
    step('nlm', 'notebooklm', 'Put the lecture into NotebookLM and work with it', 20, { step: 7 });
    var fichesId = step('fiches', 'fiches', 'Make the flashcards', 25, { step: 8 }).id;
    var lastVideo = videoIds[videoIds.length - 1];
    (opts.inClass || []).forEach(function (k) {
      var t = k === 'followup' ? 'Exercises during the follow-up session' : k === 'seminar' ? 'Exercises during the seminar' : 'In-class workshop — exercises';
      list.push(A(p + '-' + k, 'inclass', t, 45, { step: k === 'followup' ? 9 : 10, session: k, inClass: true, prereq: lastVideo ? [lastVideo] : [], src: 'Done in class. If you missed it, redo the exercises at home.' }));
    });
    if (opts.test) { var t = opts.test; t.step = 11; t.prereq = t.prereq || [readId]; list.push(t); }
    list.push(A(p + '-practice', 'practice', 'Practice exercises during the week', 25, { step: 12, prereq: [fichesId] }));
    return list;
  }
  // Lecture du manuel demandée par le syllabus (hors méthode : affichée à part).
  function reading(id, title, mins, extra) {
    var x = A(id, 'reading', title, mins, extra || {});
    x.syllabus = true;
    return x;
  }

  // ================================================================ EC11 — Microéconomie
  var EC11_WEEKS = [
    { n: 1, part: 'Part 1: the fundamentals of microeconomics', title: 'Introduction to microeconomics',
      topics: ['Defining microeconomics', 'The key principles', 'Applying microeconomics to business'],
      readings: [['intro-ch1', 'Krugman & Wells — introduction and chapter 1 (all)', 60]],
      project: 'Group project: instructions' },
    { n: 2, title: 'Supply and demand, market equilibrium and price formation',
      topics: ['Demand and supply schedules', 'Demand and supply curves', 'Movements along the demand and supply curves', 'Shifts of the demand and supply curves', 'Supply, demand and market equilibrium', 'Changes in supply and demand, new equilibrium'],
      readings: [['ch3', 'Krugman & Wells — chapter 3, pp. 65–95', 60]] },
    { n: 3, title: 'Market equilibrium and price formation (continued)',
      topics: ['Consumer surplus and the demand curve', 'Producer surplus and the supply curve', 'Price controls: price ceilings and price floors'],
      readings: [['ch4', 'Krugman & Wells — chapter 4 (all)', 50], ['ch5', 'Krugman & Wells — chapter 5, pp. 127–141', 30]],
      project: 'Group project: start the research' },
    { n: 4, title: 'Elasticity',
      topics: ['Defining, measuring and interpreting the price elasticity of demand', 'What determines price elasticity', 'Price elasticity and pricing strategy', 'Income elasticity, cross-price elasticity, elasticity of supply: what they mean for a business'],
      readings: [['ch6', 'Krugman & Wells — chapter 6 (all)', 50]] },
    { n: 5, title: 'Costs',
      topics: ['Explicit and implicit costs', 'From the production function to cost curves', 'Marginal cost and average cost', 'Short-run and long-run costs', 'Returns to scale'],
      readings: [['ch9a', 'Krugman & Wells — chapter 9, pp. 244–245', 10], ['ch11', 'Krugman & Wells — chapter 11 (all)', 50]],
      project: 'Group project: consultations no. 1' },
    { n: 6, part: 'Part 2: producer theory', title: 'The firm’s decisions',
      topics: ['Costs, benefits and profits', 'Accounting profit and economic profit', '“Either-or” decisions', '“How much” decisions: the role of marginal analysis', 'The principle of profit maximisation through marginal analysis'],
      readings: [['ch9b', 'Krugman & Wells — chapter 9, pp. 243–258', 40]],
      project: 'Group project: consultations no. 2' },
    { n: 7, title: 'Perfect competition',
      topics: ['Defining perfect competition', 'Production and profits under perfect competition', 'Using marginal analysis to choose the profit-maximising quantity', 'The production decision (shut-down point)', 'Long-run equilibrium'],
      readings: [['ch12', 'Krugman & Wells — chapter 12 (all)', 50]] },
    { n: 8, title: 'Monopoly',
      topics: ['What a monopoly is', 'The monopolist’s demand curve and marginal revenue', 'The monopolist’s profit-maximising quantity and price', 'Monopoly and perfect competition: the inefficiency of monopoly', 'Monopoly and public policy', 'Dealing with monopoly', 'Price discrimination'],
      readings: [['ch13', 'Krugman & Wells — chapter 13 (all)', 50]],
      project: 'Group project: presentations (groups 1 to 3)' },
    { n: 9, title: 'Oligopoly',
      topics: ['How common oligopolies are', 'Understanding oligopoly', 'Collusion and competition', 'Games oligopolists play: the prisoner’s dilemma', 'The kinked demand curve', 'Oligopoly in practice'],
      readings: [['ch14', 'Krugman & Wells — chapter 14 (all)', 50]],
      project: 'Group project: presentations (groups 4 to 6)' },
    { n: 10, title: 'Game theory and competitive strategy',
      topics: ['Non-cooperative and cooperative games', 'Dominant strategies', 'Nash equilibrium', 'Repeated games and cartels', 'Sequential games (if time allows)'],
      readings: [['ch14b', 'Krugman & Wells — chapter 14, pp. 414–420', 20], ['extra', 'Additional reading (will be provided)', 30, { blocked: 'Not provided by the professor yet' }]] },
    { n: 11, title: 'Preparing for the final exam: revision', topics: ['Revision of weeks 1 to 11'], readings: [], revision: true }
  ];

  function buildEC11() {
    return EC11_WEEKS.map(function (w) {
      var p = wid('EC11', w.n), list = [];
      if (!w.revision) {
        list = workflow(p, { inClass: ['followup', 'seminar'], test: A(p + '-test', 'test', 'Weekly online test (Blackboard)', 20, { dueOffset: 5, dueTime: '23:59', dueSrc: 'Syllabus: “every week, before Saturday evening”', weight: '15% (all tests)' }) });
      } else {
        list.push(A(p + '-rev', 'revision', 'Revision session — weeks 1 to 11', 90, { src: 'Syllabus: revision session the week before the exam' }));
      }
      w.readings.forEach(function (r) {
        list.push(reading(p + '-read-' + r[0], 'Read in the textbook: ' + r[1].replace(/^Krugman & Wells — /, ''), r[2], r[3] || {}));
      });
      if (w.project) list.push(A(p + '-proj', 'project', w.project, 30, { syllabus: true, src: 'EC11 syllabus — group project (20%)' }));
      return { n: w.n, part: w.part, title: w.title, topics: w.topics, activities: list };
    });
  }

  // ================================================================ MA11 — Fondamentaux des mathématiques 1
  var MA11_WEEKS = [
    { n: 1, title: 'Session 1: algebra review', chapter: 'Chapter 0',
      sections: [['0.1–0.2 Sets and properties of real numbers (self-study review)', 20], ['0.3 Exponents and radicals', 20], ['0.4 Operations with algebraic expressions', 20], ['0.5 Factoring', 20], ['0.6 Fractions', 20]] },
    { n: 2, title: 'Session 2: equations and inequalities', chapter: 'Chapters 0 and 1',
      sections: [['0.7 Equations, in particular linear ones', 20], ['0.8 Quadratic equations', 20], ['1.1 Applications of equations', 20], ['1.2 Linear inequalities', 15], ['1.3 Applications of inequalities', 15], ['1.4 Absolute value', 15]] },
    { n: 3, title: 'Sessions 3 and 4: functions and graphs (part 1 — chapter 2)', chapter: 'Chapter 2', split: 'The syllabus groups sessions 3 and 4; suggested split: ch. 2 in W3, ch. 3 in W4.',
      sections: [['2.1 Functions', 15], ['2.2 Special functions', 15], ['2.3 Combinations of functions', 15], ['2.4 Inverse functions', 15], ['2.5 Graphs in rectangular coordinates', 15], ['2.6 Symmetry', 15], ['2.7 Translations and reflections', 15]] },
    { n: 4, title: 'Sessions 3 and 4: functions and graphs (part 2 — chapter 3)', chapter: 'Chapter 3', split: 'Suggested split (see W3).',
      sections: [['3.1 Lines', 15], ['3.2 Applications and linear functions', 15], ['3.3 Quadratic functions', 15], ['3.4 Systems of linear equations', 20], ['3.5 Nonlinear systems', 15], ['3.6 Applications of systems of equations', 20]] },
    { n: 5, title: 'Session 5: exponential and logarithmic functions', chapter: 'Chapter 4',
      sections: [['4.1 Exponential functions', 20], ['4.2 Logarithmic functions', 20], ['4.3 Properties of logarithms', 20], ['4.4 Logarithmic and exponential equations', 20]] },
    { n: 6, title: 'Session 6: limits and continuity', chapter: 'Chapter 10', note: 'Midterm after this session (week 6 or 7)',
      sections: [['10.1 Limits', 20], ['10.2 Limits (continued)', 20], ['10.3 Continuity', 15], ['10.4 Continuity applied to inequalities', 15]] },
    { n: 7, title: 'Sessions 7 and 8: differentiation (part 1)', chapter: 'Chapter 11', split: 'The syllabus groups sessions 7 and 8; suggested split.',
      sections: [['11.1 The derivative', 25], ['11.2 Rules for differentiation', 25], ['11.3 The derivative as a rate of change', 20]] },
    { n: 8, title: 'Sessions 7 and 8: differentiation (part 2)', chapter: 'Chapters 11 and 12', split: 'Suggested split (see W7).',
      sections: [['11.4 The product rule and the quotient rule', 25], ['11.5 The chain rule', 25], ['12.7 Higher-order derivatives (introduction)', 15]] },
    { n: 9, title: 'Session 9: extrema and curve sketching', chapter: 'Chapter 13', note: 'Section 13.6 matters for business applications.',
      sections: [['13.1 Relative extrema', 20], ['13.2 Absolute extrema on a closed interval', 15], ['13.3 Concavity', 15], ['13.4 The second-derivative test', 15], ['13.5 Asymptotes', 15], ['13.6 Applied maxima and minima', 25]] },
    { n: 10, title: 'Sessions 10 and 11: matrix algebra (part 1)', chapter: 'Chapter 6', split: 'The syllabus groups sessions 10 and 11; suggested split.',
      sections: [['6.1 Matrices', 15], ['6.2 Matrix addition and scalar multiplication', 15], ['6.3 Matrix multiplication', 20]] },
    { n: 11, title: 'Sessions 10 and 11: matrix algebra (part 2) + revision session', chapter: 'Chapter 6', split: 'Suggested split (see W10).',
      sections: [['6.4 Solving systems by reducing matrices', 25], ['6.5 Solving systems by reducing matrices (continued)', 20], ['6.6 Inverse matrices', 25]], revision: true }
  ];

  // Les maths se font par chapitre (= une séance du programme, parfois deux semaines).
  // Chaque chapitre : 4 étapes communes, puis un sous-chapitre = une tâche. Le MyLab reste
  // hebdomadaire, rattaché à sa semaine. Les identifiants des sous-chapitres, des vidéos et des
  // MyLab sont ceux d'avant : ce que tu as déjà coché est conservé.
  var MA11_CHAPTERS = [
    { k: 1, title: 'Algebra review', weeks: [1] },
    { k: 2, title: 'Equations and inequalities', weeks: [2] },
    { k: 3, title: 'Functions and graphs', weeks: [3, 4], split: 'The syllabus groups sessions 3 and 4: ch. 2 sub-chapters in week 3, ch. 3 in week 4 (suggested split).' },
    { k: 4, title: 'Exponential and logarithmic functions', weeks: [5] },
    { k: 5, title: 'Limits and continuity', weeks: [6] },
    { k: 6, title: 'Differentiation', weeks: [7, 8], split: 'The syllabus groups sessions 7 and 8: 11.1 to 11.3 in week 7, the rest in week 8 (suggested split).' },
    { k: 7, title: 'Extrema and curve sketching', weeks: [9] },
    { k: 8, title: 'Matrix algebra', weeks: [10, 11], split: 'The syllabus groups sessions 10 and 11: 6.1 to 6.3 in week 10, the rest in week 11 (suggested split).' }
  ];
  function buildMA11() {
    var byWeek = {}; MA11_WEEKS.forEach(function (w) { byWeek[w.n] = w; });
    return MA11_CHAPTERS.map(function (ch) {
      var w0 = ch.weeks[0], c = 'MA11-c' + ch.k, p0 = wid('MA11', w0), prev, step = 0, list = [];
      function add(x) { x.step = ++step; if (!x.prereq) x.prereq = prev ? [prev] : []; list.push(x); prev = x.id; }
      add(A(c + '-reallife', 'reallife', 'Research: what this chapter is for in real life', 20, { calWeek: w0 }));
      add(A(c + '-pearson-read', 'reading', 'Read the chapter in Pearson', 45, { calWeek: w0 }));
      add(A(c + '-pearson-ex', 'practice', 'Do the Pearson exercises', 45, { calWeek: w0 }));
      add(A(p0 + '-video', 'video', 'Watch the professor’s video', 35, { calWeek: w0, src: 'Syllabus: pre-recorded lecture to watch before the session' }));
      var topics = [], notes = [];
      ch.weeks.forEach(function (n) {
        var w = byWeek[n], p = wid('MA11', n);
        if (w.note) notes.push(w.note);
        w.sections.forEach(function (sec, i) {
          add(A(p + '-sec' + (i + 1), 'section', sec[0], sec[1], { calWeek: n }));
          topics.push(sec[0]);
        });
      });
      ch.weeks.forEach(function (n) {
        var p = wid('MA11', n);
        list.push(A(p + '-mylab', 'test', 'Weekly MyLab homework ' + n + '/11 (5 to 10 questions)', 45, { calWeek: n, prereq: [], dueOffset: 7, dueTime: '08:00', syllabus: true,
          dueSrc: 'Your routine: MyLab due on Monday — check the exact time on MyLab', weight: '10% (all 11 assignments)' }));
        if (byWeek[n].revision) list.push(A(p + '-rev', 'revision', 'Revision session (before the final exam)', 90, { calWeek: n, syllabus: true, src: 'Syllabus: revision session, then final exam' }));
      });
      return { n: ch.k, calWeek: w0, span: ch.weeks, label: 'Ch. ' + ch.k, title: 'Chapter ' + ch.k + ' — ' + ch.title,
        chapter: byWeek[w0].chapter, note: notes.join(' '), flags: ch.split ? [ch.split] : [], topics: topics, activities: list };
    });
  }

  // ================================================================ IR11 — Relations internationales
  // Les chapitres de Best et al. reviennent sur plusieurs semaines : une seule activité par
  // chapitre (à sa première apparition) ; les semaines suivantes y renvoient (`refs`).
  var IR11_WEEKS = [
    { n: 1, title: 'Introduction and key concepts of international relations', ch: [1], seminar: ['Presentation topics assigned'] },
    { n: 2, title: 'From the Concert of Europe to the Paris peace settlement (1900–1919)', ch: [1, 2], seminar: ['What was the Concert of Europe before the First World War?', 'How did the rise of new great powers (Germany, Japan, the United States) change the international system before the First World War?', 'Compare the realist and liberal approaches to international relations'] },
    { n: 3, title: 'The failure of the League of Nations (1919–1945)', ch: [2, 3, 4, 6, 7], seminar: ['What was the Eastern Question before the First World War?', 'After solving so many crises since 1905, why did the great powers fail to solve the 1914 crisis?', 'What were the weaknesses of the Paris peace settlement?'] },
    { n: 4, title: 'The bipolar system of the Cold War (1945–1962)', ch: [8, 9, 12], seminar: ['The successes and failures of the League of Nations', 'What were the consequences of the Great Depression for international politics?', 'Explain how the Spanish Civil War and the conflicts in Manchuria and China paved the way for the Second World War'] },
    { n: 5, title: 'Decolonisation, the Third World, the international economy, sustainable development', ch: [12], seminar: ['How did the lessons of the League of Nations’ failure influence the creation of the UN?', 'Were the origins of the Cold War between the United States and the USSR mainly ideological?', 'How did the United States and the USSR avoid nuclear conflict until the Cuban Missile Crisis?'] },
    { n: 6, title: 'Détente and the end of the Cold War (1962–1991)', ch: [10, 11, 12, 14, 19], seminar: ['How did the environment become an issue in international relations?', 'Explain the causes and consequences of the collapse of the Bretton Woods system', '“The Cold War was fought in the Third World”: discuss'] },
    { n: 7, title: 'The international system after the Cold War: stability or disorder?', ch: [19, 21, 22], seminar: ['Did détente extend “peaceful coexistence” or did it have its own logic?', 'What explains the return of East-West tensions after 1975?', 'Why did the USSR lose the Cold War?'] },
    { n: 8, title: 'European integration', ch: [20], seminar: ['Has the UN lived up to its founders’ expectations?', 'Are the United States and China heading for a new Cold War?', 'The role of nuclear weapons in international stability since the end of the Cold War'] },
    { n: 9, title: 'The rise of Asia', ch: [9, 11, 13, 14], seminar: ['How does European integration break with earlier state systems in Europe?', 'What does the Franco-German relationship mean for the European project?', 'How did Russia become the main challenge to European security after the Cold War?'] },
    { n: 10, title: 'The divisions of Africa and the Middle East', ch: [4, 12, 16, 17, 18], seminar: ['Why did Asia decolonise before Africa?', 'What are the obstacles to regional integration in Asia?', 'What is India’s role in the international balance of power?'] },
    { n: 11, title: 'Latin America on the international stage', ch: [5, 15], seminar: ['To what extent were the Arab-Israeli conflicts caused by outside forces?', 'Which are the regional powers in Africa?', 'What obstacles have held back the integration of African states into the world economy?'] }
  ];

  function buildIR11() {
    var seen = {};
    var weeks = [{
      n: 0, title: 'Before the course — required readings',
      topics: ['Required readings before the course starts (moved forward by your “International Relations book” habit)'],
      activities: [
        reading('IR11-pre-allison', 'Graham Allison — “Destined for War”: can America and China escape Thucydides’s Trap? (2017)', 0, { viaRoutine: 'ir-book', src: 'Syllabus: to read before the course starts' }),
        reading('IR11-pre-ambrose', 'Ambrose & Brinkley — “Rise to Globalism”: American foreign policy since 1938 (2012)', 0, { viaRoutine: 'ir-book', src: 'Syllabus: to read before the course starts' }),
        reading('IR11-pre-toft', 'Monica Duffy Toft — “The Return of Spheres of Influence”, Foreign Affairs (13 March 2025)', 30, { src: 'Syllabus: to read before the course starts' })
      ]
    }];
    IR11_WEEKS.forEach(function (w) {
      var p = wid('IR11', w.n), refs = [];
      var list = workflow(p, { inClass: ['followup', 'seminar'] });
      w.ch.forEach(function (c) {
        var id = 'IR11-best-ch' + pad(c);
        if (seen[id]) { refs.push({ id: id, week: seen[id] }); return; }
        seen[id] = w.n;
        list.push(reading(id, 'Read in the textbook: chapter ' + c, 45));
      });
      list.push(A(p + '-semprep', 'prep', w.n === 1 ? 'Seminar: presentation topics assigned' : 'Prepare the seminar — think about the 3 presentation questions', w.n === 1 ? 10 : 30, { syllabus: true, prereq: [p + '-video'], questions: w.n === 1 ? null : w.seminar, src: 'Syllabus: seminar presentation topics' }));
      weeks.push({ n: w.n, title: w.title, topics: w.n === 1 ? w.seminar : w.seminar.map(function (q, i) { return 'Seminar question ' + (i + 1) + ' — ' + q; }), refs: refs, activities: list });
    });
    return weeks;
  }

  // ================================================================ MG11 — Entreprise et stratégie
  var MG11_WEEKS = [
    { n: 1, lecture: 'Introduction to business models', seminar: 'From your team to ideas with lasting impact (the 17 UN goals)', readings: [] },
    { n: 2, lecture: 'Entrepreneurship and start-ups', extra: 'Talk with ESCP’s Blue Factory incubator', seminar: 'Your resources and your environment', readings: [['bia-p2', '“Business in Action” — part 2', 90]] },
    { n: 3, lecture: 'Analysing an industry: structure, 5 forces and competitive environment', seminar: 'From idea to project', readings: [['es-ch3', '“Exploring Strategy” — chapter 3', 50], ['es-ch4', '“Exploring Strategy” — chapter 4', 50]] },
    { n: 4, lecture: 'Resources and capabilities: introduction to the resource-based view', seminar: 'From users to value proposition', readings: [['es-ch5', '“Exploring Strategy” — chapter 5', 50]] },
    { n: 5, lecture: 'Developing competitive advantages', seminar: 'From value proposition to testing your idea', readings: [['es-ch8', '“Exploring Strategy” — chapter 8, sections 8.1 and 8.2', 35], ['htts-4-7', '“How to Think Strategically” — chapters 4 to 7', 80]] },
    { n: 6, lecture: 'Growing a business with a good product portfolio (BCG, Ansoff and McKinsey matrices)', seminar: 'Strategic thinking: building your business model with sustainability in mind', readings: [['es-ch9', '“Exploring Strategy” — chapter 9', 50]] },
    { n: 7, lecture: 'Types of markets, differentiation and (re)positioning', seminar: 'Building your marketing mix', readings: [['bia-ch12', '“Business in Action” — chapter 12', 45]] },
    { n: 8, lecture: 'Innovation in organisations', seminar: 'Estimating costs and finding funding', readings: [['es-ch11', '“Exploring Strategy” — chapter 11, sections 11.3 to 11.5', 40], ['bia-ch13', '“Business in Action” — chapter 13', 45]] },
    { n: 9, lecture: 'Organisational design, structure and dynamics; leading change', seminar: 'Estimating revenue', readings: [['bia-ch7', '“Business in Action” — chapter 7', 45], ['bia-ch8', '“Business in Action” — chapter 8', 45]] },
    { n: 10, lecture: 'Managing human capital inside and outside the organisation', seminar: 'Building your strategy', readings: [['bia-ch10', '“Business in Action” — chapter 10', 45], ['bia-ch11', '“Business in Action” — chapter 11', 45]] },
    { n: 11, lecture: 'International development', seminar: 'Business plan presentation', readings: [['es-ch10', '“Exploring Strategy” — chapter 10', 50]] }
  ];

  function buildMG11() {
    return MG11_WEEKS.map(function (w) {
      var p = wid('MG11', w.n);
      var list = workflow(p, { inClass: ['followup', 'seminar'] });
      list.forEach(function (a) { if (a.type === 'video') a.title = 'Watch the pre-recorded lecture: ' + w.lecture; if (a.session === 'seminar') a.title = 'Exercises during the seminar: ' + w.seminar; });
      list.push(A(p + '-parents', 'film', 'Make a video for my parents', 30, { step: 13, prereq: [p + '-fiches'], src: 'Your request: one Business video every week' }));
      w.readings.forEach(function (r) { list.push(reading(p + '-read-' + r[0], 'Read: ' + r[1], r[2])); });
      list.push(A(p + '-proj', 'project', w.n === 11 ? 'Business plan — final presentation ready' : 'Business plan — group check-in after “' + w.seminar + '”', w.n === 11 ? 90 : 30, { syllabus: true, src: 'MG11 syllabus — group project (40%)' }));
      return { n: w.n, title: 'Session ' + w.n + ' — ' + w.lecture, topics: ['Lecture | ' + w.lecture].concat(w.extra ? [w.extra] : []).concat(['Seminar | ' + w.seminar]), activities: list };
    });
  }

  // ================================================================ SK11 — Présentation, débat et rhétorique
  var SK11_SESSIONS = [
    { n: 1, title: 'Introduction to rhetoric — why targeting matters', videos: ['1.1 Module overview', '1.2 What is rhetoric?', '1.3 The communication triangle', '1.4 Syllogisms and enthymemes', '1.5 Deliberative speech', '1.6 Finding an angle'] },
    { n: 2, title: 'Finding arguments — discovering the topics', videos: ['2.1 Rational, emotional or ethical', '2.2 Judicial speech', '2.3 Definition and comparison', '2.4 Relationship', '2.5 Circumstance and testimony'] },
    { n: 3, title: 'Facts and opinions — the need for rigour · using AI', videos: [], prep: 'Prepare the comparison between arguments written by AI and by a human (limits and biases)' },
    { n: 4, title: 'Putting things in order — organising your content', videos: ['4.1 Identifying the elements', '4.2 The narrative arc', '4.3 Introduction and description', '4.4 Argument and conclusion', '4.5 Answering objections'], note: 'Team assignment given during this session' },
    { n: 5, title: 'Choosing a style — creating the right effect', videos: ['5.1 Choosing a style', '5.2 Ceremonial speech', '5.3 Developing your own style', '5.4 2,500 years of rhetoric', '5.5 Teamwork'] },
    { n: 6, title: 'Structuring a presentation — building your case', videos: ['6.1 What makes a meeting', '6.2 Telling the story', '6.3 Common threads', '6.4 Preparing the presentation', '6.5 The pyramid principle', '6.6 Slides that work', '6.7 The final presentation'], note: 'Individual essay (closed-book exam) at mid-term — sessions 1 to 6' },
    { n: 7, title: 'The practice of debate — discussing ideas and choices', videos: ['7.1 The practice of debate', '7.2 Building arguments', '7.3 Quick tips', '7.4 Formal debate', '7.5 Structure', '7.6 Debate tactics', '7.7 Knowing how to negotiate', '7.8 Answering objections'] },
    { n: 8, title: 'Individual public speaking — the basics', videos: ['8.1 The basics of public speaking', '8.2 The keys to confidence', '8.3 Mastering body language', '8.4 Creating empathy'] },
    { n: 9, title: 'Team speaking — working in a group', videos: ['9.1 Working in a group', '9.2 The strength of teamwork', '9.3 Answering questions', '9.4 Presenting with charts'] },
    { n: 10, title: 'Talking at a distance — thinking and preparing', videos: ['10.1 Communicating at a distance', '10.2 Choosing the channel', '10.3 On the phone', '10.4 The debrief', '10.5 Good manners on video calls'] },
    { n: 11, title: 'Sessions 11 and 12 — final team presentations', videos: [], prep: 'Team presentation prepared before the session', project: true }
  ];

  function buildSK11() {
    return SK11_SESSIONS.map(function (s) {
      var p = wid('SK11', s.n), list;
      if (s.videos.length) list = workflow(p, { videos: s.videos, inClass: ['workshop'] });
      else list = [A(p + '-workshop', 'inclass', 'In-class workshop', 45, { session: 'workshop', inClass: true, step: 10 })];
      if (s.prep) list.push(A(p + '-prep', s.project ? 'project' : 'prep', s.prep, s.project ? 120 : 45, { syllabus: true, src: 'SK11 syllabus' }));
      return { n: s.n, title: 'Session ' + s.n + ' — ' + s.title, note: s.note, topics: s.videos.length ? s.videos : [s.prep], activities: list };
    });
  }

  // ================================================================ LE11 — Méthodologie
  // Le syllabus ne donne pas de semaine pour chaque atelier : on suit l'ordre officiel
  // (séance d'intro, puis vidéo k + atelier k) et on le marque « semaine estimée ».
  var LE11_UNITS = [
    { n: 1, title: 'Introductory session — learning at university and what is expected of you', readings: [['ch1', 'Cottrell — chapter 1', 40]] },
    { n: 2, lecture: 'Lecture 1 (video): getting the most out of your studies', workshop: 'Workshop 1 — Personal effectiveness: organising your studies and learning strategies', readings: [['ch2', 'Cottrell — chapter 2', 35], ['ch6', 'Cottrell — chapter 6', 35]] },
    { n: 3, lecture: 'Lecture 2 (video): managing a group project', workshop: 'Workshop 2 — Relationships: communication and feedback in group work', readings: [['ch8', 'Cottrell — chapter 8', 35], ['ch9', 'Cottrell — chapter 9', 35]], optional: 'Hartley et al. (2022), “Success in Groupwork”' },
    { n: 4, lecture: 'Lecture 3 (video): working with others and intercultural competence', workshop: 'Workshop 3 — Relationships: teamwork, negotiation and conflict management', readings: [], refs: ['Cottrell ch. 8 and 9 (already in W3)'], optional: 'Hartley et al. (2022), “Success in Groupwork”' },
    { n: 5, lecture: 'Lecture 4 (video): finding and managing information for your studies', workshop: 'Workshop 4 — Academic skills: finding and managing academic information', readings: [['ch10', 'Cottrell — chapter 10', 35], ['ch11', 'Cottrell — chapter 11', 35]] },
    { n: 6, lecture: 'Lecture 5 (video): working with academic sources', workshop: 'Workshop 5 — Academic skills: using academic sources', readings: [['ch13', 'Cottrell — chapter 13', 35]], optional: 'Greetham (2018), “How to Write Better Essays”' },
    { n: 7, lecture: 'Lecture 6 (video): academic writing and critical thinking', workshop: 'Workshop 6 — Academic skills: academic writing and critical thinking', readings: [['ch14', 'Cottrell — chapter 14', 35], ['ch15', 'Cottrell — chapter 15', 35]], refs: ['Cottrell ch. 13 (already in W6)'], optional: 'Cottrell (2017), “Critical Thinking Skills”' }
  ];

  function buildLE11() {
    var weeks = LE11_UNITS.map(function (u) {
      var p = wid('LE11', u.n), list;
      if (u.lecture) {
        list = workflow(p, { inClass: ['workshop'] });
        list.forEach(function (a) { if (a.type === 'video') { a.title = 'Watch ' + u.lecture.charAt(0).toLowerCase() + u.lecture.slice(1); a.src = 'Syllabus: video to watch before the workshop — as soon as it is available'; } });
      } else list = [A(p + '-workshop', 'inclass', 'Introductory session (in class)', 45, { session: 'workshop', inClass: true, step: 10 })];
      u.readings.forEach(function (r) { list.push(reading(p + '-read-' + r[0], 'Read: ' + r[1], r[2])); });
      if (u.optional) list.push(reading(p + '-opt', 'Optional: ' + u.optional, 30, { optional: true }));
      return { n: u.n, title: u.workshop || u.title, flags: ['Estimated week: the syllabus gives the order of the workshops, not their dates.'], refsText: u.refs, topics: [u.lecture, u.workshop].filter(Boolean), activities: list };
    });
    weeks.push({
      n: 12, title: 'Online content — self-study at your own pace', flags: ['At your own pace, based on your personal skills audit: optional in the plan.'],
      topics: ['Following the priorities of your personal skills audit'],
      activities: [
        A('LE11-dig-exams', 'video', 'Preparing for exams — strategies and ethics', 30, { optional: true }),
        A('LE11-dig-feedback', 'video', 'Professors’ feedback at university', 20, { optional: true }),
        A('LE11-dig-memory', 'video', 'Learning effectively and memorising', 30, { optional: true }),
        A('LE11-dig-reading', 'video', 'Reading effectively, taking notes and understanding', 30, { optional: true }),
        A('LE11-dig-library', 'video', 'Using the library and academic resources', 20, { optional: true }),
        A('LE11-dig-resilience', 'video', 'Resilience, growth mindset, motivation and setbacks', 30, { optional: true }),
        A('LE11-dig-stress', 'video', 'Managing stress and well-being during your studies and exams', 30, { optional: true }),
        A('LE11-test', 'test', 'Online test: academic integrity and misconduct (20%)', 40, { syllabus: true, src: 'Syllabus: individual online test — date not specified', needsDate: true })
      ]
    });
    return weeks;
  }

  // ================================================================ Langues — italien et mandarin
  // Pas de syllabus : le rythme vient de toi. Cours et notes le jour du cours, révision et quiz
  // le dimanche, plus une tâche en plus à partir de la semaine 7.
  // `dayOffset` = jour fixe (0 = lundi, 6 = dimanche).
  function buildLanguage(code, label, classOffset, dayName, extra) {
    var weeks = [];
    for (var n = 1; n <= 11; n++) {
      var p = wid(code, n);
      var list = [
        A(p + '-class', 'inclass', 'Go to ' + label, 0, { step: 1, session: 'language', inClass: true, attend: true, src: 'Your rhythm: class on ' + dayName }),
        A(p + '-notes', 'write', 'Write up the lesson (notes)', 30, { step: 2, dayOffset: classOffset, src: 'Your rhythm: ' + dayName }),
        A(p + '-review', 'read', 'Revise the lesson', 30, { step: 3, dayOffset: 6, prereq: [p + '-notes'], src: 'Your rhythm: Sunday' }),
        A(p + '-quiz', 'aiquiz', 'Do the quiz', 15, { step: 4, dayOffset: 6, prereq: [p + '-review'], src: 'Your rhythm: Sunday' })
      ];
      if (n >= 7) list.push(A(p + '-' + extra.id, extra.type, extra.title, extra.mins, { step: 5, keepInWeek: true, src: 'Your rhythm: every week from week 7' }));
      weeks.push({ n: n, title: extra.name + ' — week ' + n, topics: [], activities: list });
    }
    return weeks;
  }
  function buildIT() { return buildLanguage('IT', 'Italian class', 0, 'Monday', { name: 'Italian', id: 'speexx', type: 'practice', title: 'Do 1 h of Speexx', mins: 60 }); }
  function buildZH() { return buildLanguage('ZH', 'Chinese class', 1, 'Tuesday', { name: 'Chinese', id: 'youtube', type: 'video', title: 'Do some YouTube research', mins: 30 }); }

  // ================================================================ Matières
  // Couleurs reprises de tes dossiers ESCP B1. `prepOffset` = jour (après le lundi de la semaine)
  // avant lequel la préparation de la semaine est visée — un objectif, jamais une deadline.
  var SUBJECTS = [
    // color = pastel principal, soft = fond très clair, ink = texte lisible sur ces fonds.
    { id: 'MA11', name: 'Fundamentals of Mathematics 1', short: 'Maths', byChapter: true, color: '#EBA3BA', soft: '#F9DDE6', ink: '#9E4F6B', sequential: true, prepOffset: 6, prepDays: [4, 6, 0, 1, 2, 3, 5], ects: 6,
      books: ['Haeussler, Paul & Wood — “Introductory Mathematical Analysis” (14th ed.): the official course textbook'],
      prepNote: 'Goal: week finished before the following Monday’s MyLab.' },
    { id: 'EC11', name: 'Microeconomics', short: 'Microeconomics', color: '#C4ADE0', soft: '#ECE3F6', ink: '#76579B', sequential: true, prepOffset: 5, prepDays: [5, 1, 3, 6], ects: 6,
      books: ['Krugman & Wells — “Microeconomics” (3rd ed.): the official course textbook'],
      prepNote: 'Goal: lecture studied before Saturday’s weekly online test.' },
    { id: 'IR11', name: 'International Relations & European/World History', short: 'International Relations', color: '#F4C095', soft: '#FCE8D6', ink: '#A2653A', prepOffset: 0, prepDays: [4, 0], ects: 6,
      books: ['Best, Hanhimäki, Maiolo & Schulze — “International History of the Twentieth Century and Beyond” (4th ed.): the official course textbook'],
      prepNote: 'Goal: preparation finished before Monday’s class.' },
    { id: 'MG11', name: 'Introduction to Business Organisations & Strategy', short: 'Business', color: '#F2B8C9', soft: '#FCE6EC', ink: '#A0566F', prepOffset: 0, prepDays: [5, 4, 0], ects: 6,
      books: ['Johnson et al. — “Exploring Strategy” (13th ed.)', 'Bovee, Paul & Thill — “Business in Action” (10th ed.)', 'Sola & Couturier — “How to Think Strategically”'],
      prepNote: 'Goal: preparation finished before Monday’s class.' },
    { id: 'SK11', name: 'Presentation, Discussion and Rhetoric Skills', short: 'Rhetoric', color: '#EDD38A', soft: '#FAF0CF', ink: '#8E7024', prepOffset: 2, prepDays: [2, 1, 0], ects: 3,
      books: ['No required textbook: everything is in the Blackboard videos'],
      prepNote: 'Goal: videos watched before Wednesday’s workshop. The final exam took place in October.' },
    { id: 'LE11', name: 'Study Skills', short: 'Study Skills', color: '#B6D39A', soft: '#E5F0D8', ink: '#5B7C42', prepOffset: 5, prepDays: [6, 0], ects: 3, weeksEstimated: true,
      books: ['Cottrell — “The Study Skills Handbook” (5th ed.): the official course textbook'],
      prepNote: 'Videos to do on Saturday, as soon as they are available.',
      finished: 'Final exam taken in October: what is left becomes optional, nothing to catch up.' },
    { id: 'ZH', name: 'Mandarin Chinese', short: 'Chinese', color: '#EFAE9C', soft: '#FBE2DA', ink: '#9E5A47', payFromWeek: 7, prepOffset: 6, prepDays: [0, 2],
      prepNote: 'Your rhythm every week: class and notes on Tuesday, revision and quiz on Sunday. YouTube research from week 7.' },
    { id: 'IT', name: 'Italian', short: 'Italian', color: '#A9CCE8', soft: '#E0EEF8', ink: '#4D7A9C', payFromWeek: 7, prepOffset: 6, prepDays: [0, 1],
      prepNote: 'Your rhythm every week: class and notes on Monday, revision and quiz on Sunday. Speexx from week 7.' }
  ];

  var BUILDERS = { EC11: buildEC11, MA11: buildMA11, IR11: buildIR11, MG11: buildMG11, SK11: buildSK11, LE11: buildLE11, IT: buildIT, ZH: buildZH };
  SUBJECTS.forEach(function (s) { s.weeks = BUILDERS[s.id] ? BUILDERS[s.id]() : []; });

  // ================================================================ Évaluations
  // Dates des finals : calendrier « Fall final exams – B1 ». Les autres ne sont pas encore datées.
  var ASSESSMENTS = [
    { id: 'EC11-mid', subject: 'EC11', title: 'Midterm (MCQ, 45 min) — weeks 1 to 6', weight: 15, when: 'After week 6', date: null },
    { id: 'EC11-proj', subject: 'EC11', title: 'Group project presentation', weight: 20, when: 'Weeks 8 and 9 (groups 1 to 3 / 4 to 6)', date: null },
    { id: 'EC11-final', subject: 'EC11', title: 'Final exam (weeks 1 to 11)', weight: 50, when: 'Wednesday 9 December · 9:30 · 1 h 30', date: '2026-12-09', time: '09:30' },
    { id: 'MA11-mid', subject: 'MA11', title: 'Midterm (1 h 30, MCQ)', weight: 30, when: 'Around week 6 or 7', date: null },
    { id: 'MA11-final', subject: 'MA11', title: 'Final exam (2 h, MCQ, all sessions)', weight: 60, when: 'Monday 14 December · 14:00 · 2 h', date: '2026-12-14', time: '14:00' },
    { id: 'IR11-pres', subject: 'IR11', title: 'Group presentation (15 min)', weight: 20, when: 'Topic assigned in week 1', date: null },
    { id: 'IR11-mid', subject: 'IR11', title: 'Midterm (2 h, 2 essays out of 3)', weight: 20, when: 'Mid-semester', date: null },
    { id: 'IR11-final', subject: 'IR11', title: 'Final exam (2 h, 2 essays out of 3)', weight: 50, when: 'Thursday 10 December · 10:00 · 2 h', date: '2026-12-10', time: '10:00' },
    { id: 'MG11-proj', subject: 'MG11', title: 'Business plan presentation (group project)', weight: 40, when: 'Session 11', date: null },
    { id: 'MG11-final', subject: 'MG11', title: 'Final exam (closed book)', weight: 50, when: 'Friday 11 December · 10:00 · 2 h', date: '2026-12-11', time: '10:00' },
    { id: 'SK11-essay', subject: 'SK11', title: 'Individual essay (closed book, sessions 1 to 6)', weight: 40, when: 'Mid-term', date: null },
    { id: 'SK11-team', subject: 'SK11', title: 'Final team presentation', weight: 40, when: 'Sessions 11 and 12', date: null },
    { id: 'LE11-final', subject: 'LE11', title: 'Final exam — individual academic essay', weight: 50, when: 'Taken in October', date: null, past: true }
  ];

  // ================================================================ Routines (ta structure hebdo)
  // days : 0 = dimanche … 6 = samedi. `mins` compte dans ta charge du jour. `kind: 'class'` = cours,
  // affiché mais sans temps d'étude. Les blocs « principaux » (IR jeudi, Micro vendredi…) ne sont
  // pas des routines : ce sont des préférences de jour par matière (`prepDays`) utilisées par le moteur.
  var ROUTINES = [
    { id: 'math-practice', title: 'Maths practice of the day', subject: 'MA11', mins: 30, days: [0, 1, 2, 3, 5, 6], daily: true, adaptive: 'MA11' },
    { id: 'math-practice-thu', title: 'Big maths session', subject: 'MA11', mins: 60, days: [4], daily: true, adaptive: 'MA11' },
    { id: 'zh-practice', title: 'Mandarin practice', subject: 'ZH', mins: 20, days: [0, 1, 2, 3, 4, 5, 6], daily: true },
    { id: 'ir-book', title: 'International Relations book', subject: 'IR11', mins: 20, days: [0, 1, 2, 3, 4, 5, 6], daily: true },
    { id: 'class-flash', title: 'During International Relations and Business classes: flashcards or exercises when there is a good moment', subject: 'IR11', kind: 'class', mins: 0, days: [1] },
    { id: 'zh-homework', title: 'Mandarin homework', subject: 'ZH', mins: 30, days: [1] },
    { id: 'micro-review', title: 'Microeconomics review: flashcards, notes or a small exercise', subject: 'EC11', mins: 20, days: [1] },
    { id: 'zh-prep-tue', title: 'Prepare Mandarin for Tuesday (if needed)', subject: 'ZH', mins: 15, days: [1], optional: true },
    { id: 'check-new', title: 'Check Blackboard / MyLab: new content and deadlines', mins: 10, days: [3] },
    { id: 'mylab-check', title: 'Check this week’s MyLab homework', subject: 'MA11', mins: 10, days: [6] },
    { id: 'biz-monday', title: 'Check the Business homework due Monday morning', subject: 'MG11', mins: 15, days: [0] },
    { id: 'zh-prep-sun', title: 'Prepare Mandarin (if needed)', subject: 'ZH', mins: 15, days: [0], optional: true },
    { id: 'week-review', title: 'Review the coming week: workload and priorities', mins: 15, days: [0] }
  ];

  // Emploi du temps : repris de ton calendrier ESCP (semaine du 2 novembre 2026).
  // Amphithéâtre = follow-up session (1 h), salle de cours = séminaire (1 h 30).
  var TIMETABLE = [
    { id: 'tt-it', subject: 'IT', kind: 'language', day: 1, start: '08:15', end: '10:15' },
    { id: 'tt-mg-fu', subject: 'MG11', kind: 'followup', day: 1, start: '13:00', end: '14:00' },
    { id: 'tt-ir-fu', subject: 'IR11', kind: 'followup', day: 1, start: '14:15', end: '15:15' },
    { id: 'tt-ma-fu', subject: 'MA11', kind: 'followup', day: 2, start: '09:15', end: '10:15' },
    { id: 'tt-ec-fu', subject: 'EC11', kind: 'followup', day: 2, start: '11:45', end: '12:45' },
    { id: 'tt-zh', subject: 'ZH', kind: 'language', day: 2, start: '13:30', end: '15:30' },
    { id: 'tt-ec-sem', subject: 'EC11', kind: 'seminar', day: 3, start: '08:30', end: '10:00' },
    { id: 'tt-sk-ws', subject: 'SK11', kind: 'workshop', day: 3, start: '13:00', end: '14:30' },
    { id: 'tt-ir-sem', subject: 'IR11', kind: 'seminar', day: 3, start: '14:45', end: '16:15' },
    { id: 'tt-ma-sem', subject: 'MA11', kind: 'seminar', day: 4, start: '08:30', end: '10:00' },
    { id: 'tt-mg-sem', subject: 'MG11', kind: 'seminar', day: 4, start: '10:15', end: '11:45' }
  ];
  // Ancien emploi du temps de départ (jours seulement) : remplacé une fois chez toi par le vrai.
  var TIMETABLE_V1_IDS = ['tt-it', 'tt-ir', 'tt-mg', 'tt-zh'];

  root.SCHOOL_CURRICULUM = {
    version: 1,
    calendar: CALENDAR,
    subjects: SUBJECTS,
    assessments: ASSESSMENTS,
    routines: ROUTINES,
    // Anciennes routines remplacées : ce qu'elles ont déjà rapporté reste dans la tirelire.
    retiredRoutines: { 'it-sheet': 30, 'it-review': 30, 'zh-notes': 20 },
    timetable: TIMETABLE,
    timetableVersion: 2,
    timetableV1Ids: TIMETABLE_V1_IDS
  };
})(typeof window !== 'undefined' ? window : globalThis);
