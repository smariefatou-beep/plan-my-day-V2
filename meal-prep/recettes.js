// Meal prep — les ingrédients et les recettes. C'est LE fichier à modifier pour ajouter une recette.
//
// INGREDIENTS : code: [nom, rayon, nom anglais reconnu à la saisie]   (le dessin porte le même code dans dessins.js)
// RECETTES    : id unique (ne pas le changer), t = nom, x = [[code, quantité, précision], …]
//   La quantité est laissée vide quand elle n'est pas connue : on n'invente rien.
//   Les ingrédients du rayon « Maison » (l'eau) n'apparaissent pas dans les courses.
(function (root) {
'use strict';
const RAYONS = ['Fruits et légumes', 'Viandes et poissons', 'Frais', 'Épicerie', 'Placard, à vérifier', 'Autres'];
const FL = RAYONS[0], VP = RAYONS[1], FR = RAYONS[2], EP = RAYONS[3], PL = RAYONS[4];
const INGREDIENTS = {
  carotte: ['Carottes', FL, 'Carrots'], champignon: ['Champignons', FL, 'Mushrooms'], oignon: ['Oignons', FL, 'Onions'], ail: ['Ail', FL, 'Garlic'], courgette: ['Courgettes', FL, 'Courgettes'],
  mungo: ['Pousses de haricot mungo', FL, 'Bean sprouts'], 'tomate-cerise': ['Tomates cerises', FL, 'Cherry tomatoes'], tomate: ['Tomates', FL, 'Tomatoes'], concombre: ['Concombres', FL, 'Cucumbers'],
  citron: ['Citron', FL, 'Lemon'], laitue: ['Feuilles de laitue', FL, 'Lettuce leaves'], 'poivron-vert': ['Poivron vert', FL, 'Green pepper'], 'poivron-rouge': ['Poivrons rouges', FL, 'Red peppers'],
  epinard: ['Épinards', FL, 'Spinach'], pdt: ['Pommes de terre', FL, 'Potatoes'],
  poulet: ['Poulet', VP, 'Chicken'], 'viande-hachee': ['Viande hachée', VP, 'Minced meat'], grisons: ['Viande des Grisons', VP, 'Cured beef (Grisons)'], knacki: ['Knacki', VP, 'Knacki sausages'],
  crevette: ['Crevettes', VP, 'Prawns'], truite: ['Truite', VP, 'Trout'],
  creme: ['Crème', FR, 'Cream'], lait: ['Lait', FR, 'Milk'], fromage: ['Fromage', FR, 'Cheese'], oeuf: ['Œufs', FR, 'Eggs'], beurre: ['Beurre', FR, 'Butter'], kimchi: ['Kimchi', FR, 'Kimchi'],
  riz: ['Riz', EP, 'Rice'], thon: ['Thon', EP, 'Tuna'], coulis: ['Coulis de tomate', EP, 'Tomato sauce (coulis)'], lentilles: ['Lentilles', EP, 'Lentils'], 'champignon-noir': ['Champignons noirs', EP, 'Black mushrooms'],
  coco: ['Lait de coco', EP, 'Coconut milk'], mais: ['Maïs', EP, 'Sweetcorn'], tortilla: ['Tortillas', EP, 'Tortillas'], 'sauce-huitre': ['Sauce d\'huîtres aux champignons', EP, 'Mushroom oyster sauce'],
  maizena: ['Maïzena', PL, 'Cornflour (Maïzena)'], soja: ['Sauce soja', PL, 'Soy sauce'], huile: ['Huile', PL, 'Oil'], 'huile-olive': ['Huile d\'olive', PL, 'Olive oil'], chili: ['Assaisonnement au chili', PL, 'Chili seasoning'],
  origan: ['Origan séché', PL, 'Dried oregano'], sel: ['Sel et poivre', PL, 'Salt and pepper'],
  eau: ['Eau', 'Maison', 'Water']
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
