// Tenues — les photos. Chaque photo est d'abord gardée sur l'appareil (IndexedDB), puis envoyée
// dans l'espace privé « dressing » de Supabase. Sans réseau, ou tant que supabase-dressing.sql
// n'a pas été lancé, elle attend sur l'appareil et l'envoi est retenté tout seul.
(function (root) {
  'use strict';
  var BUCKET = 'dressing', MAX = 1000;
  var dbp = null, urls = {}, making = {}, busy = false, again = false, state = { pending: 0, error: '' }, onStatus = function () {};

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

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function toBlob(c, type, q) { return new Promise(function (ok, ko) { c.toBlob(function (b) { b ? ok(b) : ko(new Error('photo illisible')); }, type, q); }); }
  function image(blob) {
    return new Promise(function (ok, ko) {
      var u = URL.createObjectURL(blob), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(u); ko(new Error('format non lisible')); };
      img.onload = function () { URL.revokeObjectURL(u); ok(img); };
      img.src = u;
    });
  }

  // Une photo détourée a un id qui finit par « _c » : son JPEG contient la photo à gauche et son contour
  // (en gris) à droite, séparés de GAP pixels. L'espace en ligne n'accepte que le JPEG, et la photo
  // d'origine reste ainsi disponible si le détourage ne convient pas.
  var GAP = 16;
  function isCut(id) { return /_c$/.test(id || ''); }
  function pack(c, mask) {
    var w = c.width, h = c.height, x0 = w, y0 = h, x1 = -1, y1 = -1, x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (mask[y * w + x] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    var m = 6; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
    var cw = x1 - x0 + 1, ch = y1 - y0 + 1, o = canvas(cw * 2 + GAP, ch), g = o.getContext('2d');
    g.drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    var d = g.createImageData(cw, ch);
    for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) { i = (y * cw + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = mask[(y + y0) * w + x + x0]; d.data[i + 3] = 255; }
    g.putImageData(d, cw + GAP, 0);
    return o;
  }
  function unpack(blob, whole) {
    return image(blob).then(function (img) {
      var w = (img.naturalWidth - GAP) / 2, h = img.naturalHeight, c = canvas(w, h), g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      if (whole) return toBlob(c, 'image/jpeg', 0.85);
      var a = g.getImageData(0, 0, w, h); g.drawImage(img, -(w + GAP), 0);
      var m = g.getImageData(0, 0, w, h).data;
      for (var i = 0; i < m.length; i += 4) a.data[i + 3] = m[i] < 12 ? 0 : m[i] > 243 ? 255 : m[i];
      g.putImageData(a, 0, 0);
      return toBlob(c, 'image/png');
    });
  }

  // Redresse et réduit la photo (1000 px max), la fait analyser, puis l'enregistre.
  // → { id, color, tag } ; color vient du vêtement seul quand le fond a pu être effacé.
  function add(file) {
    return image(file).then(function (img) {
      var k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      var c = canvas(Math.max(1, Math.round(img.naturalWidth * k)), Math.max(1, Math.round(img.naturalHeight * k))), g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      var px = g.getImageData(0, 0, c.width, c.height).data;
      return root.DressVision.analyse({ px: px, w: c.width, h: c.height }).then(function (r) {
        var id = root.DressStore.uid() + (r.mask ? '_c' : ''), n = 48, t = canvas(n, n), h = t.getContext('2d'), colors;
        if (r.mask) colors = root.DressCatalogue.colorsOf(px, r.mask);
        else { h.drawImage(c, 0, 0, n, n); colors = [root.DressCatalogue.guessColor(h.getImageData(0, 0, n, n).data, n)].filter(Boolean); }
        return toBlob(r.mask ? pack(c, r.mask) : c, 'image/jpeg', r.mask ? 0.88 : 0.82)
          .then(function (b) { return putRec({ id: id, blob: b, up: 0 }); })
          .then(function () { return { id: id, colors: colors, tag: r.tag || null }; });
      });
    });
  }

  // Une photo supprimée hors ligne garde une marque « del » jusqu'à son effacement en ligne.
  function remove(id) {
    if (!id) return Promise.resolve();
    [id, id + '|whole'].forEach(function (k) { if (urls[k]) { URL.revokeObjectURL(urls[k]); delete urls[k]; } });
    return putRec({ id: id, del: 1 }).then(sync);
  }

  function blob(id) {
    return getRec(id).then(function (r) {
      if (r && r.del) throw new Error('supprimée');
      if (r) return r.blob;
      var c = cloud(); if (!c) throw new Error('hors ligne');
      return c.files.download(c.path(id)).then(function (res) {
        if (res.error) throw res.error;
        return putRec({ id: id, blob: res.data, up: 1 }).then(function () { return res.data; }, function () { return res.data; });
      });
    });
  }
  // whole : la photo avec son fond, même si elle a été détourée.
  function url(id, whole) {
    var k = isCut(id) && whole ? id + '|whole' : id;
    if (urls[k]) return Promise.resolve(urls[k]);
    if (!making[k]) making[k] = blob(id).then(function (b) { return isCut(id) ? unpack(b, whole) : b; })
      .then(function (b) { delete making[k]; return (urls[k] = URL.createObjectURL(b)); }, function (e) { delete making[k]; throw e; });
    return making[k];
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

  root.DressPhotos = { add: add, remove: remove, url: url, blob: blob, isCut: isCut, sync: sync, state: state, onStatus: function (f) { onStatus = f; } };
})(window);
