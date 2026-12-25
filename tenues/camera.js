// Tenues — l'appareil photo intégré : on enchaîne les photos, chacune est enregistrée et traitée aussitôt.
// Si le navigateur refuse la caméra, on passe par l'appareil photo du téléphone (input capture).
(function () {
  'use strict';
  var stream = null, n = 0, el = null, last = null;
  function stop() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  function close() { stop(); if (el) el.remove(); el = null; document.body.classList.remove('locked'); document.removeEventListener('keydown', key); if (last) last.focus({ preventScroll: true }); }
  function key(e) {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { var b = el.querySelectorAll('button'), i = [].indexOf.call(b, document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
  }
  function open(onShot, fallback) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fallback();
    last = document.activeElement; n = 0;
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(function (s) {
      stream = s; el = document.createElement('div'); el.className = 'cam'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Appareil photo');
      el.innerHTML = '<video playsinline muted autoplay></video><p class="cam-tip" role="status">Une pièce à la fois, entière dans l’image</p>' +
        '<div class="cam-bar"><span class="cam-n"></span><button class="cam-shot" aria-label="Prendre la photo"></button><button class="cam-end">Terminé</button></div>';
      document.body.appendChild(el); document.body.classList.add('locked');
      var v = el.querySelector('video'), shot = el.querySelector('.cam-shot'); v.srcObject = s; v.play().catch(function () {});
      el.querySelector('.cam-end').onclick = close;
      shot.onclick = function () {
        if (!v.videoWidth) return;
        var c = document.createElement('canvas'), k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
        c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        v.classList.remove('flash'); void v.offsetWidth; v.classList.add('flash');
        c.toBlob(function (b) { if (!b || !el) return; n++; el.querySelector('.cam-n').innerHTML = '<img alt="">' + n; el.querySelector('.cam-n img').src = c.toDataURL('image/jpeg', 0.4); el.querySelector('.cam-tip').textContent = 'Photo ajoutée. Passe à la suivante.'; onShot(b); }, 'image/jpeg', 0.92);
      };
      document.addEventListener('keydown', key); shot.focus();
    }, fallback);
  }
  window.DressCamera = { open: open };
})();
