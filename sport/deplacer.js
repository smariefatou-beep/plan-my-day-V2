// Sport — le petit panneau « Planifier » (jour + heure), partagé par la page Sport et par My Day.
(function (root) {
  'use strict';
  var S = root.Sport;
  var BASE = 'font-family:Urbanist,sans-serif;border-radius:var(--radius-sm);min-height:48px;border:1.5px solid ';
  var CHAMP = BASE + 'transparent;background:var(--surface);color:var(--navy);padding:0 12px;font-size:16px;font-weight:600;width:100%;min-width:0;';
  var LABEL = 'display:block;flex:1;min-width:0;font-size:13px;font-weight:600;color:var(--gray);';
  function peindre(b, on) {
    b.setAttribute('aria-pressed', on);
    b.style.background = on ? 'var(--navy)' : 'var(--white)'; b.style.color = on ? 'var(--white)' : 'var(--navy)'; b.style.borderColor = on ? 'var(--navy)' : 'var(--border)';
  }
  function html(o) {
    var h = '<div data-panneau style="margin-top:12px;"><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;">';
    for (var i = 0; i < 7; i++) {
      var j = S.plus(o.lundi, i);
      h += '<button type="button" data-vers="' + j + '" aria-label="' + S.format(j) + '" style="' + BASE + 'var(--border);cursor:pointer;padding:4px 0;font-size:12px;font-weight:600;line-height:1.3;">' +
        S.format(j, { weekday: 'short' }).replace('.', '') + '<br><b style="font-size:15px;">' + (+j.slice(8)) + '</b></button>';
    }
    return h + '</div><div style="display:flex;gap:8px;margin-top:10px;"><label style="' + LABEL + '">Date<input type="date" data-date value="' + o.date + '" style="' + CHAMP + '"></label>' +
      '<label style="' + LABEL + '">Heure<input type="time" data-heure value="' + (o.heure || S.heureHabituelle()) + '" style="' + CHAMP + '"></label></div>' +
      '<button type="button" data-planifier style="' + BASE + 'var(--navy);background:var(--navy);color:var(--white);cursor:pointer;width:100%;margin-top:10px;font-size:14px;font-weight:700;">' + (o.calendrier ? 'Enregistrer' : 'Mettre dans mon calendrier') + '</button>' +
      (o.calendrier ? '<button type="button" data-retirer style="' + BASE + 'transparent;background:none;color:var(--gray);cursor:pointer;width:100%;font-size:14px;font-weight:600;">Retirer du calendrier</button>' : '') + '</div>';
  }
  function brancher(el, cle, apres) {
    var d = el.querySelector('[data-date]'), t = el.querySelector('[data-heure]'), bs = el.querySelectorAll('[data-vers]');
    function maj() { bs.forEach(function (b) { peindre(b, b.dataset.vers === d.value); }); }
    bs.forEach(function (b) { b.onclick = function () { d.value = b.dataset.vers; maj(); }; });
    d.oninput = maj; maj();
    el.querySelector('[data-planifier]').onclick = function () {
      if (!d.value) return d.focus(); if (!t.value) return t.focus();
      S.planifier(cle, d.value, t.value); apres();
    };
    var r = el.querySelector('[data-retirer]'); if (r) r.onclick = function () { S.retirer(cle); apres(); };
  }
  root.SportDeplacer = { html: html, brancher: brancher };
})(window);
