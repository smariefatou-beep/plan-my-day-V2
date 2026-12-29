// The pages of the guided week and month: one page per category, in the order she chose.
// Fields: k = key, l = question, t = text (default) | score | choice | num | list | items | cook | meals | shopping | sleep | days | projects | money | confirm | carry | goals | weeks | overview.
// `from: 'prev'` = the answers belong to the period being reviewed, the one just before.
(function (root) {
  'use strict';
  var L = root.Life;
  function r(id, title, sub, f) { return { id: 'r-' + id, cat: id, from: 'prev', part: 'Review', title: title, sub: sub, f: f }; }
  function p(id, title, sub, f) { return { id: id, cat: id, part: 'Plan', title: title, sub: sub, f: f }; }

  var WEEK_REVIEW = [
    r('general', 'Your week', 'A look back before planning.', [
      { k: 'energy', l: 'How was my energy this week?', t: 'score', need: true },
      { k: 'focus', l: 'Did I focus on what really mattered, or mostly on urgent tasks?', t: 'choice', o: ['What mattered', 'A bit of both', 'Mostly urgent tasks'] },
      { k: 'improve', l: 'What is one thing I could improve next week?' }, { k: 'proud', l: 'What is one thing I am proud of?' }, { k: 'action', l: 'What is my next concrete action?' }]),
    r('meal', 'Meal Prep & Healthy Eating', 'No sugar', [{ k: 'sugar', l: 'Did I eat a lot of sugar?', t: 'choice', o: ['No sugar', 'A little', 'Quite a lot', 'A lot'] }, { k: 'well', l: 'What worked well?' }, { k: 'not', l: "What didn't work?" }]),
    r('out', 'Going Out', '', [{ k: 'count', l: 'How many times did I go out?', t: 'num' }, { k: 'good', l: 'Did my social activities make me feel good?' }]),
    r('work', 'Work', 'What earns me money. School work has its own page.', [{ k: 'earned', l: 'Did I earn money?', t: 'choice', o: ['Yes', 'Not this week'] }, { k: 'done', l: 'What did I accomplish?' }, { k: 'attention', l: 'What needs more attention?' }]),
    r('projects', 'Personal Projects', '', [{ k: 'done', l: 'What progress did I make?' }, { k: 'improve', l: 'What do I want to improve?' }]),
    r('school', 'School', '', [{ k: 'done', l: 'What did I accomplish academically?' }, { k: 'attention', l: 'What needs to be prioritized?' }]),
    r('sport', 'Sport', '', [{ k: 'count', l: 'How many sessions did I complete?', t: 'num' }, { k: 'felt', l: 'How did I feel physically?' }]),
    r('sleep', 'Sleep', '', [{ k: 'avg', l: 'What was my average sleep duration? (hours)', t: 'num' }, { k: 'quality', l: 'How was my sleep quality?' }, { k: 'affected', l: 'What affected my sleep?' }])
  ];
  var WEEK_PLAN = [
    p('out', 'Going Out', 'Social life', [{ k: 'who', l: 'Who do I want to see this week?' }, { k: 'what', l: 'What would I like to do, and which days would work best?', t: 'items', ph: 'Dinner with friends' }, { k: 'plans', l: 'Do I already have plans?' }]),
    p('meal', 'Meal Prep & Healthy Eating', 'No sugar', [{ k: 'cook', l: 'What will I cook this week?', t: 'cook' }, { k: 'meals', l: 'Lunch and dinner, day by day', t: 'meals' }, { k: 'ahead', l: 'Meals to prepare in advance', t: 'items', ph: 'Cook the rice and vegetables' }, { k: 'shopping', l: 'Grocery shopping list', t: 'shopping' }]),
    p('outfits', 'Outfits', '', [{ k: 'ok', l: 'Have you planned your outfits for the entire week?', t: 'confirm', need: true }]),
    p('work', 'Work', 'What earns me money. School work has its own page.', [{ k: 'goal', l: 'What do I need to accomplish this week?' }, { k: 'prio', l: 'What are my priorities?' }, { k: 'tasks', l: 'What tasks should I complete?', t: 'items', ph: 'Send the proposal' }, { k: 'days', l: 'Which days do I want to dedicate to work?', t: 'days' }]),
    p('projects', 'Personal Projects', '', [{ k: 'which', l: 'Which personal projects do I want to work on?', t: 'projects' }, { k: 'progress', l: 'What progress do I want to make?' }, { k: 'actions', l: 'What concrete actions should I take?', t: 'items', ph: 'Sketch the first page' }]),
    p('school', 'School', '', [{ k: 'courses', l: 'Which courses do I need to prepare?', t: 'items', ph: 'Prepare Economics lecture' }, { k: 'due', l: 'Which assignments must I complete?', t: 'items', ph: 'Finish the case study' }, { k: 'exams', l: 'Do I have any upcoming exams or deadlines?' }, { k: 'study', l: 'What should I study this week?', t: 'items', ph: 'Review chapter 3' }]),
    p('sport', 'Sport', '', [{ k: 'count', l: 'How many sessions do I want to complete?', t: 'num' }, { k: 'what', l: 'What activities, and which days?', t: 'items', ph: 'Pilates' }]),
    p('sleep', 'Sleep', '', [{ k: 'goal', l: 'What is my sleep goal for the week?', ph: '8 hours a night' }, { k: 'times', l: 'When do I want to wake up and go to bed?', t: 'sleep' }]),
    { id: 'finance', cat: 'finance', part: 'Plan', title: 'Weekly Finance', sub: '', f: [{ k: 'money', t: 'money' }] }
  ];
  var EXTRA = p('month', 'Reading and more', 'Goals of the month without their own page.', []);
  var WEEK_END = { id: 'overview', part: 'Overview', title: 'Your week at a glance', sub: 'Everything you planned, Monday to Sunday. No time slots: those belong in Apple Calendar.', f: [{ t: 'overview' }], last: true };

  var MONTH = [
    r('general', 'Your month', 'What happened.', [{ k: 'score', l: 'Overall score', t: 'score', need: true }, { k: 'overall', l: 'How was my month overall?' }, { k: 'wins', l: 'What were my three biggest achievements?', t: 'list' }, { k: 'challenges', l: 'What were my biggest challenges?' }]),
    r('me', 'You this month', 'How it felt.', [{ k: 'learned', l: 'What did I learn about myself?' }, { k: 'energy', l: 'How was my energy and overall well-being?' }, { k: 'improve', l: 'What could I improve next month?' }, { k: 'proud', l: 'What am I proud of?' }]),
    r('meal', 'Meal Prep & Healthy Eating', '', [{ k: 'well', l: 'What worked well?' }, { k: 'change', l: 'What would make it easier?' }]),
    r('out', 'Going Out', '', [{ k: 'good', l: 'Did my social life make me feel good?' }, { k: 'more', l: 'Who or what do I want more of?' }]),
    r('work', 'Work', '', [{ k: 'done', l: 'What did I accomplish?' }, { k: 'attention', l: 'What needs more attention?' }]),
    r('projects', 'Personal Projects', '', [{ k: 'done', l: 'What progress did I make?' }, { k: 'next', l: 'What comes next?' }]),
    r('school', 'School', '', [{ k: 'done', l: 'What did I accomplish academically?' }, { k: 'attention', l: 'What needs to be prioritized?' }]),
    r('sport', 'Sport', '', [{ k: 'felt', l: 'How did I feel physically?' }, { k: 'change', l: 'What do I want to change?' }]),
    r('sleep', 'Sleep', '', [{ k: 'quality', l: 'How was my sleep quality?' }, { k: 'affected', l: 'What affected my sleep?' }]),
    r('reading', 'Reading', '', [{ k: 'kept', l: 'What will I remember from what I read?' }]),
    r('finance', 'Finance', '', [{ k: 'felt', l: 'How do I feel about what I earned and spent?' }]),
    { id: 'carry', part: 'Goals', title: 'Unfinished goals', sub: 'You decide what comes with you.', f: [{ t: 'carry' }] },
    { id: 'goals', part: 'Goals', title: 'Goals for the month', sub: 'Goals from your year plan and books from your reading list are already here.', f: [{ t: 'goals' }] },
    { id: 'weeks', part: 'Goals', title: 'Spread them over the weeks', sub: 'Each action you add here is waiting for you in that week.', f: [{ t: 'weeks' }] },
    { id: 'overview', cat: 'overview', part: 'Overview', title: 'Monthly overview', sub: 'The month in a few lines.', last: true, f: [{ k: 'prio', l: 'My three main priorities', t: 'list' }, { k: 'dates', l: 'Important dates and deadlines' }, { k: 'events', l: 'Important events' }, { k: 'forward', l: 'Things I am looking forward to' }, { k: 'intention', l: 'My intention for the month' }] }
  ];

  // Reading, Finance and Personal Growth goals have no page in the week: they get one only when there is something on it.
  var LOOSE = ['reading', 'finance', 'growth'];
  function week(mon) {
    var has = L.goalsOfMonth(L.monthOf(mon)).some(function (g) { return LOOSE.indexOf(g.cat) >= 0; }) || L.items(mon).some(function (i) { return LOOSE.indexOf(i.cat) >= 0; });
    return WEEK_REVIEW.concat(WEEK_PLAN, has ? [EXTRA] : [], [WEEK_END]);
  }
  function month() { return MONTH; }
  function all(kind, id) { return kind === 'week' ? week(id) : MONTH; }
  function next(kind, id) { var ok = L.rec(kind, id).ok || {}; return all(kind, id).filter(function (s) { return !ok[s.id]; })[0] || null; }
  function count(kind, id) { var ok = L.rec(kind, id).ok || {}, l = all(kind, id); return [l.filter(function (s) { return ok[s.id]; }).length, l.length]; }
  root.LifeSteps = { week: week, month: month, all: all, next: next, count: count, LOOSE: LOOSE };
})(typeof window !== 'undefined' ? window : globalThis);
