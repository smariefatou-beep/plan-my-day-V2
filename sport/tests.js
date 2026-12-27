// jsc sport/dessins.js sport/exercices.js sport/store.js sport/tests.js
(function () {
  var mem = {}, ko = 0, n = 0;
  globalThis.localStorage = { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); } };
  function ok(nom, v) { n++; if (!v) { ko++; print('ÉCHEC : ' + nom); } }
  var S = Sport, X = [].concat.apply([], SportData.SEANCES.map(function (s) { return s.x; })), cle = 'bas@2026-12-28', bas = SportData.SEANCES[0];
  ok('au moins les 41 exercices de départ', X.length >= 41);
  ok('codes uniques', new Set(X.map(function (x) { return x.k; })).size === X.length);
  X.forEach(function (x) {
    ok(x.k + ' complet', x.n && x.g && x.s && x.r && x.b && x.m && x.v && x.e.length && x.a.length);
    ok(x.k + ' dessins', x.i.length === 2 && x.i.every(function (i) { return /^<svg/.test(i) && !/NaN|undefined/.test(i); }));
  });
  ok('durées', SportData.SEANCES.map(S.duree).join() === '55,45,50');
  ok('lundi', S.lundi('2027-01-03') === '2026-12-28' && S.lundi('2026-12-28') === '2026-12-28');
  ok('changement d\'heure', S.plus('2026-10-24', 2) === '2026-10-26' && S.plus('2027-03-27', 2) === '2027-03-29');
  ok('jours prévus', S.semaine('2026-12-28').map(function (o) { return o.date; }).join() === '2026-12-28,2026-12-30,2027-01-01');
  S.cocher(cle, 'hip', 2, true); S.cocher(cle, 'hip', 0, true); S.noter('hip', '42,5');
  ok('séries', S.series(cle, 'hip').join() === '0,2' && S.avancement(cle).faites === 2);
  ok('semaine suivante à zéro', S.series('bas@2027-01-04', 'hip').length === 0);
  ok('poids gardé', S.poids('hip') === '42,5');
  S.deplacer(cle, '2027-01-05');
  ok('déplacée', !S.leJour('2026-12-28').length && S.leJour('2027-01-05')[0].cle === cle && S.series(cle, 'hip').length === 2);
  ok('semaine suivante inchangée', S.leJour('2027-01-04')[0].cle === 'bas@2027-01-04');
  S.deplacer(cle, '2026-12-28'); ok('remise au jour prévu', mem.sport_moves === '{}');
  S.finir(cle, true); ok('terminée', S.occ(cle).fini); S.finir(cle, false); ok('annulée', !S.occ(cle).fini);
  S.decocher(cle); ok('décochée', mem.sport_log === '{}');
  // Calendrier
  mem.planner_events = JSON.stringify([{ id: 'a', name: 'Dentiste', date: '2026-12-28T09:00:00.000Z', time: '10:00' }]);
  S.planifier(cle, '2026-12-29', '18:30');
  var evs = function () { return JSON.parse(mem.planner_events); }, o = S.occ(cle);
  ok('dans le calendrier', evs().length === 2 && evs()[0].name === 'Dentiste' && o.date === '2026-12-29' && o.heure === '18:30' && o.calendrier && evs()[1].duration === 55);
  S.planifier(cle, '2026-12-30', '07:00'); ok('pas de doublon', evs().length === 2 && S.leJour('2026-12-30').length === 2 && S.heureHabituelle() === '07:00');
  var l = evs(); l[1].date = new Date(2027, 0, 6, 12).toISOString(); mem.planner_events = JSON.stringify(l);
  ok('déplacée depuis le calendrier', S.leJour('2027-01-06').some(function (x) { return x.cle === cle; }));
  // Bilan et historique
  S.cocher(cle, 'squat', 0, true); S.bilan(cle, { hip: '45', bulg: '' });
  ok('bilan', S.occ(cle).fini && evs()[1].done && S.exosFaits(cle).map(function (f) { return f.x.k + f.kg; }).join() === 'hip45,bulg');
  ok('dernier poids', S.poids('hip') === '45');
  S.noter('hip', '50', 'bas@2027-01-11'); ok('poids seul : pas dans l\'historique', S.historique().length === 1);
  S.cocher('bas@2027-01-11', 'hip', 0, true);
  ok('historique des poids', S.poidsPasses('hip').map(function (p) { return p.date + ':' + p.kg; }).join() === '2027-01-11:50,2027-01-06:45');
  S.retirer(cle); ok('retirée du calendrier', evs().length === 1 && S.occ(cle).date === '2027-01-06' && S.occ(cle).fini);
  ok('ancien format lisible', (mem.sport_log = JSON.stringify({ 'haut@2026-12-28': { date: '2026-12-30', series: { latr: [0] }, fini: true } })) && S.historique()[0].exos[0].x.k === 'latr');
  mem.sport_log = '{}'; S.bilan('haut@2027-01-18', { curl: '6' });
  ok('bilan sans série cochée', S.exosFaits('haut@2027-01-18')[0].kg === '6' && S.occ('haut@2027-01-18').fini);
  S.finir('haut@2027-01-18', false); ok('annulé : rien dans l\'historique', !S.historique().length); mem.sport_log = '{}';
  S.basculer(bas.x[0]); ok('retiré', S.choisis(bas).length === 6 && S.duree(bas) < 55);
  bas.x.forEach(function (x) { if (S.dedans(x)) S.basculer(x); }); ok('séance vide', S.duree(bas) === 0);
  ok('clés invalides', !S.occ('bas@2026-12-29') && !S.occ('x@2026-12-28') && !S.occ(''));
  print(n - ko + '/' + n + ' tests réussis');
})();
