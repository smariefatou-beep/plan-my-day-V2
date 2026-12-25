// Bloc « Tenue » de My Day (Plan the Day) : la tenue choisie dans Tenues, avec l'alerte météo.
(function () {
  'use strict';
  var L = window.DressPlan, S = window.DressStore, E = window.DressEngine, C = window.DressCatalogue, W = window.DressWeather;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  window.renderOutfitToday = function (dateObj) {
    var el = document.getElementById('myday-outfit-wrap'); if (!el) return;
    var date = L.day(dateObj || new Date()), items = S.all(), fit = L.getDay(date).fit, past = date < L.day(new Date());
    if (!items.length || (!fit && past)) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = ''; el.dataset.date = date;
    var f = fit ? E.resolve(fit, items) : {}, ps = E.SLOTS.filter(function (s) { return f[s]; });
    el.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;"><div class="section-title" style="margin-bottom:0;">Tenue</div>' +
      '<a href="tenues/index.html" style="color:var(--navy);font-size:12px;font-weight:700;text-decoration:none;">' + (ps.length ? 'Modifier' : 'Choisir une tenue') + ' →</a></div>' +
      (ps.length ? '<a href="tenues/index.html" style="display:flex;align-items:center;gap:18px;color:var(--navy);text-decoration:none;"><span style="flex:0 0 132px;">' + window.DressBoard.html(f) + '</span><span style="font-size:13px;line-height:1.7;">' + ps.map(function (s) { return esc(C.title(f[s])); }).join('<br>') + '</span></a>' : '') +
      '<div data-ow style="font-size:12px;color:#7A5410;font-weight:600;margin-top:4px;"></div>';
    window.DressBoard.load(el);
    if (ps.length && !past) W.forecast().then(function (x) {
      var a = E.warnings(f, x && x[date]), o = el.querySelector('[data-ow]'); if (a.length && o && el.dataset.date === date) o.textContent = a[0].text;
    }, function () {});
  };
})();
