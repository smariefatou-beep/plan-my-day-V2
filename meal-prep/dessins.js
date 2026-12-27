// Meal prep — les dessins : contour marine de l'appli, couleurs douces des aliments.
// Un ingrédient = 48 × 48 (même code que dans recettes.js). Un plat = 120 × 84 (même id que la recette).
(function (root) {
'use strict';
const p = (d, f, x = '') => `<path d="${d}" fill="${f || 'none'}" ${x}/>`;
const c = (x, y, r, f, z = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || 'none'}" ${z}/>`;
const e = (x, y, a, b, f, t = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f || 'none'}" transform="rotate(${t} ${x} ${y})"/>`;
const r = (x, y, w, h, q, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f || 'none'}"/>`;
const V = '#8CC084', VF = '#5E9E6B', O = '#F4A259', R = '#E4675B', J = '#F8D568', CR = '#FFF6E3', B = '#D9A877', BR = '#9A6B4B', RO = '#F5B5A8', BL = '#BFD7F0', G = '#E5E7EB', N = '#5B4A4A', W = '#FFFFFF';

// Emballages
const bouteille = (f, et, bouchon) => r(20, 4, 8, 6, 2, bouchon) + p('M20 10h8v6c0 3 5 4 5 10v14a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V26c0-6 5-7 5-10z', f) + r(15, 27, 18, 10, 0, et);
const conserve = (f, dessin) => p('M10 12v25c0 3 6 6 14 6s14-3 14-6V12', f) + e(24, 12, 14, 5, G) + dessin;
const bocal = (f, couv) => r(13, 5, 22, 7, 2, couv) + p('M14 12h20c4 3 5 6 5 10v16a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V22c0-4 1-7 5-10z', W) + p('M9 24h30v14a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z', f);
const brique = (f, dessin) => p('M13 15l5-9h12l5 9v26a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2z', W) + p('M13 15h22v13H13z', f) + dessin;
const epice = (f, points) => r(16, 5, 16, 9, 2, G) + p('M14 14h20v25a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z', W) + p('M14 24h20v15a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z', f) + points;
const poivron = f => p('M24 15c-6-5-15-1-15 9 0 9 5 19 10 19 2 0 3-1 5-1s3 1 5 1c5 0 10-10 10-19 0-10-9-14-15-9z', f) + p('M24 15c0-4 1-7 5-9', '') + p('M19 20c-2 5-1 11 1 15M29 20c2 5 1 11-1 15');
const champi = f => p('M18 25h12l1 12c0 4-3 6-7 6s-7-2-7-6z', CR) + p('M5 25C5 13 13 6 24 6s19 7 19 19c0 2-38 2-38 0z', f);

const ING = {
  carotte: p('M31 17c4 4 3 8-1 11L10 43c-3 2-7-2-5-5l15-20c3-4 7-5 11-1z', O) + p('M31 17c-1-5 0-9 4-12M31 17c4-5 8-6 12-5M31 17c5 0 9 2 11 6', '', `stroke="${VF}" stroke-width="3"`) + p('M21 24l4 4M15 31l4 4'),
  champignon: champi('#E9CFB4'),
  'champignon-noir': p('M8 30C2 20 12 7 24 9c12-4 21 8 16 19-3 9-12 6-15 12-4 4-14-1-17-10z', '#6E5A5A') + p('M14 28c0-8 8-12 13-7M23 34c1-6 6-9 11-8'),
  oignon: p('M24 13C12 15 6 22 6 30c0 8 8 12 18 12s18-4 18-12c0-8-6-15-18-17z', '#E9B872') + p('M24 13c0-3-1-6-3-9M24 13c0-3 2-6 4-8M24 13C16 20 15 34 21 42M24 13c8 7 9 21 3 29'),
  ail: p('M24 12c-3 7-16 9-16 20 0 7 7 10 16 10s16-3 16-10c0-11-13-13-16-20z', W) + p('M24 12V4M24 16c-6 7-8 18-4 26M24 16c6 7 8 18 4 26'),
  courgette: p('M8 33C3 38 9 45 15 41L40 18c5-5-1-13-7-9z', VF) + p('M36 8l5-4M14 34l3-3M22 27l4-4M30 20l3-3'),
  mungo: p('M10 41C8 28 14 18 21 13M22 43c0-11 2-20 11-27M34 42c-2-7 0-13 5-18', '', 'stroke-width="5"') + p('M10 41C8 28 14 18 21 13M22 43c0-11 2-20 11-27M34 42c-2-7 0-13 5-18', '', `stroke="${CR}" stroke-width="2.4"`) + e(23, 11, 5, 3.4, J, -35) + e(35, 13, 5, 3.4, J, -35) + e(41, 21, 4.4, 3, J, -35),
  'tomate-cerise': p('M14 24C16 12 24 8 34 5M33 27c-2-9-2-15 1-22', '', `stroke="${VF}" stroke-width="3"`) + c(14, 32, 10, R) + c(34, 34, 9, R) + p('M10 23l4 3 4-3M30 26l4 2 4-2'),
  tomate: p('M24 14c-10-4-19 3-19 14 0 9 8 15 19 15s19-6 19-15c0-11-9-18-19-14z', R) + p('M24 14l-8-3M24 14l8-3M24 14l-5 6M24 14l5 6M24 14V6', '', `stroke="${VF}" stroke-width="3"`),
  concombre: p('M6 32C2 24 8 21 12 23c8 4 18 2 24-6 4-5 11 0 7 7C35 38 14 43 6 32z', V) + p('M14 30l1 0M22 30l1 0M30 25l1 0M36 20l1 0') + c(35, 36, 8, '#DDEFC8') + p('M33 34l0 .1M37 35l0 .1M35 39l0 .1'),
  citron: p('M7 27c1-10 10-17 20-15 4 0 6-3 9-4 1 3 1 6 3 8 4 10-1 21-11 23-4 1-6 4-9 4-1-3-3-4-5-5-5-2-7-6-7-11z', J) + p('M15 25c1-4 4-6 8-7'),
  laitue: p('M24 44C12 42 5 33 9 26c-4-6 0-12 5-12 1-7 7-9 10-7 3-2 9 0 10 7 5 0 9 6 5 12 4 7-3 16-15 18z', V) + p('M24 44V17M24 34l-8-7M24 34l8-7M24 25l-5-5M24 25l5-5'),
  'poivron-vert': poivron(V), 'poivron-rouge': poivron(R),
  epinard: p('M20 43C6 34 6 16 15 5c9 8 12 25 5 38z', VF) + p('M20 43c-1-12-3-21-5-29') + p('M24 43c-2-14 5-25 18-28 1 14-5 25-18 28z', V) + p('M24 43c3-8 7-14 12-19'),
  pdt: p('M8 31C4 20 12 9 24 9c11 0 18 8 16 19-2 10-10 13-18 12-6 0-12-3-14-9z', '#E8C78A') + p('M17 20l2 1M29 17l1 2M24 30l2-1M33 28l1 1M15 30l1 0'),
  poulet: p('M27 7c11-3 18 7 13 17-4 7-11 9-17 8l-6 6c1 4-2 7-5 5-1-1-1-2-1-3-1 0-2 0-3-1-2-3 1-6 5-5l5-6C16 20 17 10 27 7z', B) + p('M27 13c4-2 8 0 9 4'),
  'viande-hachee': p('M4 32h40l-4 9a2 2 0 0 1-2 1H10a2 2 0 0 1-2-1z', G) + p('M8 32c-3-6 2-10 5-9 0-6 7-8 10-5 4-5 12-2 11 4 6 0 8 6 6 10z', R) + p('M14 29c1-3 4-3 5 0M23 25c1-3 4-3 5 0M29 30c1-3 4-3 5 0'),
  grisons: p('M5 26C3 16 14 9 23 13c7 3 6 13 0 18-7 5-16 3-18-5z', '#A94A4F') + p('M20 34c-3-9 5-19 14-18 8 1 11 11 6 18-5 8-17 9-20 0z', '#B9565A') + p('M27 32c2-5 5-8 9-9M11 25c2-4 5-6 9-6', '', `stroke="${RO}"`),
  knacki: p('M7 21C13 34 28 36 38 27c5-4 9 2 5 6C31 45 8 41 2 24c-1-5 3-7 5-3z', '#E08A5B') + p('M8 10c5 11 18 14 28 7 5-3 9 3 4 7C28 32 9 27 3 13c-1-5 3-7 5-3z', '#E99A6A') + p('M16 19l2-3M25 21l0-3M32 18l-2-3'),
  crevette: p('M39 13C24 5 7 13 7 28c0 9 7 15 15 14l1-7c-5 0-8-3-8-7 0-7 8-10 17-6 6 2 10-6 7-9z', '#F49C86') + p('M22 42l-6 3M22 42l4 3M13 14l5 8M8 24l8 2M25 9l1 10M39 13c2-4 1-7-2-9M39 13c4-1 6-4 6-7') + c(34, 15, .8, 'var(--navy)'),
  truite: p('M4 25c7-12 21-14 31-3l9-8c-2 8-2 14 0 21l-9-7C25 39 11 37 4 25z', '#F2A08E') + p('M16 17c3 5 3 11 0 16M24 23h4M25 28h3') + c(10.5, 23, 1, 'var(--navy)'),
  creme: p('M9 16h30l-4 24a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3z', BL) + p('M8 16c0-4 6-4 7-7 3-5 8-1 10-5 4 1 2 5 6 5 4 0 3 4 7 4 3 1 2 3 2 3z', CR) + p('M13 27h22'),
  lait: brique(BL, p('M24 32c-3 3-4 4-4 6a4 4 0 0 0 8 0c0-2-1-3-4-6z', W)),
  fromage: p('M4 28L30 9c8 2 13 8 14 19v13H4z', J) + p('M4 28h40') + c(15, 35, 3, '#EDBE45') + c(30, 34, 3.6, '#EDBE45') + e(29, 20, 3.4, 2.4, '#EDBE45'),
  oeuf: p('M24 5c8 0 15 13 15 23s-7 15-15 15S9 38 9 28 16 5 24 5z', '#F3D9BF') + p('M17 20c1-4 3-6 5-7'),
  beurre: p('M5 24l9-9h29v13l-9 9H5z', J) + p('M5 24h29v13M34 24l9-9M16 24v13') + p('M3 41h36'),
  kimchi: bocal(R, R) + p('M15 30c4-4 6 3 10-1s6 2 8 0M15 37c4-3 6 2 10-1s6 2 8 0'),
  riz: p('M6 25h36c0 10-6 17-13 17H19C12 42 6 35 6 25z', BL) + p('M8 25C9 14 16 8 24 8s15 6 16 17z', W) + p('M17 18l2 1M25 14l2 0M30 20l-2 1M22 21l1-2'),
  thon: p('M5 17v14c0 5 9 8 19 8s19-3 19-8V17', BL) + e(24, 17, 19, 7, G) + p('M15 29c4-4 9-4 13 0l4-3v6l-4-3c-4 4-9 4-13 0z', W),
  coulis: bouteille(R, W, VF) + c(24, 32, 3, R),
  lentilles: p('M8 27h32c0 9-6 16-12 16h-8C14 43 8 36 8 27z', G) + p('M10 27c1-8 7-13 14-13s13 5 14 13z', '#A9A15E') + p('M17 22l2 0M23 18l2 0M29 22l2 0M23 24l2 0') + c(11, 9, 3, '#A9A15E') + c(36, 8, 3, '#A9A15E'),
  coco: conserve(W, p('M14 30a10 10 0 0 0 20 0z', BR) + e(24, 30, 10, 3, CR)),
  mais: p('M24 4c8 4 10 22 6 34H18C14 26 16 8 24 4z', J) + p('M24 5v33M17 14h14M16 22h16M17 30h14') + p('M24 44C12 42 9 31 11 21c7 4 12 12 13 23zM24 44c12-2 15-13 13-23-7 4-12 12-13 23z', V),
  tortilla: e(24, 33, 20, 8, '#EBCB94') + e(24, 27, 20, 8, '#F1D7A6') + e(24, 21, 20, 8, '#F6E2BA') + p('M16 20l3 1M28 18l3 1M24 24l3 0'),
  'sauce-huitre': bouteille('#7A5244', J, R) + p('M20 34c0-5 8-5 8 0z', W),
  maizena: r(11, 6, 26, 37, 3, J) + r(11, 14, 26, 12, 0, W) + p('M20 38c0-6 2-9 4-10 2 1 4 4 4 10z', '#EDBE45'),
  soja: bouteille(N, R, R), huile: bouteille('#FBE6A2', W, J) + p('M24 29c-2 2-3 3-3 4a3 3 0 0 0 6 0c0-1-1-2-3-4z', J),
  'huile-olive': bouteille('#B9BE6A', W, VF) + e(24, 32, 4, 3, VF, -30),
  chili: epice(R, p('M19 32c4 5 9 3 10-3', '')), origan: epice(V, p('M20 30l2 2M27 30l-2 2M21 38l2-2M28 37l-2-1')),
  sel: p('M6 18h15l2 22a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z', W) + p('M7 18c0-8 13-8 13 0z', G) + p('M27 18h15l2 22a3 3 0 0 1-3 3H28a3 3 0 0 1-3-3z', '#8A8F9C') + p('M28 18c0-8 13-8 13 0z', G) + p('M12 15l.1 0M15 15l.1 0M33 15l.1 0M36 15l.1 0'),
  eau: p('M10 7h28l-4 34a3 3 0 0 1-3 2H17a3 3 0 0 1-3-2z', W) + p('M12 19c5-3 7 3 12 0s7 3 12 0l-2 22a3 3 0 0 1-3 2H17a3 3 0 0 1-3-2z', BL),
  autre: p('M7 18h34l-4 22a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3z', G) + p('M14 18c0-16 20-16 20 0M18 25v11M24 25v11M30 25v11')
};

// Morceaux qui composent les plats
const rond = (x, y) => c(x, y, 4.6, O) + c(x, y, 1.6, '#F9C48E', 'stroke="none"');
const lame = (x, y, t = 0, f = '#EFDCC6') => `<g transform="translate(${x} ${y}) rotate(${t}) scale(.27) translate(-24 -24)" stroke-width="6">${champi(f)}</g>`;
const pou = (x, y, t = 0, f = B) => `<g transform="rotate(${t} ${x} ${y})">${p(`M${x - 8} ${y}c0-6 6-7 10-6 5 0 8 4 6 8-2 5-7 4-10 4-4 0-6-2-6-6z`, f)}${p(`M${x - 2} ${y - 2}l2 4M${x + 3} ${y - 2}l2 4`)}</g>`;
const lan = (x, y, t, f) => `<g transform="rotate(${t} ${x} ${y})">${p(`M${x - 8} ${y - 2}q8-5 16 0v4q-8-4-16 0z`, f)}</g>`;
const cer = (x, y) => c(x, y, 5, R) + p(`M${x - 2} ${y - 1.5}q1-1.5 2.4-1.5`, '', 'stroke="#fff" stroke-width="1.5"');
const conc = (x, y) => c(x, y, 5.4, '#DDEFC8', `stroke="${VF}" stroke-width="2.4"`) + p(`M${x - 1.5} ${y}l0 .1M${x + 1.5} ${y + .8}l0 .1M${x} ${y - 1.8}l0 .1`);
const feu = (x, y, t, f = V) => `<g transform="rotate(${t} ${x} ${y})">${p(`M${x} ${y + 9}c-8-4-8-13 0-19 8 6 8 15 0 19z`, f)}${p(`M${x} ${y + 9}v-11`)}</g>`;
const mini = (k, x, y, s = .5, t = 0) => `<g transform="translate(${x} ${y}) rotate(${t}) scale(${s}) translate(-24 -24)" stroke-width="${(1.8 / s).toFixed(1)}">${ING[k]}</g>`;
const vapeur = p('M50 14c-3-4 3-6 0-10M60 12c-3-4 3-6 0-10M70 14c-3-4 3-6 0-10', '', 'stroke="var(--gray-light)"');
const bol = (f, dedans, dessus = '') => dedans + p('M18 42h84c0 20-13 34-28 34H46C31 76 18 62 18 42z', f) + p('M44 80h32') + dessus;
const assiette = dedans => e(60, 48, 50, 30, W) + e(60, 47, 38, 21, '#F3F4F6') + dedans;
const poele = (f, dedans) => p('M94 44h20a4 4 0 0 1 0 8H94z', N) + e(56, 48, 46, 30, '#7C8494') + e(56, 46, 39, 24, f) + dedans;

const PLATS = {
  'poulet-creme': poele('#FFF1D2', pou(42, 38, -10) + pou(66, 36, 12) + pou(56, 54, -6) + rond(30, 50) + rond(74, 54) + rond(54, 28) + lame(82, 42, 15) + lame(38, 60, -20)),
  crepes: assiette(p('M24 56L58 26c14 2 26 12 30 26-20 12-44 14-64 4z', '#F1D7A6') + p('M40 53l20-20M56 57l14-23M73 55l5-14') + mini('fromage', 34, 38, .42) + mini('knacki', 82, 60, .46, -10) + lame(56, 62, 10) + p('M44 44l.1 0M64 48l.1 0M60 40l.1 0')),
  'riz-kimchi': bol(R, p('M24 42c3-18 18-26 36-26s33 8 36 26z', W) + p('M34 34l2 1M42 25l2 0M84 32l-2 1M78 24l-2 0M32 39l2 0') + p('M42 30c4-9 14-6 18-9 7-4 17 0 17 7 1 7-8 8-14 9-8 1-23 2-21-7z', W) + c(60, 28, 6, J) + lan(88, 39, 10, R) + lan(34, 39, -12, R) + rond(82, 37) + lame(44, 39, -8), p('M84 40L112 6M91 41l25-31', '', `stroke="${BR}" stroke-width="3"`)),
  bolognaise: vapeur + p('M24 32h72v32a10 10 0 0 1-10 10H34a10 10 0 0 1-10-10z', BL) + p('M24 42h-9a3 3 0 0 0 0 9h9M96 42h9a3 3 0 0 1 0 9h-9') + e(60, 32, 36, 11, R) + e(48, 31, 4, 2.6, BR) + e(62, 36, 4, 2.6, BR) + e(74, 30, 4, 2.6, BR) + e(60, 27, 4, 2.6, BR) + e(40, 35, 3, 2, O) + e(82, 35, 3, 2, O),
  salade: bol(BL, feu(28, 36, -35) + feu(42, 27, -15, VF) + feu(60, 24, 5) + feu(78, 27, 18, VF) + feu(92, 36, 38) + cer(48, 36) + conc(62, 37) + rond(75, 38) + lame(36, 40, -15) + cer(86, 40)),
  lentilles: bol(G, p('M24 42c4-15 19-22 36-22s32 7 36 22z', '#A9A15E') + p('M38 34l2 0M46 28l2 0M56 25l2 0M70 28l2 0M62 33l2 0M52 36l2 0M80 34l2 0M34 39l2 0M72 38l2 0') + cer(46, 33) + cer(76, 31) + cer(61, 38) + mini('citron', 94, 28, .5, 10)),
  'champignons-noirs': assiette(pou(42, 40, -8) + pou(70, 38, 10) + pou(56, 54, 4) + mini('champignon-noir', 56, 36, .4) + mini('champignon-noir', 36, 54, .4, 40) + mini('champignon-noir', 82, 52, .4, -30) + lan(30, 44, 30, V) + lan(70, 58, -15, V) + lan(88, 40, 50, V)),
  crevettes: assiette(e(60, 46, 30, 16, '#FFF1D2') + p('M38 46c6-10 14 6 22-2s14 6 22 0M42 54c8-6 12 4 20-2s10 2 16-1M44 38c8-5 12 4 18-1s8 1 14 0', '', 'stroke="#E5C98F"') + mini('crevette', 46, 40, .46) + mini('crevette', 72, 38, .46, 30) + mini('crevette', 60, 56, .46, -20) + mini('citron', 94, 60, .46)),
  'red-curry': vapeur + bol(W, e(60, 42, 42, 13, '#EE8A5A') + pou(44, 40, -6, '#EFC79A') + pou(72, 42, 8, '#EFC79A') + lan(60, 36, 20, R) + lan(86, 41, -30, R) + feu(32, 38, -60, VF) + feu(58, 45, 70, VF)),
  teriyaki: assiette(p('M34 42c8-10 30-12 38-4 5 6-4 14-14 15-12 1-30-3-24-11z', '#A65F3A') + p('M44 38l4 13M53 36l4 15M62 36l4 12') + p('M40 41c4-4 9-5 13-5', '', 'stroke="#E3A57C"') + lan(82, 40, 40, V) + lan(88, 50, 10, V) + lan(74, 58, -10, V) + mini('champignon-noir', 32, 57, .36) + mini('champignon-noir', 52, 60, .34, 60) + lan(84, 58, -40, '#F3E3C8')),
  pdt: bol(V, p('M24 42c2-8 8-12 14-11 2-9 14-11 20-5 6-6 18-4 20 4 8-2 16 4 18 12z', '#F3DC9B') + p('M38 31c-1 4 1 7 4 8M58 26c-2 4 0 9 4 11M78 30c-3 2-4 6-2 9') + mini('truite', 50, 24, .6, -12) + lan(82, 32, 15, '#F2A08E') + lan(34, 37, -20, '#F2A08E')),
  fajitas: assiette(p('M22 58C20 42 32 26 46 24l20 8c-8 8-14 18-16 30-10 4-24 2-28-4z', '#F6E2BA') + p('M54 62C54 46 64 30 78 27l18 10c-6 8-9 16-10 26-10 5-26 5-32-1z', '#F1D7A6') + lan(48, 27, 35, R) + lan(56, 27, 20, J) + pou(60, 33, 20) + lan(80, 30, 40, R) + lan(88, 32, 25, V) + pou(92, 38, 25) + p('M34 48l.1 0M40 40l.1 0M68 52l.1 0M74 42l.1 0')),
  autre: assiette(p('M46 34v24M42 34v7a4 4 0 0 0 8 0v-7M72 58V34c6 2 8 10 5 16h-5'))
};
const svg = (vb, s) => `<svg class="dessin" viewBox="${vb}" aria-hidden="true">${s}</svg>`;
root.MealDessins = { ingredient: k => svg('0 0 48 48', ING[k] || ING.autre), plat: k => svg('0 0 120 84', PLATS[k] || PLATS.autre), aIngredient: k => k in ING, aPlat: k => k in PLATS };
})(typeof window !== 'undefined' ? window : globalThis);
