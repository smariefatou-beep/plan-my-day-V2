// Tenues — les règles de style, tirées du board Pinterest « outfit ideas » et validées le 25/12/2026.
// C'est le SEUL fichier à modifier quand le style évolue : engine.js ne fait que l'appliquer.
// w = poids de la règle dans le classement ; why = ce que l'app affiche sous la tenue.
(function (root) {
  'use strict';
  root.DressStyle = {
    updated: '2026-12-25',
    neutrals: ['noir', 'gris', 'blanc', 'creme', 'beige', 'camel', 'marron', 'marine', 'argent', 'dore'],
    // Couleurs d'accent qui reviennent le plus, surtout sur le sac ou les chaussures.
    accents: ['bordeaux', 'rouge'],
    likes: ['bordeaux', 'rouge', 'marron', 'marine', 'jaune', 'kaki', 'bleu'],
    // Mélanges osés vus plusieurs fois ; les autres duos de couleurs vives sont évités.
    pairs: [['kaki', 'bleu'], ['bordeaux', 'vert'], ['bordeaux', 'bleu_clair'], ['bordeaux', 'rose'], ['jaune', 'bordeaux'], ['rouge', 'bleu_clair'], ['rouge', 'bleu'], ['vert', 'fuchsia'], ['rose', 'violet']],
    // Une règle s'applique quand chaque groupe trouve une pièce de la tenue (id de type ou de sous-type).
    combos: [
      { all: [['pull', 'col_roule', 'gilet'], ['chemise'], ['pantalon', 'jean']], w: 9, why: 'chemise sous le pull' },
      { all: [['tshirt', 'debardeur', 'body', 'top_ml'], ['jean', 'pantalon']], w: 5, why: 'haut près du corps, bas ample' },
      { all: [['foulard', 'ceinture'], ['jean', 'pantalon', 'jupe', 'short']], w: 6, why: 'taille marquée' },
      { all: [['jupe', 'short', 'robe_courte', 'robe_pull'], ['bottes']], w: 7, why: 'court avec des bottes hautes' },
      { all: [['blazer', 'manteau', 'trench'], ['jean', 'pantalon']], w: 4, why: 'manteau ou blazer structuré' },
      { all: [['jean'], ['talons', 'baskets', 'bottines']], w: 3, why: '' },
      { all: [['robe_longue', 'combi'], ['talons', 'sandales']], w: 5, why: 'longue silhouette' }
    ],
    avoid: [
      { all: [['jogging', 'legging'], ['talons', 'ballerines', 'mocassins', 'blazer']], w: 10 },
      { all: [['robe'], ['sweat']], w: 5 }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
