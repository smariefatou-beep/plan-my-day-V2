// Bloc « Tenue » de My Day (Plan the Day) : la tenue choisie dans Tenues, avec l'alerte météo.
(function () {
  'use strict';
  var L = window.DressPlan, S = window.DressStore, E = window.DressEngine, C = window.DressCatalogue, P = window.DressPhotos, W = window.DressWeather;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  window.renderOutfitToday = function (dateObj) {
    var el = document.getElementById('myday-outfit-wrap'); if (!el) return;
    var date = L.day(dateObj || new Date()), items = S.all(), fit = L.getDay(date).fit, past = date < L.day(new Date());
    if (!items.length || (!fit && past)) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = ''; el.dataset.date = date;
    var f = fit ? E.resolve(fit, items) : {}, ps = E.SLOTS.filter(function (s) { return f[s]; });
    el.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;"><div class="section-title" style="margin-bottom:0;">Tenue</div>' +
      '<a href="tenues/index.html" style="color:var(--navy);font-size:12px;font-weight:700;text-decoration:none;">' + (ps.length ? 'Modifier' : 'Choisir une tenue') + ' →</a></div>' +
      '<div style="display:flex;gap:6px;overflow-x:auto;">' + ps.map(function (s) { return '<div data-op="' + esc(f[s].photo || '') + '"' + (f[s].whole ? ' data-whole="1"' : '') + '  title="' + esc(C.title(f[s])) + '" style="flex:0 0 58px;height:72px;border-radius:10px;background:var(--surface);overflow:hidden;"></div>'; }).join('') + '</div>' +
      '<div data-ow style="font-size:12px;color:#7A5410;font-weight:600;margin-top:4px;"></div>';
    [].forEach.call(el.querySelectorAll('[data-op]'), function (b) {
      if (b.dataset.op) P.url(b.dataset.op, b.dataset.whole).then(function (u) { b.innerHTML = '<img alt="" src="' + u + '" style="width:100%;height:100%;object-fit:' + (P.isCut(b.dataset.op) && !b.dataset.whole ? 'contain;padding:5px;box-sizing:border-box' : 'cover') + ';display:block;">'; }, function () {});
    });
    if (ps.length && !past) W.forecast().then(function (x) {
      var a = E.warnings(f, x && x[date]), o = el.querySelector('[data-ow]'); if (a.length && o && el.dataset.date === date) o.textContent = a[0].text;
    }, function () {});
  };
})();
