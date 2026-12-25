// Tenues — l'écran « Ma semaine » : météo, idées de tenues, choix du jour, changement d'une pièce.
(function () {
  'use strict';
  var C = window.DressCatalogue, S = window.DressStore, P = window.DressPhotos, E = window.DressEngine, L = window.DressPlan, W = window.DressWeather, ST = window.DressStyle;
  var $ = function (id) { return document.getElementById(id); };
  var weather = null, werr = false, ready = false, offset = null, cityOpen = false, found = null, cityMsg = '';
  var view = null; // feuille ouverte : {kind:'day'|'swap'|'idea', date, slot, i}
  var sig = '', timer = 0;
  var SLOT = { robe: 'Robe', haut: 'Haut', pull: 'Pull', bas: 'Bas', veste: 'Veste', chaussures: 'Chaussures', sac: 'Sac', accessoire: 'Accessoire' };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function today() { return L.day(new Date()); }
  function mon() { if (offset === null) offset = new Date().getDay() === 0 ? 1 : 0; return L.plus(L.monday(today()), offset * 7); }
  function dname(d, o) { var s = L.toDate(d).toLocaleDateString('fr-FR', o || { weekday: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); }
  function w(d) { return weather && weather[d]; }
  function wtext(d) { var x = w(d); return x ? x.max + '° / ' + x.min + '°, ' + x.text.toLowerCase() : ''; }
  function ok(fit, items) { var f = E.resolve(fit, items), n = Object.keys(fit).length; return Object.keys(f).length === n && !Object.keys(f).some(function (s) { return f[s].out; }); }

  function thumbs(fit, items, cls) {
    var f = E.resolve(fit, items);
    // « big » : les pièces détourées sont posées comme sur une planche ; la place dépend de ce qu'il y a dans la tenue.
    var lay = [f.veste && 'v', f.haut && 'h', f.pull && 'p', f.robe && 'r'].filter(Boolean).join('');
    return '<span class="fit ' + (cls || '') + ' l-' + lay + '">' + E.SLOTS.filter(function (s) { return f[s]; }).map(function (s) {
      return '<span class="ph s-' + s + '" data-photo="' + esc(f[s].photo || '') + '"' + (f[s].whole ? ' data-whole="1"' : '') + ' title="' + esc(C.title(f[s])) + '"></span>';
    }).join('') + '</span>';
  }
  function label(fit, items) { var f = E.resolve(fit, items); return E.SLOTS.filter(function (s) { return f[s]; }).map(function (s) { return C.title(f[s]); }).join(', '); }
  function why(fit, items, d) { var y = E.score(E.resolve(fit, items), w(d), ST).why; return y.length ? y.join(', ') : ''; }

  // ------------------------------------------------------------ Semaine
  function render() {
    var el = $('week'); if (el.hidden) return;
    var items = S.all(), m = mon(), t = today(), wk = L.getWeek(m), city = W.city();
    var miss = E.missing(E.usable(items, 'quotidien', C.isComplete));
    var opts = wk ? wk.options.filter(function (o) { return ok(o, items); }) : [];
    var h = '<div class="seg2">' + ['Cette semaine', 'Semaine prochaine'].map(function (x, i) { return '<button class="chip" data-w="offset" data-v="' + i + '" aria-pressed="' + (offset === i) + '">' + x + '</button>'; }).join('') + '</div>';

    if (!city || cityOpen) h += cityForm(city);
    else h += '<p class="where">Météo de ' + esc(city.name) + (werr ? ' indisponible pour l’instant' : '') + ' <button class="link" data-w="city">Changer</button></p>';

    h += '<ul class="days">';
    for (var i = 0; i < 7; i++) {
      var d = L.plus(m, i), day = L.getDay(d);
      if (d < t && !day.fit) continue;
      var f = day.fit && E.resolve(day.fit, items), warn = f && d >= t ? E.warnings(f, w(d)) : [];
      h += '<li><button class="day' + (d === t ? ' now' : '') + '" data-w="day" data-v="' + d + '"><span class="when"><b>' + (d === t ? 'Aujourd’hui' : dname(d)) + '</b><small>' + esc([dname(d, { day: 'numeric', month: 'short' }), wtext(d)].filter(Boolean).join(', ')) + '</small></span>' +
        (day.fit ? thumbs(day.fit, items) : '<span class="pick">Choisir</span>') +
        (warn.length ? '<span class="warnline">' + esc(warn[0].text) + '</span>' : '') + '</button></li>';
    }
    h += '</ul>';

    h += '<div class="ideas-h"><h2>Idées de la semaine</h2>' + (opts.length ? '<button class="btn ghost" data-w="again">En proposer d’autres</button>' : '') + '</div>';
    if (miss.length) h += '<p class="none">Pour composer des tenues, il manque ' + miss.join(', ').replace(/, ([^,]*)$/, ' et $1') + ' dans ton dressing, avec une fiche complète.</p>';
    else if (!opts.length) h += '<p class="none">' + (ready ? 'Aucune idée pour l’instant. <button class="link" data-w="again">Proposer des tenues</button>' : 'Préparation des tenues…') + '</p>';
    else h += '<div class="ideas">' + opts.map(function (o, n) { return idea(o, items, 'idea', wk.options.indexOf(o), null); }).join('') + '</div>';
    el.innerHTML = h; sig = signature(); window.DressUI.loadPhotos(el);
  }
  function idea(o, items, act, n, d) {
    var y = why(o, items, d);
    return '<button class="idea" data-w="' + act + '" data-v="' + n + '" aria-label="' + esc(label(o, items)) + '">' + thumbs(o, items, 'big') + (y ? '<small>' + esc(y.charAt(0).toUpperCase() + y.slice(1)) + '</small>' : '') + '</button>';
  }
  function cityForm(c) {
    return '<form class="city" id="cityform"><label for="cityq">' + (c ? 'Changer de ville' : 'Dans quelle ville t’habilles-tu ?') + '</label><div><input class="text" id="cityq" autocomplete="off" placeholder="Nom de la ville"><button class="btn">Chercher</button></div>' +
      (found ? '<div class="opts">' + found.map(function (r, i) { return '<button type="button" class="chip" data-w="cityok" data-v="' + i + '">' + esc(r.name) + ' <small>' + esc(r.area) + '</small></button>'; }).join('') + '</div>' : '') +
      (cityMsg ? '<p class="hint">' + esc(cityMsg) + '</p>' : '') + '</form>';
  }
  function signature() {
    var s = JSON.stringify(S.all()) + JSON.stringify(L.getWeek(mon())) + JSON.stringify(W.city());
    for (var i = 0; i < 7; i++) s += JSON.stringify(L.getDay(L.plus(mon(), i)));
    return s;
  }

  // Compose la semaine toute seule la première fois (dès le dimanche pour la suivante), et recommence
  // tant que le dressing était trop petit pour donner 14 idées.
  function ensure() {
    if (!ready) return;
    var items = S.all(), wk = L.getWeek(mon()), full = items.filter(C.isComplete).length;
    if (E.missing(E.usable(items, 'quotidien', C.isComplete)).length) return;
    var c = W.city(), place = weather && c ? c.lat + ',' + c.lon : '';
    // Refaites aussi quand la météo arrive après coup, ou que la ville change.
    if (!wk || (wk.options.length < L.N && wk.full !== full) || (place && wk.place !== place)) make(full);
  }
  function make(full) {
    var items = S.all(), wk = L.makeWeek(mon(), today(), weather, items);
    var c = W.city(); wk.place = weather && c ? c.lat + ',' + c.lon : '';
    wk.full = full == null ? items.filter(C.isComplete).length : full;
    localStorage.setItem('dress_week_' + mon(), JSON.stringify(wk));
  }
  function loadWeather() {
    return W.forecast().then(function (x) { weather = x; werr = false; }, function () { werr = true; }).then(function () { ensure(); render(); if (view) sheet(); });
  }

  // ------------------------------------------------------------ Feuille
  function head(title, back) {
    return '<div class="sheet-top"><span>' + (back ? '<button class="link" data-w="back">Retour</button> ' : '') + esc(title) + '</span><button data-w="close" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
  }
  function choices(d, day, items) {
    var occ = day.occ || 'quotidien', wk = L.getWeek(mon()), list = occ === 'quotidien' && wk ? wk.options : [];
    if (occ !== 'quotidien') list = E.generate(items, [{ date: d, w: w(d), occ: occ }], ST, { n: 8, seed: +d.replace(/-/g, '') + (view.seed || 0), complete: C.isComplete });
    return list.filter(function (o) { return ok(o, items); }).sort(function (a, b) { return E.score(E.resolve(b, items), w(d), ST).total - E.score(E.resolve(a, items), w(d), ST).total; });
  }
  function sheet() {
    var el = $('wsheet'), items = S.all(), h = '';
    var body = el.querySelector('.sheet-body'), y = body && el.dataset.k === JSON.stringify(view) ? body.scrollTop : 0;
    if (view.kind === 'idea') {
      var o = (L.getWeek(mon()) || { options: [] }).options[view.i]; if (!o) return close();
      h = head('Pour quel jour ?') + '<div class="sheet-body"><div class="col">' + thumbs(o, items, 'big wide') + '<p class="hint">' + esc(label(o, items)) + '</p><div class="opts">';
      for (var i = 0; i < 7; i++) { var x = L.plus(mon(), i); if (x >= today()) h += '<button class="chip" data-w="assign" data-v="' + x + '">' + dname(x) + ' <small>' + esc(L.getDay(x).fit ? 'remplacer' : wtext(x)) + '</small></button>'; }
      h += '</div></div></div>';
    } else {
      var d = view.date, day = L.getDay(d), title = dname(d, { weekday: 'long', day: 'numeric', month: 'long' });
      if (view.kind === 'swap') {
        var alt = E.alternatives(day.fit || {}, view.slot, items, w(d), ST, C.isComplete);
        h = head(SLOT[view.slot], true) + '<div class="sheet-body"><div class="col">' + (wtext(d) ? '<p class="hint">' + esc(title + ' : ' + wtext(d)) + '</p>' : '') +
          (alt.length ? '<div class="grid">' + alt.map(function (it) { return '<button class="item" data-w="take" data-v="' + it.id + '"><span class="ph" data-photo="' + esc(it.photo || '') + '"' + (it.whole ? ' data-whole="1"' : '') + '></span><b>' + esc(C.title(it)) + '</b><span class="sub">' + (C.cat(it.cat).wet && w(d) && w(d).rain ? (it.rain ? 'Va sous la pluie' : 'Craint la pluie') : '') + '</span></button>'; }).join('') + '</div>' : '<p class="none">Tu n’as pas d’autre pièce de ce type dans ton dressing.</p>') + '</div></div>';
      } else if (day.fit && !view.other) {
        var f = E.resolve(day.fit, items), warn = E.warnings(f, w(d));
        h = head(title) + '<div class="sheet-body"><div class="col">' + (wtext(d) ? '<p class="hint">' + esc(wtext(d)) + '</p>' : '') +
          warn.map(function (x) { return '<div class="notice warn">' + esc(x.text) + (x.slot === 'veste' || f[x.slot] || !f.robe ? ' <button class="link" data-w="swap" data-v="' + x.slot + '">' + (f[x.slot] ? 'Changer' : 'Ajouter') + '</button>' : '') + '</div>'; }).join('') + thumbs(day.fit, items, 'big wide') + '<ul class="rows">';
        E.SLOTS.forEach(function (s) {
          if (f[s]) h += '<li><span class="ph" data-photo="' + esc(f[s].photo || '') + '"' + (f[s].whole ? ' data-whole="1"' : '') + '></span><span class="t"><small>' + SLOT[s] + '</small><b>' + esc(C.title(f[s])) + '</b></span><button class="btn ghost" data-w="swap" data-v="' + s + '">Changer</button>' +
            (['pull', 'veste', 'sac', 'accessoire'].indexOf(s) !== -1 && !(s === 'pull' && !f.haut && !f.robe) ? '<button class="x" data-w="drop" data-v="' + s + '" aria-label="Retirer : ' + SLOT[s] + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : '') + '</li>';
        });
        h += '</ul>';
        // Une pièce supprimée du dressing laisse son emplacement vide : on le propose aussi.
        var free = (f.robe ? ['pull'] : ['haut', 'pull', 'bas']).concat(['veste', 'chaussures', 'sac', 'accessoire']).filter(function (s) { return !f[s] && items.some(function (i) { return i.cat === s && C.isComplete(i) && !i.out; }); });
        if (free.length) h += '<p class="lab">Ajouter</p><div class="opts">' + free.map(function (s) { return '<button class="chip" data-w="swap" data-v="' + s + '">' + SLOT[s] + '</button>'; }).join('') + '</div>';
        h += '</div></div><div class="sheet-foot two"><button class="btn ghost" data-w="other">Autre tenue</button><button class="btn" data-w="close">Terminé</button></div>';
      } else {
        var list = choices(d, day, items); view.list = list;
        h = head(title) + '<div class="sheet-body"><div class="col">' + (wtext(d) ? '<p class="hint">' + esc(wtext(d)) + '</p>' : '') + '<p class="lab">Occasion</p><div class="opts">' +
          C.STYLES.filter(function (s) { return s[0] !== 'cours'; }).map(function (s) { return '<button class="chip" data-w="occ" data-v="' + s[0] + '" aria-pressed="' + ((day.occ || 'quotidien') === s[0]) + '">' + (s[0] === 'quotidien' ? 'Tous les jours, cours' : s[1]) + '</button>'; }).join('') + '</div>' +
          (list.length ? '<p class="lab">Les mieux adaptées d’abord</p><div class="ideas">' + list.map(function (o, n) { return idea(o, items, 'choose', n, d); }).join('') + '</div>' : '<p class="none">Aucune tenue complète pour cette occasion. Vérifie les occasions cochées sur tes fiches.</p>') +
          (day.fit ? '<button class="btn danger" data-w="clear">Retirer la tenue de ce jour</button>' : '') + '</div></div>';
      }
    }
    el.innerHTML = h; el.hidden = false; document.body.classList.add('locked');
    var list2 = view.list; delete view.list; el.dataset.k = JSON.stringify(view); if (list2) view.list = list2;
    el.querySelector('.sheet-body').scrollTop = y; window.DressUI.loadPhotos(el);
  }
  function show(v) { view = v; sheet(); var b = $('wsheet').querySelector('[data-w="close"]'); if (b) b.focus({ preventScroll: true }); }
  function close() {
    var back = view && view.date; view = null; $('wsheet').hidden = true; $('wsheet').innerHTML = ''; document.body.classList.remove('locked'); render();
    var b = back && $('week').querySelector('[data-w="day"][data-v="' + back + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function patch(fn) { var d = L.getDay(view.date); fn(d); L.setDay(view.date, d); }

  var acts = {
    offset: function (v) { offset = +v; ensure(); render(); },
    city: function () { cityOpen = true; found = null; cityMsg = ''; render(); $('cityq').focus(); },
    cityok: function (v) { W.setCity(found[+v]); found = null; cityOpen = false; cityMsg = ''; weather = null; loadWeather(); },
    again: function () { make(); render(); },
    day: function (v) { show({ kind: 'day', date: v }); },
    idea: function (v) { show({ kind: 'idea', i: +v }); },
    assign: function (v) { var o = L.getWeek(mon()).options[view.i], d = L.getDay(v); d.fit = o; L.setDay(v, d); show({ kind: 'day', date: v }); },
    choose: function (v) { var o = view.list[+v]; patch(function (d) { d.fit = o; }); show({ kind: 'day', date: view.date }); },
    other: function () { show({ kind: 'day', date: view.date, other: true }); },
    clear: function () { patch(function (d) { delete d.fit; }); close(); },
    occ: function (v) { patch(function (d) { if (v === 'quotidien') delete d.occ; else d.occ = v; }); sheet(); },
    swap: function (v) { show({ kind: 'swap', date: view.date, slot: v }); },
    take: function (v) { var s = view.slot; patch(function (d) { d.fit = Object.assign({}, d.fit); d.fit[s] = v; }); show({ kind: 'day', date: view.date }); },
    drop: function (v) { patch(function (d) { d.fit = Object.assign({}, d.fit); delete d.fit[v]; }); sheet(); },
    back: function () { show({ kind: 'day', date: view.date }); },
    close: close
  };
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b) acts[b.dataset.w](b.dataset.v); });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'cityform') return; e.preventDefault();
    var q = $('cityq').value.trim(); if (!q) return;
    W.search(q).then(function (r) { found = r; cityMsg = r.length ? '' : 'Ville introuvable. Vérifie l’orthographe.'; }, function () { found = null; cityMsg = 'La recherche n’a pas abouti. Réessaie dans un instant.'; })
      .then(function () { render(); $('cityq').value = q; });
  });
  document.addEventListener('keydown', function (e) {
    if (!view) return;
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    var f = $('wsheet').querySelectorAll('button'), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  // ------------------------------------------------------------ Onglets
  function tab(v) {
    $('week').hidden = v !== 'week'; $('dressing').hidden = v !== 'dressing';
    [].forEach.call(document.querySelectorAll('[data-tab]'), function (b) { b.setAttribute('aria-pressed', b.dataset.tab === v); });
    if (v === 'week') { ensure(); render(); }
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });
  window.DressWeek = { tab: tab };

  function start() { ready = true; L.tidy(today()); loadWeather(); }
  tab(S.all().length ? 'week' : 'dressing');
  // On attend la synchro : sinon une semaine déjà composée sur un autre appareil serait refaite ici.
  if (window.__coUser) start(); else document.addEventListener('co-ready', start);
  setInterval(function () {
    if ($('week').hidden || view || !ready || document.activeElement === $('cityq')) return;
    if (signature() !== sig) { ensure(); render(); }
    if (++timer % 360 === 0) loadWeather();
  }, 5000);
})();
