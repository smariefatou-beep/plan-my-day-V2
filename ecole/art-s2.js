// École OS — le monde du semestre 2 : une forêt enchantée, à l'heure bleue. À charger après art.js.
// Remplace les scènes de SchoolArt (carte, villages, plantes, tirelire, fond) quand le semestre 2
// est affiché ; le semestre 1 garde ses dessins pastel. Tout est du SVG dessiné ici, sans ligne droite :
// chaque forme passe par `curve` (courbe lissée sur des points irréguliers) ou `leaf`.
// Un village = une seule teinte : `tone(couleur, clarté)` décline la couleur de la matière.
(function (root) {
  'use strict';
  var C = root.SCHOOL_CURRICULUM, ART = root.SchoolArt;
  if (!C || C.semester !== 2 || !ART) return;
  var doc = root.document;
  doc.documentElement.classList.add('s2');
  var meta = doc.querySelector('meta[name="theme-color"]'); if (meta) meta.content = '#2C3A72';

  var GOLD = '#FFE7A6', MOON = '#FFFDF4', DUSK = '#7F9CC4', MOSS = '#7DB5A2', NIGHT = '#6C82CC', CYAN = '#5CC4DE', VIOLET = '#9A7FE0', BLUE = '#6F92EA';

  // ---------------------------------------------------------------- couleurs
  function f1(n) { return Math.round(n * 10) / 10; }
  function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255; }); }
  function hex(v) { return '#' + v.map(function (x) { return ('0' + Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, k) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v * (1 - k) + y[i] * k; })); }
  function hsl(c) {
    var v = rgb(c), M = Math.max.apply(0, v), m = Math.min.apply(0, v), d = M - m, l = (M + m) / 2, h = 0;
    if (d) h = M === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : M === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4;
    return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  }
  function fromHsl(h, s, l) {
    h = (h + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    function f(n) { var k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return hex([f(0), f(8), f(4)]);
  }
  // Même teinte, autre clarté (l de 0 à 1). turn = petit décalage de teinte, pour que ça vive.
  // Une couleur pâle donne un village plus clair, une couleur profonde un village plus dense.
  // `night` (0 à 1) assombrit un décor entier pendant qu'on le dessine (voir still) ; ce qui brille reste plus clair.
  var night = 0, matte = false;
  function tone(c, l, sat, turn) { l *= 1 - night * (l > 0.84 ? 0.42 : matte ? 0.35 : 1); var x = hsl(c), s = Math.max(0.22, x[1]); if (s > 0.6) s = 0.6 + (s - 0.6) * 0.45; return fromHsl(x[0] + (turn || 0), s * (sat == null ? 1 : sat), l + (x[2] - 0.68) * (x[2] < 0.68 ? 0.12 : 0.4) * (l < 0.85 ? 1 : 0)); }
  function shade(c, d) { var x = hsl(c); return fromHsl(x[0], Math.max(0.26, x[1]) * (0.92 + night * 0.4), (Math.max(0.56, x[2]) + d) * (1 - night * 0.5)); }

  // ---------------------------------------------------------------- outils de dessin
  function rng(seed) { var x = Math.abs(Math.round(seed * 97 + 13)) % 233280; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
  var made = {}, used = {};
  var defs = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  doc.body.insertBefore(defs, doc.body.firstChild);
  function def(id, html) { used[id] = 1; if (!made[id]) { made[id] = html; defs.insertAdjacentHTML('beforeend', html); } return 'url(#' + id + ')'; }
  function halo(c) { var id = 'h' + c.slice(1); return def(id, '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".85"/><stop offset=".4" stop-color="' + c + '" stop-opacity=".32"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'); }
  function vert(a, b) { if (matte) return mix(a, b, 0.6); var id = 'v' + a.slice(1) + b.slice(1); return def(id, '<linearGradient id="' + id + '" x1=".3" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'); }
  function mist(c) { var id = 'm' + c.slice(1); return def(id, '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity="0"/><stop offset=".55" stop-color="' + c + '" stop-opacity=".34"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient>'); }
  function glow(x, y, r, c, o) { return matte ? '' : '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="' + halo(c) + '" stroke="none"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function P(d, fill, o) { return '<path d="' + d + '" fill="' + fill + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function line(d, c, w, o) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  // Courbe lissée passant par les points (Catmull-Rom → Bézier).
  function curve(p, closed) {
    var n = p.length, d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]);
    function at(i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; }
    for (var i = 0; i < (closed ? n : n - 1); i++) {
      var a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      d += 'C' + f1(b[0] + (c[0] - a[0]) / 6) + ' ' + f1(b[1] + (c[1] - a[1]) / 6) + ' ' + f1(c[0] - (e[0] - b[0]) / 6) + ' ' + f1(c[1] - (e[1] - b[1]) / 6) + ' ' + f1(c[0]) + ' ' + f1(c[1]);
    }
    return d + (closed ? 'z' : '');
  }
  // Branche ou tige : une ligne centrale [x, y, demi-largeur] devient un contour effilé.
  function limb(m) {
    var L = [], R = [];
    m.forEach(function (q, i) {
      var a = m[Math.max(0, i - 1)], b = m[Math.min(m.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.sqrt(dx * dx + dy * dy) || 1;
      L.push([q[0] - dy / k * q[2], q[1] + dx / k * q[2]]); R.unshift([q[0] + dy / k * q[2], q[1] - dx / k * q[2]]);
    });
    return curve(L.concat(R), true);
  }
  function blob(x, y, rx, ry, R, n, j) {
    var p = []; n = n || 9; j = j == null ? 0.22 : j;
    for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n + R() * 0.25, k = 1 - j / 2 + R() * j; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    return curve(p, true);
  }
  function leaf(x, y, len, a, fat) {
    var tx = x + Math.cos(a) * len, ty = y + Math.sin(a) * len, px = -Math.sin(a) * len * (fat || 0.32), py = Math.cos(a) * len * (fat || 0.32), mx = x + Math.cos(a) * len * 0.42, my = y + Math.sin(a) * len * 0.42;
    return 'M' + f1(x) + ' ' + f1(y) + 'Q' + f1(mx + px) + ' ' + f1(my + py) + ' ' + f1(tx) + ' ' + f1(ty) + 'Q' + f1(mx - px) + ' ' + f1(my - py) + ' ' + f1(x) + ' ' + f1(y);
  }

  // ---------------------------------------------------------------- végétation
  // Feuillage : une masse bosselée puis des feuilles, de l'ombre vers la lumière.
  function foliage(x, y, rx, ry, c, l, R, n) {
    var g = P(blob(x, y, rx, ry, R, 13, 0.3), tone(c, l - 0.08, 0.9)), s = Math.max(2.6, Math.min(rx, ry) * 0.3);
    [[l - 0.03, 1.06, 0], [l + 0.05, 0.92, -0.12], [l + 0.14, 0.7, -0.28]].forEach(function (k, q) {
      var d = '';
      for (var i = 0; i < (n || 26) * (q === 2 ? 0.7 : 1); i++) { var a = R() * 6.283, u = Math.sqrt(R()) * k[1]; d += leaf(x + Math.cos(a) * rx * u, y + ry * k[2] + Math.sin(a) * ry * u, s * (0.7 + R() * 0.7), Math.PI * (0.1 + R() * 0.8)); }
      g += P(d, tone(c, k[0], 1, q * 5 - 5));
    });
    return g;
  }
  function grass(x, y, w, n, h, col, R) {
    var d = ''; for (var i = 0; i < n; i++) { var gx = x + (R() - 0.5) * w, a = -Math.PI / 2 + (R() - 0.5) * 1.1; d += leaf(gx, y + R() * 2, h * (0.55 + R() * 0.7), a, 0.09); }
    return P(d, col);
  }
  function fern(x, y, s, col, R) {
    var d = '', st = '', n = 5;
    for (var f = 0; f < n; f++) {
      var a = -Math.PI / 2 + (f - 2) * 0.46 + (R() - 0.5) * 0.2, len = s * (27 - Math.abs(f - 2) * 3) * (0.85 + R() * 0.3), bend = (f - 2) * 0.16 + (R() - 0.5) * 0.12, px = x, py = y, pts = [[x, y]];
      for (var i = 1; i <= 11; i++) {
        a += bend * 0.32; px += Math.cos(a) * len / 11; py += Math.sin(a) * len / 11; pts.push([px, py]);
        var q = len * 0.3 * Math.sin(Math.PI * (0.18 + i * 0.075));
        d += leaf(px, py, q, a + 1.05, 0.2) + leaf(px, py, q, a - 1.05, 0.2);
      }
      d += leaf(px, py, len * 0.09, a, 0.2); st += curve(pts);
    }
    return line(st, col, f1(Math.max(0.6, s * 0.9))) + P(d, col);
  }
  // Grandes feuilles couchées, avec leurs nervures.
  function hosta(x, y, s, c, l, R) {
    var g = '', v = '';
    [-2.75, -0.42, -2.3, -0.85, -1.9, -1.3].forEach(function (a, i) {
      var len = s * (15 + R() * 6), b = a + (R() - 0.5) * 0.25;
      g += P(leaf(x, y, len, b, 0.42), tone(c, l + i * 0.035)); v += 'M' + f1(x) + ' ' + f1(y) + 'L' + f1(x + Math.cos(b) * len * 0.86) + ' ' + f1(y + Math.sin(b) * len * 0.86);
    });
    return g + line(v, tone(c, l + 0.28), 0.6, 0.7);
  }
  // Tige à clochettes lumineuses.
  function bells(x, y, h, c, R, dir) {
    dir = dir || (R() > 0.5 ? 1 : -1);
    var p = [[x, y], [x - dir * h * 0.06, y - h * 0.4], [x + dir * h * 0.06, y - h * 0.78], [x + dir * h * 0.27, y - h * 0.95], [x + dir * h * 0.42, y - h * 0.84]], g = line(curve(p), tone(c, 0.38, 0.8, 20), f1(h * 0.045));
    g += P(leaf(x, y, h * 0.4, -1.57 - 0.6 * dir) + leaf(x, y - 1, h * 0.32, -1.57 + 0.7 * dir), tone(c, 0.42, 0.8, 15));
    [[4, 1.15], [3, 1], [2, 0.85], [1.5, 0.7]].forEach(function (k) {
      var q = p[Math.floor(k[0])], q2 = p[Math.ceil(k[0])], bx = (q[0] + q2[0]) / 2, by = (q[1] + q2[1]) / 2, s = h * 0.13 * k[1], t = R() * 1.6 - 0.8;
      g += glow(bx, by + s, s * 2.6, tone(c, 0.86), 0.7) + P(curve([[bx, by], [bx + s * 0.75, by + s * 0.6], [bx + s * 1.05 + t, by + s * 1.75], [bx + s * 0.45, by + s * 1.5], [bx + t, by + s * 1.95], [bx - s * 0.5, by + s * 1.5], [bx - s * 1.02 + t, by + s * 1.7], [bx - s * 0.72, by + s * 0.6]], true), matte ? capTone(c, 0.12) : tone(c, 0.74)) + (matte ? '' : P(blob(bx - s * 0.2, by + s * 0.7, s * 0.28, s * 0.45, R, 6), tone(c, 0.9), 0.75));
    });
    return g;
  }
  function flower(x, y, s, c, R) {
    var d = '', a0 = R() * 6; for (var i = 0; i < 6; i++) d += leaf(x, y, s * (0.85 + R() * 0.3), a0 + i * 1.047, 0.42);
    return P(d, c) + '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(s * 0.28) + '" fill="' + GOLD + '"/>';
  }
  function meadow(x, y, w, n, c, R) {
    var g = ''; for (var i = 0; i < n; i++) { var fx = x + (R() - 0.5) * w, fh = 4 + R() * 7, fy = y + R() * 4; g += line('M' + f1(fx) + ' ' + f1(fy) + 'q' + f1(R() * 3 - 1.5) + ' ' + f1(-fh / 2) + ' ' + f1(R() * 2 - 1) + ' ' + f1(-fh), tone(c, 0.42, 0.8, 15), 0.6) + flower(fx, fy - fh, 1.6 + R() * 1.6, i % 3 ? tone(c, 0.88) : '#FFF9E6', R); }
    return g;
  }
  function vine(x, y, len, c, l, R) {
    var p = [[x, y]], d = '', k = Math.max(3, Math.round(len / 7)), dx = (R() - 0.5) * 6;
    for (var i = 1; i <= k; i++) { var q = [x + Math.sin(i * 0.9 + dx) * 2.4 + dx * i / k, y + len * i / k]; p.push(q); d += leaf(q[0], q[1], 3 + R() * 2.4, 0.5 + R() * 0.7, 0.4) + leaf(q[0], q[1], 3 + R() * 2.2, 2.1 + R() * 0.6, 0.4); }
    return line(curve(p), tone(c, l), 0.8) + P(d, tone(c, l + 0.07));
  }
  // Arbre : tronc tordu, racines, branches qui se divisent, feuillage. o.bare = sans feuilles.
  function tree(x, y, h, w, c, l, R, o) {
    o = o || {};
    var col = tone(c, l, 0.75, o.turn || 0), lean = (R() - 0.5) * h * 0.22, m = [], g = '', ends = [], d = '';
    for (var i = 0; i <= 5; i++) { var u = i / 5; m.push([x + lean * u * u + Math.sin(u * 5 + x) * w * 0.55 * u * (1.3 - u), y - h * u, w * (i ? 1 - 0.62 * u : 1.55)]); }
    d += limb(m);
    [-1, 1, 0.4, -0.5].forEach(function (s) { d += limb([[x, y - h * 0.09, w * 0.6], [x + s * w * 1.5, y - h * 0.025 + R() * 2, w * 0.42], [x + s * w * (2.5 + R()), y + 2 + R() * 2, w * 0.1]]); });
    function branch(bx, by, a, len, bw, dep) {
      var p = [[bx, by, bw]], q = a;
      for (var j = 1; j <= 3; j++) { q += (R() - 0.5) * 0.7; bx += Math.cos(q) * len / 3; by += Math.sin(q) * len / 3; p.push([bx, by, bw * (1 - j * 0.27)]); }
      d += limb(p); if (!dep) { ends.push([bx, by]); return; }
      branch(bx, by, q - 0.5 - R() * 0.2, len * 0.64, bw * 0.4, dep - 1); branch(bx, by, q + 0.4 + R() * 0.3, len * 0.6, bw * 0.38, dep - 1);
    }
    branch(m[3][0], m[3][1], -2.4 - R() * 0.3, h * 0.3, w * 0.42, 1);
    branch(m[4][0], m[4][1], -0.7 + R() * 0.3, h * 0.27, w * 0.36, 1);
    ends.push([m[5][0], m[5][1]]);
    g += P(d, col);
    if (o.bark) { var b = ''; for (var k = 0; k < 7; k++) { var bx = x + (R() - 0.5) * w * 1.1, by = y - h * R() * 0.55; b += 'M' + f1(bx) + ' ' + f1(by) + 'q' + f1(R() * 3 - 1.5) + ' ' + f1(-h * 0.05) + ' ' + f1(R() * 2 - 1) + ' ' + f1(-h * 0.1); } g += line(b, tone(c, l + 0.13, 0.7), 0.9, 0.7); }
    if (!o.bare) ends.forEach(function (e) { g += foliage(e[0], e[1], h * (0.13 + R() * 0.06), h * (0.09 + R() * 0.04), c, (o.leafL || l + 0.12), R, o.n || 18); });
    return g;
  }

  // ---------------------------------------------------------------- la gouache des villages
  // Quand `matte` est vrai (villages, carte), rien ne brille : aplats mats, traits de pinceau, lamelles crème,
  // teintes sourdes autour de la couleur de la matière. Le grain est posé par le filtre de `still`.
  function hue(c, l, s, turn) { var x = hsl(c); return fromHsl(x[0] + (turn || 0), s, l); }
  function capTone(c, d) { var x = hsl(c); return fromHsl(x[0], Math.min(0.6, Math.max(0.27, x[1] * 0.86)), 0.09 + x[2] * 0.63 + (d || 0)); }
  // Petites touches de pinceau couchées, dans une ellipse.
  function dabs(x, y, rx, ry, n, len, a, R) { var d = ''; for (var i = 0; i < n; i++) { var t = R() * 6.283, u = Math.sqrt(R()); d += leaf(x + Math.cos(t) * rx * u, y + Math.sin(t) * ry * u, len * (0.5 + R() * 0.8), a + (R() - 0.5) * 0.7, 0.16); } return d; }
  function gouacheCap(x, y, h, w, c, o) {
    var R = o.R || rng(x * 3 + y * 7 + h), s = Math.max(0.9, w * (o.stem || 0.15)), lean = o.lean != null ? o.lean : (R() - 0.5) * h * 0.3, tx = x + lean, cy = y - h, b1 = (R() - 0.5) * s * 2.2, g = '', i, q;
    var dome = (o.dome || 0.78) * (0.92 + R() * 0.16), tilt = o.tilt != null ? o.tilt : lean * 0.3 + (R() - 0.5) * 11, far = o.far || 0;
    var stem = o.house ? hue(c, 0.66, 0.2, 8) : hue(c, 0.44 - far * 0.1, 0.17, 24), cream = mix(hue(c, 0.8, 0.26), '#EADCC0', 0.62), cap = capTone(o.cap || c, -far * 0.1);
    if (far) cream = mix(cream, hue(c, 0.3, 0.3), far * 0.5);
    // pied : aplat, puis fibres claires et sombres
    var m = [[x, y + 1, s * 1.6], [x + b1 * 0.5 + lean * 0.1, y - h * 0.3, s * 1.05], [x + b1 + lean * 0.5, y - h * 0.64, s * 0.9], [tx, cy + w * 0.1, s * 1.15]];
    g += P(limb(m), stem);
    if (s > 1.6) {
      var da = '', li = ''; for (i = 0; i < 16; i++) { var u = R() * 0.86, j = Math.min(2, Math.floor(u * 3)), v = u * 3 - j, px = m[j][0] + (m[j + 1][0] - m[j][0]) * v, py = m[j][1] + (m[j + 1][1] - m[j][1]) * v, off = (R() - 0.5) * 1.5 * s; q = 'M' + f1(px + off) + ' ' + f1(py) + 'q' + f1(R() - 0.5) + ' ' + f1(-h * 0.04) + ' ' + f1(R() * 1.4 - 0.7) + ' ' + f1(-h * (0.06 + R() * 0.07)); if (off > 0) da += q; else li += q; }
      g += line(da, mix(stem, '#1C1826', 0.45), f1(Math.min(1.1, s * 0.16)), 0.7) + line(li, mix(stem, '#F3E6CC', 0.4), f1(Math.min(1, s * 0.13)), 0.6);
    }
    // collerettes froissées
    if (w > 10 && !o.house) [[0.2, 1], [0.46, 0.75]].forEach(function (k) {
      if (k[0] > 0.3 && h < 55) return;
      var ky = cy + w * 0.14 + h * k[0], kx = tx - lean * k[0] * 0.8 + b1 * k[0], z = s * k[1];
      g += P(curve([[kx - z, ky - z * 0.9], [kx + z, ky - z * 0.9], [kx + z * 2, ky + z * 0.5], [kx + z * 1.2, ky + z * 0.75], [kx + z * 0.5, ky + z * 0.4], [kx - z * 0.2, ky + z * 0.95], [kx - z * 0.9, ky + z * 0.45], [kx - z * 2, ky + z * 0.7]], true), mix(stem, '#F3E6CC', 0.2)) + line('M' + f1(kx - z * 1.5) + ' ' + f1(ky + z * 0.75) + 'q' + f1(z * 1.5) + ' ' + f1(z * 0.7) + ' ' + f1(z * 3) + ' ' + f1(-z * 0.1), mix(stem, '#1C1826', 0.5), 0.6, 0.6);
    });
    g += '<g transform="rotate(' + f1(tilt) + ' ' + f1(tx) + ' ' + f1(cy) + ')">';
    // dessous : lamelles crème, fines et serrées
    g += P(curve([[tx - w * 0.98, cy - 1], [tx - w * 0.5, cy + w * 0.29], [tx + w * 0.05, cy + w * 0.35], [tx + w * 0.55, cy + w * 0.27], [tx + w * 0.98, cy - 1], [tx, cy - w * 0.2]], true), cream);
    if (w > 5) { var gl = '', nL = w > 24 ? 38 : w > 12 ? 24 : 12; for (i = 0; i < nL; i++) { var e = -0.95 + 1.9 * i / (nL - 1); gl += 'M' + f1(tx + e * s * 0.9) + ' ' + f1(cy + w * 0.02) + 'Q' + f1(tx + e * w * 0.55) + ' ' + f1(cy + w * 0.2) + ' ' + f1(tx + e * w * 0.95) + ' ' + f1(cy + w * 0.29 * (1 - e * e) + 0.3); } g += line(gl, mix(cream, hue(c, 0.22, 0.3), 0.62), w > 24 ? 0.55 : 0.38, 0.85); }
    // chapeau : bord ondulé, aplat, touches de pinceau qui suivent la courbe
    var p = [], n = 9; for (i = 0; i <= n; i++) { var a = Math.PI * (1 + i / n), jj = i === 0 || i === n ? 1 : 0.95 + R() * 0.12; p.push([tx + Math.cos(a) * w * jj + w * 0.05 * Math.sin(a * 2), cy + Math.pow(Math.abs(Math.sin(a)), 0.85) * -w * dome * jj]); }
    for (i = 1; i < 8; i++) p.push([tx + w * (1 - i / 4), cy + w * ((i % 2 ? 0.1 : 0.02) + R() * 0.03)]);
    g += P(curve(p, true), cap);
    if (w > 5) {
      var lo = '', hi = '', N = Math.round(18 + w * 1.5);
      for (i = 0; i < N; i++) { var ux = (R() - 0.5) * 1.76, top = Math.pow(1 - ux * ux, 0.46) * dome * 0.9, vy = R(), sx = tx + ux * w, sy = cy - w * top * vy + w * 0.03, an = ux * 1.05 * (0.4 + vy * 0.6); q = leaf(sx - w * 0.06, sy, w * (0.07 + R() * 0.11), an, 0.13); if (vy < 0.34 || ux > 0.45) lo += q; else hi += q; }
      g += P(lo, mix(cap, '#1A1430', 0.34), 0.6) + P(hi, mix(cap, '#F6E7CE', 0.26), 0.55);
      g += line('M' + f1(tx - w * 0.9) + ' ' + f1(cy - w * 0.02) + 'Q' + f1(tx - w * 0.4) + ' ' + f1(cy + w * 0.12) + ' ' + f1(tx) + ' ' + f1(cy + w * 0.04) + 'T' + f1(tx + w * 0.88) + ' ' + f1(cy - w * 0.02), mix(cap, '#F6E7CE', 0.42), f1(Math.max(0.4, w * 0.016)), 0.6);
    }
    if (w > 4 && !o.plain) {
      var sp = '', dot = ''; [[-0.62, 0.17, 0.085], [-0.3, 0.46, 0.12], [0.14, 0.64, 0.085], [0.34, 0.34, 0.115], [0.7, 0.16, 0.07], [-0.04, 0.22, 0.09], [-0.44, 0.1, 0.045], [0.52, 0.5, 0.05], [0.14, 0.07, 0.04], [-0.12, 0.8, 0.05], [-0.56, 0.42, 0.04], [0.32, 0.76, 0.035]].forEach(function (z) { var k = z[2] * w * (0.75 + R() * 0.5), zx = tx + (z[0] + (R() - 0.5) * 0.08) * w, zy = cy - z[1] * w * dome; sp += blob(zx, zy, k * 1.1, k * 0.66, R, 8, 0.42); if (w > 14) for (var t = 0; t < 4; t++) dot += blob(zx + (R() - 0.5) * k * 1.1, zy + (R() - 0.5) * k * 0.6, k * 0.09, k * 0.08, R, 5); });
      g += P(sp, far ? mix('#EDE3CD', cap, far * 0.5) : '#EDE3CD') + P(dot, mix(cap, '#6A5A60', 0.4), 0.7);
    }
    return g + '</g>' + (o.noGrass ? '' : grass(x, y + 1.5, s * 5 + 4, 9, Math.min(9, 3 + h * 0.12), hue(c, 0.3, 0.22, 26), R));
  }
  // Teintes des plantes : surtout la matière, puis quelques accents sourds (ocre, sauge, vieux rose) tirés vers elle.
  function herb(c, R, d) {
    var k = R(), L = 0.4 + (R() - 0.5) * 0.1 - (d || 0);
    if (k < 0.42) return hue(c, L + 0.03, Math.min(0.42, hsl(c)[1] * 0.7 + 0.08));
    if (k < 0.62) return hue(c, L - 0.06, 0.26, 34);
    if (k < 0.76) return hue(c, L - 0.02, 0.26, -30);
    return mix(k < 0.85 ? '#A99A5C' : k < 0.93 ? '#7E9C8C' : '#B98C94', hue(c, L, 0.3), 0.38 + (d || 0));
  }
  function frond(x, y, s, col, R) { return fern(x + s, y, s * 1.04, mix(col, '#15121F', 0.45), R) + fern(x, y, s, col, R); }
  // Tiges à boutons (les petites cloches roses de l'image aux grands champignons).
  function buds(x, y, h, col, R) {
    var g = ''; for (var i = 0; i < 4; i++) { var bx = x + (i - 1.5) * h * 0.16 + R() * 2, bh = h * (0.6 + R() * 0.5), dx = (R() - 0.5) * h * 0.22, k = h * 0.085; g += line('M' + f1(bx) + ' ' + f1(y) + 'q' + f1(-dx) + ' ' + f1(-bh * 0.5) + ' ' + f1(dx) + ' ' + f1(-bh), '#CDBFA8', f1(Math.max(0.5, h * 0.022)), 0.85) + P(curve([[bx + dx, y - bh - k * 2.3], [bx + dx + k, y - bh - k * 0.6], [bx + dx + k * 0.7, y - bh + k * 0.5], [bx + dx - k * 0.7, y - bh + k * 0.4], [bx + dx - k, y - bh - k * 0.7]], true), col) + line('M' + f1(bx + dx + k * 0.3) + ' ' + f1(y - bh - k * 1.4) + 'q' + f1(k * 0.4) + ' ' + f1(k * 0.7) + ' 0 ' + f1(k * 1.5), mix(col, '#2A2030', 0.4), 0.45, 0.6); }
    return g;
  }
  // Brins de graminées à graines.
  function sprig(x, y, h, col, R) {
    var g = '', d = ''; for (var i = 0; i < 3; i++) { var dx = (i - 1) * h * 0.3 + (R() - 0.5) * 4, bh = h * (0.75 + R() * 0.35); g += line('M' + f1(x) + ' ' + f1(y) + 'q' + f1(dx * 0.2) + ' ' + f1(-bh * 0.6) + ' ' + f1(dx) + ' ' + f1(-bh), col, 0.6); for (var j = 3; j < 11; j++) { var u = j / 10, qx = x + 2 * u * (1 - u) * dx * 0.2 + u * u * dx, qy = y - 2 * u * (1 - u) * bh * 0.6 - u * u * bh; d += leaf(qx, qy, h * 0.09, -0.5 + R() * 0.3, 0.34) + leaf(qx, qy, h * 0.09, -2.6 - R() * 0.3, 0.34); } }
    return g + P(d, col);
  }
  function under(W, y0, y1, n, c, R, k, free) {
    var l = [], i, g = ''; for (i = 0; i < n; i++) l.push([(i + R()) / n * W, y0 + Math.pow(R(), 0.8) * (y1 - y0), R()]);
    l.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) {
      if (free && free(q[0], q[1])) return;
      var u = (q[1] - y0) / (y1 - y0), s = k * (0.6 + u * 0.75) * (0.8 + R() * 0.45), col = herb(c, R, 0.1 - u * 0.1);
      if (q[2] < 0.6) g += frond(q[0], q[1], s * 1.2, col, R);
      else if (q[2] < 0.72) g += sprig(q[0], q[1], 26 * s, mix('#D8C6A2', hue(c, 0.5, 0.3), 0.3), R);
      else if (q[2] < 0.84) g += buds(q[0], q[1], 25 * s, mix(capTone(c, 0.16), '#E3B3B4', 0.3), R);
      else if (q[2] < 0.92) g += hosta(q[0], q[1], s, c, 0.44, R);
      else g += cluster(q[0], q[1], s * 0.9, c);
    });
    return g;
  }
  // Le fond : une nuit profonde de la couleur de la matière, des troncs mats, des baies claires.
  function dusk(W, H, c, R, o) {
    var hz = H * (o.horizon || 0.62), k = H / 170, i, S0 = Math.min(0.42, hsl(c)[1] * 0.6 + 0.12), ink = hue(c, 0.13, S0), g = '<rect x="-20" y="-20" width="' + (W + 40) + '" height="' + (H + 40) + '" fill="' + ink + '"/>';
    // lueur sourde du lointain, posée en larges touches
    [[1, 0.17, 0.9], [0.72, 0.21, 0.8], [0.46, 0.25, 0.7]].forEach(function (L) { g += P(blob(W * (o.lightX || 0.5), hz * 0.86, W * 0.5 * L[0], hz * 0.78 * L[0], R, 15, 0.3), hue(c, L[1], S0), L[2]); });
    g += P(dabs(W / 2, hz * 0.7, W * 0.5, hz * 0.6, Math.round(W / 3), 15 * k, 1.5, R), hue(c, 0.27, S0), 0.35);
    [[0.24, 13, 1.7, 0], [0.29, 9, 2.7, 1], [0.2, 5, 4.6, 2]].forEach(function (L) {
      var n = Math.max(3, Math.round(L[1] * W / 400)), warm = L[3] === 1 ? mix(hue(c, L[0] + 0.02, 0.2), '#6B5138', 0.38) : hue(c, L[0], S0 * 0.7, 14);
      for (i = 0; i < n; i++) {
        var x = (i + 0.15 + R() * 0.7) * W / n, w = L[2] * k * (0.7 + R() * 0.7), b = (R() - 0.5) * 16 * k, base = hz + (4 + L[3] * 5) * k, d, st = '', br = '', ends = [];
        if (L[3] === 2 && Math.abs(x - W * (o.lightX || 0.5)) < W * 0.2) continue;
        d = limb([[x, base, w * 1.5], [x + b * 0.4, base * 0.66, w], [x - b * 0.2, base * 0.3, w * 0.86], [x + b, -14, w * 0.8]]);
        for (var q = 0; q < 3; q++) { var by = hz * (0.2 + R() * 0.5), sd = R() > 0.5 ? 1 : -1, ln = (14 + R() * 20) * k; br += limb([[x, by, w * 0.42], [x + sd * ln * 0.45, by - ln * 0.35, w * 0.26], [x + sd * ln, by - ln * (0.7 + R() * 0.4), 0.25]]); ends.push([x + sd * ln * 0.45, by - ln * 0.35, x + sd * ln, by - ln * 0.9]); }
        for (q = 0; q < 9; q++) { var ly = base * R(), lx = x + (R() - 0.5) * w * 1.3; st += 'M' + f1(lx) + ' ' + f1(ly) + 'q' + f1(R() * 2 - 1) + ' ' + f1(-7 * k) + ' ' + f1(R() * 2 - 1) + ' ' + f1(-15 * k); }
        g += P(d + br, warm) + line(st, mix(warm, '#0E0B16', 0.4), f1(0.5 * k), 0.7);
        var berries = ''; ends.forEach(function (e) { for (var t = 0; t < 7; t++) { var v = R(); berries += blob(e[0] + (e[2] - e[0]) * v + (R() - 0.5) * 11 * k, e[1] + (e[3] - e[1]) * v + (R() - 0.5) * 9 * k, (0.8 + R() * 0.9) * k, (0.8 + R() * 0.8) * k, R, 6, 0.3); } });
        if (L[3]) g += P(berries, i % 3 ? capTone(c, -0.06) : mix('#D9BC82', hue(c, 0.5, 0.3), 0.3), 0.8);
      }
    });
    // terre et mousse, en couches mates
    [[0, 0.21, 18], [0.13, 0.18, -8], [0.27, 0.14, 10]].forEach(function (L) {
      var p = [], y0 = hz + H * L[0], n = Math.round(W / 45) + 1; for (i = -1; i <= n; i++) p.push([i * W / (n - 1), y0 + (R() - 0.5) * 13 * k]);
      g += P(curve(p) + 'L' + (W + 60) + ' ' + (H + 30) + 'L-60 ' + (H + 30) + 'z', hue(c, L[1] + 0.03, S0 * 0.75, L[2])) + P(dabs(W / 2, y0 + H * 0.09, W * 0.52, H * 0.07, Math.round(W / 2.2), 8 * k, -0.1, R), hue(c, L[1] + 0.1, S0 * 0.8, L[2] + 12), 0.5);
      p.forEach(function (q2) { g += grass(q2[0], q2[1] + 2, W / n * 1.1, 11, 5 * k, hue(c, L[1] + 0.08, S0 * 0.8, L[2] + 10), R); });
    });
    return g;
  }

  // Champignon : pied courbe, chapeau penché et irrégulier, lamelles éclairées, collerette, mousse.
  function shroom(x, y, h, w, c, o) {
    o = o || {}; if (matte) return gouacheCap(x, y, h, w, c, o);
    var R = o.R || rng(x * 3 + y * 7 + h), s = Math.max(1.1, w * (o.stem || 0.15)), lean = o.lean != null ? o.lean : (R() - 0.5) * h * 0.32, tx = x + lean, cy = y - h, b1 = (R() - 0.5) * s * 2.4, g = '';
    var L = o.dull ? 0.06 : 0, cap = o.cap || c, dome = (o.dome || 0.9) * (0.9 + R() * 0.2), tilt = o.tilt != null ? o.tilt : lean * 0.35 + (R() - 0.5) * 12;
    if (!o.dull) g += glow(tx, cy + w * 0.3, w * (o.dim ? 1.7 : 2.1), tone(c, 0.9), o.dim ? 0.55 : 0.85);
    g += P(limb([[x, y + 1, s * 1.75], [x + b1 * 0.5 + lean * 0.1, y - h * 0.3, s * 1.05], [x + b1 + lean * 0.5, y - h * 0.64, s * 0.88], [tx, cy + w * 0.12, s * 1.15]]), vert(o.stemC || tone(c, 0.94 - L * 2, 0.8), tone(c, 0.62 - L, 0.65)));
    if (s > 2.2) g += line('M' + f1(x - s * 0.4) + ' ' + f1(y - h * 0.08) + 'q' + f1(s * 0.4) + ' ' + f1(-h * 0.2) + ' ' + f1(b1 * 0.6 + lean * 0.3) + ' ' + f1(-h * 0.45) + 'M' + f1(x + s * 0.7) + ' ' + f1(y - h * 0.05) + 'q' + f1(-s * 0.3) + ' ' + f1(-h * 0.16) + ' ' + f1(b1 * 0.5) + ' ' + f1(-h * 0.3), tone(c, 0.55, 0.6), 0.7, 0.55);
    if (w > 10 && !o.house) { var ky = cy + Math.min(h * 0.28, w * 0.75), kx = tx - lean * 0.12; g += P(curve([[kx - s * 1.1, ky - s * 0.8], [kx + s * 1.1, ky - s * 0.9], [kx + s * 2.1, ky + s * 0.7], [kx + s * 0.9, ky + s * 0.45], [kx, ky + s * 1.1], [kx - s, ky + s * 0.5], [kx - s * 2, ky + s * 0.8]], true), tone(c, 0.9, 0.7)); }
    g += '<g transform="rotate(' + f1(tilt) + ' ' + f1(tx) + ' ' + f1(cy) + ')">';
    // dessous du chapeau
    g += P(curve([[tx - w * 0.97, cy - 1], [tx - w * 0.45, cy + w * 0.3], [tx + w * 0.06, cy + w * 0.36], [tx + w * 0.55, cy + w * 0.27], [tx + w * 0.97, cy - 1], [tx, cy - w * 0.14]], true), vert(tone(c, 0.72 - L), o.dull ? tone(c, 0.76, 0.5) : tone(c, 0.93, 1, 6)));
    if (w > 8) { var gl = '', nL = w > 24 ? 17 : 10; for (var i = 0; i < nL; i++) { var u = -0.88 + 1.76 * i / (nL - 1); gl += 'M' + f1(tx + u * s * 1.1) + ' ' + f1(cy + w * 0.05) + 'Q' + f1(tx + u * w * 0.5) + ' ' + f1(cy + w * 0.24) + ' ' + f1(tx + u * w * 0.95) + ' ' + f1(cy + w * 0.27 * (1 - u * u) + 0.5); } g += line(gl, tone(c, 0.58, 0.7), w > 24 ? 0.7 : 0.5, 0.6); }
    // chapeau
    var p = [], n = 9; for (i = 0; i <= n; i++) { var a = Math.PI * (1 + i / n), jj = i === 0 || i === n ? 1 : 0.95 + R() * 0.12; p.push([tx + Math.cos(a) * w * jj + w * 0.05 * Math.sin(a * 2), cy + Math.pow(Math.abs(Math.sin(a)), 0.82) * -w * dome * jj]); }
    for (i = 1; i < 7; i++) p.push([tx + w * (1 - i / 3.5), cy + w * (0.1 + (i % 2 ? 0.075 : 0) + R() * 0.03)]);
    g += P(curve(p, true), vert(shade(cap, 0.07), shade(cap, -0.17)));
    g += P(curve([[tx - w * 0.74, cy - w * dome * 0.28], [tx - w * 0.48, cy - w * dome * 0.7], [tx - w * 0.06, cy - w * dome * 0.88], [tx - w * 0.3, cy - w * dome * 0.6], [tx - w * 0.56, cy - w * dome * 0.3]], true), tone(cap, 0.93), 0.5);
    if (w > 5 && !o.plain) {
      var sp = ''; [[-0.6, 0.2, 0.09], [-0.27, 0.5, 0.14], [0.16, 0.66, 0.08], [0.32, 0.36, 0.13], [0.68, 0.2, 0.08], [-0.04, 0.24, 0.1], [-0.42, 0.12, 0.05], [0.5, 0.52, 0.05], [0.12, 0.08, 0.045], [-0.1, 0.8, 0.05]].forEach(function (q) { var k = q[2] * w * (0.8 + R() * 0.5); sp += blob(tx + (q[0] + (R() - 0.5) * 0.08) * w, cy - q[1] * w * dome, k, k * 0.72, R, 7, 0.35); });
      g += P(sp, o.dull ? tone(c, 0.82, 0.5) : '#FFFBEF', 0.95);
    }
    g += '</g>';
    return g + (o.noGrass ? '' : grass(x, y + 1.5, s * 5 + 4, 7, Math.min(9, 3 + h * 0.12), tone(c, 0.4, 0.8, 18), R));
  }
  function cluster(x, y, s, c) { return shroom(x - 6.5 * s, y, 8 * s, 4.6 * s, c, { dim: 1 }) + shroom(x + 6 * s, y + 1, 6 * s, 3.8 * s, c, { dim: 1 }) + shroom(x, y + 1.5, 14 * s, 6.8 * s, c, { dim: 1 }); }

  // ---------------------------------------------------------------- habitants
  function firefly(x, y, r, k, c) { if (matte) return P(blob(x, y, r * 0.6, r * 0.6, rng(x + y), 6), '#F2DFA8'); return '<g class="ff" stroke="none" style="animation-delay:-' + f1((k || 0) * 0.7 % 5) + 's">' + glow(x, y, r * 5, c || GOLD) + '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="#FFFBE8"/></g>'; }
  // Fée : corps cambré, cheveux au vent, robe de pétales, quatre ailes nervurées.
  function fairy(x, y, s, flip, c) {
    c = tone(c || DUSK, 0.86);
    return '<g class="fairy"><g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ') rotate(7)">' + glow(0, -14, 28, c) +
      '<g fill="' + mix(c, matte ? '#E9DDC6' : '#FFFFFF', 0.5) + '" opacity="' + (matte ? '.62' : '.8') + '"><path d="M-1-20C-6-33-17-39-21-34-24-28-14-19-2-18z"/><path d="M-1-18C-11-19-19-14-17-9-14-5-5-10-1-16z"/><path d="M1-20C3-34 11-40 16-36 19-29 11-21 1-18z"/><path d="M1-18C8-17 14-12 12-8 9-6 3-11 1-16z"/></g>' +
      '<path d="M-2-20C-9-26-14-31-19-33M-2-17C-8-16-13-13-15-10M2-20C6-26 11-32 14-34M2-17C6-15 9-12 11-9" stroke="' + mix(c, '#8FA0D8', 0.4) + '" stroke-width=".5" fill="none"/>' +
      '<path d="M-1.5 2C-1.6 5-.8 8-1.8 11M1.5 2C2.2 5 1.7 7 3 10" stroke="#F6D9C6" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
      '<path d="M0-21C-2.4-19-1.7-16-1.6-14.2-3.6-9-8-4-8.6 1-6.5.2-5.6 3-4.2 3.6-2.8 1.6-1.2 4.8.4 4.8 1.7 2 3.7 4.2 5 3 5.3.4 7.6 1.6 8.4.4 7-5 3.2-9 1.5-14.2 1.9-16 2.3-19 0-21z" fill="' + (matte ? '#EFE4CD' : MOON) + '"/>' +
      '<path d="M-.8-13C-2.6-8-5-3-5.4 1M.2-13C.6-8 .2-3 .6 2.5M1-13C2.6-8 4.6-4 5.6 0" stroke="' + mix(c, '#8FA0D8', 0.3) + '" stroke-width=".6" fill="none"/>' +
      '<path d="M-1.3-19.2C-4-18.4-6.3-16.5-6.8-13.2M1.5-19.3C4.4-20 6.4-22.5 7.6-25.6" stroke="#F6D9C6" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx=".2" cy="-24.4" r="2.7" fill="#F9E0CF"/>' +
      '<path d="M2.6-26C1.5-29-2.6-28.6-3-25-3.4-22-6-21-8-21.6-6-19.8-2.8-20.2-1.7-22.6-.8-25 .9-26 2.6-26z" fill="' + tone(c, 0.52, 1.2) + '"/><circle cx="8" cy="-26.4" r="1.1" fill="' + GOLD + '"/>' + '</g></g>';
  }
  function moth(x, y, s, c, rot) {
    return '<g class="fairy"><g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' + glow(0, 0, 14, tone(c, 0.86)) + '<path d="M0 0C-2-7-8-12-12-9-14-5-8-1 0 1zM0 0C3-8 9-11 12-8 13-4 7 0 0 1z" fill="' + tone(c, 0.76) + '"/><path d="M0 1C-4 0-9 4-7 8-4 9 0 5 0 1 0 5 4 9 7 7 8 3 4 0 0 1z" fill="' + tone(c, 0.62) + '"/><path d="M-9-7.5q3 2 6 5.5M9-7q-3 2-6 5" stroke="#FFFBEF" stroke-width=".6"/><path d="M0-2.5C.6 0 .5 3 0 6" stroke="' + tone(c, 0.32) + '" stroke-width="1.5" stroke-linecap="round" fill="none"/></g></g>';
  }
  function owl(x, y, s, c) {
    var R = rng(x + y), f = ''; for (var i = 0; i < 9; i++) f += leaf(-5 + (i % 3) * 5, -10 + Math.floor(i / 3) * 3.4, 3.6, 1.57, 0.35);
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + P(curve([[-7, 0], [-9.5, -9], [-7.5, -18], [-8.6, -23], [-4, -20.5], [0, -21.4], [4, -20.5], [8.4, -23.4], [7.6, -18], [9.4, -9], [6.6, 0], [0, 2]], true), tone(c, 0.44)) + P(blob(0, -6, 5.6, 6.6, R, 9, 0.12), tone(c, 0.72)) + P(f, tone(c, 0.54)) + P(leaf(-8, -13, 13, 1.35, 0.3) + leaf(8, -13, 13, 1.8, 0.3), tone(c, 0.36)) +
      '<g fill="' + MOON + '"><circle cx="-3.6" cy="-15.2" r="3.5"/><circle cx="3.6" cy="-15" r="3.5"/></g><circle cx="-3.2" cy="-15" r="1.7" fill="#26304F"/><circle cx="3.2" cy="-14.8" r="1.7" fill="#26304F"/><path d="M-1.1-12.6h2.2L0-10z" fill="#F4B46A"/></g>';
  }
  function snail(x, y, s, c) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + P(curve([[-13, 1], [-6, -2.4], [6, -2.6], [9.6, -8], [13.4, -8.6], [14, -5], [10, 0.6], [0, 1.6]], true), '#F3E3CF') + '<path d="M11.5-8.4q1-3 .4-5M13.4-8q2.2-1.8 3.2-4" stroke="#F3E3CF" stroke-width="1" stroke-linecap="round" fill="none"/>' + P(blob(-1, -7.4, 7.4, 6.9, rng(x), 10, 0.08), tone(c, 0.64)) + '<path d="M-1-7c1-1.2 2.7 0 2 1.7-1.1 2.2-4.6 1.5-4.9-1.2C-4-10.6 1.6-13 4.2-9.2 5.6-6.4 4.4-3 2-1.8" stroke="' + tone(c, 0.38) + '" stroke-width="1" fill="none" stroke-linecap="round"/></g>';
  }
  // Petit renard assis, la queue enroulée.
  function fox(x, y, s, flip) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')"><path d="M4 0C13 1 18-5 15-11 13-15 9-15 8-12 11-11 11-6 6-4z" fill="#E08A55"/><path d="M15-11C13-15 9-15 8-12 10-12 11-11 11.2-9.6 12.8-9 14.4-9.6 15-11z" fill="#FFF3E2"/><path d="M-5 0C-7-5-5-11-1-13 4-12 8-6 7 0 4 1.4-2 1.4-5 0z" fill="#E8935C"/><path d="M-4.4 0C-5-5-4-8-2-9.5.4-7 0-3-.4.6z" fill="#FFF3E2"/><path d="M-9-15C-9-18-8.4-21-7.4-23-5.6-22-4.6-20.5-4-19-2.6-19.4-.8-19.4.6-18.8 1.6-20.4 2.8-21.6 4.4-22.2 5-19.6 4.6-17 3.6-15 2.6-12-1-10-3.6-9.6-6-10.4-8.4-12.6-9-15z" fill="#EE9C63"/><path d="M-9-15C-7-15-5-13-3.6-9.6-6-10.4-8.4-12.6-9-15zM3.6-15C1-14.6-1.6-12.6-3.6-9.6-1-10 2.6-12 3.6-15z" fill="#FFF3E2"/><circle cx="-5.2" cy="-15" r=".9" fill="#33283A"/><circle cx="0" cy="-14.8" r=".9" fill="#33283A"/><circle cx="-3.5" cy="-10.2" r="1" fill="#33283A"/></g>';
  }

  // ---------------------------------------------------------------- maisons (pied en x, y ; environ ±34 de large, 76 de haut)
  function door(x, y, s, c) {
    var R = rng(x * 5 + s * 9 + 2);
    return glow(x, y - 6 * s, 15 * s, GOLD) + P(curve([[x - 5 * s, y + 0.6], [x - 5.4 * s, y - 6 * s], [x - 2.6 * s, y - 11.4 * s], [x + 1.4 * s, y - 11.8 * s], [x + 5 * s, y - 7.4 * s], [x + 4.8 * s, y + 0.6]], true), tone(c, 0.34, 0.7)) + P(curve([[x - 3.8 * s, y], [x - 4.1 * s, y - 6 * s], [x - 1.8 * s, y - 10 * s], [x + 1 * s, y - 10.2 * s], [x + 3.8 * s, y - 6.8 * s], [x + 3.6 * s, y]], true), '#A8704E') +
      line('M' + f1(x - 1.4 * s) + ' ' + f1(y - 0.6) + 'q' + f1(-0.6 * s) + ' ' + f1(-5 * s) + ' ' + f1(0.1 * s) + ' ' + f1(-9 * s) + 'M' + f1(x + 1.4 * s) + ' ' + f1(y - 0.6) + 'q' + f1(0.5 * s) + ' ' + f1(-4 * s) + ' 0 ' + f1(-8.6 * s), '#7C4E38', 0.6) + '<circle cx="' + f1(x + 2.4 * s) + '" cy="' + f1(y - 4.4 * s) + '" r="' + f1(0.8 * s) + '" fill="' + GOLD + '"/>' + P(blob(x + 6.6 * s, y + 0.6, 1.8 * s, 1.1 * s, R, 6) + blob(x - 6.8 * s, y + 0.8, 1.6 * s, 1 * s, R, 6), tone(c, 0.82, 0.4));
  }
  function win(x, y, r, c) {
    var R = rng(x * 3 + y);
    return glow(x, y, r * 4, GOLD) + P(blob(x, y, r * 1.35, r * 1.45, R, 8, 0.14), tone(c, 0.36, 0.7)) + P(blob(x, y, r, r * 1.1, R, 8, 0.14), '#FFF0BC') + line('M' + f1(x + 0.2) + ' ' + f1(y - r) + 'q-.6 ' + f1(r) + ' .1 ' + f1(r * 2) + 'M' + f1(x - r) + ' ' + f1(y + 0.2) + 'q' + f1(r) + ' -.7 ' + f1(r * 2) + ' 0', '#8A5A40', 0.8);
  }
  function lantern(x, y, c) { return line('M' + x + ' ' + (y - 9) + 'q1.2 3 0 6', '#8A5A40', 0.8) + glow(x, y, 13, c) + P(blob(x, y, 3.2, 3.9, rng(x), 8, 0.12), mix(c, '#FFFFFF', 0.3)); }
  function hill(w, c, R) { return P(blob(0, 3, w, 7, R, 12, 0.12), tone(c, 0.44, 0.75, 14)) + P(blob(-4, 0.6, w * 0.8, 4.6, R, 11, 0.16), tone(c, 0.54, 0.75, 14)); }
  function skirt(w, c, R) { return grass(0, 5, w * 1.9, 26, 8, tone(c, 0.38, 0.8, 16), R) + fern(-w * 0.86, 5, 0.42, tone(c, 0.42, 0.8, 20), R) + fern(w * 0.88, 5, 0.38, tone(c, 0.46, 0.8, 20), R) + meadow(0, 6, w * 1.7, 7, c, R); }
  var HOUSES = {
    // Statistics : la grande maison-champignon, sa voisine et son lierre
    cottage: function (c, R) { return hill(33, c, R) + shroom(0, 2, 37, 33, c, { stem: 0.34, house: 1, noGrass: 1, lean: 3, tilt: -5, R: R }) + vine(-12, -32, 24, c, 0.4, R) + vine(17, -33, 15, c, 0.42, R) + door(-2, 2, 1.15, c) + win(9, -18, 3, c) + win(-6, -22, 2.3, c) + cluster(-27, 5, 0.75, c); },
    // European Institutions : trois tours tordues, reliées par des lianes
    manor: function (c, R) { return hill(35, c, R) + shroom(-19, 2, 36, 15, c, { stem: 0.4, house: 1, noGrass: 1, lean: -5, tilt: -9, R: R }) + shroom(20, 3, 28, 14, c, { stem: 0.42, house: 1, noGrass: 1, lean: 5, tilt: 11, R: R }) + shroom(0, 3, 54, 20, c, { stem: 0.36, house: 1, noGrass: 1, lean: 2, tilt: 3, dome: 1.05, R: R }) + line('M-17-20C-12-12-8-12-3-22M7-24C11-13 15-12 20-16', tone(c, 0.4), 0.9) + win(-20, -18, 2.3, c) + win(21, -14, 2.2, c) + win(1, -36, 2.8, c) + door(0, 3, 1.05, c) + line('M2-73q1-6 0-11', '#8A5A40', 1) + P('M2-84c4-2 6 2 11-.6-1 2.6-1 4 .6 6.4-4 1.6-7-1.6-11 .4z', GOLD); },
    // Managerial Accounting : l'échoppe, ses lanternes et son petit trésor
    shop: function (c, R) { return hill(34, c, R) + shroom(-3, 2, 32, 32, c, { stem: 0.36, house: 1, noGrass: 1, dome: 0.72, lean: -2, tilt: 5, R: R }) + vine(-22, -26, 12, c, 0.42, R) + door(-9, 2, 1.05, c) + win(5, -15, 3.2, c) + lantern(-27, -14, GOLD) + lantern(22, -13, GOLD) + P(blob(24, 1, 8, 4, R, 9), '#B9824F') + '<g fill="#FFDF8A" stroke="#C08F3C" stroke-width=".6"><ellipse cx="20" cy="-2" rx="3.4" ry="2" transform="rotate(-18 20 -2)"/><ellipse cx="25" cy="-3.4" rx="3.4" ry="2.2" transform="rotate(12 25 -3)"/><ellipse cx="28.5" cy="-.6" rx="3" ry="1.8" transform="rotate(24 28 -1)"/><ellipse cx="17" cy="4" rx="2.8" ry="1.4" transform="rotate(-8 17 4)"/></g>'; },
    // Psychology : le vieil arbre creux qui veille
    gazebo: function (c, R) { return hill(33, c, R) + foliage(-19, -46, 15, 12, c, 0.46, R, 26) + foliage(20, -50, 16, 13, c, 0.48, R, 26) + P(limb([[0, 4, 17], [-2, -9, 11.5], [2, -24, 9.5], [1, -40, 8], [-3, -52, 3]]) + limb([[0, -30, 6], [-11, -38, 4], [-19, -47, 1.5]]) + limb([[4, -32, 5], [13, -40, 3.6], [22, -50, 1.3]]) + limb([[-10, 1, 5], [-20, 4, 3], [-29, 5, 0.8]]) + limb([[10, 1, 5], [20, 5, 3], [28, 5, 0.8]]), tone(c, 0.38, 0.5, -45)) + line('M-9-4C-7-14-6-24-6-34M9-3C7-12 9-22 8-32M3-31q2-6 0-13', tone(c, 0.55, 0.45, -45), 0.9, 0.7) + foliage(0, -60, 22, 14, c, 0.52, R, 40) + win(-3, -26, 2.7, c) + win(6, -25, 2.5, c) + door(1, 3, 1.1, c) + vine(-15, -40, 16, c, 0.44, R) + shroom(-13, -8, 5, 4.6, c, { dim: 1, noGrass: 1 }) + shroom(14, -13, 4, 3.8, c, { dim: 1, noGrass: 1 }); },
    // Sustainability : la maison-colline, toute en feuilles
    nook: function (c, R) { return hill(36, c, R) + P(curve([[-34, 4], [-31, -14], [-20, -30], [-4, -38], [14, -34], [28, -20], [35, 4], [0, 7]], true), vert(tone(c, 0.68), tone(c, 0.42))) + foliage(-17, -20, 13, 9, c, 0.5, R, 24) + foliage(18, -22, 12, 9, c, 0.5, R, 24) + foliage(1, -34, 15, 8, c, 0.56, R, 24) + shroom(12, -36, 17, 11, c, { noGrass: 1 }) + bells(-12, -36, 21, c, R, -1) + door(0, 3, 1.55, c) + win(-17, -7, 2.8, c) + win(17, -7, 2.8, c); },
    // Computer Skills : la maison-bulbe et ses vrilles de lumière
    stall: function (c, R) { return hill(31, c, R) + line('M2-54C-4-66 6-74 13-68 17-62 9-57 6-63', tone(c, 0.46), 2.2) + P(leaf(2, -52, 20, -2.5, 0.35) + leaf(3, -52, 19, -0.5, 0.35), tone(c, 0.5, 0.9, 20)) + glow(0, -24, 44, tone(c, 0.88)) + P(curve([[-13, 3], [-25, -8], [-26, -24], [-15, -39], [-3, -54], [6, -53], [14, -39], [26, -25], [25, -8], [14, 3], [0, 6]], true), vert(tone(c, 0.8), tone(c, 0.48, 1.1))) + line('M-15 2C-22-12-17-32-1-52M14 2C22-12 18-32 4-52M-6 4C-9-14-7-34 1-52M7 4C10-14 9-34 3-52', tone(c, 0.9), 0.9, 0.5) + win(-12, -20, 3, c) + win(12, -21, 3, c) + win(1, -35, 2.4, c) + door(0, 4, 1.15, c) + line('M-24-14C-34-18-34-28-28-28-24-26-28-22-30-24M25-13C34-16 36-25 30-27 26-26 28-21 31-22', tone(c, 0.5), 1.3) + firefly(-29, -24, 1.4, 2) + firefly(31, -23, 1.4, 4) + firefly(9, -64, 1.6, 1); },
    // Chinese : la pagode de chapeaux empilés
    teahouse: function (c, R) { return hill(33, c, R) + P(limb([[0, 4, 13], [-1, -16, 10], [2, -34, 8], [1, -50, 5]]), tone(c, 0.88, 0.7)) + shroom(0, 0, 21, 32, c, { dome: 0.42, stem: 0.06, plain: 1, noGrass: 1, lean: 0, tilt: -3, R: R }) + shroom(1, -18, 23, 23, c, { dome: 0.5, stem: 0.06, plain: 1, noGrass: 1, lean: 1, tilt: 4, R: R }) + shroom(1, -40, 19, 14, c, { dome: 0.95, stem: 0.08, noGrass: 1, lean: 0, tilt: -4, R: R }) + win(1, -29, 2.5, c) + door(0, 4, 1.15, c) + lantern(-28, -9, '#FF9C78') + lantern(29, -8, '#FF9C78') + bells(-26, 6, 17, c, R, -1); },
    // Italian : la maison au bord de la source, son pont de bois
    piazza: function (c, R) { return hill(34, c, R) + shroom(-11, 2, 38, 23, c, { stem: 0.36, house: 1, noGrass: 1, lean: -2, tilt: -6, R: R }) + door(-11, 2, 1.05, c) + win(-8, -21, 2.8, c) + P(blob(21, 5, 17, 5.4, R, 12, 0.14), '#5FA9CC') + P(blob(19, 4.4, 11, 3, R, 10, 0.2), '#A9DDF0') + line('M12 5q4-1.6 8 0M23 7q3-1.2 6 0', '#F3FCFF', 0.8) + line('M5 2C11-13 30-13 37 2', '#A8704E', 3.4) + line('M5-3C12-18 30-18 37-3M9-1v-6M15-7v-6M22-9v-6M29-7v-6M34-1v-5', '#C08A62', 1.1) + P(blob(16, 6.4, 3.4, 1.3, R, 7) + blob(27, 4, 2.8, 1.1, R, 7), tone(c, 0.5, 1, -60)); }
  };
  function building(kind, x, y, c) { var R = rng(kind.length * 17 + kind.charCodeAt(0)); return '<g transform="translate(' + x + ' ' + y + ')" stroke-linejoin="round">' + (HOUSES[kind] || HOUSES.cottage)(c, R) + skirt(30, c, R) + '</g>'; }

  // ---------------------------------------------------------------- le décor de forêt, dans une couleur
  // Du lointain clair et brumeux au premier plan : c'est la brume qui donne la profondeur.
  function woods(W, H, c, R, o) {
    o = o || {}; if (matte) return dusk(W, H, c, R, o);
    var hz = H * (o.horizon || 0.62), k = H / 170, i, g = '<rect width="' + W + '" height="' + H + '" fill="' + (night ? vert(tone(c, 0.44, 1.1), tone(c, 0.78, 0.95)) : vert(tone(c, 0.62, 0.95), tone(c, 0.9, 0.8))) + '"/>';
    g += glow(W * (o.lightX || 0.5), hz * 0.75, H * 0.75, night ? tone(c, 0.95) : '#FFFBEA', night ? 0.6 : 1);
    [[0.79, 11, 0.62], [0.68, 8, 0.86], [0.56, 6, 1.1]].forEach(function (L, q) {
      var n = Math.max(3, Math.round(L[1] * W / 400));
      for (i = 0; i < n; i++) { var x = (i + 0.2 + R() * 0.6) * W / n; if (q === 2 && Math.abs(x - W * (o.lightX || 0.5)) < W * 0.17) continue; g += tree(x, hz + (q * 5 + 3) * k, hz * (0.86 + R() * 0.4), (2 + R() * 2.2) * k * L[2], c, L[0], R, { n: 13, leafL: L[0] + 0.05 }); }
      g += '<rect y="' + f1(hz - 62 * k) + '" width="' + W + '" height="' + f1(104 * k) + '" fill="' + mist(tone(c, night ? 0.8 : 0.93, 0.7)) + '"/>';
    });
    // rayons de lune
    for (i = 0; i < 4; i++) { var rx = W * (0.3 + i * 0.14 + R() * 0.05); g += P('M' + f1(rx) + ' 0C' + f1(rx - 14 * k) + ' ' + f1(hz * 0.4) + ' ' + f1(rx - 34 * k) + ' ' + f1(hz * 0.8) + ' ' + f1(rx - 52 * k) + ' ' + f1(hz * 1.15) + 'L' + f1(rx - 14 * k) + ' ' + f1(hz * 1.2) + 'C' + f1(rx + 4 * k) + ' ' + f1(hz * 0.7) + ' ' + f1(rx + 12 * k) + ' ' + f1(hz * 0.3) + ' ' + f1(rx + 16 * k) + ' 0z', '#FFFDF0', night ? 0.07 : 0.13); }
    // collines moussues
    [[0, 0.62], [0.13, 0.54], [0.27, 0.46]].forEach(function (L, q) {
      var p = [], y0 = hz + H * L[0], n = Math.round(W / 45) + 1, d; for (i = -1; i <= n; i++) p.push([i * W / (n - 1), y0 + (R() - 0.5) * 11 * k]);
      d = curve(p) + 'L' + (W + 60) + ' ' + H + 'L-60 ' + H + 'z'; g += P(d, vert(tone(c, L[1] + 0.1, 0.8, 12), tone(c, L[1] - 0.04, 0.8, 16)));
      p.forEach(function (q2) { g += grass(q2[0], q2[1] + 2, W / n * 1.1, 13, (4 + q * 2) * k, tone(c, L[1] + 0.04, 0.8, 18), R); });
    });
    return g;
  }
  // Voûte de feuilles et lianes en haut, grandes plantes floues dans les coins.
  function frame(W, H, c, R) {
    var k = H / 170, g = '', i, n = Math.round(W / 40);
    for (i = 0; i <= n; i++) { var u = Math.abs(i / n - 0.5) * 2; if (u < 0.3 && i % 2) continue; g += foliage(i * W / n, -3 * k + u * 4 * k, 27 * k, (8 + u * 14) * k, c, matte ? 0.3 : 0.42, R, 22); if (i % 2 === 0) g += vine(i * W / n + R() * 14, (4 + u * 12) * k, (14 + R() * 26) * k, c, matte ? 0.3 : 0.42, R); }
    return g;
  }
  function corners(W, H, c, R) {
    var k = H / 170;
    return hosta(W * 0.04, H + 3, 2.1 * k, c, 0.3, R) + fern(W * 0.13, H + 4, 1.7 * k, tone(c, 0.34, 0.9, 14), R) + hosta(W * 0.965, H + 3, 2.2 * k, c, 0.3, R) + fern(W * 0.87, H + 4, 1.7 * k, tone(c, 0.34, 0.9, 14), R) + bells(W * 0.075, H, 44 * k, c, R, 1) + bells(W * 0.93, H, 40 * k, c, R, -1);
  }
  // Pierres moussues et tronc couché : ce qui fait qu'un sous-bois a l'air vrai.
  function rock(x, y, s, c, R) {
    return P(blob(x, y - s * 0.4, s, s * 0.62, R, 9, 0.2), vert(tone(c, 0.6, 0.35), tone(c, 0.34, 0.4))) + P(blob(x - s * 0.1, y - s * 0.72, s * 0.78, s * 0.3, R, 10, 0.3), tone(c, 0.52, 0.9, 16)) + grass(x, y + 1, s * 2.2, 10, s * 0.55, tone(c, 0.42, 0.9, 16), R);
  }
  function log(x, y, s, c, R, dir) {
    var g = P(limb([[x - 26 * s * dir, y - 5 * s, 6 * s], [x - 8 * s * dir, y - 4 * s, 5.4 * s], [x + 10 * s * dir, y - 5 * s, 5 * s], [x + 28 * s * dir, y - 3 * s, 3.6 * s]]), tone(c, 0.38, 0.45)) + P(blob(x - 26 * s * dir, y - 5 * s, 3.6 * s, 6 * s, R, 9, 0.1), tone(c, 0.66, 0.4)) + P(blob(x - 26 * s * dir, y - 5 * s, 1.8 * s, 3.2 * s, R, 8, 0.15), tone(c, 0.5, 0.4));
    g += P(blob(x, y - 9 * s, 19 * s, 2.8 * s, R, 13, 0.4), tone(c, 0.54, 0.95, 16));
    return g + shroom(x + 4 * s, y - 9 * s, 8 * s, 4.4 * s, c, { dim: 1, noGrass: 1 }) + shroom(x + 12 * s, y - 8 * s, 5.5 * s, 3.2 * s, c, { dim: 1, noGrass: 1 }) + grass(x, y + 1, 54 * s, 18, 6 * s, tone(c, 0.4, 0.9, 16), R);
  }
  // Sous-bois : fougères, grandes feuilles et clochettes, du fond vers l'avant. free(x, y) = place à laisser libre.
  function thicket(W, y0, y1, n, c, R, k, free) {
    var l = [], i, g = ''; for (i = 0; i < n; i++) l.push([(i + R()) / n * W, y0 + Math.pow(R(), 0.8) * (y1 - y0), R()]);
    l.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) {
      if (free && free(q[0], q[1])) return;
      var u = (q[1] - y0) / (y1 - y0), s = k * (0.55 + u * 0.75) * (0.8 + R() * 0.45), L = 0.52 - u * 0.17 + R() * 0.05;
      if (q[2] < 0.6) g += fern(q[0], q[1], s * 1.25, tone(c, L - 0.1, 0.9, 20), R) + fern(q[0] + 2 * s, q[1], s, tone(c, L + 0.06, 0.95, 14), R);
      else if (q[2] < 0.78) g += hosta(q[0], q[1], s * 1.05, c, L - 0.06, R);
      else if (q[2] < 0.88) g += bells(q[0], q[1], 24 * s, c, R);
      else g += cluster(q[0], q[1], s * 0.9, c);
    });
    return g;
  }
  // Bords plus sombres : le regard va vers la lumière.
  function vignette(W, H, c, o) {
    var d = tone(c, 0.2, 1.1), id = 'z' + d.slice(1);
    return '<rect width="' + W + '" height="' + H + '" fill="' + def(id, '<radialGradient id="' + id + '" cx=".5" cy=".55" r=".72"><stop offset=".45" stop-color="' + d + '" stop-opacity="0"/><stop offset="1" stop-color="' + d + '" stop-opacity="1"/></radialGradient>') + '" opacity="' + (o || 0.5) + '"/>';
  }
  // Le décor fixe devient une image : dessinée une fois, elle ne ralentit pas les lucioles.
  function still(W, H, draw, dark, gouache) {
    var keep = used; used = {}; night = dark || 0; matte = !!gouache;
    var body = draw(), ids = Object.keys(used); used = keep; night = 0; matte = false;
    if (gouache) body = GOUACHE + '<g filter="url(#gouache)">' + body + '</g>';
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W * 2 + '" height="' + H * 2 + '"><defs>' + ids.map(function (i) { return made[i]; }).join('') + '</defs>' + body + '</svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(s);
  }
  // Gouache : bords un peu tremblés, larges coups de pinceau, grain de papier.
  var GOUACHE = '<filter id="gouache" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.3" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="4" seed="9"/><feColorMatrix values=".5 0 0 0 .26 .5 0 0 0 .26 .5 0 0 0 .26 0 0 0 0 1" result="b"/><feBlend in="b" in2="d" mode="soft-light" result="s"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="2"/><feColorMatrix values=".34 0 0 0 .34 .34 0 0 0 .34 .34 0 0 0 .34 0 0 0 0 1" result="g"/><feBlend in="g" in2="s" mode="soft-light"/></filter>';
  var cache = {}, BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  // Un décor peint est transformé une seule fois en vraie image (le filtre serait trop lourd à recalculer),
  // puis posé partout où il est attendu.
  function painted(key, W, H, px, draw, done) {
    if (cache[key]) return cache[key];
    var uri = still(W, H, draw, 0.3, true), im = new root.Image();
    cache[key] = BLANK;
    function put(u) { cache[key] = u; [].forEach.call(doc.querySelectorAll('image[data-still="' + key + '"]'), function (e) { e.setAttribute('href', u); }); if (done) done(u); }
    im.onload = function () {
      var u = uri;
      try { var k = doc.createElement('canvas'); k.width = W * px; k.height = H * px; k.getContext('2d').drawImage(im, 0, 0, k.width, k.height); u = k.toDataURL('image/webp', 0.92); } catch (e) { u = uri; }
      put(u);
    };
    im.onerror = function () { put(uri); };
    im.src = uri;
    return BLANK;
  }
  function cached(k, f) { return cache[k] || (cache[k] = f()); }

  // ---------------------------------------------------------------- un village (400×170), tout dans la couleur de la matière
  var KIND = { ST11: 'cottage', LW11: 'manor', AC11: 'shop', PS11: 'gazebo', SE11: 'nook', CO11: 'stall', ZH: 'teahouse', IT: 'piazza' };
  function village(id, c) {
    var seed = 5; for (var i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) % 9973;
    var flip = seed % 2; function X(x) { return flip ? 400 - x : x; }
    var img = painted('v' + id, 400, 170, 4, function () {
      var R = rng(seed), g = woods(400, 170, c, R);
      g += under(400, 112, 134, 22, c, R, 0.62) + rock(X(108), 137, 8, c, R) + rock(X(330), 140, 10, c, R);
      if (id === 'PS11' || id === 'SE11') g += tree(X(52), 134, 104, 9, c, 0.42, R, { bark: 1, leafL: 0.52, n: 30 }) + tree(X(350), 133, 112, 9.5, c, 0.4, R, { bark: 1, leafL: 0.5, n: 30 }) + (id === 'SE11' ? bells(X(92), 136, 50, c, R, flip ? -1 : 1) + bells(X(306), 136, 46, c, R, flip ? 1 : -1) : shroom(X(306), 132, 30, 13, c));
      else g += shroom(X(50), 128, 78, 31, c, { stem: 0.13 }) + shroom(X(86), 131, 45, 18, c, { stem: 0.13 }) + shroom(X(352), 127, 84, 33, c, { stem: 0.12 }) + shroom(X(312), 128, 50, 18, c, { stem: 0.13 }) + shroom(X(26), 134, 34, 14, c, { stem: 0.14 });
      g += '<g transform="translate(' + X(132) + ' 134) scale(.5)">' + building('cottage', 0, 0, c) + '</g><g transform="translate(' + X(272) + ' 133) scale(.52)">' + building(KIND[id] === 'cottage' ? 'shop' : KIND[id] || 'cottage', 0, 0, c) + '</g>';
      g += glow(200, 112, 60, '#FFE9B0', 0.42) + '<g transform="translate(200 143) scale(1.3)">' + building(KIND[id] || 'cottage', 0, 0, c) + '</g>';
      if (id === 'IT') g += P(blob(X(286), 158, 58, 11, R, 14, 0.14), tone(c, 0.55)) + P(blob(X(284), 156.5, 48, 8, R, 13, 0.16), tone(c, 0.82)) + line('M' + X(262) + ' 155q8-2 15 0M' + X(300) + ' 159q7-2 12 0', '#FFFFFF', 0.9) + P(blob(X(270), 159, 6, 2, R, 8) + blob(X(312), 155, 5, 1.7, R, 8), '#7FB58C') + flower(X(270), 158, 3.2, '#FFFDF4', R);
      if (id === 'ZH') [[104, 34], [146, 26], [256, 28], [300, 36]].forEach(function (q) { g += line('M' + q[0] + ' 0Q' + (q[0] + 3) + ' ' + q[1] / 2 + ' ' + q[0] + ' ' + q[1], tone(c, 0.4), 0.7) + lantern(q[0], q[1] + 9, '#FFB98F'); });
      if (id === 'CO11') [[118, 150, 13], [286, 152, 15], [160, 156, 9]].forEach(function (q) { var k = q[2], x = X(q[0]), y = q[1]; g += glow(x, y - k * 0.6, k * 2, tone(c, 0.9)) + P(curve([[x - k * 0.3, y], [x - k * 0.45, y - k * 0.9], [x - k * 0.05, y - k * 1.7], [x + k * 0.35, y - k], [x + k * 0.3, y]], true) + curve([[x - k * 0.2, y + 1], [x - k * 0.95, y - k * 0.5], [x - k * 0.9, y - k], [x - k * 0.45, y - k * 0.7], [x, y]], true) + curve([[x + k * 0.1, y + 1], [x + k * 0.6, y - k * 0.7], [x + k * 1.05, y - k], [x + k * 0.95, y - k * 0.4], [x + k * 0.4, y]], true), vert(tone(c, 0.92), shade(c, 0.12))); });
      g += meadow(X(105), 156, 70, 9, c, R) + meadow(X(298), 156, 80, 10, c, R) + cluster(X(150), 160, 0.9, c) + cluster(X(262), 163, 1, c) + cluster(X(376), 146, 0.9, c) + hosta(X(118), 170, 1, c, 0.4, R) + hosta(X(318), 170, 1.1, c, 0.4, R) + fern(X(236), 171, 0.7, tone(c, 0.4, 0.9, 16), R) + bells(X(334), 160, 26, c, R) + bells(X(84), 160, 24, c, R);
      g += log(X(304), 160, 0.8, c, R, flip ? -1 : 1) + rock(X(140), 163, 7, c, R);
      g += under(400, 146, 174, 34, c, R, 0.78, function (x, y) { return Math.abs(x - 200) < 46 && y < 168 || Math.abs(x - X(304)) < 28 || (id === 'IT' && Math.abs(x - X(286)) < 60 && y < 168) || (seed % 3 === 0 && Math.abs(x - X(168)) < 14) || (seed % 3 === 1 && Math.abs(x - X(242)) < 16); });
      return g + frame(400, 170, c, R) + (seed % 3 === 0 ? fox(X(168), 160, 0.6, flip) : seed % 3 === 1 ? snail(X(242), 164, 0.66, c) : owl(X(330), 78, 0.6, c)) + under(400, 170, 178, 16, c, R, 1.15, function (x) { return Math.abs(x - 200) < 84; });
    });
    var R = rng(seed + 3), g = '<svg class="village" viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true"><image data-still="v' + id + '" href="' + img + '" width="400" height="170" preserveAspectRatio="none"/>';
    matte = true;
    g += fairy(X(116), 92, 0.56, flip, c) + fairy(X(286), 78, 0.46, !flip, c) + moth(X(164), 50, 0.45, c, -14);
    matte = false;
    for (i = 0; i < 26; i++) g += '<circle class="ff" style="animation-delay:-' + f1(i * 0.7 % 5) + 's" cx="' + f1(R() * 400) + '" cy="' + f1(16 + R() * 124) + '" r="' + f1(0.35 + R() * 0.6) + '" fill="#F6E3AE"/>';
    return g + '</svg>';
  }

  // Forêt bleu nuit de Today : grands champignons mouchetés, bleus, turquoise et violets,
  // qui éclairent un sous-bois de fougères. Pas de couleur de matière ici.
  function grove(W, H, R, caps, free) {
    var g = woods(W, H, NIGHT, R, { horizon: 0.6 });
    g += thicket(W, H * 0.68, H * 0.8, Math.round(W / 24), NIGHT, R, H / 260);
    caps.forEach(function (q) { g += glow(q[0], q[1] - q[2] * 0.8, q[2] * 0.9, q[3], 0.32) + shroom(q[0], q[1], q[2], q[2] * (q[4] || 0.36), q[3], { stem: 0.13, R: rng(q[0] + 9) }); });
    g += rock(W * 0.31, H * 0.9, H * 0.07, NIGHT, R) + rock(W * 0.7, H * 0.92, H * 0.085, NIGHT, R) + log(W * 0.215, H * 0.95, H / 190, VIOLET, R, 1);
    [[0.12, CYAN], [0.27, VIOLET], [0.36, CYAN], [0.64, CYAN], [0.75, BLUE], [0.9, CYAN]].forEach(function (q) { g += cluster(W * q[0], H * 0.93, H / 130, q[1]); });
    g += thicket(W, H * 0.86, H * 1.03, Math.round(W / 17), NIGHT, R, H / 175, free) + thicket(W, H * 0.92, H * 1.04, Math.round(W / 60), '#4FA3B8', R, H / 180, free);
    return g + frame(W, H, NIGHT, R) + vignette(W, H, NIGHT, 0.75);
  }
  function sparks(W, H, n, R) { var g = ''; for (var i = 0; i < n; i++) g += firefly(R() * W, H * (0.2 + R() * 0.7), 0.7 + R() * 0.8, i, i % 3 === 0 ? '#A8F0FF' : i % 3 === 1 ? '#D9C8FF' : GOLD); return g; }
  function scene(W, H, img, body) { return '<svg class="village" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true"><image href="' + img + '" width="' + W + '" height="' + H + '"/>' + body + '</svg>'; }
  // Bannière de Today (1000×160).
  function glade() {
    var W = 1000, H = 160, img = cached('glade', function () { return still(W, H, function () {
      return grove(W, H, rng(41), [[446, 124, 46, BLUE], [668, 122, 58, VIOLET], [352, 126, 84, BLUE], [238, 124, 60, CYAN], [812, 126, 70, CYAN], [742, 130, 104, BLUE, 0.34], [146, 130, 98, VIOLET, 0.36], [60, 134, 122, BLUE, 0.38], [900, 134, 116, VIOLET, 0.36], [972, 136, 78, CYAN], [566, 128, 92, CYAN, 0.36], [610, 132, 38, BLUE], [520, 134, 30, VIOLET], [300, 134, 36, VIOLET]], function (x) { return Math.abs(x - 470) < 16; });
    }, 0.42); });
    return scene(W, H, img, fairy(410, 84, 0.72, 0, '#A8DCF5') + fairy(502, 66, 0.62, 1, '#D3C2FA') + fairy(650, 74, 0.5, 0, '#A8F0E6') + fairy(196, 72, 0.55, 1, '#D3C2FA') + fairy(858, 70, 0.55, 0, '#A8DCF5') + moth(700, 48, 0.55, '#8FB4F0', 14) + moth(290, 56, 0.5, '#B9A7F0', -16) + fox(470, 151, 0.68, 0) + sparks(W, H, 38, rng(5)));
  }
  // ---------------------------------------------------------------- la carte (420×430) : une clairière par matière, sans chemins
  function mapScene(places) {
    places = places || [];
    var img = painted('map', 420, 430, 3.5, function () {
      var R = rng(31), g = woods(420, 430, '#7FB0B8', R, { horizon: 0.2, lightX: 0.62 });
      // chaque clairière prend la couleur de sa matière, et se fond dans la mousse
      g += P(curve([[-20, 150], [90, 176], [200, 158], [320, 184], [440, 160], [440, 460], [-20, 460]], true), hue(MOSS, 0.24, 0.24)) + P(curve([[-20, 290], [80, 272], [190, 300], [300, 286], [440, 306], [440, 460], [-20, 460]], true), hue(MOSS, 0.2, 0.26));
      g += P(dabs(210, 290, 230, 150, 700, 11, -0.1, R), hue(MOSS, 0.32, 0.24), 0.5) + P(dabs(210, 300, 230, 150, 420, 9, 0.1, R), hue(MOSS, 0.15, 0.3), 0.5);
      places.forEach(function (p) {
        g += P(blob(p.x, p.y + 6, 74, 42, R, 15, 0.3), hue(p.c, 0.3, Math.min(0.42, hsl(p.c)[1] * 0.7)), 0.55) + P(blob(p.x, p.y + 6, 56, 31, R, 14, 0.3), hue(p.c, 0.35, Math.min(0.45, hsl(p.c)[1] * 0.75)), 0.7) + P(dabs(p.x, p.y + 6, 72, 38, 70, 10, 0, R), hue(p.c, 0.46, Math.min(0.42, hsl(p.c)[1] * 0.7)), 0.5);
        for (var q = 0; q < 9; q++) { var a = q * 0.7 + R() * 0.4; g += grass(p.x + Math.cos(a) * 60, p.y + 6 + Math.sin(a) * 30, 24, 9, 8, hue(p.c, 0.42 + R() * 0.1, 0.3), R); }
      });
      // une petite mare aux nénuphars
      g += P(blob(214, 300, 36, 17, R, 14, 0.18), '#2F5166') + P(blob(212, 298, 30, 13, R, 13, 0.2), '#4B7688') + line('M194 296q6-2 12 0M214 303q7-2 13 0M206 290q4-1.5 8 0', '#B9CFCE', 0.7);
      [[198, 303], [226, 294], [218, 306]].forEach(function (q, i) { g += P(blob(q[0], q[1], 5.5, 2.3, R, 8), tone('#7FB58C', 0.48 + i * 0.05)); }); g += flower(226, 292, 3.4, '#FFE3EF', R) + flower(199, 301, 2.8, '#FFFDF4', R) + grass(180, 306, 14, 9, 13, tone('#6FA58A', 0.42), R) + grass(249, 304, 14, 9, 12, tone('#6FA58A', 0.42), R);
      // autour de chaque maison : arbres et plantes de la même couleur
      var plants = [];
      places.forEach(function (p, i) {
        var s = i % 2 ? 1 : -1;
        plants.push([p.y - 16, function () { return tree(p.x + s * 47, p.y - 12, 62, 4.6, p.c, 0.42, R, { n: 20, leafL: 0.56, bark: 1 }); }]);
        plants.push([p.y - 4, function () { return shroom(p.x - s * 46, p.y - 3, 34 + R() * 12, 14, p.c); }]);
        plants.push([p.y + 8, function () { return hosta(p.x + s * 49, p.y + 9, 0.72, p.c, 0.42, R) + meadow(p.x - s * 46, p.y + 8, 24, 6, p.c, R); }]);
      });
      [[16, 186], [404, 78], [284, 190], [150, 172], [24, 300], [226, 356], [404, 336], [172, 396], [262, 268], [158, 292], [20, 408], [404, 410]].forEach(function (q, i) { plants.push([q[1], function () { return i % 2 ? fern(q[0], q[1], 1, tone(MOSS, 0.36), R) : foliage(q[0], q[1], 17, 12, MOSS, 0.42, R, 24) + cluster(q[0] + 14, q[1] + 10, 0.7, DUSK); }]); });
      for (var f = 0; f < 60; f++) (function (f) {
        var x = 8 + R() * 404, y = 128 + R() * 296, near = null;
        places.forEach(function (p) { var dx = (x - p.x) / 44, dy = (y - p.y - 6) / 34; if (dx * dx + dy * dy < 1.15) near = 1; });
        if (near || (Math.abs(x - 214) < 44 && Math.abs(y - 300) < 22) || (Math.abs(x - 246) < 14 && Math.abs(y - 318) < 16)) return;
        var c = MOSS, best = 95; places.forEach(function (p) { var d = Math.sqrt(Math.pow(x - p.x, 2) + Math.pow(y - p.y, 2)); if (d < best) { best = d; c = p.c; } });
        plants.push([y, function () { return f % 5 === 4 ? rock(x, y, 6 + R() * 4, MOSS, R) : frond(x, y, 0.75 + R() * 0.4, herb(c, R, 0), R); }]);
      })(f);
      places.forEach(function (p) { plants.push([p.y + 2, function () { return '<g transform="translate(' + p.x + ' ' + p.y + ') scale(.8)">' + building(p.k, 0, 0, p.c) + '</g>'; }]); });
      plants.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q) { g += q[1](); });
      return g + frame(420, 210, MOSS, R) + hosta(14, 433, 2.4, MOSS, 0.32, R) + fern(48, 434, 1.8, tone(MOSS, 0.32), R) + hosta(408, 433, 2.4, MOSS, 0.32, R) + fern(368, 434, 1.8, tone(MOSS, 0.32), R) + bells(30, 430, 42, '#B9A7F0', R, 1) + bells(394, 430, 40, '#F2B6CE', R, -1) ;
    });
    var R = rng(8), g = '<image data-still="map" href="' + img + '" width="420" height="430"/>' + '';
    matte = true;
    g += fairy(158, 78, 0.6, 0, '#B9A7F0') + fairy(300, 304, 0.54, 1, '#F2B6CE') + fairy(34, 226, 0.48, 0, '#9FD8CB') + moth(292, 62, 0.55, '#8FB4F0', 14) + owl(404, 172, 0.62, '#8A7FC0') + snail(150, 392, 0.66, '#CB96BA') + fox(246, 318, 0.66, 1);
    matte = false;
    for (var i = 0; i < 36; i++) g += '<circle class="ff" style="animation-delay:-' + f1(i * 0.7 % 5) + 's" cx="' + f1(16 + R() * 388) + '" cy="' + f1(40 + R() * 370) + '" r="' + f1(0.5 + R() * 0.7) + '" fill="#F6E3AE"/>';
    return g;
  }

  // ---------------------------------------------------------------- plantes
  function wrap(w, h, body, cls) { return '<svg class="' + cls + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'; }
  function moss(x, y, rx, c, R) { return P(blob(x, y, rx, rx * 0.24, R, 10, 0.16), tone(c, 0.62, 0.7, 14)) + grass(x, y, rx * 1.7, 11, rx * 0.36, tone(c, 0.48, 0.8, 16), R); }
  // Maîtrise et semaines : spore → pousse → champignon → cercle lumineux.
  function plant(level, c) {
    return cached('p' + level + c, function () {
      var R = rng(level + 4), b = moss(20, 35, 13, c, R);
      if (level === 0) b += glow(20, 30, 8, tone(c, 0.8)) + P(blob(20, 31.5, 2.6, 2.4, R, 7), tone(c, 0.62));
      if (level === 1) b += shroom(20, 35, 10, 4.8, c, { dim: 1, R: R });
      if (level === 2) b += shroom(21, 35, 18, 8.6, c, { dim: 1, R: R }) + fern(11, 36, 0.4, tone(c, 0.45, 0.8, 18), R);
      if (level >= 3) b += shroom(10, 36, 11, 5.5, c, { R: R }) + shroom(22, 35, 22, 13, c, { R: R }) + flower(33, 32, 2.6, tone(c, 0.84), R) + firefly(5, 9, 1, 1) + firefly(36, 8, 1, 2);
      return wrap(40, 38, b, 'plant');
    });
  }
  // Le petit jardin : endormi tant que ce n'est pas fait, lumineux une fois touché.
  function dim(c, on) { return on ? c : fromHsl(hsl(c)[0], 0.2, 0.7); }
  var PLANTS = {
    lune: { name: 'Moon mushroom', c: '#7FA6EC', draw: function (c, on, R) { return shroom(15, 58, 19, 9, c, { dull: !on, R: R }) + shroom(43, 59, 14, 7.5, c, { dull: !on, R: R }) + shroom(29, 59, 38, 18, c, { dull: !on, R: R }); } },
    lanterne: { name: 'Lantern flower', c: '#F7A97B', draw: function (c, on, R) { return bells(23, 60, 46, c, R, 1) + bells(34, 60, 33, c, R, -1) + hosta(28, 60, 0.75, '#6FA58A', on ? 0.45 : 0.6, R); } },
    clochette: { name: 'Fairy bells', c: '#B79AF0', draw: function (c, on, R) { return bells(33, 60, 48, c, R, -1) + bells(20, 60, 36, c, R, 1) + fern(28, 60, 0.6, tone('#6FA58A', on ? 0.46 : 0.62, on ? 1 : 0.5), R); } },
    rose: { name: 'Wild rose', c: '#F08FB4', draw: function (c, on, R) { var g = foliage(28, 44, 17, 14, '#6FA58A', on ? 0.45 : 0.6, R, 34); [[20, 38], [36, 36], [28, 28], [30, 48], [17, 50]].forEach(function (q, i) { var s = 5.4 + (i % 2) * 1.2; g += (on ? glow(q[0], q[1], 10, tone(c, 0.86)) : '') + P(blob(q[0], q[1], s, s * 0.92, R, 8, 0.25), tone(c, 0.72, on ? 1 : 0.6)) + P(blob(q[0], q[1], s * 0.6, s * 0.55, R, 7, 0.3), tone(c, 0.6, on ? 1 : 0.6)) + P(blob(q[0], q[1], s * 0.26, s * 0.24, R, 6), tone(c, 0.86)); }); return g; } },
    fougere: { name: 'Silver fern', c: '#7CCBB2', draw: function (c, on, R) { return (on ? glow(28, 36, 26, tone(c, 0.86)) : '') + fern(28, 60, 1.75, tone(c, 0.58, on ? 1 : 0.6), R) + fern(24, 61, 0.9, tone(c, 0.72, on ? 1 : 0.6), R); } },
    nenuphar: { name: 'Water lily', c: '#F3A6CF', draw: function (c, on, R) { var g = P(blob(28, 53, 25, 8, R, 12, 0.12), on ? '#7DBBD8' : '#AEBFD0') + P(blob(18, 54, 9, 3.4, R, 9) + blob(40, 55, 8, 3, R, 9), tone('#6FA58A', on ? 0.48 : 0.62)) + (on ? glow(28, 40, 22, tone(c, 0.88)) : ''); [-2.9, -0.24, -2.5, -0.65, -2.1, -1.05, -1.57].forEach(function (a, i) { g += P(leaf(28, 50, 18 + (i % 3) * 2, a, 0.3), tone(c, 0.72 + i * 0.03, on ? 1 : 0.6)); }); return g + P(blob(28, 47, 3.6, 2.6, R, 7), GOLD); } },
    baies: { name: 'Glow berries', c: '#F0B94F', draw: function (c, on, R) { var g = tree(28, 60, 36, 2.4, '#6FA58A', on ? 0.42 : 0.56, R, { n: 18, leafL: on ? 0.5 : 0.64 }); [[17, 30], [24, 22], [33, 27], [40, 34], [28, 37], [20, 40], [36, 18]].forEach(function (q) { g += (on ? glow(q[0], q[1], 8, GOLD) : '') + P(blob(q[0], q[1], 2.7, 2.7, R, 7, 0.1), tone(c, 0.66, on ? 1 : 0.5)); }); return g; } },
    etoile: { name: 'Star flower', c: '#8FD3F0', draw: function (c, on, R) { var g = hosta(28, 60, 0.85, '#6FA58A', on ? 0.45 : 0.6, R); [[17, 34, 9], [38, 26, 11], [29, 46, 7]].forEach(function (q) { g += line('M28 60Q' + f1((28 + q[0]) / 2 - 3) + ' ' + f1(q[1] + 14) + ' ' + q[0] + ' ' + q[1], '#5E9A80', 1.4) + (on ? glow(q[0], q[1], q[2] * 1.9, tone(c, 0.88)) : '') + flower(q[0], q[1], q[2], tone(c, 0.76, on ? 1 : 0.6), R); }); return g; } }
  };
  function gardenPlant(kind, done) {
    if (!PLANTS[kind]) kind = 'lune';
    return cached('g' + kind + !!done, function () {
      var K = PLANTS[kind], R = rng(kind.length * 11 + kind.charCodeAt(1)), b = moss(28, 60, 21, dim('#7FB58C', done), R) + K.draw(dim(K.c, done), !!done, R);
      if (done) b += firefly(7, 13, 1.1, 1) + firefly(50, 9, 1.1, 3) + firefly(52, 48, 1, 5);
      return wrap(56, 64, b, 'gplant');
    });
  }
  function pot(done, c) { return wrap(48, 54, moss(24, 50, 17, c, rng(3)) + shroom(24, 50, 27, 14, c, { dull: !done }), 'pot'); }

  // ---------------------------------------------------------------- tirelire, logo, bordures
  // Dessinée dans 160×130, sans contour : volumes en dégradé, ailes nervurées, couronne de fleurs.
  function pig() {
    var R = rng(6), skin = vert('#FFDCE8', '#DB93BC'), deep = '#C97BA8', g = glow(80, 70, 78, '#D8E9FF', 0.8);
    function wing(p, o) { return P(curve(p, true), '#DDF3FF', o); }
    g += wing([[84, 60], [70, 34], [44, 8], [22, 6], [20, 26], [42, 50], [70, 66]], 0.55);
    g += line('M35 82C24 84 17 77 22 71 27 66 32 73 26 77 19 81 12 76 13 70', deep, 2.6);
    [[60, 96], [106, 97]].forEach(function (q) { g += P(limb([[q[0], q[1], 8.5], [q[0] - 1, q[1] + 14, 7], [q[0], q[1] + 26, 6.4]]), '#C983AD'); });
    g += P(curve([[33, 78], [38, 56], [56, 42], [82, 38], [106, 43], [122, 55], [131, 70], [128, 86], [114, 99], [90, 108], [64, 106], [42, 95]], true), skin);
    [[50, 98], [96, 101]].forEach(function (q) { g += P(limb([[q[0], q[1] - 4, 9.5], [q[0], q[1] + 12, 7.8], [q[0] + 1, q[1] + 25, 7]]), vert('#F4B9D2', '#D088B2')); });
    g += P(curve([[44, 60], [60, 47], [84, 43], [104, 48], [84, 50], [62, 56]], true), '#FFF4F8', 0.7) + P(blob(76, 98, 28, 7, R, 10, 0.1), '#C77FAA', 0.35);
    g += P(curve([[98, 46], [100, 30], [111, 24], [117, 34], [114, 48]], true), '#EDA6C6') + P(curve([[102, 45], [104, 34], [110, 30], [113, 37], [111, 46]], true), '#C97BA8', 0.6);
    g += P(blob(134, 76, 8.4, 10.4, R, 10, 0.06), vert('#F9BDD3', '#D985AF')) + P(blob(132.6, 74, 1.5, 2.6, R, 7, 0.1) + blob(137.4, 75, 1.4, 2.5, R, 7, 0.1), '#A85C88');
    g += line('M110 66q4 3.6 8 .4M109.5 66.5l-2 1.6M112.5 68l-.8 2.2', '#5B3558', 1.7) + line('M117 90q5 2.6 9-1.6', '#A85C88', 1.5) + P(blob(110, 80, 6, 3.8, R, 8, 0.1), '#FF9DBD', 0.55);
    // l'aile de devant, avec ses nervures
    g += wing([[82, 72], [72, 44], [50, 22], [30, 20], [24, 34], [40, 56], [62, 72]], 0.9) + wing([[80, 74], [58, 70], [38, 76], [36, 90], [52, 95], [72, 86]], 0.88) + line('M80 71C68 50 50 34 32 27M78 71C62 60 44 48 31 40M77 75C62 76 50 80 42 87', '#8DBEE6', 1);
    // fente, pièce lumineuse, couronne
    g += line('M76 41q9-2.4 18-.6', '#9C5583', 2.6) + glow(84, 22, 24, GOLD) + P(blob(84, 22, 10.5, 10.5, R, 12, 0.04), '#FFD97A') + P(blob(84, 22, 7.4, 7.4, R, 12, 0.04), '#F6C35C') + P(curve([[80, 27], [84, 15], [87, 16], [84, 28]], true), '#FFF3C9', 0.8);
    g += grass(107, 46, 16, 8, 6, '#6FA58A', R) + flower(100, 46, 5, '#CFC0FF', R) + flower(108, 43, 5.6, '#FFFDF4', R) + flower(116, 47, 4.8, '#A8E4F2', R) + shroom(122, 53, 8, 4.4, CYAN, { dim: 1, noGrass: 1 });
    return g;
  }
  function piggyBank(size) {
    var R = rng(8), s = size || 150;
    return '<svg class="piggy" viewBox="0 0 160 130" width="' + s + '" height="' + Math.round(s * 130 / 160) + '" fill="none" aria-hidden="true">' + P(blob(82, 123, 62, 7, R, 14, 0.12), tone(MOSS, 0.6)) + pig() + grass(82, 126, 112, 28, 12, tone(MOSS, 0.5), R) + shroom(24, 124, 20, 10, BLUE) + shroom(146, 124, 15, 8, VIOLET) + firefly(20, 24, 1.8, 1) + firefly(146, 34, 1.8, 3) + '</svg>';
  }
  function brandMark() { return '<svg viewBox="0 0 56 44" width="52" height="41" fill="none" aria-hidden="true">' + shroom(16, 41, 16, 9, '#E79ABF') + shroom(35, 42, 26, 15, '#8F84DC') + fern(47, 43, 0.5, '#5E9A80', rng(4)) + firefly(8, 10, 1.2, 1) + firefly(52, 8, 1.2, 3) + '</svg>'; }
  var GRASS = 'url("' + (function () { var R = rng(12), g = ''; for (var i = 0; i < 9; i++) g += vine(6 + i * 18.5, -4, 9 + R() * 13, '#7FB58C', 0.5, R); return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="170" height="24" viewBox="0 0 170 24">' + g + '</svg>').replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29'); })() + '")';

  // ---------------------------------------------------------------- la forêt derrière toute la page
  var back = doc.createElement('div'); back.className = 'forest'; back.setAttribute('aria-hidden', 'true');
  doc.body.insertBefore(back, doc.body.firstChild);
  // mood(couleur) : le fond prend la couleur du village ouvert ; sans couleur, l'heure bleue.
  function mood(c) {
    if (c) {
      if (back.dataset.c === c) return; back.dataset.c = c;
      var key = 'b' + c, show = function (u) { if (back.dataset.c === c && u !== BLANK) back.style.backgroundImage = 'url("' + u.replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + '")'; };
      back.style.backgroundColor = hue(c, 0.15, 0.3);
      show(painted(key, 960, 600, 2, function () {
        var R = rng(17), g = woods(960, 600, c, R, { horizon: 0.6 });
        g += shroom(52, 500, 250, 74, c, { stem: 0.12 }) + shroom(134, 520, 140, 44, c, { stem: 0.12 }) + shroom(908, 500, 270, 78, c, { stem: 0.12 }) + shroom(824, 520, 150, 46, c, { stem: 0.12 });
        return g + under(960, 520, 610, 46, c, R, 2.4) + frame(960, 600, c, R);
      }, show));
      return;
    }
    back.style.backgroundColor = '';
    c = c || NIGHT; if (back.dataset.c === c) return; back.dataset.c = c;
    back.style.backgroundImage = 'url("' + cached('b' + c, function () { return still(960, 600, function () {
      var R = rng(17), g = woods(960, 600, c, R, { horizon: 0.6 });
      g += shroom(52, 500, 250, 74, c, { stem: 0.12 }) + shroom(134, 520, 140, 44, c, { stem: 0.12 }) + shroom(908, 500, 270, 78, c, { stem: 0.12 }) + shroom(824, 520, 150, 46, c, { stem: 0.12 });
      return g + frame(960, 600, c, R) + vignette(960, 600, c, 0.5) + corners(960, 600, c, R);
    }, 0.34).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29'); }) + '")';
  }
  mood(null);

  var over = { building: building, mapScene: mapScene, village: village, glade: glade, plant: plant, PLANTS: PLANTS, gardenPlant: gardenPlant, pot: pot, piggyBank: piggyBank, brandMark: brandMark, GRAIN: 'none', GRASS: GRASS, mood: mood };
  Object.keys(over).forEach(function (k) { ART[k] = over[k]; });
})(window);
