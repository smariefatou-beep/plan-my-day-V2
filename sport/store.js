// Sport — données et dates. Tout passe par localStorage, que sync.js synchronise entre les appareils.
//   sport_settings : { choix: { code: true|false } }   exercices ajoutés ou retirés par rapport au départ
//   sport_weights  : { code: '40' }                    dernier poids noté
//   sport_log      : { 'bas@2026-12-28': { date, series: { code: [0,2] }, fini } }
//   sport_moves    : { 'bas@2026-12-28': '2026-12-29' }
// Une séance = son id + le lundi de sa semaine : chaque semaine repart donc à zéro, et une séance
// déplacée garde ses séries cochées.
(function (root) {
  'use strict';
  var DATA = root.SportData;
  function lire(k) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function ecrire(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  // Dates locales au format AAAA-MM-JJ (à midi, pour ne pas glisser d'un jour au changement d'heure).
  function date(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2], 12); }
  function jour(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(s, n) { var d = date(s); d.setDate(d.getDate() + n); return jour(d); }
  function lundi(s) { return plus(s, -((date(s).getDay() + 6) % 7)); }
  function valide(s) { return /^\d{4}-\d\d-\d\d$/.test(s) && jour(date(s)) === s; }
  function format(s, o) { return date(s).toLocaleDateString('fr-FR', o || { weekday: 'long', day: 'numeric', month: 'long' }); }

  function seance(id) { return DATA.SEANCES.filter(function (s) { return s.id === id; })[0]; }
  function occ(cle) {
    var p = String(cle).split('@'), s = seance(p[0]);
    if (!s || !valide(p[1] || '') || lundi(p[1]) !== p[1]) return null;
    var prevu = plus(p[1], s.jour), d = lire('sport_moves')[cle];
    return { cle: cle, seance: s, lundi: p[1], prevu: prevu, date: d && valide(d) ? d : prevu, fini: !!(lire('sport_log')[cle] || {}).fini };
  }
  function tri(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.seance.jour - b.seance.jour; }
  function semaine(l) { return DATA.SEANCES.map(function (s) { return occ(s.id + '@' + l); }).sort(tri); }
  function leJour(j) {
    var cles = DATA.SEANCES.map(function (s) { return s.id + '@' + lundi(j); }), m = lire('sport_moves');
    Object.keys(m).forEach(function (c) { if (m[c] === j && cles.indexOf(c) < 0) cles.push(c); });
    return cles.map(occ).filter(function (o) { return o && o.date === j; }).sort(tri);
  }
  function deplacer(cle, j) {
    var o = occ(cle), m = lire('sport_moves'); if (!o || !valide(j)) return;
    if (j === o.prevu) delete m[cle]; else m[cle] = j;
    ecrire('sport_moves', m);
    var log = lire('sport_log'); if (log[cle]) { log[cle].date = j; ecrire('sport_log', log); }
  }

  function dedans(x) { var c = lire('sport_settings').choix || {}; return x.k in c ? c[x.k] : !!x.on; }
  function basculer(x) { var s = lire('sport_settings'), v = !dedans(x); s.choix = s.choix || {}; s.choix[x.k] = v; ecrire('sport_settings', s); }
  function choisis(s) { return s.x.filter(dedans); }
  // Même calcul que programme-sport.html ; 0 = séance vide.
  function duree(s) {
    var on = choisis(s); if (!on.length) return 0;
    return Math.round((on.reduce(function (t, x) { return t + x.s * ((/par (jambe|bras|côté)/.test(x.r) ? 70 : 40) + x.b); }, 0) / 60 + 6) / 5) * 5;
  }

  function modifier(cle, fn) {
    var o = occ(cle); if (!o) return;
    var log = lire('sport_log'), e = log[cle] || { series: {} };
    e.date = o.date; e.series = e.series || {}; fn(e);
    if (e.fini || Object.keys(e.series).length) log[cle] = e; else delete log[cle];
    ecrire('sport_log', log);
  }
  function series(cle, k) { return ((lire('sport_log')[cle] || {}).series || {})[k] || []; }
  function cocher(cle, k, n, on) {
    modifier(cle, function (e) {
      var l = (e.series[k] || []).filter(function (i) { return i !== n; }); if (on) l.push(n);
      if (l.length) e.series[k] = l.sort(); else delete e.series[k];
    });
  }
  function decocher(cle) { modifier(cle, function (e) { e.series = {}; }); }
  function finir(cle, on) { modifier(cle, function (e) { if (on) e.fini = true; else delete e.fini; }); }
  function avancement(cle) {
    var o = occ(cle), on = choisis(o.seance);
    return { faites: on.reduce(function (t, x) { return t + series(cle, x.k).length; }, 0), total: on.reduce(function (t, x) { return t + x.s; }, 0) };
  }

  function poids(k) { return lire('sport_weights')[k] || ''; }
  function noter(k, v) { var p = lire('sport_weights'); v = String(v).trim(); if (v) p[k] = v; else delete p[k]; ecrire('sport_weights', p); }

  root.Sport = { jour: jour, plus: plus, lundi: lundi, format: format, occ: occ, semaine: semaine, leJour: leJour, deplacer: deplacer,
    dedans: dedans, basculer: basculer, choisis: choisis, duree: duree, series: series, cocher: cocher, decocher: decocher, finir: finir,
    avancement: avancement, poids: poids, noter: noter };
})(typeof window !== 'undefined' ? window : globalThis);
