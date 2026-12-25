// Tenues — la planche d'une tenue, façon collage Pinterest : haut posé sur le bas, veste derrière à gauche,
// sac, chaussures et accessoires sur le côté. Placée d'après la forme réelle de chaque photo.
(function (root) {
  'use strict';
  var W = 100, H = 145;
  var SHORT = ['jupe', 'short'], SMALL = { lunettes: [30, 14], montre: [14, 26], bijou: [18, 20], ceinture: [28, 20], echarpe: [24, 40], foulard: [24, 28], collants: [18, 42], casquette: [30, 22], bonnet: [26, 24] };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function html(f, cls) {
    return '<span class="board ' + (cls || '') + '" style="position:relative;display:block;aspect-ratio:' + W + '/' + H + ';overflow:hidden">' + root.DressEngine.SLOTS.filter(function (s) { return f[s]; }).map(function (s) {
      return '<span data-piece="' + s + '" data-sub="' + esc(f[s].sub || '') + '" data-src="' + esc(f[s].photo || '') + '"' + (f[s].whole ? ' data-whole="1"' : '') + '></span>';
    }).join('') + '</span>';
  }

  // p : { slot: {a: largeur/hauteur, sub} } → { slot: [x, y, largeur, hauteur, plan] } dans un cadre 100 × 145.
  function place(p) {
    var o = {};
    function put(s, cx, y, mw, mh, z) { var w = Math.min(mw, mh * p[s].a), h = w / p[s].a; o[s] = [cx - w / 2, y, w, h, z]; return y + h; }
    function small(s) { return SMALL[p[s].sub] || [22, 22]; }
    var short = p.bas && SHORT.indexOf(p.bas.sub) !== -1, side = p.veste ? 'veste' : p.robe && p.pull ? 'pull' : '';
    var main = p.pull && side !== 'pull' ? 'pull' : p.haut ? 'haut' : '', under = main === 'pull' && p.haut ? 'haut' : '';
    var acc = ['accessoire', 'accessoire2'].filter(function (s) { return p[s]; }), y, end, cx;
    if (side) {
      var left = put(side, 29, 6, 58, 78, 1), top = 0;
      if (main && !p.robe) { top = put(main, under ? 73 : 76, under ? 9 : 0, 47, 50, 4); if (under) put(under, 88, -4, 36, 40, 2); }
      else if (main) top = put(main, 86, 0, 32, 34, 4);
      end = p.robe ? put('robe', 62, 4, 50, p.robe.sub === 'robe_courte' ? 86 : 112, 3) : p.bas ? put('bas', 53, short ? 52 : 34, short ? 44 : 42, short ? 36 : 90, 3) : left;
      y = Math.max(top, p.robe ? 30 : 0) + 3; cx = 83;
      if (acc[0]) y = put(acc[0], cx + 2, y, small(acc[0])[0], small(acc[0])[1], 6) + 3;
      if (p.sac) y = put('sac', cx, y, 34, 40, 5) + 4;
      if (acc[1]) y = put(acc[1], cx + 2, y, small(acc[1])[0], small(acc[1])[1], 6) + 3;
      if (p.chaussures) { var sh = Math.min(30, 34 / p.chaussures.a); put('chaussures', 21, Math.max(left + 4, end - sh + 4), 34, 30, 5); }
      return fit(o);
    }
    cx = 31; y = 0;
    if (p.robe) end = put('robe', cx, 0, 58, p.robe.sub === 'robe_courte' ? 92 : 126, 3);
    else {
      if (main) y = put(main, under ? 34 : cx, under ? 10 : 0, 58, 56, 4);
      if (under) put(under, 72, 0, 42, 44, 2);
      end = p.bas ? put('bas', under ? 34 : cx, Math.max(0, y - 1.5), short ? 48 : 52, short ? 38 : 90, 3) : y;
    }
    // Colonne de droite : le premier accessoire en haut, les chaussures en bas, le reste réparti entre les deux.
    var col = [], x = 80;
    if (acc[0]) col.push([acc[0], small(acc[0])]);
    if (p.sac) col.push(['sac', [36, 44]]);
    if (acc[1]) col.push([acc[1], small(acc[1])]);
    if (p.chaussures) col.push(['chaussures', [34, 36]]);
    var hs = col.map(function (c) { return Math.min(c[1][1], c[1][0] / p[c[0]].a); }), sum = hs.reduce(function (a, b) { return a + b; }, 0);
    var from = under ? 44 : acc[0] ? 3 : col.length > 1 ? 14 : 0, to = Math.max(end + (short ? 18 : 0), from + sum + 5 * col.length);
    var gap = col.length > 1 ? (to - from - sum) / (col.length - 1) : 0; y = col.length > 1 ? from : to - sum;
    col.forEach(function (c, i) { put(c[0], x, y, c[1][0], c[1][1], 5); y += hs[i] + gap; });
    return fit(o);
  }
  // Agrandit et centre l'ensemble pour qu'il remplisse le cadre.
  function fit(o) {
    var k = Object.keys(o); if (!k.length) return o;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, m = 4;
    k.forEach(function (s) { var b = o[s]; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0] + b[2]); y1 = Math.max(y1, b[1] + b[3]); });
    var z = Math.min((W - 2 * m) / (x1 - x0), (H - 2 * m) / (y1 - y0), 1.7), dx = (W - (x1 - x0) * z) / 2, dy = (H - (y1 - y0) * z) / 2;
    k.forEach(function (s) { var b = o[s]; o[s] = [(b[0] - x0) * z + dx, (b[1] - y0) * z + dy, b[2] * z, b[3] * z, b[4]]; });
    return o;
  }

  function load(b) {
    var els = [].slice.call(b.querySelectorAll('[data-piece]')), p = {};
    return Promise.all(els.map(function (e) {
      if (!e.dataset.src) return null;
      return root.DressPhotos.url(e.dataset.src, e.dataset.whole).then(function (u) {
        return new Promise(function (ok) {
          var i = new Image(); i.alt = ''; i.onerror = function () { ok(); };
          i.onload = function () { p[e.dataset.piece] = { a: i.naturalWidth / i.naturalHeight, sub: e.dataset.sub, i: i, e: e }; ok(); };
          i.src = u;
        });
      }, function () {});
    })).then(function () {
      var o = place(p);
      Object.keys(o).forEach(function (s) {
        var r = o[s], e = p[s].e;
        e.style.cssText = 'position:absolute;left:' + r[0] + '%;top:' + r[1] / H * 100 + '%;width:' + r[2] + '%;height:' + r[3] / H * 100 + '%;z-index:' + r[4];
        p[s].i.style.cssText = 'display:block;width:100%;height:100%'; e.innerHTML = ''; e.appendChild(p[s].i);
      });
    });
  }
  function loadAll(el) {
    var l = [].slice.call(el.querySelectorAll('.board')), n = 0;
    function next() { var b = l[n++]; if (b) load(b).then(next, next); }
    next(); next(); next();
  }
  root.DressBoard = { html: html, load: loadAll, place: place };
})(window);
