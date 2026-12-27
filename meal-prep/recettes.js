// Meal prep — les ingrédients et les recettes. C'est LE fichier à modifier pour ajouter une recette.
//
// INGREDIENTS : code: [nom, rayon]   (le dessin porte le même code dans dessins.js)
// RECETTES    : id unique (ne pas le changer), t = nom, x = [[code, quantité, précision], …]
//   La quantité est laissée vide quand elle n'est pas connue : on n'invente rien.
//   Les ingrédients du rayon « Maison » (l'eau) n'apparaissent pas dans les courses.
(function (root) {
'use strict';
const RAYONS = ['Fruits et légumes', 'Viandes et poissons', 'Frais', 'Épicerie', 'Placard, à vérifier', 'Autres'];
const FL = RAYONS[0], VP = RAYONS[1], FR = RAYONS[2], EP = RAYONS[3], PL = RAYONS[4];
const INGREDIENTS = {
  carotte: ['Carottes', FL], champignon: ['Champignons', FL], oignon: ['Oignons', FL], ail: ['Ail', FL], courgette: ['Courgettes', FL],
  mungo: ['Pousses de haricot mungo', FL], 'tomate-cerise': ['Tomates cerises', FL], tomate: ['Tomates', FL], concombre: ['Concombres', FL],
  citron: ['Citron', FL], laitue: ['Feuilles de laitue', FL], 'poivron-vert': ['Poivron vert', FL], 'poivron-rouge': ['Poivrons rouges', FL],
  epinard: ['Épinards', FL], pdt: ['Pommes de terre', FL],
  poulet: ['Poulet', VP], 'viande-hachee': ['Viande hachée', VP], grisons: ['Viande des Grisons', VP], knacki: ['Knacki', VP],
  crevette: ['Crevettes', VP], truite: ['Truite', VP],
  creme: ['Crème', FR], lait: ['Lait', FR], fromage: ['Fromage', FR], oeuf: ['Œufs', FR], beurre: ['Beurre', FR], kimchi: ['Kimchi', FR],
  riz: ['Riz', EP], thon: ['Thon', EP], coulis: ['Coulis de tomate', EP], lentilles: ['Lentilles', EP], 'champignon-noir': ['Champignons noirs', EP],
  coco: ['Lait de coco', EP], mais: ['Maïs', EP], tortilla: ['Tortillas', EP], 'sauce-huitre': ['Sauce d\'huîtres aux champignons', EP],
  maizena: ['Maïzena', PL], soja: ['Sauce soja', PL], huile: ['Huile', PL], 'huile-olive': ['Huile d\'olive', PL], chili: ['Assaisonnement au chili', PL],
  origan: ['Origan séché', PL], sel: ['Sel et poivre', PL],
  eau: ['Eau', 'Maison']
};
const NOIRS = [['poulet', '4 escalopes'], ['maizena', '2 c. à c.'], ['soja', '4 c. à s.'], ['eau', '1/2 verre + 1 verre'], ['champignon-noir', '50 g'],
  ['poivron-vert', '1'], ['ail', '1 gousse'], ['oignon', '1'], ['huile', '1 c. à s.'], ['sauce-huitre', '1 c. à s.', 'épicerie asiatique']];
const RECETTES = [
  { id: 'poulet-creme', t: 'Poulet à la crème', x: [['poulet', '', 'blancs'], ['carotte'], ['champignon'], ['oignon'], ['creme']] },
  { id: 'crepes', t: 'Crêpes salées', x: [['grisons'], ['knacki'], ['fromage'], ['creme'], ['lait'], ['champignon']] },
  { id: 'riz-kimchi', t: 'Riz sauté au kimchi', x: [['riz'], ['kimchi'], ['champignon'], ['thon'], ['oeuf'], ['mungo'], ['carotte'], ['courgette']] },
  { id: 'bolognaise', t: 'Bolognaise', x: [['oignon'], ['carotte'], ['champignon'], ['viande-hachee'], ['coulis']] },
  { id: 'salade', t: 'Salade', x: [['tomate-cerise'], ['concombre'], ['carotte'], ['champignon'], ['citron'], ['laitue']] },
  { id: 'lentilles', t: 'Salade de lentilles', x: [['lentilles'], ['tomate'], ['citron']] },
  { id: 'champignons-noirs', t: 'Poulet aux champignons noirs', x: NOIRS },
  { id: 'crevettes', t: 'Sauce pâtes crevettes', x: [['crevette'], ['creme'], ['citron']] },
  { id: 'red-curry', t: 'Thai red curry', x: [['poulet'], ['poivron-rouge'], ['ail'], ['coulis'], ['coco'], ['epinard', '', 'ou petites pousses de choux']] },
  { id: 'teriyaki', t: 'Poulet teriyaki et légumes sautés', x: NOIRS },
  { id: 'pdt', t: 'Salade de pommes de terre', x: [['pdt', '', 'au micro-ondes'], ['truite']] },
  { id: 'fajitas', t: 'Fajitas', x: [['poivron-rouge', '2', 'rouges ou jaunes de préférence, en lanières'], ['mais'], ['huile-olive', '60 ml'], ['oignon', '2 à 3', 'émincés'], ['beurre', '15 ml'],
    ['poulet', '2 demi-poitrines', 'désossées et sans la peau, émincées'], ['chili', '15 ml'], ['origan', '5 ml'], ['tortilla', '8', 'moyennes'], ['sel']] }
];
root.MealData = { RAYONS, INGREDIENTS, RECETTES };
})(typeof window !== 'undefined' ? window : globalThis);
