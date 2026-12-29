// École OS — le monde du semestre 2 : une forêt de fées, la nuit. À charger après art.js.
// Remplace les scènes de SchoolArt (carte, villages, plantes, tirelire, fond) quand le semestre 2
// est affiché ; le semestre 1 garde ses dessins pastel. Tout est du SVG dessiné ici.
(function (root) {
  'use strict';
  var C = root.SCHOOL_CURRICULUM, ART = root.SchoolArt;
  if (!C || C.semester !== 2 || !ART) return;
  var doc = root.document;
  doc.documentElement.classList.add('s2');
  var meta = doc.querySelector('meta[name="theme-color"]'); if (meta) meta.content = '#0B1026';

  var TEAL = '#8FF0E0', GOLD = '#FFE3A0', MOON = '#F3F1FF', STEM = '#8FA9B8', NIGHT = '#0B1026';

  // ---------------------------------------------------------------- outils
  function rng(seed) { var x = seed; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
  function f1(n) { return Math.round(n * 10) / 10; }
  function mix(a, b, k) {
    function h(c, i) { return parseInt(c.substr(1 + i * 2, 2), 16); }
    var o = '#'; for (var i = 0; i < 3; i++) o += ('0' + Math.round(h(a, i) * (1 - k) + h(b, i) * k).toString(16)).slice(-2);
    return o;
  }
  // Halos et dégradés partagés par tous les dessins de la page.
  var defs = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), made = {};
  defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  doc.body.insertBefore(defs, doc.body.firstChild);
  function def(id, html) { if (!made[id]) { made[id] = 1; defs.insertAdjacentHTML('beforeend', html); } return 'url(#' + id + ')'; }
  function halo(c) {
    var id = 'halo' + c.slice(1);
    return def(id, '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".6"/><stop offset=".45" stop-color="' + c + '" stop-opacity=".2"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>');
  }
  function vert(a, b) {
    var id = 'v' + a.slice(1) + b.slice(1);
    return def(id, '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>');
  }
  function glow(x, y, r, c, o) { return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="' + halo(c) + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }

  // ---------------------------------------------------------------- habitants et végétation
  function firefly(x, y, r, k, c) {
    return '<g class="ff" stroke="none" style="animation-delay:-' + f1((k || 0) * 0.7 % 5) + 's">' + glow(x, y, r * 4.5, c || GOLD) + '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="#FFF6D8"/></g>';
  }
  // Champignon : (x, y) = pied, h = hauteur, w = demi-largeur du chapeau, lean = inclinaison.
  function shroom(x, y, h, w, c, o) {
    o = o || {};
    var tx = x + (o.lean || 0), cy = y - h, s = Math.max(1.2, w * (o.stem || 0.13)), light = o.light || mix(c, '#FFF6DA', 0.72), g = '';
    if (!o.noGlow) g += glow(tx, cy + w * 0.35, f1(w * 1.9), o.glow || light, o.dim ? 0.5 : 0.85);
    g += '<path d="M' + f1(x - s * 1.5) + ' ' + y + 'Q' + f1(x - s * 0.7) + ' ' + f1(y - h * 0.5) + ' ' + f1(tx - s * 0.75) + ' ' + f1(cy) + 'H' + f1(tx + s * 0.75) + 'Q' + f1(x + s * 0.9) + ' ' + f1(y - h * 0.5) + ' ' + f1(x + s * 1.5) + ' ' + y + 'z" fill="' + vert(light, o.stemC || mix(STEM, NIGHT, 0.35)) + '"/>';
    // lamelles éclairées par dessous
    g += '<path d="M' + f1(tx - w) + ' ' + f1(cy) + 'Q' + f1(tx) + ' ' + f1(cy + w * 0.62) + ' ' + f1(tx + w) + ' ' + f1(cy) + 'z" fill="' + light + '"/>';
    if (w > 9) {
      var l = '', nL = w > 24 ? 11 : 7;
      for (var i = 0; i < nL; i++) { var u = -0.86 + 1.72 * i / (nL - 1); l += 'M' + f1(tx + u * w * 0.22) + ' ' + f1(cy + w * 0.1) + 'L' + f1(tx + u * w) + ' ' + f1(cy + w * 0.3 * (1 - u * u)); }
      g += '<path d="' + l + '" stroke="' + mix(c, NIGHT, 0.25) + '" stroke-width="' + (w > 24 ? 0.9 : 0.6) + '" opacity=".55"/>';
    }
    var dome = o.dome || 0.95;
    g += '<path d="M' + f1(tx - w) + ' ' + f1(cy) + 'C' + f1(tx - w * 0.86) + ' ' + f1(cy - w * dome) + ' ' + f1(tx + w * 0.86) + ' ' + f1(cy - w * dome) + ' ' + f1(tx + w) + ' ' + f1(cy) + 'Q' + f1(tx) + ' ' + f1(cy + w * 0.24) + ' ' + f1(tx - w) + ' ' + f1(cy) + 'z" fill="' + vert(mix(c, '#FFFFFF', 0.16), mix(c, NIGHT, 0.42)) + '"/>';
    if (w > 6 && !o.plain) {
      [[-0.55, 0.24, 0.1], [-0.2, 0.52, 0.12], [0.22, 0.42, 0.09], [0.55, 0.22, 0.11], [-0.02, 0.2, 0.08], [0.36, 0.1, 0.05], [-0.34, 0.08, 0.05]].forEach(function (d) {
        g += '<ellipse cx="' + f1(tx + d[0] * w) + '" cy="' + f1(cy - d[1] * w * dome) + '" rx="' + f1(d[2] * w) + '" ry="' + f1(d[2] * w * 0.68) + '" fill="' + (o.dots || '#FFF8E4') + '" opacity=".92"/>';
      });
    }
    return g;
  }
  function cluster(x, y, s, c) { return shroom(x - 6 * s, y, 7 * s, 4.5 * s, c, { dim: 1 }) + shroom(x + 5 * s, y + 1, 5 * s, 3.6 * s, c, { dim: 1 }) + shroom(x, y + 1, 12 * s, 6.5 * s, c, { dim: 1 }); }
  // Grand arbre : tronc évasé, racines, branches, lianes.
  function trunk(x, y, h, w, c, seed) {
    var R = rng(seed || 3), t = y - h, g = '<g fill="' + c + '"><path d="M' + f1(x - w * 2.3) + ' ' + y + 'C' + f1(x - w * 0.9) + ' ' + f1(y - h * 0.08) + ' ' + f1(x - w * 0.75) + ' ' + f1(y - h * 0.3) + ' ' + f1(x - w * 0.6) + ' ' + t +
      'H' + f1(x + w * 0.6) + 'C' + f1(x + w * 0.7) + ' ' + f1(y - h * 0.3) + ' ' + f1(x + w) + ' ' + f1(y - h * 0.08) + ' ' + f1(x + w * 2.5) + ' ' + y + 'z"/></g>';
    var b1 = y - h * (0.55 + R() * 0.12), b2 = y - h * (0.72 + R() * 0.1);
    g += '<g stroke="' + c + '" fill="none" stroke-linecap="round"><path d="M' + x + ' ' + f1(b1) + 'q' + f1(w * 1.6) + ' ' + f1(-w * 0.4) + ' ' + f1(w * 2.9) + ' ' + f1(-w * 2.6) + '" stroke-width="' + f1(w * 0.42) + '"/><path d="M' + x + ' ' + f1(b2) + 'q' + f1(-w * 1.5) + ' ' + f1(-w * 0.3) + ' ' + f1(-w * 2.6) + ' ' + f1(-w * 2.2) + '" stroke-width="' + f1(w * 0.34) + '"/>' +
      '<path d="M' + f1(x + w * 1.7) + ' ' + f1(b1 - w) + 'v' + f1(w * 2.2) + 'M' + f1(x + w * 2.2) + ' ' + f1(b1 - w * 1.5) + 'v' + f1(w * 1.5) + 'M' + f1(x - w * 1.6) + ' ' + f1(b2 - w * 0.9) + 'v' + f1(w * 1.8) + '" stroke-width="' + f1(Math.max(0.7, w * 0.07)) + '"/></g>';
    return g;
  }
  function fern(x, y, s, c, flip) {
    var g = '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')" stroke="' + c + '" fill="none" stroke-linecap="round" stroke-width="1.7">';
    [[-32, 1], [6, 0.82], [38, 0.95]].forEach(function (a) {
      var l = 'M0 0Q2-10 0-22';
      for (var i = 1; i < 7; i++) l += 'M' + f1(1 - i * 0.1) + ' ' + f1(-i * 3.2) + 'l' + f1(5.6 - i * 0.6) + '-2.6M' + f1(1 - i * 0.1) + ' ' + f1(-i * 3.2) + 'l-' + f1(5.6 - i * 0.6) + '-2.6';
      g += '<path transform="rotate(' + a[0] + ') scale(' + a[1] + ')" d="' + l + '"/>';
    });
    return g + '</g>';
  }
  // Petite fée : robe de lumière, ailes, bras levés.
  function fairy(x, y, s, flip, c) {
    c = c || '#CFE6FF';
    return '<g class="fairy"><g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')">' + glow(0, -14, 26, c) +
      '<g fill="' + mix(c, '#FFFFFF', 0.45) + '" opacity=".72"><path d="M0-20C-7-34-18-36-19-31-19-24-8-18 0-18z"/><path d="M0-18C-9-18-15-12-13-8-9-6-3-12 0-16z"/><path d="M1-20C5-33 13-37 15-32 16-25 8-19 1-18z"/></g>' +
      '<path d="M0-21C-2.5-19-2-16-1.8-14.5-3-9-6-3-8 1c5 2.6 11 2.6 16 0C6-3 3-9 1.8-14.5 2-16 2.5-19 0-21z" fill="' + MOON + '"/>' +
      '<path d="M-1-13C-2-8-4-3-5 1M1-13C2-8 3-3 4 1" stroke="' + c + '" stroke-width=".7" fill="none"/>' +
      '<path d="M-1.5-19q-4 1-5.5 5M1.5-19q4-1.5 6-6" stroke="' + MOON + '" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="0" cy="-24.2" r="2.7" fill="' + MOON + '"/><circle cx=".6" cy="-27.2" r="1.3" fill="' + GOLD + '"/></g></g>';
  }
  function moth(x, y, s, c, rot) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' + glow(0, 0, 13, c) + '<path d="M0 0C-3-9-10-11-11-7-11-3-5 0 0 1zM0 0C3-9 10-11 11-7 11-3 5 0 0 1z" fill="' + c + '"/><path d="M0 1C-4 1-7 5-5 7-2 7 0 4 0 1 0 4 2 7 5 7 7 5 4 1 0 1z" fill="' + mix(c, NIGHT, 0.25) + '"/><path d="M0-2v7" stroke="' + GOLD + '" stroke-width="1.5" stroke-linecap="round"/></g>';
  }
  function owl(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-8 0c-1-9-1-15 0-20l3 3c3-1.5 7-1.5 10 0l3-3c1 5 1 11 0 20-4 3-12 3-16 0z" fill="#3E4A78"/><path d="M-4-7c2 2 6 2 8 0M-4-3c2 2 6 2 8 0" stroke="#7E8DC0" stroke-width="1" fill="none"/>' + glow(-3.4, -13, 6, GOLD) + glow(3.4, -13, 6, GOLD) + '<circle cx="-3.4" cy="-13" r="2.7" fill="' + GOLD + '"/><circle cx="3.4" cy="-13" r="2.7" fill="' + GOLD + '"/><circle cx="-3.4" cy="-13" r="1.1" fill="' + NIGHT + '"/><circle cx="3.4" cy="-13" r="1.1" fill="' + NIGHT + '"/><path d="M-1-10h2l-1 2z" fill="#F7A97B"/></g>';
  }
  function snail(x, y, s, c) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + glow(0, -6, 15, c) + '<path d="M-11 0c6-3 14-1 18-5 1-3 3-4 5-3 2 2 0 6-4 8z" fill="#B9C6E6"/><path d="M10-8l1.5-4M12-7.5l3-3" stroke="#B9C6E6" stroke-width="1" stroke-linecap="round"/><circle cx="-1" cy="-7" r="6.5" fill="' + c + '"/><path d="M-1-7c1-1 2.5 0 2 1.5-1 2-4 1.5-4.5-1C-3.5-10 1-12 3.5-9" stroke="' + NIGHT + '" stroke-width="1" fill="none" stroke-linecap="round"/></g>';
  }
  function stars(R, n, w, h) { var g = ''; for (var i = 0; i < n; i++) g += '<circle cx="' + f1(R() * w) + '" cy="' + f1(R() * h) + '" r="' + f1(0.4 + R() * 0.9) + '" fill="' + (R() > 0.6 ? GOLD : MOON) + '" opacity="' + f1(0.35 + R() * 0.6) + '"/>'; return g; }

  // ---------------------------------------------------------------- maisons (pied en x, y ; ±34 de large, ~72 de haut)
  function door(x, y, s) { return glow(x, y - 5 * s, 13 * s, GOLD) + '<path d="M' + f1(x - 4 * s) + ' ' + y + 'v' + f1(-7 * s) + 'a' + f1(4 * s) + ' ' + f1(4 * s) + ' 0 0 1 ' + f1(8 * s) + ' 0v' + f1(7 * s) + 'z" fill="#6A4A3C" stroke="' + GOLD + '" stroke-width=".9"/><circle cx="' + f1(x + 2 * s) + '" cy="' + f1(y - 5 * s) + '" r=".9" fill="' + GOLD + '"/>'; }
  function win(x, y, r) { return glow(x, y, f1(r * 3.6), GOLD) + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + GOLD + '"/><path d="M' + x + ' ' + f1(y - r) + 'v' + f1(r * 2) + 'M' + f1(x - r) + ' ' + y + 'h' + f1(r * 2) + '" stroke="#6A4A3C" stroke-width=".9"/>'; }
  function lantern(x, y, c) { return '<path d="M' + x + ' ' + (y - 8) + 'v5" stroke="#B9C6E6" stroke-width=".8"/>' + glow(x, y, 11, c) + '<ellipse cx="' + x + '" cy="' + y + '" rx="3" ry="3.6" fill="' + c + '"/>'; }
  function moss(w) { return '<ellipse cx="0" cy="1" rx="' + w + '" ry="6" fill="#1F4A4A"/><ellipse cx="-4" cy="-1" rx="' + f1(w * 0.75) + '" ry="4" fill="#2C6660"/>'; }
  var HOUSES = {
    // Statistics : la grande maison-champignon
    cottage: function (c) { return moss(32) + shroom(0, 0, 36, 32, c, { stem: 0.36, stemC: '#6F86A0' }) + door(0, 0, 1.1) + win(-1, -24, 3.2) + cluster(-27, 2, 0.7, c); },
    // European Institutions : trois tours et leurs fanions
    manor: function (c) { return moss(34) + shroom(-19, 0, 34, 15, c, { stem: 0.42, stemC: '#6F78A8' }) + shroom(20, 0, 28, 14, c, { stem: 0.42, stemC: '#6F78A8' }) + shroom(0, 1, 50, 19, c, { stem: 0.42, stemC: '#7F88B8' }) +
      win(-19, -20, 2.4) + win(20, -16, 2.4) + win(0, -34, 2.8) + door(0, 1, 1) + '<path d="M0-64v-9l8 3-8 3" fill="' + GOLD + '" stroke="' + GOLD + '" stroke-width="1"/>'; },
    // Managerial Accounting : l'échoppe aux pièces d'or
    shop: function (c) { return moss(32) + shroom(-2, 0, 32, 30, c, { stem: 0.4, dome: 0.72, stemC: '#8A7590' }) + door(-7, 0, 1) + win(5, -13, 3) + lantern(-24, -20, GOLD) + lantern(21, -20, GOLD) +
      '<g fill="' + GOLD + '" stroke="#9A7430" stroke-width=".7"><ellipse cx="22" cy="0" rx="5" ry="2"/><ellipse cx="22" cy="-3" rx="5" ry="2"/><ellipse cx="22" cy="-6" rx="5" ry="2"/><ellipse cx="29" cy="1" rx="4" ry="1.7"/></g>'; },
    // Psychology : l'arbre creux qui observe
    gazebo: function (c) { return moss(32) + '<g fill="' + mix(c, NIGHT, 0.55) + '"><circle cx="-16" cy="-50" r="15"/><circle cx="15" cy="-52" r="16"/><circle cx="0" cy="-60" r="16"/></g><g fill="' + mix(c, NIGHT, 0.25) + '"><circle cx="-10" cy="-55" r="11"/><circle cx="12" cy="-58" r="11"/></g>' +
      '<path d="M-20 1c9-3 10-14 9-26-1-8-6-12-9-15l4-2c4 3 7 5 10 9 0-6 0-9-1-13h8c-1 5-1 8 0 12 3-5 6-7 9-9l4 3c-5 4-9 9-9 16 0 13 3 22 13 25z" fill="#6B5A58"/>' + win(-3, -27, 2.8) + win(5, -27, 2.8) + door(1, 0, 1) + firefly(-20, -58, 1.3, 1) + firefly(18, -62, 1.3, 3) + firefly(2, -68, 1.2, 5); },
    // Sustainability : la colline végétale
    nook: function (c) { return '<path d="M-34 2C-32-24-18-38 0-38S32-24 34 2z" fill="' + vert(mix(c, NIGHT, 0.15), mix(c, NIGHT, 0.62)) + '"/>' + fern(-22, -14, 0.8, mix(c, '#FFFFFF', 0.2)) + fern(22, -16, 0.8, mix(c, '#FFFFFF', 0.2), 1) + door(0, 1, 1.5) + win(-14, -11, 2.7) + win(14, -11, 2.7) +
      shroom(6, -35, 16, 11, c) + shroom(-9, -33, 10, 7, TEAL, { dim: 1 }); },
    // Computer Skills : les cristaux
    stall: function (c) { var l = mix(c, '#FFFFFF', 0.35), m = mix(c, '#FFFFFF', 0.12), d = mix(c, NIGHT, 0.35); return glow(0, -26, 48, '#B99BD6') + moss(30) +
      '<path d="M-7 0l-14-24 5-18 10 14z" fill="' + m + '"/><path d="M-16-42l1 30 8 12-6-28z" fill="' + l + '"/><path d="M7 0l15-20-3-17-12 13z" fill="' + m + '"/><path d="M19-37l-6 24-6 13 1-24z" fill="' + l + '"/><path d="M-11 1l-2-44L0-68l12 25-1 44z" fill="' + m + '"/><path d="M0-68l3 28-3 41h-11l-2-44z" fill="' + l + '"/><path d="M0-68l12 25-9 3zM11 1l1-44-9 3-3 41z" fill="' + d + '" opacity=".55"/>' + door(0, 1, 1) + '<path d="M-6-34h4v5M7-30H4v-6" stroke="' + TEAL + '" stroke-width="1" fill="none"/><circle cx="-2" cy="-28" r="1.3" fill="' + TEAL + '"/><circle cx="4" cy="-37" r="1.3" fill="' + TEAL + '"/>'; },
    // Chinese : la pagode-champignon
    teahouse: function (c) { return moss(32) + '<path d="M-9 0v-58H9V0z" fill="#7B5A58"/>' + shroom(0, 0, 24, 30, c, { dome: 0.5, stem: 0.1, plain: 1 }) + shroom(0, -18, 24, 22, c, { dome: 0.55, stem: 0.1, plain: 1 }) + shroom(0, -34, 24, 14, c, { dome: 0.9, stem: 0.1, plain: 1 }) +
      '<path d="M-30-24q-4-1-5-5M30-24q4-1 5-5M-22-42q-3-1-4-4M22-42q3-1 4-4" stroke="' + mix(c, '#FFFFFF', 0.2) + '" stroke-width="2" fill="none" stroke-linecap="round"/>' + door(0, 1, 1.1) + win(0, -31, 2.4) + lantern(-25, -12, '#FF9E7A') + lantern(25, -12, '#FF9E7A'); },
    // Italian : la maison au bord de l'eau et son petit pont
    piazza: function (c) { return moss(32) + shroom(-10, 0, 36, 21, c, { stem: 0.4, stemC: '#7D93A8' }) + door(-10, 0, 1) + win(-10, -22, 2.8) + '<ellipse cx="22" cy="3" rx="15" ry="4.5" fill="#3D7FA6"/><path d="M13 3h18M17 5h9" stroke="#BFEFFF" stroke-width=".8"/>' +
      '<path d="M8 1c4-13 24-13 28 0h-6c-3-7-13-7-16 0z" fill="#8995B4"/><path d="M11-5l2 2M17-9l1 3M26-9l-1 3M33-5l-2 2" stroke="#4A5680" stroke-width=".9"/>' + shroom(24, -9, 17, 8, TEAL, { dim: 1 }); }
  };
  function building(kind, x, y, c) { return '<g transform="translate(' + x + ' ' + y + ')" stroke-linejoin="round">' + (HOUSES[kind] || HOUSES.cottage)(c) + '</g>'; }

  // ---------------------------------------------------------------- la carte (420×430)
  function mapScene(roads) {
    var R = rng(21), g = '<rect width="420" height="430" fill="' + vert('#1B1D4A', '#0C1C36') + '"/>' + stars(R, 60, 420, 120);
    g += glow(330, 44, 80, '#C9C6FF') + '<circle cx="330" cy="44" r="17" fill="' + MOON + '"/><circle cx="337" cy="39" r="14.5" fill="#2A2C63"/>';
    // fond : troncs lointains et brume
    [[18, 150, 170, 9], [58, 140, 160, 6], [140, 130, 150, 7], [172, 126, 150, 5], [262, 132, 150, 7], [404, 160, 180, 10]].forEach(function (t, i) { g += trunk(t[0], t[1], t[2], t[3], i % 2 ? '#25295C' : '#212654', i + 2); });
    g += '<path d="M0 120c60-22 130-14 200-6s150-16 220 0v316H0z" fill="#15304A"/><path d="M0 236c80-22 150 6 230-8s140-16 190-4v206H0z" fill="#143A48"/><path d="M0 344c90-18 170 8 250-4s120-10 170 0v90H0z" fill="#174248"/>';
    [[60, 170, 60], [330, 160, 70], [200, 300, 80], [60, 392, 60], [360, 400, 70]].forEach(function (p) { g += glow(p[0], p[1], p[2], '#3FA79C', 0.55); });
    // rivière : elle naît d'une cascade, s'élargit et reflète la lune
    var RIV = 'M296 128C286 150 300 172 288 198S276 246 286 270 296 318 282 348 268 400 258 432H318C316 404 326 384 322 356S310 312 312 284 306 238 310 212 314 158 308 128z';
    g += '<path d="M280 132c-2-16 6-26 20-28 14 0 26 10 26 28-14 7-32 7-46 0z" fill="#2B3566"/><path d="M296 108h13l1 24h-16z" fill="#8FC9E6" opacity=".75"/><path d="M299 108v23M303 108v24M306 108v23" stroke="#E6FAFF" stroke-width=".9" opacity=".8"/>' + glow(302, 132, 20, '#BFEFFF');
    g += '<path d="' + RIV + '" fill="' + vert('#3C86AC', '#1C4A78') + '"/>';
    for (var q = 0; q < 26; q++) { var ry = 140 + q * 11, rx = 299 + Math.sin(q * 0.9) * 6 + (R() - 0.5) * 8 - q * 0.35; g += '<path d="M' + f1(rx - 3 - R() * 4) + ' ' + ry + 'q3.5 -1.5 ' + f1(5 + R() * 5) + ' 0" stroke="' + (q % 4 ? '#8FD0E6' : MOON) + '" stroke-width=".9" fill="none" stroke-linecap="round" opacity="' + f1(0.35 + R() * 0.45) + '"/>'; }
    // sentier de pierres lumineuses
    (roads || []).forEach(function (d) { g += '<path d="' + d + '" stroke="#2B5E68" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" stroke="#A5EEE0" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray=".1 10"/>'; });
    g += '<path d="M268 214c6-16 36-16 42 0l-1 6h-8c-4-9-20-9-24 0h-8z" fill="#8995B4"/><path d="M274 208l3 3M284 203l1 4M295 203l-1 4M305 208l-3 3" stroke="#4A5680"/>';
    // géants
    g += shroom(152, 146, 66, 24, '#6E62B8', { stem: 0.09 }) + shroom(134, 150, 42, 16, '#5B6FC0', { stem: 0.1 }) + shroom(396, 128, 70, 25, '#4F86B8', { stem: 0.09 }) + shroom(278, 118, 38, 14, '#8A5FAE', { stem: 0.1 }) +
      shroom(24, 252, 60, 20, '#4E9C9C', { stem: 0.1 }) + shroom(400, 268, 48, 19, '#7D6AC2', { stem: 0.1 }) + shroom(146, 412, 50, 20, '#5B7BC4', { stem: 0.1 }) + shroom(130, 416, 30, 12, '#A4699C', { stem: 0.1 });
    g += trunk(2, 432, 440, 10, '#0A1328', 9) + trunk(420, 432, 440, 10, '#0A1328', 5) + owl(398, 190, 0.7);
    [[150, 196, 0.8, TEAL], [40, 164, 0.8, '#B9A7F0'], [136, 262, 0.7, '#E6B0D6'], [338, 262, 0.8, TEAL], [34, 356, 0.8, TEAL], [268, 402, 0.9, '#B9A7F0'], [386, 384, 0.8, '#E6B0D6'], [262, 176, 0.6, GOLD]].forEach(function (p) { g += cluster(p[0], p[1], p[2], p[3]); });
    [[20, 420, 1, '#2F7A70'], [106, 426, 0.8, '#3F6E8C'], [192, 428, 0.9, '#2F7A70'], [330, 424, 1, '#3F6E8C'], [394, 426, 1, '#2F7A70'], [160, 340, 0.6, '#347A76'], [378, 222, 0.6, '#347A76'], [30, 296, 0.6, '#347A76']].forEach(function (p, i) { g += fern(p[0], p[1], p[2], p[3], i % 2); });
    g += fairy(156, 304, 0.72, 0, '#CFE6FF') + fairy(252, 64, 0.6, 1, '#E8D4FF') + fairy(320, 344, 0.6, 1, '#D2FFF2') + moth(48, 60, 0.7, '#8FC6F2', 14) + moth(262, 330, 0.55, '#B9A7F0', -18) + snail(186, 408, 0.7, '#E6B0D6');
    for (var i = 0; i < 30; i++) g += firefly(16 + R() * 390, 70 + R() * 340, 0.8 + R() * 0.7, i, i % 4 ? GOLD : TEAL);
    return g;
  }

  // ---------------------------------------------------------------- un village (400×170), dans la couleur de la matière
  var KIND = { ST11: 'cottage', LW11: 'manor', AC11: 'shop', PS11: 'gazebo', SE11: 'nook', CO11: 'stall', ZH: 'teahouse', IT: 'piazza' };
  function village(id, c) {
    var seed = 0; for (var i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) % 9973;
    var R = rng(seed + 7), tint = mix('#17204A', c, 0.16), flip = seed % 2;
    function X(x) { return flip ? 400 - x : x; }
    var g = '<svg class="village" viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="400" height="170" fill="' + vert('#12163A', tint) + '"/>' + stars(R, 34, 400, 80) + glow(200, 100, 150, c, 0.55);
    for (var t = 0; t < 9; t++) g += trunk(f1(14 + t * 46 + R() * 18), 116, 130, f1(4 + R() * 5), mix(tint, NIGHT, 0.35 + (t % 3) * 0.12), t + seed % 50);
    g += '<path d="M0 112c50-16 120-18 190-8s140-8 210 2v64H0z" fill="' + mix('#17404A', c, 0.12) + '"/>';
    g += shroom(X(44), 126, 78, 31, mix(c, '#5B6FC0', 0.35), { stem: 0.1 }) + shroom(X(82), 128, 50, 20, mix(c, '#8A5FAE', 0.35), { stem: 0.1 }) + shroom(X(352), 126, 88, 33, mix(c, '#4F86B8', 0.3), { stem: 0.09 }) + shroom(X(316), 124, 54, 18, mix(c, '#4E9C9C', 0.3), { stem: 0.1 });
    g += '<path d="M0 138c70-14 150-12 220-6s130 2 180-4v42H0z" fill="' + mix('#1B5452', c, 0.12) + '"/>';
    g += '<path d="M196 170c-10-12 16-18 6-32" stroke="#2B5E68" stroke-width="14"/><path d="M196 170c-10-12 16-18 6-32" stroke="#A5EEE0" stroke-width="4" stroke-dasharray=".1 9"/>';
    // la maison de la matière, et deux voisines
    g += '<g transform="translate(' + X(126) + ' 136) scale(.52)">' + building(KIND[id] || 'cottage', 0, 0, mix(c, '#8FA0E0', 0.3)) + '</g><g transform="translate(' + X(272) + ' 135) scale(.56)">' + building('cottage', 0, 0, mix(c, '#E6B0D6', 0.3)) + '</g>';
    g += '<g transform="translate(200 140) scale(1.28)">' + building(KIND[id] || 'cottage', 0, 0, c) + '</g>';
    g += cluster(X(24), 152, 1.1, TEAL) + cluster(X(150), 158, 0.8, c) + cluster(X(300), 154, 1, '#B9A7F0') + cluster(X(380), 150, 0.9, TEAL);
    g += fern(X(60), 166, 0.9, '#3A8A7C') + fern(X(252), 168, 0.8, '#4A7FA0', 1) + fern(X(338), 168, 1, '#3A8A7C', 1) + fern(X(6), 170, 1.1, '#4A7FA0');
    g += fairy(X(104), 100, 0.62, flip, mix(c, '#FFFFFF', 0.6)) + fairy(X(290), 82, 0.52, !flip, mix(c, '#FFFFFF', 0.6)) + (seed % 3 ? snail(X(230), 162, 0.75, c) : moth(X(236), 56, 0.8, mix(c, '#8FC6F2', 0.4), 12)) + moth(X(160), 44, 0.6, mix(c, '#FFFFFF', 0.2), -14);
    for (var k = 0; k < 18; k++) g += firefly(R() * 400, 30 + R() * 126, 0.8 + R() * 0.7, k, k % 3 ? GOLD : TEAL);
    return g + '</svg>';
  }

  // ---------------------------------------------------------------- plantes
  function wrap(w, h, body, cls) { return '<svg class="' + cls + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'; }
  // Maîtrise et semaines : spore → pousse → bouton → champignon lumineux.
  function plant(level, c) {
    var b = '<ellipse cx="20" cy="35" rx="13" ry="3" fill="#2C6660"/>';
    if (level === 0) b += glow(20, 31, 8, c) + '<circle cx="20" cy="31.5" r="2.4" fill="' + mix(c, '#FFFFFF', 0.25) + '"/>';
    if (level === 1) b += shroom(20, 35, 9, 4.5, c, { dim: 1 });
    if (level === 2) b += shroom(20, 35, 17, 8, c, { dim: 1 });
    if (level >= 3) b += shroom(20, 35, 21, 14, c) + firefly(6, 8, 1, 1) + firefly(35, 10, 1, 2);
    return wrap(40, 38, b, 'plant');
  }
  // Le petit jardin : endormi tant que ce n'est pas fait, lumineux une fois touché.
  var DUSK = '#4A5688';
  var PLANTS = {
    lune: { name: 'Champignon de lune', c: '#8FB4F0', draw: function (c, on) { var o = { noGlow: !on, dots: on ? '#FFF8E4' : '#7480AE', light: on ? null : '#6C78A6' }; return shroom(16, 58, 20, 9, c, o) + shroom(41, 58, 15, 7.5, c, o) + shroom(28, 59, 38, 18, c, o); } },
    lanterne: { name: 'Fleur lanterne', c: '#F7A97B', draw: function (c, on) {
      var g = '<path d="M27 59C26 40 20 26 30 14c5-5 12-2 12 5M27 42c-4-8-10-10-14-6v5M27 34c5-6 12-5 15 0v5" stroke="#5FA592" stroke-width="2"/><path d="M27 50c-7-1-10-5-10-8 5 0 9 3 10 8zM27 54c7-1 10-4 11-8-6 0-10 3-11 8z" fill="#3A8A7C"/>';
      [[42, 24, 1], [13, 45, 0.8], [42, 43, 0.8]].forEach(function (p) { g += (on ? glow(p[0], p[1], 15 * p[2], c) : '') + '<path transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')" d="M0-6c5 0 7 5 5 9l-2 3h-6l-2-3c-2-4 0-9 5-9z" fill="' + c + '"/>' + (on ? '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2" fill="#FFF6D8"/>' : ''); }); return g; } },
    clochette: { name: 'Clochettes de fée', c: '#C4A6F0', draw: function (c, on) {
      var g = '<path d="M20 59C16 40 18 24 34 12M30 59c2-14 4-22 14-28" stroke="#5FA592" stroke-width="2"/><path d="M22 58C12 50 10 40 12 32c8 6 11 16 10 26z" fill="#3A8A7C"/>';
      [[34, 14], [25, 22], [20, 33], [44, 33], [36, 42]].forEach(function (p) { g += (on ? glow(p[0], p[1] + 4, 11, c) : '') + '<path d="M' + p[0] + ' ' + p[1] + 'c5 1 5 6 6 9l-3-1-3 2-3-2-3 1c1-3 1-8 6-9z" fill="' + c + '"/>'; }); return g; } }
  };
  function gardenPlant(kind, done) {
    var P = PLANTS[kind] || PLANTS.lune, b = '<ellipse cx="28" cy="60" rx="22" ry="4" fill="#2C6660"/>' + P.draw(done ? P.c : mix(DUSK, P.c, 0.18), done);
    if (done) b += firefly(8, 12, 1.1, 1) + firefly(50, 8, 1.1, 3) + firefly(52, 52, 1, 5);
    return wrap(56, 64, b, 'gplant');
  }
  function pot(done, c) { return wrap(48, 54, '<ellipse cx="24" cy="50" rx="17" ry="3.5" fill="#2C6660"/>' + shroom(24, 50, 27, 15, done ? c : mix(DUSK, c, 0.3), { noGlow: !done }), 'pot'); }

  // ---------------------------------------------------------------- tirelire, logo, bordures
  var dayPig = ART.piggyBank;
  function piggyBank(size) {
    var wings = '<g stroke="none">' + glow(84, 70, 76, '#CB96BA') + '<path d="M74 58C56 36 34 30 28 40c-4 14 22 28 46 26z" fill="#DDF6FF" opacity=".9"/><path d="M74 64C54 62 40 70 44 80c10 6 26-2 32-12z" fill="#BFE6F6" opacity=".9"/></g>';
    return dayPig(size).replace(/#EBC9D2/g, '#1F4A4A').replace(/#F6C3D2/g, '#CB96BA').replace(/#EFA9BE/g, '#A9709A').replace(/<\/svg>$/, wings + firefly(20, 24, 1.8, 1) + firefly(146, 34, 1.8, 3) + firefly(138, 112, 1.5, 5) + '</svg>');
  }
  function brandMark() { return '<svg viewBox="0 0 56 44" width="52" height="41" fill="none" aria-hidden="true">' + shroom(17, 41, 15, 9, '#CB96BA', { dim: 1 }) + shroom(33, 42, 25, 16, '#9693D6') + firefly(8, 10, 1.2, 1) + firefly(51, 8, 1.2, 3) + '</svg>'; }
  var GRASS = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='18' viewBox='0 0 80 18'><path d='M0 0H80V6Q74 13 66 8T50 11 36 7 24 13 10 8 0 6z' fill='%23235450'/><g fill='%238FF0E0'><circle cx='12' cy='11' r='1'/><circle cx='43' cy='14' r='1.2'/><circle cx='66' cy='10' r='.9'/></g></svg>\")";

  // ---------------------------------------------------------------- la forêt derrière toute la page
  function backdrop() {
    var R = rng(5), g = '<svg class="forest" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1440" height="900" fill="' + vert('#151641', '#0A1B30') + '"/>' + stars(R, 120, 1440, 420);
    for (var i = 0; i < 13; i++) g += trunk(f1(30 + i * 115 + R() * 50), 700, 720, f1(14 + R() * 14), i % 2 ? '#1D2150' : '#191D47', i + 3);
    g += '<path d="M0 690c200-50 420-40 700-20s500-40 740-10v240H0z" fill="#12314A"/>' + glow(120, 640, 260, '#3FA79C', 0.6) + glow(1330, 620, 280, '#6E62B8', 0.7);
    g += shroom(66, 800, 420, 120, '#5B6FC0', { stem: 0.08 }) + shroom(190, 810, 250, 78, '#8A5FAE', { stem: 0.09 }) + shroom(1376, 800, 460, 126, '#4F86B8', { stem: 0.08 }) + shroom(1240, 812, 270, 84, '#6E62B8', { stem: 0.09 }) + shroom(1310, 820, 150, 48, '#CB96BA', { stem: 0.1 });
    g += '<path d="M0 800c240-40 500-10 760-20s460-30 680 0v120H0z" fill="#174248"/>' + trunk(-10, 900, 900, 34, '#080E20', 4) + trunk(1452, 900, 900, 34, '#080E20', 8);
    g += cluster(120, 846, 4, TEAL) + cluster(1180, 850, 4, TEAL) + cluster(1380, 866, 3.4, '#E6B0D6') + cluster(700, 862, 3, '#B9A7F0') + fern(40, 890, 3.6, '#2F7A70') + fern(250, 896, 3, '#3F6E8C', 1) + fern(1300, 896, 3.6, '#2F7A70', 1) + fern(1090, 898, 3, '#3F6E8C');
    g += fairy(136, 640, 2.4, 0, '#CFE6FF') + fairy(1296, 560, 2, 1, '#E8D4FF') + moth(60, 250, 1.8, '#8FC6F2', 12) + moth(1370, 210, 1.6, '#B9A7F0', -16);
    for (var k = 0; k < 34; k++) { var side = k % 2 ? R() * 260 : 1180 + R() * 250; g += firefly(side, 120 + R() * 720, 1.6 + R() * 1.6, k, k % 4 ? GOLD : TEAL); }
    return g + '</svg>';
  }

  var over = { building: building, mapScene: mapScene, village: village, plant: plant, PLANTS: PLANTS, gardenPlant: gardenPlant, pot: pot, piggyBank: piggyBank, brandMark: brandMark, GRAIN: 'none', GRASS: GRASS };
  Object.keys(over).forEach(function (k) { ART[k] = over[k]; });
  doc.body.insertAdjacentHTML('afterbegin', backdrop());
})(window);
