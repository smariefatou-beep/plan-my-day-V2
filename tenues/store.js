// Tenues — les fiches des vêtements. Une clé localStorage PAR vêtement (dress_item_<id>) :
// sync.js garde la version la plus récente clé par clé, donc ajouter une pièce sur le téléphone
// n'écrase jamais une fiche modifiée en même temps sur l'ordinateur.
// Les photos n'ont pas leur place ici (localStorage ≈ 5 Mo) : voir photos.js.
(function (root) {
  'use strict';
  var PRE = 'dress_item_';
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function get(id) { try { return JSON.parse(localStorage.getItem(PRE + id)); } catch (e) { return null; } }
  function all() {
    var out = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf(PRE) !== 0) continue;
      var it = get(k.slice(PRE.length));
      if (it && it.id) out.push(it);
    }
    return out.sort(function (a, b) { return a.created < b.created ? 1 : a.created > b.created ? -1 : (a.id < b.id ? 1 : -1); });
  }
  function save(it) { localStorage.setItem(PRE + it.id, JSON.stringify(it)); return it; }
  function add(fields) {
    var it = { id: uid(), name: '', cat: '', sub: '', colors: [], pattern: false, warm: 0, rain: false, styles: [], out: false, photo: '', created: new Date().toISOString() };
    for (var k in fields) it[k] = fields[k];
    return save(it);
  }
  function update(id, fields) {
    var it = get(id); if (!it) return null;
    for (var k in fields) it[k] = fields[k];
    return save(it);
  }
  function remove(id) { localStorage.removeItem(PRE + id); }
  root.DressStore = { uid: uid, get: get, all: all, add: add, update: update, remove: remove };
})(window);
