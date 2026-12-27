// Sport — le petit panneau « Déplacer », partagé par la page Sport et par My Day.
(function (root) {
  'use strict';
  var S = root.Sport;
  var BASE = 'font-family:Urbanist,sans-serif;cursor:pointer;border-radius:var(--radius-sm);min-height:48px;border:1.5px solid ';
  function html(o) {
    var h = '<div data-panneau style="margin-top:12px;"><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;">';
    for (var i = 0; i < 7; i++) {
      var j = S.plus(o.lundi, i), ici = j === o.date;
      h += '<button type="button" data-vers="' + j + '" aria-pressed="' + ici + '" aria-label="' + S.format(j) + '" style="' + BASE + (ici ? 'var(--navy);background:var(--navy);color:var(--white);' : 'var(--border);background:var(--white);color:var(--navy);') + 'padding:4px 0;font-size:12px;font-weight:600;line-height:1.3;">' +
        S.format(j, { weekday: 'short' }).replace('.', '') + '<br><b style="font-size:15px;">' + (+j.slice(8)) + '</b></button>';
    }
    return h + '</div><label style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;font-size:13px;font-weight:600;color:var(--gray);">Autre date' +
      '<input type="date" data-autre value="' + o.date + '" style="' + BASE + 'transparent;background:var(--surface);color:var(--navy);padding:0 12px;font-size:16px;font-weight:600;"></label></div>';
  }
  function brancher(el, cle, apres) {
    el.querySelectorAll('[data-vers]').forEach(function (b) { b.onclick = function () { S.deplacer(cle, b.dataset.vers); apres(); }; });
    var d = el.querySelector('[data-autre]');
    // « blur » et pas « change » : au clavier, chaque chiffre tapé déclenche « change ».
    d.onblur = function () { var o = S.occ(cle); if (d.value && d.value !== o.date) { S.deplacer(cle, d.value); apres(); } };
  }
  root.SportDeplacer = { html: html, brancher: brancher };
})(window);
