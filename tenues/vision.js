// Tenues — pont vers vision-worker.js. ask('cut'|'tag', {px,w,h}) → { mask } ou { tag } ; rejette si l'outil
// ne marche pas (réseau, appareil trop ancien), pour que l'analyse soit retentée plus tard.
(function (root) {
  'use strict';
  var w = null, wait = {}, n = 0, idle = 0, timer = 0;
  function fail(why) { var l = wait; wait = {}; if (w) w.terminate(); w = null; clearTimeout(timer); for (var k in l) l[k].ko(new Error(why)); }
  // Chaque signe de vie (téléchargement, résultat) repousse la limite.
  function alive() { clearTimeout(timer); if (Object.keys(wait).length) timer = setTimeout(function () { fail('trop long'); }, 90000); }
  function ask(what, p) {
    clearTimeout(idle);
    return new Promise(function (ok, ko) {
      if (!w) {
        w = new Worker('vision-worker.js?v=2', { type: 'module' });
        w.onmessage = function (e) {
          var d = e.data; 
          if (d.progress != null) { alive(); return api.onProgress(d.progress); }
          var f = wait[d.id]; delete wait[d.id]; alive();
          if (f) d.error ? f.ko(new Error(d.error)) : f.ok(d);
        };
        w.onerror = function (e) { fail((e && e.message) || 'analyse indisponible'); };
      }
      var id = ++n; wait[id] = { ok: ok, ko: ko }; alive();
      w.postMessage({ id: id, what: what, w: p.w, h: p.h, px: p.px });
    });
  }
  // Libère la mémoire une fois les photos traitées.
  function rest() { clearTimeout(idle); idle = setTimeout(function () { if (w && !Object.keys(wait).length) { w.terminate(); w = null; } }, 20000); }
  var api = root.DressVision = { ask: ask, rest: rest, onProgress: function () {} };
})(window);
