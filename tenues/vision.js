// Tenues — pont vers vision-worker.js. analyse({px,w,h}) → {mask?, tag?} ; ne rejette jamais :
// sans réseau ou sur un appareil trop ancien, la photo est gardée telle quelle et la fiche se remplit à la main.
(function (root) {
  'use strict';
  var w = null, wait = {}, n = 0, idle = 0;
  function fail(why) { var l = wait; wait = {}; if (w) w.terminate(); w = null; for (var k in l) l[k]({ cutError: why, tagError: why }); }
  function analyse(p) {
    return new Promise(function (ok) {
      try {
        if (!w) {
          w = new Worker('vision-worker.js?v=1', { type: 'module' });
          w.onmessage = function (e) { var f = wait[e.data.id]; delete wait[e.data.id]; if (f) f(e.data); };
          w.onerror = function (e) { fail((e && e.message) || 'analyse indisponible'); };
        }
      } catch (e) { return ok({ cutError: 'indisponible', tagError: 'indisponible' }); }
      var id = ++n, t;
      // La première photo attend le téléchargement des modèles (environ 65 Mo) ; au-delà on n'insiste pas.
      t = setTimeout(function () { if (wait[id]) fail('trop long'); }, 300000);
      wait[id] = function (r) { clearTimeout(t); ok(r); };
      w.postMessage({ id: id, w: p.w, h: p.h, px: p.px });
    });
  }
  // Libère la mémoire une fois les photos traitées.
  function rest() { clearTimeout(idle); idle = setTimeout(function () { if (w && !Object.keys(wait).length) { w.terminate(); w = null; } }, 20000); }
  root.DressVision = { analyse: analyse, rest: rest };
})(window);
