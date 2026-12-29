// Sport — l'écran : la semaine (3 séances) et la séance ouverte (#bas@2026-12-28).
(function () {
  'use strict';
  var S = window.Sport, D = window.SportData, vue = document.getElementById('vue');
  var tous = {}, bouge = false, choix = false, lundi = S.lundi(S.jour(new Date())), jourRendu = '';
  var CLES = ['sport_settings', 'sport_weights', 'sport_log', 'sport_moves', 'planner_events'];
  function $(id) { return document.getElementById(id); }
  function empreinte() { return CLES.map(function (k) { return localStorage.getItem(k); }).join('|'); }
  var vu = '';
  function occ() { return S.occ(decodeURIComponent(location.hash.slice(1))); }
  function tempsTxt(s) { var m = S.duree(s); return m ? 'About ' + m + ' min with the warm-up.' : 'Your session is empty. Open All to add exercises.'; }
  function avTxt(cle) { var a = S.avancement(cle); return a.faites + '/' + a.total + ' sets ticked'; }
  function jourTxt(j) { return S.format(j) + (j === jourRendu ? ' · today' : ''); }

  function kgTxt(v) { return v + (/[a-z]/i.test(v) ? '' : ' kg'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function onglets(h) { return '<nav class="tabs" style="margin:0 0 16px"><a href="#" ' + (h ? '' : 'aria-current="page"') + '>My week</a><a href="#historique" ' + (h ? 'aria-current="page"' : '') + '>History</a></nav>'; }
  function listeFaits(l) { return '<ul class="faits">' + l.map(function (f) { return '<li><span>' + f.x.n + '</span><b>' + (f.kg ? esc(kgTxt(f.kg)) : '') + '</b></li>'; }).join('') + '</ul>'; }
  function listePoids(l) { return '<ul class="faits">' + l.map(function (p) { return '<li><span>' + S.format(p.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + '</span><b>' + esc(kgTxt(p.kg)) + '</b></li>'; }).join('') + '</ul>'; }

  function historique() {
    $('titre').textContent = 'Sport';
    var l = S.historique(), poids = '';
    D.SEANCES.forEach(function (s) {
      var h = s.x.map(function (x) { var p = S.poidsPasses(x.k); return p.length ? '<details class="card"><summary><span>' + x.n + '</span><b>' + esc(kgTxt(p[0].kg)) + '</b></summary>' + listePoids(p) + '</details>' : ''; }).join('');
      if (h) poids += '<h4>' + s.t + '</h4><div class="passe">' + h + '</div>';
    });
    return onglets(true) + '<h2>My weights</h2>' + (poids || '<p class="gris">Your weights will show here after your first session.</p>') +
      '<h2>My sessions</h2>' + (l.length ? '<div class="passe">' + l.map(function (o) {
        return '<article class="card"><p class="quand">' + S.format(o.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</p><h3>' + o.seance.t + '</h3>' + (o.fini ? '' : '<p class="gris">Not finished yet</p>') +
          (o.exos.length ? listeFaits(o.exos) : '<p class="gris">Exercises not chosen yet</p>') + '<a class="btn" href="#' + o.cle + '">Open the session</a></article>';
      }).join('') + '</div>' : '<p class="gris">Your finished sessions will show here.</p>');
  }

  function accueil() {
    $('titre').textContent = 'Sport';
    return onglets(false) + '<div class="sem"><button class="btn-icon" data-sem="-7" aria-label="Previous week"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>' +
      '<span>Week of ' + S.format(lundi, { day: 'numeric', month: 'long' }) + '</span>' +
      '<button class="btn-icon" data-sem="7" aria-label="Next week"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button></div>' +
      '<div class="jours">' + S.semaine(lundi).map(function (o) {
        var m = S.duree(o.seance), a = S.avancement(o.cle);
        return '<a class="card ' + (o.date === jourRendu ? 'auj' : '') + '" href="#' + o.cle + '"><div><p class="quand">' + jourTxt(o.date) + (o.heure ? ' · ' + o.heure : '') + '</p><h3>' + o.seance.t + '</h3><p class="gris">' +
          (o.fini ? 'Done' : (m ? 'About ' + m + ' min' : 'Empty session') + (a.faites ? ' · ' + a.faites + '/' + a.total + ' sets' : '')) + '</p></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></a>';
      }).join('') + '</div><h2>Before you start</h2><div class="card conseils">' +
      D.CONSEILS.map(function (c) { return '<div><h4>' + c[0] + '</h4><p>' + c[1] + '</p></div>'; }).join('') + '</div>';
  }

  function passe(x) {
    var p = x.nk ? [] : S.poidsPasses(x.k); if (!p.length) return '';
    return '<details class="hist"><summary>My last weights</summary>' + listePoids(p.slice(0, 5)) + '</details>';
  }

  // Bilan de fin : tous les exercices de la séance, ceux qui ont une série cochée sont déjà choisis.
  function bilan(o) {
    var on = S.choisis(o.seance), xs = on.concat(o.seance.x.filter(function (x) { return on.indexOf(x) < 0; }));
    return '<section class="card bilan" id="bilan"><h3>What did you do?</h3><p class="gris">Tick only the exercises you did.</p>' + xs.map(function (x) {
      var f = o.faits ? x.k in o.faits : S.series(o.cle, x.k).length > 0;
      return '<div class="ligne"><label><input type="checkbox" data-fait="' + x.k + '" ' + (f ? 'checked' : '') + '><span>' + x.n + '</span></label>' + (x.nk ? '' : '<label class="kg"><input data-kgfin="' + x.k + '" inputmode="decimal" autocomplete="off" aria-label="Weight, ' + x.n + '">kg</label>') + '</div>';
    }).join('') + '<button type="button" class="btn btn-primary btn-lg" data-valider>Save my session</button><button type="button" class="btn btn-lg" data-choix="">Not now</button></section>';
  }
  function finSeance(o) {
    if (choix) return bilan(o);
    if (!o.fini) return '<button type="button" class="btn btn-primary btn-lg" data-choix="1">Finish my session</button>';
    var l = S.exosFaits(o.cle);
    return '<section class="card bilan"><h3>Session done</h3>' + (o.faits && !l.length ? '<p class="gris">No exercise chosen.</p>' : l.length ? listeFaits(l) : '') +
      '<button type="button" class="btn btn-lg ' + (o.faits ? '' : 'btn-primary') + '" data-choix="1">' + (o.faits ? 'Change what I did' : 'Choose what I did') + '</button><button type="button" class="btn btn-lg" data-fini="">Undo, I am not finished</button></section>';
  }

  function carte(x, cle) {
    var l = S.series(cle, x.k), b = '', on = S.dedans(x);
    for (var i = 0; i < x.s; i++) b += '<button type="button" data-ex="' + x.k + '" data-n="' + i + '" data-b="' + x.b + '" aria-label="' + x.n + ', set ' + (i + 1) + '" aria-pressed="' + (l.indexOf(i) >= 0) + '">' + (i + 1) + '</button>';
    function liste(t) { return '<ul>' + t.map(function (v) { return '<li>' + v + '</li>'; }).join('') + '</ul>'; }
    return '<article class="card ex" id="x-' + x.k + '"><div class="pic"><figure>' + x.i[0] + '<figcaption>' + (x.hold ? 'Good position' : 'Start') + '</figcaption></figure><figure>' + x.i[1] + '<figcaption>' + (x.hold ? 'Avoid' : 'End') + '</figcaption></figure></div>' +
      '<div class="txt"><h3>' + x.n + '</h3><p class="dose">' + x.s + ' × ' + x.r + '</p><p class="mus">' + x.m + '. Rest ' + x.b + ' s</p>' +
      '<div class="faire">' + b + (x.nk ? '' : '<label><input data-kg="' + x.k + '" inputmode="decimal" autocomplete="off" aria-label="Weight, ' + x.n + '">kg</label>') + '</div>' + passe(x) +
      '<h4>How to do it</h4>' + liste(x.e) + '<h4>Mistakes to avoid</h4>' + liste(x.a) +
      '<div class="bas"><a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' + x.v + '">Watch the video</a>' +
      '<button type="button" class="btn ' + (on ? '' : 'btn-outline') + '" data-in="' + x.k + '">' + (on ? 'Take out of my session' : 'Add to my session') + '</button></div></div></article>';
  }

  function seance(o) {
    var s = o.seance, t = !!tous[s.id], xs = t ? s.x : S.choisis(s), groupes = [];
    xs.forEach(function (x) { if (groupes.indexOf(x.g) < 0) groupes.push(x.g); });
    $('titre').textContent = s.t;
    return '<p class="quand">' + jourTxt(o.date) + (o.heure ? ' · ' + o.heure : '') + '</p><p>' + s.d.replace(/^\S+\. /, '') + '</p><p class="gris">' + tempsTxt(s) + '</p>' +
      '<p class="gris" id="avance" aria-live="polite">' + avTxt(o.cle) + '</p>' +
      '<div class="actions"><button type="button" class="btn" data-bouger aria-expanded="' + bouge + '">' + (o.calendrier ? 'Move' : 'Plan') + '</button><button type="button" class="btn" data-decocher>Untick the sets</button></div>' +
      (bouge ? window.SportDeplacer.html(o) : '') +
      '<div class="tabs"><button type="button" data-tous="" aria-pressed="' + !t + '">My session (' + S.choisis(s).length + ')</button><button type="button" data-tous="1" aria-pressed="' + t + '">All (' + s.x.length + ')</button></div>' +
      groupes.map(function (g) { return '<section><h2>' + g + '</h2><div class="liste">' + xs.filter(function (x) { return x.g === g; }).map(function (x) { return carte(x, o.cle); }).join('') + '</div></section>'; }).join('') +
      '<div class="fin">' + finSeance(o) + '</div>';
  }

  function rendre() {
    jourRendu = S.jour(new Date());
    var o = occ();
    vue.innerHTML = o ? seance(o) : location.hash === '#historique' ? historique() : accueil();
    $('retour').href = o ? '#' : '../index.html';
    $('retour').setAttribute('aria-label', o ? 'Back to the week' : 'Back to my planner');
    vue.querySelectorAll('[data-kg]').forEach(function (n) { n.value = o.fini ? S.poidsSeance(o.cle, n.dataset.kg) : S.poids(n.dataset.kg); });
    vue.querySelectorAll('[data-kgfin]').forEach(function (n) { n.value = S.poidsSeance(o.cle, n.dataset.kgfin); });
    if (o && bouge) window.SportDeplacer.brancher(vue, o.cle, function () { bouge = false; rendre(); });
    vu = empreinte();
  }

  vue.addEventListener('click', function (e) {
    var b = e.target.closest('button'), o = occ(); if (!b) return;
    var d = b.dataset;
    if (d.sem) { lundi = S.plus(lundi, +d.sem); return rendre(); }
    if (!o) return;
    if ('tous' in d) { tous[o.seance.id] = !!d.tous; return rendre(); }
    if ('bouger' in d) { bouge = !bouge; return rendre(); }
    if ('decocher' in d) { S.decocher(o.cle); return rendre(); }
    if ('fini' in d) { S.finir(o.cle, false); return rendre(); }
    if ('choix' in d) { choix = !!d.choix; rendre(); if (choix) $('bilan').scrollIntoView(); return; }
    if ('valider' in d) {
      var faits = {};
      vue.querySelectorAll('[data-fait]').forEach(function (c) { var k = c.dataset.fait, i = vue.querySelector('[data-kgfin="' + k + '"]'); if (c.checked) faits[k] = i ? i.value : ''; });
      S.bilan(o.cle, faits); choix = false; arreter(); return rendre();
    }
    if (d.in) { S.basculer(o.seance.x.filter(function (x) { return x.k === d.in; })[0]); return rendre(); }
    if (d.ex) {
      var on = b.getAttribute('aria-pressed') !== 'true';
      S.cocher(o.cle, d.ex, +d.n, on); b.setAttribute('aria-pressed', on);
      $('avance').textContent = avTxt(o.cle); vu = empreinte();
      if (on) lancer(+d.b);
    }
  });
  vue.addEventListener('input', function (e) { 
    var d = e.target.dataset, o = occ();
    if (d.kg) { S.noter(d.kg, e.target.value, o.cle); vu = empreinte(); }
    // Changer un poids dans le bilan veut dire que l'exercice a été fait.
    if (d.kgfin) vue.querySelector('[data-fait="' + d.kgfin + '"]').checked = true;
  });

  // Minuteur : l'heure de fin est gardée le temps de l'onglet, il survit donc à un rechargement.
  var fin = 0, iv;
  function tic() {
    var l = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    $('temps').textContent = l ? Math.floor(l / 60) + ':' + ('0' + l % 60).slice(-2) : 'Go again';
    if (!l) { clearInterval(iv); sessionStorage.removeItem('sport_repos'); }
  }
  function afficher(f) { clearInterval(iv); fin = f; $('repos').hidden = false; document.body.classList.add('repos'); iv = setInterval(tic, 250); tic(); }
  function lancer(s) { var f = Date.now() + s * 1000; sessionStorage.setItem('sport_repos', f); afficher(f); }
  function arreter() { clearInterval(iv); sessionStorage.removeItem('sport_repos'); $('repos').hidden = true; document.body.classList.remove('repos'); }
  $('passer').onclick = arreter;
  var reste = +sessionStorage.getItem('sport_repos'); if (reste > Date.now()) afficher(reste);

  window.addEventListener('hashchange', function () { bouge = choix = false; var o = occ(); if (o) lundi = S.lundi(o.date); rendre(); window.scrollTo(0, 0); });
  // Données arrivées d'un autre appareil, ou nouveau jour : on redessine, sauf pendant une saisie.
  setInterval(function () {
    var a = document.activeElement;
    if (choix || bouge || a && a.tagName === 'INPUT') return;
    if (vu !== empreinte() || jourRendu !== S.jour(new Date())) rendre();
  }, 2000);
  var o = occ(); if (o) lundi = S.lundi(o.date);
  rendre();
})();
