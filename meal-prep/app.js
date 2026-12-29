// Meal prep — l'écran : #  (ma semaine et les courses), #recettes, #r/<id> (une recette).
(function () {
  'use strict';
  var M = window.Meal, A = window.MealDessins, vue = document.getElementById('vue');
  var lundi = M.lundi(M.jour(new Date())), edite = false, vu = '';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function empreinte() { return ['semaines', 'recettes', 'cuisines', 'manges', 'ajuste'].map(function (k) { return localStorage.getItem('repas_' + k); }).join('|'); }
  function ouverte() { var m = /^#r\/([\w-]+)$/.exec(location.hash); return m && M.recette(m[1]); }
  function semTxt() { return 'week of ' + M.format(lundi); }

  function entete(r) {
    return '<nav class="tabs"><a href="#" ' + (r ? '' : 'aria-current="page"') + '>My week</a><a href="#recettes" ' + (r ? 'aria-current="page"' : '') + '>My recipes</a></nav>' +
      '<div class="sem"><button type="button" class="btn-icon" data-sem="-7" aria-label="Previous week"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button><span>W' + semTxt().slice(1) + '</span>' +
      '<button type="button" class="btn-icon" data-sem="7" aria-label="Next week"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button></div>';
  }
  function bouton(id, on) { return '<button type="button" class="btn" data-choix="' + id + '" aria-pressed="' + on + '">' + (on ? 'Chosen' : 'Choose') + '</button>'; }
  function carte(r, on) {
    return '<article class="card plat ' + (on ? 'on' : '') + '"><a href="#r/' + r.id + '">' + A.plat(r.id) + '<h3>' + r.t + '</h3><p>' + (M.reste(r.id) ? M.reste(r.id) + ' in the freezer' : r.x.length + ' ingredients') + '</p></a>' + bouton(r.id, on) + '</article>';
  }
  function compteur(id, n, quoi, nom) { return '<div class="compte"><button type="button" data-' + quoi + '="-1" data-id="' + id + '" aria-label="One portion less: ' + nom + '">−</button><b>' + n + '</b><button type="button" data-' + quoi + '="1" data-id="' + id + '" aria-label="One portion more: ' + nom + '">+</button></div>'; }
  function aCuisiner(id) {
    var r = M.recette(id), n = M.prevu(lundi, id), fait = M.cuisine(lundi, id);
    return '<div class="lig"><span class="mini">' + A.plat(id) + '</span><div><b>' + r.t + '</b><small>' + (fait ? 'Cooked, in the freezer' : 'portions planned') + '</small></div>' + compteur(id, n, 'prevoir', r.t) + '<button type="button" class="btn fait" data-cuisine="' + id + '" aria-pressed="' + !!fait + '">' + (fait ? 'Done' : 'It is cooked') + '</button></div>';
  }
  function congelateur() {
    var l = M.congelateur();
    return '<h2>My freezer</h2><p class="gris">' + (l.length ? 'Tick a meal as eaten in My Day and the count goes down by itself.' : 'Nothing yet. A cooked dish shows up here with its portions.') + '</p>' +
      (l.length ? '<div class="card bloc">' + l.map(function (x) { return '<div class="lig"><span class="mini">' + A.plat(x.id) + '</span><div><b>' + x.t + '</b><small>' + (x.n > 1 ? 'portions left' : 'portion left') + '</small></div>' + compteur(x.id, x.n, 'corriger', x.t) + '</div>'; }).join('') + '</div>' : '');
  }
  function resteTxt() { var t = 0, p = 0; M.courses(lundi).forEach(function (r) { r.x.forEach(function (x) { t++; if (x.pris) p++; }); }); return p === t ? 'Everything is in the bag.' : p + '/' + t + ' items taken'; }

  function semaine() {
    var s = M.semaine(lundi);
    if (!s.plats.length) return entete(false) + '<div class="card vide">' + A.plat('autre') + '<h3>No dish chosen</h3><p class="gris">Choose 2 or 3 dishes, your shopping list writes itself.</p><a class="btn btn-primary" href="#recettes">Choose my dishes</a></div>' + congelateur();
    return entete(false) + '<h2>My dishes</h2><div class="plats">' + s.plats.map(function (id) { return carte(M.recette(id), true); }).join('') + '</div>' +
      '<h2>How many portions?</h2><div class="card bloc">' + s.plats.map(aCuisiner).join('') + '</div>' + congelateur() +
      '<h2>My shopping list</h2><p class="gris" id="reste" aria-live="polite">' + resteTxt() + '</p><div class="colonnes">' + M.courses(lundi).map(function (g) {
        return '<section><h2>' + g.rayon + '</h2><div class="card bloc">' + g.x.map(function (x) {
          var plusieurs = x.plats.length > 1;
          return '<label class="lig"><input type="checkbox" data-pris="' + esc(x.k) + '" ' + (x.pris ? 'checked' : '') + '>' + A.ingredient(x.k) + '<div><b>' + esc(x.nom) + '</b><small>' +
            x.plats.map(function (p) { return p.t + (plusieurs && !x.total && p.q ? ': ' + esc(p.q) : ''); }).join('<br>') + '</small></div>' + (x.total ? '<span class="q">' + esc(x.total) + '</span>' : '') + '</label>';
        }).join('') + '</div></section>';
      }).join('') + '</div>';
  }
  function liste() {
    var s = M.semaine(lundi).plats;
    return entete(true) + '<div class="plats">' + M.recettes().map(function (r) { return carte(r, s.indexOf(r.id) >= 0); }).join('') + '</div>' +
      (s.length ? '<div class="fin"><a class="btn btn-primary btn-lg" href="#">See my shopping list</a></div>' : '');
  }
  function recette(r) {
    var on = M.semaine(lundi).plats.indexOf(r.id) >= 0;
    return '<div class="colonnes"><div><div class="card grand">' + A.plat(r.id) + '</div><div class="actions"><button type="button" class="btn btn-lg" data-choix="' + r.id + '" aria-pressed="' + on + '">' + (on ? 'Chosen for the ' : 'Choose for the ') + semTxt() + '</button></div><div class="card bloc"><div class="lig"><div><b>In the freezer</b><small>portions left</small></div>' + compteur(r.id, M.reste(r.id), 'corriger', r.t) + '</div></div></div>' +
      '<section><h2>Ingredients</h2><div class="card bloc">' + r.x.map(function (x) {
        return '<div class="lig">' + A.ingredient(x.k) + '<div><b>' + esc(x.nom) + '</b>' + (x.note ? '<small>' + x.note + '</small>' : '') + '</div>' + (x.q ? '<span class="q">' + esc(x.q) + '</span>' : '') +
          (edite ? '<button type="button" data-moins="' + esc(x.k) + '" aria-label="Remove ' + esc(x.nom) + '">×</button>' : '') + '</div>';
      }).join('') + (edite ? '<form class="ajout" id="ajout"><input class="champ" id="nom" list="connus" placeholder="Ingredient" aria-label="Ingredient" autocomplete="off"><input class="champ" id="qte" placeholder="Amount" aria-label="Amount" autocomplete="off"><button class="btn btn-primary">Add</button></form><datalist id="connus">' +
        Object.keys(window.MealData.INGREDIENTS).map(function (k) { return '<option value="' + esc(window.MealData.INGREDIENTS[k][0]) + '">'; }).join('') + '</datalist>' : '') + '</div>' +
      '<div class="actions"><button type="button" class="btn" data-edite>' + (edite ? 'I am done' : 'Change the ingredients') + '</button>' + (edite && r.modifiee ? '<button type="button" class="btn" data-origine>Back to the original list</button>' : '') + '</div></section>' +
      '<section><h2><label for="prepa">How I make it</label></h2><textarea id="prepa" placeholder="Write here how you make this dish.">' + esc(r.prepa) + '</textarea></section></div>';
  }

  function rendre() {
    var r = ouverte();
    $('titre').textContent = r ? r.t : 'Meal prep';
    vue.innerHTML = r ? recette(r) : location.hash === '#recettes' ? liste() : semaine();
    $('retour').href = r ? '#recettes' : '../index.html';
    $('retour').setAttribute('aria-label', r ? 'Back to the recipes' : 'Back to my planner');
    vu = empreinte();
  }
  vue.addEventListener('click', function (e) {
    var b = e.target.closest('button'), r = ouverte(); if (!b) return;
    var d = b.dataset;
    if (d.sem) lundi = M.plus(lundi, +d.sem);
    else if (d.choix) M.choisir(lundi, d.choix);
    else if (d.prevoir) M.prevoir(lundi, d.id, M.prevu(lundi, d.id) + +d.prevoir);
    else if (d.corriger) M.corriger(d.id, +d.corriger);
    else if (d.cuisine) M.cuisiner(lundi, d.cuisine, !M.cuisine(lundi, d.cuisine));
    else if (d.moins) M.enlever(r.id, d.moins);
    else if ('edite' in d) edite = !edite;
    else if ('origine' in d) M.origine(r.id);
    else return;
    rendre();
  });
  vue.addEventListener('submit', function (e) {
    e.preventDefault();
    if (M.ajouter(ouverte().id, $('nom').value, $('qte').value)) rendre();
    $('nom').focus();
  });
  vue.addEventListener('change', function (e) { var k = e.target.dataset.pris; if (k) { M.prendre(lundi, k, e.target.checked); $('reste').textContent = resteTxt(); vu = empreinte(); } });
  vue.addEventListener('input', function (e) { if (e.target.id === 'prepa') { M.noter(ouverte().id, e.target.value); vu = empreinte(); } });
  window.addEventListener('hashchange', function () { edite = false; rendre(); window.scrollTo(0, 0); });
  // Données arrivées d'un autre appareil : on redessine, sauf pendant une saisie.
  setInterval(function () { var a = document.activeElement; if (a && (a.tagName === 'TEXTAREA' || a.classList.contains('champ'))) return; if (vu !== empreinte()) rendre(); }, 2000);
  rendre();
})();
