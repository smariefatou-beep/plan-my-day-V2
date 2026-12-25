// Tenues — compose les tenues. Fonctions pures : (vêtements, météo, règles) → tenues.
// Une tenue = { emplacement: idVêtement } avec haut/pull/bas ou robe/pull, puis veste, chaussures, sac, accessoire.
(function (root) {
  'use strict';
  var SLOTS = ['robe', 'haut', 'pull', 'bas', 'veste', 'chaussures', 'sac', 'accessoire', 'accessoire2'];
  function catOf(s) { return s === 'accessoire2' ? 'accessoire' : s; }
  var BARE = ['short', 'jupe', 'robe_courte'], OPEN = ['sandales', 'ballerines'];

  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pieces(fit) { return SLOTS.map(function (s) { return fit[s]; }).filter(Boolean); }
  function hits(rule, ps) { return rule.all.every(function (g) { return ps.some(function (p) { return g.indexOf(p.sub) !== -1 || g.indexOf(p.cat) !== -1; }); }); }

  // Chaleur visée selon le ressenti (somme des couches).
  var CURVE = [[-5, 10], [0, 9], [5, 8], [10, 6.5], [15, 4.5], [20, 2.5], [25, 1.5], [40, 1]];
  function target(t) {
    if (t <= CURVE[0][0]) return CURVE[0][1];
    for (var i = 1; i < CURVE.length; i++) if (t <= CURVE[i][0]) { var a = CURVE[i - 1], b = CURVE[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
    return 1;
  }
  function warmth(f) { return (f.robe ? f.robe.warm * 1.5 : 0) + (f.haut ? f.haut.warm : 0) + (f.pull ? f.pull.warm : 0) + (f.bas ? f.bas.warm * 0.5 : 0) + (f.veste ? f.veste.warm : 0); }

  function weatherScore(f, w) {
    if (!w) return 0;
    var s = -Math.abs(warmth(f) - target(w.feel)) * 7;
    var bare = pieces(f).some(function (p) { return BARE.indexOf(p.sub) !== -1; }), sh = f.chaussures;
    if (bare && w.feel < 10) s -= sh && sh.sub === 'bottes' ? 5 : 16;
    if (w.feel < 12 && !f.veste) s -= 14;
    if (sh && OPEN.indexOf(sh.sub) !== -1 && w.feel < 14) s -= sh.sub === 'sandales' ? 25 : 8;
    if (sh && w.feel > 23 && sh.warm === 3) s -= 12;
    if (w.rain) { if (sh) s += sh.rain ? 6 : -10; if (f.veste) s += f.veste.rain ? 5 : -2; }
    return s;
  }

  function styleScore(f, st) {
    var ps = pieces(f), s = 0, why = [];
    st.combos.forEach(function (r) { if (hits(r, ps)) { s += r.w; if (r.why) why.push([r.w, r.why]); } });
    st.avoid.forEach(function (r) { if (hits(r, ps)) s -= r.w; });
    var vivid = {};
    ps.forEach(function (p) {
      var c = p.colors[0]; if (!c || st.neutrals.indexOf(c) !== -1) return;
      if (p.sub === 'jean' || p.sub === 'veste_jean') return; // le denim se marie avec tout
      vivid[c] = 1;
    });
    var v = Object.keys(vivid), pair = function (a, b) { return st.pairs.some(function (p) { return (p[0] === a && p[1] === b) || (p[1] === a && p[0] === b); }); };
    if (v.length === 1) { s += 4; if (st.likes.indexOf(v[0]) !== -1) s += 2; }
    else if (v.length === 2) { if (pair(v[0], v[1])) { s += 6; why.push([6, 'mélange de couleurs de ton board']); } else s -= 6; }
    else if (v.length > 2) s -= 7 * v.length;
    if (v.length <= 2 && [f.sac, f.chaussures].some(function (p) { return p && st.accents.indexOf(p.colors[0]) !== -1; })) { s += 3; why.push([3, 'touche bordeaux ou rouge']); }
    var pat = ps.filter(function (p) { return p.pattern; }).length;
    if (pat > 1) s -= 8 * (pat - 1);
    why.sort(function (a, b) { return b[0] - a[0]; });
    return { s: s, why: why.slice(0, 2).map(function (x) { return x[1]; }) };
  }

  // Une pièce sans occasion cochée convient partout ; « Tous les jours » et « Cours » se valent.
  function suits(it, occ) {
    if (!it.styles || !it.styles.length) return true;
    if (it.styles.indexOf(occ) !== -1) return true;
    return (occ === 'quotidien' || occ === 'cours') && (it.styles.indexOf('quotidien') !== -1 || it.styles.indexOf('cours') !== -1);
  }
  function score(f, w, st) { var y = styleScore(f, st); return { total: y.s + weatherScore(f, w), why: y.why }; }
  function key(f) { return ['robe', 'haut', 'pull', 'bas'].map(function (s) { return f[s] ? f[s].id : ''; }).join('|'); }

  function usable(items, occ, complete) { return items.filter(function (i) { return !i.out && complete(i) && suits(i, occ); }); }
  function bySlot(items) { var g = {}; SLOTS.forEach(function (s) { g[s] = items.filter(function (i) { return i.cat === catOf(s); }); }); return g; }
  function missing(items) {
    var g = bySlot(items), m = [];
    if (!g.robe.length) { if (!g.haut.length && !g.pull.length) m.push('un haut'); if (!g.bas.length) m.push('un bas'); }
    if (!g.chaussures.length) m.push('une paire de chaussures');
    return m;
  }

  // use : { idVêtement: nombre de fois déjà proposé ou porté } pour varier.
  function best(f, slot, list, w, st, use, rand, optional) {
    var top = optional ? f : null, ts = optional ? score(f, w, st).total : -Infinity;
    list.forEach(function (it) {
      var g = Object.assign({}, f); g[slot] = it;
      var s = score(g, w, st).total + (slot === 'sac' || catOf(slot) === 'accessoire' ? 2.5 : 0) - (use[it.id] || 0) * 2.5 + rand() * 3;
      if (s > ts) { ts = s; top = g; }
    });
    return top || f;
  }
  function compose(g, w, st, use, seen, rand) {
    var pick = function (l) { return l[Math.floor(rand() * l.length)]; }, bases = [];
    var n = g.bas.length && (g.haut.length || g.pull.length) ? 260 : 0;
    for (var i = 0; i < n; i++) {
      var f = { bas: pick(g.bas) }, r = rand();
      if (g.haut.length && (r < 0.85 || !g.pull.length)) f.haut = pick(g.haut);
      if (g.pull.length && (!f.haut || r < 0.5)) f.pull = pick(g.pull);
      if (!f.haut && f.pull.sub === 'gilet' && g.haut.length) f.haut = pick(g.haut); // un gilet se porte sur un haut
      bases.push(f);
    }
    g.robe.forEach(function (d) { bases.push({ robe: d }); g.pull.forEach(function (p) { if (p.sub === 'gilet') bases.push({ robe: d, pull: p }); }); });
    // Les bases sont notées avec leur meilleure veste, sinon un pull léger d'hiver serait toujours perdant.
    var maxCoat = w && w.feel < 17 && g.veste.length ? g.veste.reduce(function (a, b) { return b.warm > a.warm ? b : a; }) : null;
    var ranked = bases.filter(function (f) { return !seen[key(f)]; }).map(function (f) {
      var t = maxCoat ? Object.assign({ veste: maxCoat }, f) : f;
      var u = pieces(f).reduce(function (s, p) { return s + (use[p.id] || 0) * 4; }, 0);
      return { f: f, s: score(t, w, st).total - u + rand() * 4 };
    }).sort(function (a, b) { return b.s - a.s; }).slice(0, 12);
    var win = null;
    ranked.forEach(function (c) {
      var f = best(c.f, 'veste', g.veste, w, st, use, rand, true);
      f = best(f, 'chaussures', g.chaussures, w, st, use, rand, false);
      f = best(f, 'sac', g.sac, w, st, use, rand, true);
      f = best(f, 'accessoire', g.accessoire, w, st, use, rand, true);
      var worn = f.accessoire && f.accessoire.sub, hat = ['bonnet', 'casquette'];
      if (f.accessoire) f = best(f, 'accessoire2', g.accessoire.filter(function (i) { return i.sub !== worn && !(hat.indexOf(i.sub) !== -1 && hat.indexOf(worn) !== -1); }), w, st, use, rand, true);
      var s = score(f, w, st).total - pieces(f).reduce(function (n, p) { return n + (use[p.id] || 0) * (p.cat === 'veste' || p.cat === 'sac' ? 0.5 : 4); }, 0);
      if (!win || s > win.s) win = { f: f, s: s };
    });
    return win && win.f;
  }

  // days : [{date, w, occ}] ; rend jusqu'à n tenues, réparties sur la météo des jours.
  function generate(items, days, st, opts) {
    var rand = rng(opts.seed || 1), use = Object.assign({}, opts.use), seen = {}, out = [], stuck = 0;
    for (var i = 0; out.length < opts.n && stuck < days.length; i++) {
      var d = days[i % days.length], g = bySlot(usable(items, d.occ || 'quotidien', opts.complete));
      var f = compose(g, d.w, st, use, seen, rand);
      if (!f) { stuck++; continue; }
      stuck = 0; seen[key(f)] = 1;
      pieces(f).forEach(function (p) { use[p.id] = (use[p.id] || 0) + 1; });
      out.push(ids(f));
    }
    return out;
  }
  function ids(f) { var o = {}; SLOTS.forEach(function (s) { if (f[s]) o[s] = f[s].id; }); return o; }
  function resolve(o, items) { var f = {}; SLOTS.forEach(function (s) { var it = o[s] && items.filter(function (i) { return i.id === o[s]; })[0]; if (it && it.cat === catOf(s)) f[s] = it; }); return f; }
  // Autres pièces possibles pour un emplacement, les mieux adaptées d'abord.
  function alternatives(o, slot, items, w, st, complete) {
    var f = resolve(o, items);
    return items.filter(function (i) { return i.cat === catOf(slot) && complete(i) && !i.out && i.id !== o[slot] && i.id !== o.accessoire && i.id !== o.accessoire2; }).map(function (i) {
      var g = Object.assign({}, f); g[slot] = i; return { it: i, s: score(g, w, st).total };
    }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.it; });
  }
  // Ce qui cloche avec la météo ou la disponibilité, en clair.
  function warnings(f, w) {
    var out = [];
    pieces(f).forEach(function (p) { if (p.out) out.push({ slot: p.cat, text: 'Cette pièce n’est pas disponible' }); });
    if (!f.robe && !f.bas) out.push({ slot: 'bas', text: 'Il manque un bas' });
    if (!f.chaussures) out.push({ slot: 'chaussures', text: 'Il manque des chaussures' });
    if (!w) return out;
    if (f.chaussures && OPEN.indexOf(f.chaussures.sub) !== -1 && w.feel < 12) out.push({ slot: 'chaussures', text: 'Il fait froid pour ces chaussures' });
    if (w.rain && f.chaussures && !f.chaussures.rain) out.push({ slot: 'chaussures', text: 'Pluie prévue : ces chaussures craignent l’eau' });
    var d = warmth(f) - target(w.feel);
    if (d < -2.5) out.push({ slot: f.veste ? (f.robe ? 'veste' : 'pull') : 'veste', text: 'Un peu léger pour ce temps' });
    if (d > 3) out.push({ slot: f.veste ? 'veste' : 'pull', text: 'Un peu chaud pour ce temps' });
    return out;
  }
  root.DressEngine = { SLOTS: SLOTS, generate: generate, alternatives: alternatives, warnings: warnings, resolve: resolve, score: score, missing: missing, usable: usable, suits: suits, warmth: warmth, target: target };
})(typeof window !== 'undefined' ? window : globalThis);
