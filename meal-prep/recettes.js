// Meal prep — les ingrédients et les recettes. C'est LE fichier à modifier pour ajouter une recette.
//
// INGREDIENTS : code: [nom, rayon, nom français reconnu à la saisie]   (le dessin porte le même code dans dessins.js)
// RECETTES    : id unique (ne pas le changer), t = nom, x = [[code, quantité, précision], …]
//   La quantité est laissée vide quand elle n'est pas connue : on n'invente rien.
//   Les ingrédients du rayon « Maison » (l'eau) n'apparaissent pas dans les courses.
(function (root) {
'use strict';
const RAYONS = ['Fruit and vegetables', 'Meat and fish', 'Fresh', 'Pantry', 'Cupboard, to check', 'Other'];
const FL = RAYONS[0], VP = RAYONS[1], FR = RAYONS[2], EP = RAYONS[3], PL = RAYONS[4];
const INGREDIENTS = {
  carotte: ['Carrots', FL, 'Carottes'], champignon: ['Mushrooms', FL, 'Champignons'], oignon: ['Onions', FL, 'Oignons'], ail: ['Garlic', FL, 'Ail'], courgette: ['Courgettes', FL, 'Courgettes'],
  mungo: ['Bean sprouts', FL, 'Pousses de haricot mungo'], 'tomate-cerise': ['Cherry tomatoes', FL, 'Tomates cerises'], tomate: ['Tomatoes', FL, 'Tomates'], concombre: ['Cucumbers', FL, 'Concombres'],
  citron: ['Lemon', FL, 'Citron'], laitue: ['Lettuce leaves', FL, 'Feuilles de laitue'], 'poivron-vert': ['Green pepper', FL, 'Poivron vert'], 'poivron-rouge': ['Red peppers', FL, 'Poivrons rouges'],
  epinard: ['Spinach', FL, 'Épinards'], pdt: ['Potatoes', FL, 'Pommes de terre'],
  poulet: ['Chicken', VP, 'Poulet'], 'viande-hachee': ['Minced meat', VP, 'Viande hachée'], grisons: ['Cured beef (Grisons)', VP, 'Viande des Grisons'], knacki: ['Knacki sausages', VP, 'Knacki'],
  crevette: ['Prawns', VP, 'Crevettes'], truite: ['Trout', VP, 'Truite'],
  creme: ['Cream', FR, 'Crème'], lait: ['Milk', FR, 'Lait'], fromage: ['Cheese', FR, 'Fromage'], oeuf: ['Eggs', FR, 'Œufs'], beurre: ['Butter', FR, 'Beurre'], kimchi: ['Kimchi', FR, 'Kimchi'],
  riz: ['Rice', EP, 'Riz'], thon: ['Tuna', EP, 'Thon'], coulis: ['Tomato sauce (coulis)', EP, 'Coulis de tomate'], lentilles: ['Lentils', EP, 'Lentilles'], 'champignon-noir': ['Black mushrooms', EP, 'Champignons noirs'],
  coco: ['Coconut milk', EP, 'Lait de coco'], mais: ['Sweetcorn', EP, 'Maïs'], tortilla: ['Tortillas', EP, 'Tortillas'], 'sauce-huitre': ['Mushroom oyster sauce', EP, 'Sauce d\'huîtres aux champignons'],
  maizena: ['Cornflour (Maïzena)', PL, 'Maïzena'], soja: ['Soy sauce', PL, 'Sauce soja'], huile: ['Oil', PL, 'Huile'], 'huile-olive': ['Olive oil', PL, 'Huile d\'olive'], chili: ['Chili seasoning', PL, 'Assaisonnement au chili'],
  origan: ['Dried oregano', PL, 'Origan séché'], sel: ['Salt and pepper', PL, 'Sel et poivre'],
  eau: ['Water', 'Maison', 'Eau']
};
const NOIRS = [['poulet', '4 breasts'], ['maizena', '2 tsp'], ['soja', '4 tbsp'], ['eau', '1/2 glass + 1 glass'], ['champignon-noir', '50 g'],
  ['poivron-vert', '1'], ['ail', '1 clove'], ['oignon', '1'], ['huile', '1 tbsp'], ['sauce-huitre', '1 tbsp', 'Asian shop']];
const RECETTES = [
  { id: 'poulet-creme', t: 'Creamy chicken', x: [['poulet', '', 'breasts'], ['carotte'], ['champignon'], ['oignon'], ['creme']] },
  { id: 'crepes', t: 'Savoury crêpes', x: [['grisons'], ['knacki'], ['fromage'], ['creme'], ['lait'], ['champignon']] },
  { id: 'riz-kimchi', t: 'Kimchi fried rice', x: [['riz'], ['kimchi'], ['champignon'], ['thon'], ['oeuf'], ['mungo'], ['carotte'], ['courgette']] },
  { id: 'bolognaise', t: 'Bolognese', x: [['oignon'], ['carotte'], ['champignon'], ['viande-hachee'], ['coulis']] },
  { id: 'salade', t: 'Salad', x: [['tomate-cerise'], ['concombre'], ['carotte'], ['champignon'], ['citron'], ['laitue']] },
  { id: 'lentilles', t: 'Lentil salad', x: [['lentilles'], ['tomate'], ['citron']] },
  { id: 'champignons-noirs', t: 'Chicken with black mushrooms', x: NOIRS },
  { id: 'crevettes', t: 'Prawn pasta sauce', x: [['crevette'], ['creme'], ['citron']] },
  { id: 'red-curry', t: 'Thai red curry', x: [['poulet'], ['poivron-rouge'], ['ail'], ['coulis'], ['coco'], ['epinard', '', 'or small cabbage sprouts']] },
  { id: 'teriyaki', t: 'Teriyaki chicken and stir-fried vegetables', x: NOIRS },
  { id: 'pdt', t: 'Potato salad', x: [['pdt', '', 'in the microwave'], ['truite']] },
  { id: 'fajitas', t: 'Fajitas', x: [['poivron-rouge', '2', 'red or yellow if possible, in strips'], ['mais'], ['huile-olive', '60 ml'], ['oignon', '2 to 3', 'sliced'], ['beurre', '15 ml'],
    ['poulet', '2 half breasts', 'boneless and skinless, sliced'], ['chili', '15 ml'], ['origan', '5 ml'], ['tortilla', '8', 'medium'], ['sel']] }
];
root.MealData = { RAYONS, INGREDIENTS, RECETTES };
})(typeof window !== 'undefined' ? window : globalThis);
