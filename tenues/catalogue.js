// Tenues — le vocabulaire du dressing (types, couleurs, chaleur, occasions).
// Les identifiants sont enregistrés dans les fiches : on peut changer un libellé, jamais un id.
(function (root) {
  'use strict';
  // warm : chaleur proposée par défaut (1 léger, 2 moyen, 3 chaud) ; rain : supporte la pluie.
  var CATS = [
    { id: 'haut', label: 'Tops', one: 'Top', warm: 1, subs: [
      ['tshirt', 'T-shirt', 1], ['debardeur', 'Tank top', 1], ['chemise', 'Shirt', 2], ['blouse', 'Blouse', 1], ['top_ml', 'Long-sleeve top', 2], ['body', 'Bodysuit', 1]] },
    { id: 'pull', label: 'Knits', one: 'Knit', warm: 3, subs: [
      ['pull', 'Jumper', 3], ['gilet', 'Cardigan', 2], ['sweat', 'Sweatshirt', 2], ['col_roule', 'Turtleneck', 3]] },
    { id: 'bas', label: 'Bottoms', one: 'Bottom', warm: 2, subs: [
      ['jean', 'Jeans', 2], ['pantalon', 'Trousers', 2], ['jupe', 'Skirt', 1], ['short', 'Shorts', 1], ['legging', 'Leggings', 2], ['jogging', 'Joggers', 2]] },
    { id: 'robe', label: 'Dresses', one: 'Dress or jumpsuit', warm: 1, subs: [
      ['robe_courte', 'Short dress', 1], ['robe_longue', 'Long dress', 2], ['robe_pull', 'Knit dress', 3], ['combi', 'Jumpsuit', 2]] },
    { id: 'veste', label: 'Jackets', one: 'Jacket or coat', warm: 2, wet: true, subs: [
      ['blazer', 'Blazer', 2], ['veste_jean', 'Denim jacket', 2], ['cuir', 'Leather jacket', 2], ['trench', 'Trench coat', 2, 1], ['manteau', 'Coat', 3], ['doudoune', 'Puffer jacket', 3], ['impermeable', 'Raincoat', 2, 1]] },
    { id: 'chaussures', label: 'Shoes', one: 'Shoes', warm: 2, wet: true, subs: [
      ['baskets', 'Trainers', 2], ['bottines', 'Ankle boots', 3, 1], ['bottes', 'Boots', 3, 1], ['mocassins', 'Loafers', 2], ['ballerines', 'Ballet flats', 1], ['talons', 'Heels', 1], ['sandales', 'Sandals', 1]] },
    { id: 'sac', label: 'Bags', one: 'Bag', noWarm: true, subs: [
      ['a_main', 'Handbag', 0], ['bandouliere', 'Crossbody bag', 0], ['tote', 'Tote bag', 0], ['a_dos', 'Backpack', 0], ['pochette', 'Clutch', 0]] },
    { id: 'accessoire', label: 'Accessories', one: 'Accessory', noWarm: true, subs: [
      ['echarpe', 'Scarf', 0], ['bonnet', 'Beanie', 0], ['casquette', 'Cap', 0], ['ceinture', 'Belt', 0], ['bijou', 'Jewellery', 0], ['foulard', 'Silk scarf', 0], ['collants', 'Tights', 0], ['lunettes', 'Glasses', 0], ['montre', 'Watch', 0]] }
  ];
  var COLORS = [
    ['noir', 'Black', '#1C1C1E'], ['gris', 'Grey', '#8E9096'], ['blanc', 'White', '#FAFAFA'], ['creme', 'Cream', '#EFE6D2'],
    ['beige', 'Beige', '#CDB38E'], ['camel', 'Camel', '#B07D45'], ['marron', 'Brown', '#5E3F2C'], ['bordeaux', 'Burgundy', '#6B1F30'],
    ['rouge', 'Red', '#C62F35'], ['orange', 'Orange', '#E1772F'], ['jaune', 'Yellow', '#EAC54B'], ['kaki', 'Khaki', '#6D6E48'],
    ['vert', 'Green', '#3F8A5B'], ['bleu_clair', 'Light blue', '#9DBFDD'], ['bleu', 'Blue', '#3A66A8'], ['marine', 'Navy', '#1F2A4A'],
    ['violet', 'Purple', '#7E5AA0'], ['rose', 'Pink', '#EBA9BE'], ['fuchsia', 'Fuchsia', '#CF3C7F'], ['argent', 'Silver', '#C9CDD2'], ['dore', 'Gold', '#C9A24A']
  ].map(function (c) { return { id: c[0], label: c[1], hex: c[2] }; });
  var WARM = [[1, 'Light'], [2, 'Medium'], [3, 'Warm']];
  var STYLES = [['quotidien', 'Everyday'], ['cours', 'Class'], ['pro', 'Work'], ['chic', 'Smart'], ['soiree', 'Night out'], ['sport', 'Sport'], ['maison', 'Home']];

  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function cat(id) { return find(CATS, id); }
  function sub(catId, id) {
    var c = cat(catId), s = c && c.subs.filter(function (x) { return x[0] === id; })[0];
    return s ? { id: s[0], label: s[1], warm: s[2], rain: !!s[3] } : null;
  }
  // Ce qu'il faut au minimum pour qu'une pièce puisse entrer dans une tenue.
  function isComplete(it) {
    var c = cat(it.cat);
    return !!(c && it.colors && it.colors.length && (c.noWarm || it.warm));
  }
  function title(it) {
    if (it.name) return it.name;
    var c = cat(it.cat); if (!c) return 'No details yet';
    var s = sub(it.cat, it.sub), col = find(COLORS, (it.colors || [])[0]);
    return (s ? s.label : c.one) + (col ? ' · ' + col.label.toLowerCase() : '');
  }

  function lab(r, g, b) {
    var v = [r, g, b].map(function (x) { x /= 255; return x > 0.04045 ? Math.pow((x + 0.055) / 1.055, 2.4) : x / 12.92; });
    var xyz = [(v[0] * 0.4124 + v[1] * 0.3576 + v[2] * 0.1805) / 0.95047, v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722, (v[0] * 0.0193 + v[1] * 0.1192 + v[2] * 0.9505) / 1.08883]
      .map(function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; });
    return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  var LABS = COLORS.filter(function (c) { return c.id !== 'argent' && c.id !== 'dore'; }).map(function (c) {
    return { id: c.id, lab: lab(parseInt(c.hex.slice(1, 3), 16), parseInt(c.hex.slice(3, 5), 16), parseInt(c.hex.slice(5, 7), 16)) };
  });
  // Couleur dominante d'une vignette RGBA carrée : le bord de la photo donne le fond,
  // et chaque pixel central qui s'en distingue vote pour la couleur la plus proche.
  function guessColor(px, n) {
    var border = [0, 0, 0], nb = 0, x, y, i, inner = [];
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      i = (y * n + x) * 4;
      if (x < 2 || y < 2 || x >= n - 2 || y >= n - 2) { border[0] += px[i]; border[1] += px[i + 1]; border[2] += px[i + 2]; nb++; }
      else if (x > n * 0.2 && x < n * 0.8 && y > n * 0.2 && y < n * 0.8) inner.push(lab(px[i], px[i + 1], px[i + 2]));
    }
    var bg = lab(border[0] / nb, border[1] / nb, border[2] / nb);
    var fg = inner.filter(function (l) { return dist(l, bg) > 12; });
    if (fg.length < inner.length * 0.15) fg = inner;
    var votes = {}, best = null;
    fg.forEach(function (l) {
      var m = null, d = Infinity;
      LABS.forEach(function (c) { var e = dist(l, c.lab); if (e < d) { d = e; m = c.id; } });
      votes[m] = (votes[m] || 0) + 1;
      if (!best || votes[m] > votes[best]) best = m;
    });
    return best;
  }

  // Couleurs d'un vêtement détouré : la dominante, plus une seconde si elle couvre au moins 30 %.
  function colorsOf(px, mask) {
    var votes = {}, all = 0, st = Math.max(1, Math.floor(Math.sqrt(mask.length / 6000)));
    for (var i = 0; i < mask.length; i += st * st) {
      if (mask[i] < 230) continue;
      var l = lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]), m = null, d = Infinity;
      LABS.forEach(function (c) { var e = dist(l, c.lab); if (e < d) { d = e; m = c.id; } });
      votes[m] = (votes[m] || 0) + 1; all++;
    }
    var r = Object.keys(votes).sort(function (a, b) { return votes[b] - votes[a]; });
    return r.filter(function (c, k) { return k === 0 || (k === 1 && votes[c] >= all * 0.3); });
  }

  root.DressCatalogue = { CATS: CATS, COLORS: COLORS, WARM: WARM, STYLES: STYLES, cat: cat, sub: sub, color: function (id) { return find(COLORS, id); }, isComplete: isComplete, title: title, guessColor: guessColor, colorsOf: colorsOf };
})(window);
