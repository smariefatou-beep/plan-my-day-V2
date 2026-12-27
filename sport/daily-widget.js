// Bloc « Sport » de My Day (Plan the Day) : la séance du jour, à ouvrir, planifier ou terminer.
(function () {
  'use strict';
  var S = window.Sport, ouvert = null;
  window.renderSportToday = function (dateObj) {
    var el = document.getElementById('myday-sport-wrap'); if (!el) return;
    var l = S.leJour(S.jour(dateObj || new Date()));
    el.style.display = l.length ? '' : 'none';
    el.innerHTML = l.length ? '<div class="section-title" style="margin-bottom:8px;">Sport</div>' + l.map(function (o) {
      var m = S.duree(o.seance), a = S.avancement(o.cle), lien = 'sport/index.html#' + o.cle;
      return '<div class="check-item ' + (o.fini ? 'checked' : '') + '" data-sport="' + o.cle + '" style="display:block;padding:4px 14px 4px 4px;"><div style="display:flex;align-items:center;">' +
        '<button type="button" data-fini aria-pressed="' + o.fini + '" aria-label="' + o.seance.t + ' : séance terminée" style="background:none;border:none;cursor:pointer;width:44px;height:48px;display:grid;place-items:center;flex-shrink:0;"><span class="check-box"><svg fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg></span></button>' +
        '<a href="' + lien + '" style="flex:1;min-width:0;padding:8px 0;color:inherit;text-decoration:none;"><div class="check-label">' + o.seance.t + '</div><div style="font-size:12px;color:var(--gray);margin-top:2px;">' +
        (o.fini ? 'Terminée' + (o.faits ? '' : ' · choisis les exercices faits') : (o.heure ? o.heure + ' · ' : '') + (m ? 'Environ ' + m + ' min' : 'Séance vide')) + (!o.fini && a.faites ? ' · ' + a.faites + '/' + a.total + ' séries' : '') + '</div></a>' +
        '<button type="button" data-bouger aria-expanded="' + (ouvert === o.cle) + '" style="background:none;border:none;cursor:pointer;color:var(--navy);font-family:Urbanist,sans-serif;font-size:12px;font-weight:700;min-height:44px;padding:0 0 0 12px;">' + (o.calendrier ? 'Déplacer' : 'Planifier') + '</button></div>' +
        (ouvert === o.cle ? '<div style="padding:0 0 10px 10px;">' + window.SportDeplacer.html(o) + '</div>' : '') + '</div>';
    }).join('') : '';
    // L'heure et « terminé » vivent aussi dans le calendrier : on redessine toute la journée.
    var refaire = function () { window.syncDoneEverywhere(); };
    var ici = function () { window.renderSportToday(dateObj); };
    el.querySelectorAll('[data-sport]').forEach(function (n) {
      var cle = n.dataset.sport;
      n.querySelector('[data-fini]').onclick = function () { S.finir(cle, !S.occ(cle).fini); refaire(); };
      n.querySelector('[data-bouger]').onclick = function () { ouvert = ouvert === cle ? null : cle; ici(); };
      if (ouvert === cle) window.SportDeplacer.brancher(n, cle, function () { ouvert = null; refaire(); });
    });
  };
})();
