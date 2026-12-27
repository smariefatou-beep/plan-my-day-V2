// Meal prep — l'écran : #  (ma semaine et les courses), #recettes, #r/<id> (une recette).
(function () {
  'use strict';
  var M = window.Meal, A = window.MealDessins, vue = document.getElementById('vue');
  var lundi = M.lundi(M.jour(new Date())), edite = false, vu = '';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function empreinte() { return localStorage.getItem('repas_semaines') + '|' + localStorage.getItem('repas_recettes'); }
  function ouverte() { var m = /^#r\/([\w-]+)$/.exec(location.hash); return m && M.recette(m[1]); }
  function semTxt() { return 'semaine du ' + M.format(lundi); }

  function entete(r) {
    return '<nav class="tabs"><a href="#" ' + (r ? '' : 'aria-current="page"') + '>Ma semaine</a><a href="#recettes" ' + (r ? 'aria-current="page"' : '') + '>Mes recettes</a></nav>' +
      '<div class="sem"><button type="button" class="btn-icon" data-sem="-7" aria-label="Semaine précédente"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button><span>S' + semTxt().slice(1) + '</span>' +
      '<button type="button" class="btn-icon" data-sem="7" aria-label="Semaine suivante"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button></div>';
  }
  function bouton(id, on) { return '<button type="button" class="btn" data-choix="' + id + '" aria-pressed="' + on + '">' + (on ? 'Choisi' : 'Choisir') + '</button>'; }
  function carte(r, on) {
    return '<article class="card plat ' + (on ? 'on' : '') + '"><a href="#r/' + r.id + '">' + A.plat(r.id) + '<h3>' + r.t + '</h3><p>' + r.x.length + ' ingrédients</p></a>' + bouton(r.id, on) + '</article>';
  }
  function resteTxt() { var t = 0, p = 0; M.courses(lundi).forEach(function (r) { r.x.forEach(function (x) { t++; if (x.pris) p++; }); }); return p === t ? 'Tout est pris.' : p + '/' + t + ' articles pris'; }

  function semaine() {
    var s = M.semaine(lundi);
    if (!s.plats.length) return entete(false) + '<div class="card vide">' + A.plat('autre') + '<h3>Aucun plat choisi</h3><p class="gris">Choisis 2 ou 3 plats, ta liste de courses se fait toute seule.</p><a class="btn btn-primary" href="#recettes">Choisir mes plats</a></div>';
    return entete(false) + '<h2>Mes plats</h2><div class="plats">' + s.plats.map(function (id) { return carte(M.recette(id), true); }).join('') + '</div>' +
      '<h2>Mes courses</h2><p class="gris" id="reste" aria-live="polite">' + resteTxt() + '</p><div class="colonnes">' + M.courses(lundi).map(function (g) {
        return '<section><h2>' + g.rayon + '</h2><div class="card bloc">' + g.x.map(function (x) {
          var plusieurs = x.plats.length > 1;
          return '<label class="lig"><input type="checkbox" data-pris="' + esc(x.k) + '" ' + (x.pris ? 'checked' : '') + '>' + A.ingredient(x.k) + '<div><b>' + esc(x.nom) + '</b><small>' +
            x.plats.map(function (p) { return p.t + (plusieurs && !x.total && p.q ? ' : ' + esc(p.q) : ''); }).join('<br>') + '</small></div>' + (x.total ? '<span class="q">' + esc(x.total) + '</span>' : '') + '</label>';
        }).join('') + '</div></section>';
      }).join('') + '</div>';
  }
  function liste() {
    var s = M.semaine(lundi).plats;
    return entete(true) + '<div class="plats">' + M.recettes().map(function (r) { return carte(r, s.indexOf(r.id) >= 0); }).join('') + '</div>' +
      (s.length ? '<div class="fin"><a class="btn btn-primary btn-lg" href="#">Voir ma liste de courses</a></div>' : '');
  }
  function recette(r) {
    var on = M.semaine(lundi).plats.indexOf(r.id) >= 0;
    return '<div class="colonnes"><div><div class="card grand">' + A.plat(r.id) + '</div><div class="actions"><button type="button" class="btn btn-lg" data-choix="' + r.id + '" aria-pressed="' + on + '">' + (on ? 'Choisi pour la ' : 'Choisir pour la ') + semTxt() + '</button></div></div>' +
      '<section><h2>Ingrédients</h2><div class="card bloc">' + r.x.map(function (x) {
        return '<div class="lig">' + A.ingredient(x.k) + '<div><b>' + esc(x.nom) + '</b>' + (x.note ? '<small>' + x.note + '</small>' : '') + '</div>' + (x.q ? '<span class="q">' + esc(x.q) + '</span>' : '') +
          (edite ? '<button type="button" data-moins="' + esc(x.k) + '" aria-label="Retirer ' + esc(x.nom) + '">×</button>' : '') + '</div>';
      }).join('') + (edite ? '<form class="ajout" id="ajout"><input class="champ" id="nom" list="connus" placeholder="Ingrédient" aria-label="Ingrédient" autocomplete="off"><input class="champ" id="qte" placeholder="Quantité" aria-label="Quantité" autocomplete="off"><button class="btn btn-primary">Ajouter</button></form><datalist id="connus">' +
        Object.keys(window.MealData.INGREDIENTS).map(function (k) { return '<option value="' + esc(window.MealData.INGREDIENTS[k][0]) + '">'; }).join('') + '</datalist>' : '') + '</div>' +
      '<div class="actions"><button type="button" class="btn" data-edite>' + (edite ? 'J\'ai fini' : 'Modifier les ingrédients') + '</button>' + (edite && r.modifiee ? '<button type="button" class="btn" data-origine>Remettre la liste d\'origine</button>' : '') + '</div></section>' +
      '<section><h2><label for="prepa">Préparation</label></h2><textarea id="prepa" placeholder="Note ici comment tu fais ce plat.">' + esc(r.prepa) + '</textarea></section></div>';
  }

  function rendre() {
    var r = ouverte();
    $('titre').textContent = r ? r.t : 'Meal prep';
    vue.innerHTML = r ? recette(r) : location.hash === '#recettes' ? liste() : semaine();
    $('retour').href = r ? '#recettes' : '../index.html';
    $('retour').setAttribute('aria-label', r ? 'Retour aux recettes' : 'Retour à Plan the Day');
    vu = empreinte();
  }
  vue.addEventListener('click', function (e) {
    var b = e.target.closest('button'), r = ouverte(); if (!b) return;
    var d = b.dataset;
    if (d.sem) lundi = M.plus(lundi, +d.sem);
    else if (d.choix) M.choisir(lundi, d.choix);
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
