// Meal prep — données. Tout passe par localStorage, que sync.js synchronise entre les appareils.
//   repas_semaines : { '2026-12-28': { plats: ['fajitas'], pris: ['oignon'] } }   clé = lundi de la semaine
//                     portions: { fajitas: 4 } = ce que je prévois de cuisiner
//   repas_cuisines : { '2026-12-28|fajitas': 4 }   portions cuisinées cette semaine-là : elles entrent au congélateur
//   repas_manges   : { '2026-12-29|d': { id: 'fajitas', c: true } }   repas mangés ; c = pris au congélateur
//   repas_ajuste   : { fajitas: 2 }   corrections à la main (déjà là avant, donné, mangé en plus…)
//   repas_recettes : { fajitas: { plus: [{ n: 'Riz', q: '' }], moins: ['mais'], prepa: '…' } }   changements faits dans l'appli
(function (root) {
  'use strict';
  var D = root.MealData, I = D.INGREDIENTS;
  function lire(k) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function ecrire(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  function date(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2], 12); }
  function jour(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(s, n) { var d = date(s); d.setDate(d.getDate() + n); return jour(d); }
  function lundi(s) { return plus(s, -((date(s).getDay() + 6) % 7)); }
  function format(s) { return date(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); }

  function norme(n) { return n.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(function (m) { return m.replace(/[sx]$/, ''); }).join(' '); }
  // Un nom tapé à la main retrouve l'ingrédient connu (« carotte » = « Carottes »), sinon il devient un ingrédient libre.
  function code(n) { var x = norme(n); return Object.keys(I).filter(function (k) { return norme(I[k][0]) === x || norme(I[k][2]) === x || k === x; })[0] || 'p:' + x; }

  function recette(id) {
    var r = D.RECETTES.filter(function (x) { return x.id === id; })[0]; if (!r) return null;
    var m = lire('repas_recettes')[id] || {}, moins = m.moins || [];
    var x = r.x.map(function (l) { return { k: l[0], nom: I[l[0]][0], q: l[1] || '', note: l[2] || '', rayon: I[l[0]][1] }; }).filter(function (l) { return moins.indexOf(l.k) < 0; })
      .concat((m.plus || []).map(function (p) { var k = code(p.n); return { k: k, nom: I[k] ? I[k][0] : p.n, q: p.q || '', note: '', rayon: I[k] ? I[k][1] : 'Autres', ajout: true }; }));
    return { id: id, t: r.t, x: x, prepa: m.prepa || '', modifiee: moins.length > 0 || (m.plus || []).length > 0 };
  }
  function recettes() { return D.RECETTES.map(function (r) { return recette(r.id); }); }
  function changer(id, fn) { var t = lire('repas_recettes'), m = t[id] || {}; fn(m); if (Object.keys(m).length) t[id] = m; else delete t[id]; ecrire('repas_recettes', t); }
  function ajouter(id, n, q) {
    n = n.trim(); var k = code(n); if (!norme(n)) return false;
    var moins = (lire('repas_recettes')[id] || {}).moins || [], deja = recette(id).x.some(function (l) { return l.k === k; });
    if (deja) return false;
    // Remettre un ingrédient d'origine qui avait été retiré, sauf si une nouvelle quantité est donnée.
    changer(id, function (m) {
      if (moins.indexOf(k) >= 0 && !q.trim()) m.moins = moins.filter(function (x) { return x !== k; });
      else m.plus = (m.plus || []).concat({ n: n, q: q.trim() });
      menage(m);
    });
    recocher(k); return true;
  }
  function menage(m) { ['plus', 'moins'].forEach(function (c) { if (m[c] && !m[c].length) delete m[c]; }); }
  // « moins » ne cache que les ingrédients d'origine ; un ajout est simplement effacé.
  function enlever(id, k) {
    changer(id, function (m) {
      m.plus = (m.plus || []).filter(function (p) { return code(p.n) !== k; });
      m.moins = (m.moins || []).filter(function (x) { return x !== k; }).concat(D.RECETTES.some(function (r) { return r.id === id && r.x.some(function (l) { return l[0] === k; }); }) ? k : []);
      menage(m);
    });
  }
  function origine(id) { changer(id, function (m) { delete m.plus; delete m.moins; }); }
  function noter(id, t) { changer(id, function (m) { if (t.trim()) m.prepa = t; else delete m.prepa; }); }

  function semaine(l) { var s = lire('repas_semaines')[l] || {}; return { plats: (s.plats || []).filter(recette), pris: s.pris || [], portions: s.portions || {} }; }
  function garder(l, s) { var t = lire('repas_semaines'); if (s.plats.length) t[l] = s; else delete t[l]; ecrire('repas_semaines', t); }
  function choisir(l, id) {
    var s = semaine(l), i = s.plats.indexOf(id);
    if (i >= 0) { s.plats.splice(i, 1); delete s.portions[id]; }
    else { s.plats.push(id); var ks = recette(id).x.map(function (x) { return x.k; }); s.pris = s.pris.filter(function (k) { return ks.indexOf(k) < 0; }); } // il en faut peut-être plus : à revérifier
    garder(l, s);
  }
  // ---- Portions. Ce qui reste = cuisiné + corrections - mangé : rien n'est compté deux fois, et décocher remet la portion.
  function prevu(l, id) { return semaine(l).portions[id] || 1; }
  function prevoir(l, id, n) { var s = semaine(l); if (s.plats.indexOf(id) < 0) return; s.portions[id] = Math.max(1, Math.min(30, n)); garder(l, s); if (cuisine(l, id)) cuisiner(l, id, true); }
  function cuisine(l, id) { return lire('repas_cuisines')[l + '|' + id] || 0; }
  function cuisiner(l, id, on) { var c = lire('repas_cuisines'); if (on) c[l + '|' + id] = prevu(l, id); else delete c[l + '|' + id]; ecrire('repas_cuisines', c); }
  function reste(id) {
    var c = lire('repas_cuisines'), m = lire('repas_manges'), n = lire('repas_ajuste')[id] || 0;
    Object.keys(c).forEach(function (k) { if (k.split('|')[1] === id) n += c[k]; });
    Object.keys(m).forEach(function (k) { if (m[k].id === id && m[k].c) n--; });
    return Math.max(0, n);
  }
  function mange(j, r) { return lire('repas_manges')[j + '|' + r] || null; }
  function manger(j, r, id, on) { var c = id && reste(id) > 0, m = lire('repas_manges'); if (on) m[j + '|' + r] = { id: id || '', c: !!c }; else delete m[j + '|' + r]; ecrire('repas_manges', m); }
  function corriger(id, n) { if (n < 0 && !reste(id)) return; var a = lire('repas_ajuste'); a[id] = (a[id] || 0) + n; if (!a[id]) delete a[id]; ecrire('repas_ajuste', a); }
  function congelateur() { return D.RECETTES.map(function (r) { return { id: r.id, t: r.t, n: reste(r.id) }; }).filter(function (x) { return x.n; }); }

  function prendre(l, k, on) { var s = semaine(l); s.pris = s.pris.filter(function (x) { return x !== k; }); if (on) s.pris.push(k); garder(l, s); }
  function recocher(k) { var t = lire('repas_semaines'); Object.keys(t).forEach(function (l) { t[l].pris = (t[l].pris || []).filter(function (x) { return x !== k; }); }); ecrire('repas_semaines', t); }

  // « 4 escalopes » + « 4 escalopes » = « 8 escalopes ». Si une quantité manque ou diffère, pas de total : on détaille par plat.
  function total(qs) {
    var u = null, s = 0;
    for (var i = 0; i < qs.length; i++) {
      var m = /^(\d+(?:[.,]\d+)?)(?:\s+(.*))?$/.exec(qs[i]), w = m && (m[2] || '');
      if (!m || /^(à|to|\+|ou|or) ?/.test(w) || /\+/.test(w) || (u !== null && u !== w)) return qs.length === 1 ? qs[0] : '';
      u = w; s += parseFloat(m[1].replace(',', '.'));
    }
    return qs.length ? (String(Math.round(s * 100) / 100).replace('.', ',') + ' ' + u).trim() : '';
  }
  function courses(l) {
    var s = semaine(l), par = {};
    s.plats.map(recette).forEach(function (r) { r.x.forEach(function (x) {
      if (x.rayon === 'Maison') return;
      (par[x.k] = par[x.k] || { k: x.k, nom: x.nom, rayon: x.rayon, pris: s.pris.indexOf(x.k) >= 0, plats: [] }).plats.push({ t: r.t, q: x.q });
    }); });
    var l2 = Object.keys(par).map(function (k) { var c = par[k]; c.total = total(c.plats.map(function (p) { return p.q; })); return c; });
    return D.RAYONS.map(function (r) { return { rayon: r, x: l2.filter(function (c) { return c.rayon === r; }) }; }).filter(function (r) { return r.x.length; });
  }

  root.Meal = { jour: jour, plus: plus, lundi: lundi, format: format, recette: recette, recettes: recettes, ajouter: ajouter, enlever: enlever, origine: origine,
    noter: noter, semaine: semaine, choisir: choisir, prendre: prendre, courses: courses,
    prevu: prevu, prevoir: prevoir, cuisine: cuisine, cuisiner: cuisiner, reste: reste, mange: mange, manger: manger, corriger: corriger, congelateur: congelateur };
})(typeof window !== 'undefined' ? window : globalThis);
