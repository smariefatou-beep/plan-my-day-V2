// Tenues — les photos. Chaque photo est d'abord gardée sur l'appareil (IndexedDB), puis envoyée
// dans l'espace privé « dressing » de Supabase. Sans réseau, ou tant que supabase-dressing.sql
// n'a pas été lancé, elle attend sur l'appareil et l'envoi est retenté tout seul.
(function (root) {
  'use strict';
  var BUCKET = 'dressing', MAX = 1000;
  var dbp = null, urls = {}, busy = false, again = false, state = { pending: 0, error: '' }, onStatus = function () {};

  function db() {
    if (!dbp) {
      dbp = new Promise(function (ok, ko) {
        var r = indexedDB.open('tenues', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('photos', { keyPath: 'id' }); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { ko(r.error); };
      });
      dbp.catch(function () { dbp = null; });
    }
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, ko) {
        var t = d.transaction('photos', mode), r = fn(t.objectStore('photos'));
        t.oncomplete = function () { ok(r.result); };
        t.onerror = t.onabort = function () { ko(t.error); };
      });
    });
  }
  function getRec(id) { return tx('readonly', function (s) { return s.get(id); }); }
  function putRec(r) { return tx('readwrite', function (s) { return s.put(r); }); }
  function delRec(id) { return tx('readwrite', function (s) { return s.delete(id); }); }
  function allRecs() { return tx('readonly', function (s) { return s.getAll(); }); }

  function cloud() {
    var c = root.__coClient, u = root.__coUser;
    return c && u && u.id ? { files: c.storage.from(BUCKET), path: function (id) { return u.id + '/' + id + '.jpg'; } } : null;
  }

  // Redresse, réduit (1000 px max) et compresse ; donne aussi la couleur dominante.
  function prepare(file) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('format non lisible')); };
      img.onload = function () {
        var k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'), g = c.getContext('2d');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var n = 48, t = document.createElement('canvas'), h = t.getContext('2d');
        t.width = t.height = n; h.drawImage(c, 0, 0, n, n);
        var color = root.DressCatalogue.guessColor(h.getImageData(0, 0, n, n).data, n);
        c.toBlob(function (b) { b ? ok({ blob: b, color: color }) : ko(new Error('photo illisible')); }, 'image/jpeg', 0.82);
      };
      img.src = url;
    });
  }

  function add(file) {
    return prepare(file).then(function (p) {
      var id = root.DressStore.uid();
      return putRec({ id: id, blob: p.blob, up: 0 }).then(function () { return { id: id, color: p.color }; });
    });
  }

  // Une photo supprimée hors ligne garde une marque « del » jusqu'à son effacement en ligne.
  function remove(id) {
    if (!id) return Promise.resolve();
    if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; }
    return putRec({ id: id, del: 1 }).then(sync);
  }

  function url(id) {
    if (urls[id]) return Promise.resolve(urls[id]);
    return getRec(id).then(function (r) {
      if (r && r.del) throw new Error('supprimée');
      if (r) return r.blob;
      var c = cloud(); if (!c) throw new Error('hors ligne');
      return c.files.download(c.path(id)).then(function (res) {
        if (res.error) throw res.error;
        return putRec({ id: id, blob: res.data, up: 1 }).then(function () { return res.data; }, function () { return res.data; });
      });
    }).then(function (b) { return urls[id] || (urls[id] = URL.createObjectURL(b)); });
  }

  function push(c, r) {
    var p = r.del ? c.files.remove([c.path(r.id)]) : c.files.upload(c.path(r.id), r.blob, { contentType: 'image/jpeg', upsert: true });
    return p.then(function (res) {
      if (res.error) throw res.error;
      if (r.del) return delRec(r.id);
      return getRec(r.id).then(function (now) { if (now && !now.del) { now.up = 1; return putRec(now); } });
    });
  }
  function todo() { return allRecs().then(function (l) { return l.filter(function (r) { return r.del || !r.up; }); }); }
  function sync() {
    if (busy) { again = true; return Promise.resolve(); }
    busy = true; state.error = '';
    return todo().then(function (list) {
      var c = cloud();
      if (!c) { if (list.length) state.error = 'hors ligne'; return; }
      return list.reduce(function (p, r) { return p.then(function () { return push(c, r); }); }, Promise.resolve());
    }).catch(function (e) { state.error = (e && e.message) || 'erreur inconnue'; })
      .then(todo).then(function (l) { state.pending = l.filter(function (r) { return !r.del; }).length; }, function () {})
      .then(function () {
        busy = false; onStatus(state);
        if (again) { again = false; if (!state.error) return sync(); }
      });
  }

  root.DressPhotos = { add: add, remove: remove, url: url, sync: sync, state: state, onStatus: function (f) { onStatus = f; } };
})(window);
