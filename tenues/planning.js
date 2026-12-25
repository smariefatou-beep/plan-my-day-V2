// Tenues — les tenues enregistrées. dress_week_<lundi> = les idées de la semaine ; dress_day_<date> = la tenue
// du jour. Une clé par jour : choisir lundi sur le téléphone n'écrase pas mardi choisi sur l'ordinateur.
(function (root) {
  'use strict';
  var N = 14;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function day(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function toDate(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2], 12); }
  function plus(s, n) { var d = toDate(s); d.setDate(d.getDate() + n); return day(d); }
  function monday(s) { return plus(s, -((toDate(s).getDay() + 6) % 7)); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function getDay(date) { return read('dress_day_' + date) || {}; }
  function setDay(date, v) { if (!v.fit && !v.occ) localStorage.removeItem('dress_day_' + date); else localStorage.setItem('dress_day_' + date, JSON.stringify(v)); }
  function getWeek(m) { return read('dress_week_' + m); }

  // Pièces portées ou prévues récemment : elles reviennent moins vite.
  function recent(from) {
    var use = {};
    for (var i = -10; i < 7; i++) {
      var f = getDay(plus(from, i)).fit; if (!f) continue;
      ['robe', 'haut', 'pull', 'bas'].forEach(function (s) { if (f[s]) use[f[s]] = (use[f[s]] || 0) + 1; });
    }
    return use;
  }
  function makeWeek(m, today, weather, items) {
    var days = [];
    for (var i = 0; i < 7; i++) { var d = plus(m, i); if (d >= today) days.push({ date: d, w: weather && weather[d], occ: 'quotidien' }); }
    var options = root.DressEngine.generate(items, days, root.DressStyle, { n: N, seed: Date.now() | 0, use: recent(m < today ? today : m), complete: root.DressCatalogue.isComplete });
    var wk = { options: options, count: items.length, made: new Date().toISOString() };
    localStorage.setItem('dress_week_' + m, JSON.stringify(wk));
    return wk;
  }
  // Deux semaines d'idées suffisent ; les tenues portées, elles, sont gardées.
  function tidy(today) {
    var old = [], lim = plus(monday(today), -14);
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('dress_week_') === 0 && k.slice(11) < lim) old.push(k); }
    old.forEach(function (k) { localStorage.removeItem(k); });
  }
  root.DressPlan = { N: N, day: day, toDate: toDate, plus: plus, monday: monday, getDay: getDay, setDay: setDay, getWeek: getWeek, makeWeek: makeWeek, tidy: tidy };
})(window);
