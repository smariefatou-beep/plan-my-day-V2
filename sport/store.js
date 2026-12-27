// Sport — données et dates. Tout passe par localStorage, que sync.js synchronise entre les appareils.
//   sport_settings : { choix: { code: true|false } }   exercices ajoutés ou retirés par rapport au départ
//   sport_weights  : { code: '40' }                    dernier poids noté
//   sport_log      : { 'bas@2026-12-28': { date, series: { code: [0,2] }, kg: { code: '40' }, fini, faits: { code: '40' } } }
//                    kg = poids notés pendant la séance ; faits = exercices choisis à la fin, avec leur poids
//   sport_moves    : { 'bas@2026-12-28': '2026-12-29' }
// Une séance mise dans le calendrier est aussi un événement normal de planner_events (champ sportKey).
// Tant qu'il existe, c'est lui qui donne la date, l'heure et « terminé » : on peut le glisser, l'éditer ou le cocher.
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
  function evenements() { try { var v = JSON.parse(localStorage.getItem('planner_events')); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function lie(cle, l) { return (l || evenements()).filter(function (e) { return e && e.sportKey === cle; })[0]; }
  function occ(cle) {
    var p = String(cle).split('@'), s = seance(p[0]);
    if (!s || !valide(p[1] || '') || lundi(p[1]) !== p[1]) return null;
    var prevu = plus(p[1], s.jour), d = lire('sport_moves')[cle];
    var ev = lie(cle), e = lire('sport_log')[cle] || {};
    return { cle: cle, seance: s, lundi: p[1], prevu: prevu, date: ev ? jour(new Date(ev.date)) : d && valide(d) ? d : prevu,
      calendrier: !!ev, heure: ev && ev.scheduled !== false ? ev.time || '' : '', fini: ev ? !!ev.done : !!e.fini, faits: e.faits || null };
  }
  function tri(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.seance.jour - b.seance.jour; }
  function semaine(l) { return DATA.SEANCES.map(function (s) { return occ(s.id + '@' + l); }).sort(tri); }
  function leJour(j) {
    var cles = DATA.SEANCES.map(function (s) { return s.id + '@' + lundi(j); }), m = lire('sport_moves');
    Object.keys(m).concat(evenements().map(function (e) { return e && e.sportKey; })).forEach(function (c) { if (c && cles.indexOf(c) < 0) cles.push(c); });
    return cles.map(occ).filter(function (o) { return o && o.date === j; }).sort(tri);
  }
  function deplacer(cle, j) {
    var o = occ(cle), m = lire('sport_moves'); if (!o || !valide(j)) return;
    if (j === o.prevu) delete m[cle]; else m[cle] = j;
    ecrire('sport_moves', m);
    var log = lire('sport_log'); if (log[cle]) { log[cle].date = j; ecrire('sport_log', log); }
  }
  // Crée l'événement du calendrier, ou change sa date et son heure s'il existe déjà.
  function planifier(cle, j, heure) {
    var o = occ(cle); if (!o || !valide(j) || !/^\d\d:\d\d$/.test(heure)) return;
    deplacer(cle, j);
    var l = evenements(), ev = lie(cle, l);
    if (!ev) l.push(ev = { id: 'ev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: 'Sport : ' + o.seance.t, duration: duree(o.seance) || 60, type: 'focus', color: '#1D2A62', category: 'Sport', done: o.fini, sportKey: cle });
    ev.date = date(j).toISOString(); ev.time = heure; delete ev.scheduled;
    ecrire('planner_events', l);
    var s = lire('sport_settings'); s.heure = heure; ecrire('sport_settings', s);
  }
  function retirer(cle) {
    var o = occ(cle), l = evenements(), ev = lie(cle, l); if (!ev) return;
    deplacer(cle, o.date);
    if (o.fini) { var log = lire('sport_log'); (log[cle] = log[cle] || { date: o.date, series: {} }).fini = true; ecrire('sport_log', log); }
    l.splice(l.indexOf(ev), 1); ecrire('planner_events', l);
  }
  function heureHabituelle() { return lire('sport_settings').heure || '18:00'; }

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
    e.date = o.date; e.series = e.series || {}; e.kg = e.kg || {}; fn(e);
    if (e.fini || e.faits || Object.keys(e.series).length || Object.keys(e.kg).length) log[cle] = e; else delete log[cle];
    ecrire('sport_log', log);
  }
  function series(cle, k) { return ((lire('sport_log')[cle] || {}).series || {})[k] || []; }
  function cocher(cle, k, n, on) {
    modifier(cle, function (e) {
      var l = (e.series[k] || []).filter(function (i) { return i !== n; }); if (on) l.push(n);
      if (on && !e.kg[k] && poids(k)) e.kg[k] = poids(k);
      if (l.length) e.series[k] = l.sort(); else delete e.series[k];
    });
  }
  function decocher(cle) { modifier(cle, function (e) { e.series = {}; }); }
  function finir(cle, on) {
    modifier(cle, function (e) { if (on) e.fini = true; else delete e.fini; });
    var l = evenements(), ev = lie(cle, l); if (!ev || !!ev.done === on) return;
    ev.done = on; ecrire('planner_events', l);
    if (ev.statId) statistique(ev, on);
  }
  // Même effet que setEventDoneState (../index.html) quand l'événement est relié à une statistique.
  function statistique(ev, on) {
    var l, st; try { l = JSON.parse(localStorage.getItem('stat_entries')) || []; st = JSON.parse(localStorage.getItem('custom_stats')) || []; } catch (e) { return; }
    st = st.filter(function (s) { return s.id === ev.statId; })[0] || {};
    if (on) l.push({ statId: ev.statId, amount: st.progressType === 'duration' ? (parseInt(ev.duration) || 60) / 60 : st.progressType === 'amount' ? parseFloat(ev.statAmount) || 0 : 1, source: 'task', label: ev.name, sourceRef: ev.id, date: new Date().toISOString() });
    else { var i = l.map(function (e) { return e.sourceRef; }).lastIndexOf(ev.id); if (i >= 0) l.splice(i, 1); }
    ecrire('stat_entries', l);
  }
  // Bilan de fin : les exercices vraiment faits, { code: poids }.
  function bilan(cle, faits) {
    Object.keys(faits).forEach(function (k) { var v = faits[k] = String(faits[k]).trim(); if (v && v !== poidsSeance(cle, k)) ecrirePoids(k, v); });
    modifier(cle, function (x) { x.faits = faits; x.fini = true; });
    finir(cle, true);
  }
  function avancement(cle) {
    var o = occ(cle), on = choisis(o.seance);
    return { faites: on.reduce(function (t, x) { return t + series(cle, x.k).length; }, 0), total: on.reduce(function (t, x) { return t + x.s; }, 0) };
  }

  function poids(k) { return lire('sport_weights')[k] || ''; }
  function poidsSeance(cle, k) { var e = lire('sport_log')[cle] || {}; return (e.faits || {})[k] || (e.kg || {})[k] || poids(k); }
  function noter(k, v, cle) {
    ecrirePoids(k, v); v = String(v).trim();
    if (cle) modifier(cle, function (e) { if (v) e.kg[k] = v; else delete e.kg[k]; if (e.faits && k in e.faits) e.faits[k] = v; });
  }
  // Ce qui a été fait dans une séance : le choix de fin s'il existe, sinon les exercices qui ont une série cochée.
  function exosFaits(cle) {
    var o = occ(cle), e = lire('sport_log')[cle]; if (!o || !e) return [];
    var f = o.fini && e.faits;
    return o.seance.x.filter(function (x) { return f ? x.k in f : (e.series || {})[x.k]; }).map(function (x) { return { x: x, kg: x.nk ? '' : (f ? f[x.k] : (e.kg || {})[x.k]) || '' }; });
  }
  // Séances terminées ou commencées, de la plus récente à la plus ancienne.
  function historique() {
    var c = Object.keys(lire('sport_log')); evenements().forEach(function (e) { if (e && e.sportKey && e.done && c.indexOf(e.sportKey) < 0) c.push(e.sportKey); });
    return c.map(occ).filter(Boolean).map(function (o) { o.exos = exosFaits(o.cle); return o; })
      .filter(function (o) { return o.fini || o.exos.length; }).sort(function (a, b) { return tri(b, a); });
  }
  function poidsPasses(k) {
    var l = []; historique().forEach(function (o) { o.exos.forEach(function (f) { if (f.x.k === k && f.kg) l.push({ date: o.date, kg: f.kg }); }); }); return l;
  }
  function ecrirePoids(k, v) { var p = lire('sport_weights'); v = String(v).trim(); if (v) p[k] = v; else delete p[k]; ecrire('sport_weights', p); }

  root.Sport = { jour: jour, plus: plus, lundi: lundi, format: format, occ: occ, semaine: semaine, leJour: leJour, deplacer: deplacer,
    dedans: dedans, basculer: basculer, choisis: choisis, duree: duree, series: series, cocher: cocher, decocher: decocher, finir: finir,
    avancement: avancement, poids: poids, noter: noter,
    planifier: planifier, retirer: retirer, heureHabituelle: heureHabituelle, bilan: bilan, poidsSeance: poidsSeance, historique: historique, exosFaits: exosFaits, poidsPasses: poidsPasses };
})(typeof window !== 'undefined' ? window : globalThis);
