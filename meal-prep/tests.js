// jsc meal-prep/recettes.js meal-prep/dessins.js meal-prep/store.js meal-prep/tests.js
(function () {
  var mem = {}, ko = 0, n = 0, S = '2026-12-28', M = Meal;
  globalThis.localStorage = { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); } };
  function ok(nom, v) { n++; if (!v) { ko++; print('ÉCHEC : ' + nom); } }
  function art(k) { var a; M.courses(S).forEach(function (r) { r.x.forEach(function (x) { if (x.k === k) a = x; }); }); return a; }
  ok('12 recettes au moins', M.recettes().length >= 12);
  M.recettes().forEach(function (r) {
    ok(r.id + ' dessin', MealDessins.aPlat(r.id));
    ok(r.id + ' sans doublon', new Set(r.x.map(function (x) { return x.k; })).size === r.x.length);
  });
  Object.keys(MealData.INGREDIENTS).forEach(function (k) { ok(k + ' dessin', MealDessins.aIngredient(k)); });
  ok('semaine vide', !M.courses(S).length);
  M.choisir(S, 'champignons-noirs'); M.choisir(S, 'teriyaki');
  ok('quantités additionnées', art('poulet').total === '8 escalopes' && art('champignon-noir').total === '100 g' && art('maizena').total === '4 c. à c.' && art('oignon').total === '2');
  ok('pas d\'eau à acheter', !art('eau'));
  M.choisir(S, 'fajitas');
  ok('pas de faux total', art('oignon').total === '' && art('oignon').plats.length === 3 && art('poulet').total === '');
  M.prendre(S, 'oignon', true); ok('pris', art('oignon').pris);
  M.choisir(S, 'poulet-creme'); ok('à revérifier après un nouveau plat', !art('oignon').pris && art('creme').total === '');
  M.choisir(S, 'fajitas'); ok('plat retiré', !art('tortilla') && M.semaine(S).plats.length === 3);
  ok('autre semaine vide', !M.semaine('2027-01-04').plats.length);
  M.ajouter('bolognaise', 'Pâtes', '500 g'); M.choisir(S, 'bolognaise');
  ok('ingrédient ajouté', art('p:pate').total === '500 g' && art('p:pate').rayon === 'Autres');
  ok('reconnu en anglais aussi', !M.ajouter('bolognaise', 'carrots', ''));
  ok('ingrédient reconnu', !M.ajouter('bolognaise', 'carotte', '') && M.ajouter('salade', 'oeufs', '2') && M.recette('salade').x.some(function (x) { return x.k === 'oeuf'; }));
  M.enlever('bolognaise', 'carotte'); ok('retiré', !M.recette('bolognaise').x.some(function (x) { return x.k === 'carotte'; }));
  M.ajouter('bolognaise', 'carottes', '3'); ok('remis avec quantité', M.recette('bolognaise').x.filter(function (x) { return x.k === 'carotte'; }).map(function (x) { return x.q; }).join() === '3');
  M.enlever('bolognaise', 'carotte'); ok('retiré à nouveau', !M.recette('bolognaise').x.some(function (x) { return x.k === 'carotte'; }));
  M.noter('bolognaise', 'Faire revenir'); M.origine('bolognaise');
  ok('recette d\'origine, préparation gardée', M.recette('bolognaise').x.length === 5 && M.recette('bolognaise').prepa === 'Faire revenir');
  M.prevoir(S, 'teriyaki', 4); ok('prévu, pas encore au congélateur', M.prevu(S, 'teriyaki') === 4 && M.reste('teriyaki') === 0);
  M.cuisiner(S, 'teriyaki', true); M.cuisiner(S, 'teriyaki', true); ok('cuisiné une seule fois', M.reste('teriyaki') === 4);
  M.manger('2026-12-29', 'd', 'teriyaki', true); M.manger('2026-12-30', 'd', 'teriyaki', true); ok('mangé deux fois', M.reste('teriyaki') === 2 && M.congelateur().length === 1);
  M.manger('2026-12-29', 'd', 'teriyaki', false); ok('décoché, la portion revient', M.reste('teriyaki') === 3);
  M.choisir(S, 'teriyaki'); ok('retiré de la semaine, toujours au congélateur', M.reste('teriyaki') === 3 && M.semaine(S).plats.indexOf('teriyaki') < 0);
  M.manger('2026-12-31', 'd', 'salade', true); ok('sans stock, rien à décompter', M.reste('salade') === 0); M.corriger('salade', 2); ok('correction', M.reste('salade') === 2);
  M.corriger('salade', -1); M.corriger('salade', -1); M.corriger('salade', -1); M.corriger('salade', 1); ok('jamais sous zéro', M.reste('salade') === 1);
  print(n - ko + '/' + n + ' tests réussis');
})();
