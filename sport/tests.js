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
  S.basculer(bas.x[0]); ok('retiré', S.choisis(bas).length === 6 && S.duree(bas) < 55);
  bas.x.forEach(function (x) { if (S.dedans(x)) S.basculer(x); }); ok('séance vide', S.duree(bas) === 0);
  ok('clés invalides', !S.occ('bas@2026-12-29') && !S.occ('x@2026-12-28') && !S.occ(''));
  print(n - ko + '/' + n + ' tests réussis');
})();
