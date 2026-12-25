// Tenues — l'écran du dressing. Tout s'enregistre au fur et à mesure : jamais de bouton « Enregistrer ».
(function () {
  'use strict';
  var C = window.DressCatalogue, S = window.DressStore, P = window.DressPhotos;
  var $ = function (id) { return document.getElementById(id); };
  var filter = 'all', openId = null, confirmDel = false, message = '', sig = '', lastFocus = null, working = false, reviewIds = null, started = false, skip = {}, stuck = '', progress = '';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function plural(n, w) { return n + ' ' + w + (n > 1 ? 's' : ''); }
  function incomplete() { return S.all().filter(function (i) { return !C.isComplete(i); }); }

  // ------------------------------------------------------------ Grille
  function render() {
    var items = S.all(), todo = items.filter(function (i) { return !C.isComplete(i); }).length;
    sig = JSON.stringify(items);
    $('count').textContent = items.length ? plural(items.length, 'pièce') + (todo ? ', ' + todo + ' à compléter' : '') : '';
    renderNotice();

    var tabs = [['all', 'Tout', items.length]];
    if (todo) tabs.push(['todo', 'À compléter', todo]);
    C.CATS.forEach(function (c) {
      var n = items.filter(function (i) { return i.cat === c.id; }).length;
      if (n) tabs.push([c.id, c.label, n]);
    });
    if (!tabs.some(function (t) { return t[0] === filter; })) filter = 'all';
    $('filters').hidden = !items.length;
    $('filters').innerHTML = tabs.map(function (t) {
      return '<button class="chip" data-act="filter" data-v="' + t[0] + '" aria-pressed="' + (filter === t[0]) + '">' + t[1] + ' <small>' + t[2] + '</small></button>';
    }).join('');

    if (!items.length) {
      $('grid').innerHTML = '<div class="empty"><h2>Ajoute tes premiers vêtements</h2><p>Une photo par pièce, plusieurs d’un coup si tu veux. Le type, la couleur et le fond sont gérés pour toi.</p><button class="btn" data-act="camera">Prendre en photo</button> <button class="btn ghost" data-act="pick">Choisir des photos</button></div>';
      return;
    }
    var list = items.filter(function (i) { return filter === 'all' || (filter === 'todo' ? !C.isComplete(i) : i.cat === filter); });
    $('grid').innerHTML = '<div class="grid">' + list.map(function (i) {
      var warm = C.WARM.filter(function (w) { return w[0] === i.warm; })[0];
      var sub = !C.isComplete(i) ? '<span class="todo">' + (progress && !i.tried && !i.cat ? 'En cours' : 'À compléter') + '</span>'
        : '<span class="sub">' + (i.out ? 'Pas dispo' : [warm && warm[1], i.rain && 'pluie'].filter(Boolean).join(', ')) + '</span>';
      return '<button class="item' + (i.out ? ' out' : '') + '" data-act="open" data-v="' + i.id + '">' + photoBox(i) + '<b>' + esc(C.title(i)) + '</b>' + sub + '</button>';
    }).join('') + '</div>';
    loadPhotos($('grid'));
  }

  function photoBox(i) { return '<span class="ph" data-photo="' + esc(i.photo || '') + '"' + (i.whole ? ' data-whole="1"' : '') + '></span>'; }
  function loadPhotos(root) {
    var boxes = [].slice.call(root.querySelectorAll('[data-photo]')), n = 0;
    function next() {
      var b = boxes[n++]; if (!b) return;
      if (!b.dataset.photo) { b.textContent = 'Pas de photo'; return next(); }
      P.url(b.dataset.photo, b.dataset.whole).then(function (u) { b.classList.toggle('cut', P.isCut(b.dataset.photo) && !b.dataset.whole); b.innerHTML = '<img alt="" src="' + u + '">'; }, function () { b.textContent = 'Photo pas encore disponible ici'; }).then(next);
    }
    for (var k = 0; k < 4; k++) next();
  }

  function renderNotice() {
    var h = message ? '<div class="notice">' + esc(message) + '</div>' : '', st = P.state;
    if (st.pending && st.error) {
      h += '<div class="notice warn">' + (st.pending > 1 ? st.pending + ' photos sont gardées' : '1 photo est gardée') + ' sur cet appareil seulement. ' +
        (/bucket/i.test(st.error) ? 'L’espace photo en ligne n’est pas encore créé dans Supabase.' : st.error === 'hors ligne' ? 'L’envoi reprendra dès que tu seras connectée.' : 'L’envoi va être retenté (' + esc(st.error) + ').') + '</div>';
    }
    if (progress) h += '<div class="notice busy">' + (progress.pct ? 'Téléchargement de l’outil (une seule fois) : ' + progress.pct + ' %' : (progress.step.id === 'cut' ? 'J’efface le fond' : 'Je reconnais les pièces') + (progress.left > 1 ? ', encore ' + progress.left + ' photos' : '')) + '</div>';
    if (stuck) h += '<div class="notice warn">L’analyse des photos s’est arrêtée (' + esc(stuck) + '). Elles sont bien enregistrées. <button class="link" data-act="retry">Réessayer</button></div>';
    var ck = progress ? 0 : toCheck().length;
    if (ck) h += '<div class="notice row"><span>' + (ck > 1 ? ck + ' pièces rangées' : '1 pièce rangée') + '</span><button class="btn" data-act="review">Vérifier</button></div>';
    $('notice').innerHTML = h;
  }

  // ------------------------------------------------------------ Ajout
  // Chaque photo est enregistrée d'abord, puis passe dans deux étapes : effacer le fond, reconnaître la pièce.
  // L'état est sur la fiche (cut, tried) : si la page se ferme, le travail reprend à la prochaine ouverture,
  // sur cet appareil ou un autre. « sb- » : clé non synchronisée, le blocage ne concerne que cet appareil.
  var STEPS = [
    { id: 'cut', text: 'Fond effacé', todo: function (i) { return !i.cut && !P.isCut(i.photo); }, run: function (i) {
      return P.cut(i.photo).then(function (r) {
        var now = S.get(i.id);
        if (!now || now.photo !== i.photo) return r.id && P.remove(r.id); // changée ou supprimée entre-temps
        var up = { cut: true, whole: false };
        if (r.id) up.photo = r.id;
        if (now.guess || !now.colors.length) { up.colors = r.colors; up.guess = !!r.colors.length; }
        S.update(i.id, up);
        if (r.id) return P.remove(i.photo);
      });
    } },
    { id: 'tag', text: 'Pièces reconnues', todo: function (i) { return !i.tried && !i.cat; }, run: function (i) {
      return P.tag(i.photo).then(function (t) {
        var now = S.get(i.id); if (!now) return;
        var up = { tried: true, check: true };
        if (!now.cat) { var s = C.sub(t.cat, t.sub) || {}; up.cat = t.cat; up.sub = t.sub; up.warm = s.warm || 0; up.rain = !!s.rain; up.pattern = t.motif > 0.2; up.unsure = t.sure < 0.6; }
        S.update(i.id, up);
      });
    } }
  ];
  function tries(k, v) { var key = 'sb-dress-' + k; try { if (v == null) return +localStorage.getItem(key) || 0; v ? localStorage.setItem(key, v) : localStorage.removeItem(key); } catch (e) { return 0; } }
  function left(s) { return S.all().filter(function (i) { return i.photo && !skip[i.id + s.id] && s.todo(i); }); }
  function work(force) {
    if (working || !started) return;
    if (force) { skip = {}; stuck = ''; STEPS.forEach(function (s) { tries(s.id, 0); }); }
    if (stuck) return;
    var s = STEPS.filter(function (x) { return left(x).length && tries(x.id) < 3; })[0];
    if (!s) { var b = STEPS.filter(function (x) { return left(x).length; })[0]; progress = ''; if (b) stuck = 'cet appareil n’y arrive pas'; else window.DressVision.rest(); renderNotice(); return; }
    // Compté avant, remis à zéro après : si l'analyse fait planter la page, on n'insiste pas sans fin.
    working = true; tries(s.id, tries(s.id) + 1);
    var i = left(s)[0], total = left(s).length;
    progress = { step: s, left: total, pct: progress && progress.step === s ? progress.pct : 0 }; renderNotice();
    s.run(i).then(function () { tries(s.id, 0); working = false; refresh(); P.sync(); work(); }, function (e) {
      working = false; progress = '';
      if (/photo|format|hors ligne|supprim/.test(e.message) || e.statusCode) { tries(s.id, 0); skip[i.id + s.id] = 1; return work(); } // cette photo n'est pas lisible ici
      stuck = e.message || 'erreur'; renderNotice();
    });
  }
  window.DressVision.onProgress = function (n) { if (progress) { progress.pct = n >= 99 ? 0 : n; renderNotice(); } };
  // Redessine sans déranger : ni pendant une fiche ouverte, ni si rien n'a changé.
  function refresh() { if (!openId && JSON.stringify(S.all()) !== sig) render(); if (openId === 'review') renderReview(); }

  function addFiles(files) {
    files = [].slice.call(files); var failed = 0;
    files.reduce(function (p, f) {
      return p.then(function () { return P.add(f); }).then(function (id) { S.add({ photo: id }); refresh(); work(); }, function () { failed++; });
    }, Promise.resolve()).then(function () {
      message = failed ? plural(failed, 'photo') + ' impossible' + (failed > 1 ? 's' : '') + ' à lire. Essaie en JPEG ou PNG, ou hors navigation privée.' : '';
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      renderNotice(); P.sync(); work();
    });
  }
  function toCheck() { return S.all().filter(function (i) { return i.check; }); }

  // ------------------------------------------------------------ Vérification après ajout
  function review(ids) { reviewIds = ids; if (!openId) lastFocus = null; openId = 'review'; document.body.classList.add('locked'); $('sheet').hidden = false; $('sheet').innerHTML = ''; renderReview(); $('sheet').querySelector('[data-act="close"]').focus(); }
  function renderReview() {
    var el = $('sheet'), body = el.querySelector('.sheet-body'), y = body ? body.scrollTop : 0;
    var a = document.activeElement, back = a && a.dataset && a.dataset.act === 'rwarm' ? '[data-act="rwarm"][data-v="' + a.dataset.v + '"]' : '';
    var list = reviewIds.map(S.get).filter(Boolean);
    el.innerHTML = '<div class="sheet-top"><span>' + (list.length > 1 ? list.length + ' pièces rangées' : 'Pièce rangée') + '</span><button data-act="close" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="sheet-body"><div class="col"><p class="hint">Dis juste si c’est léger ou chaud. Touche une pièce pour corriger le reste.</p><ul class="rows">' + list.map(function (i) {
        var c = C.cat(i.cat);
        return '<li class="rev"><button class="revp" data-act="fix" data-v="' + i.id + '">' + photoBox(i) + '<span class="t"><b>' + esc(C.title(i)) + '</b><small' + (!i.cat || i.unsure ? ' class="doubt"' : '') + '>' + (!i.cat ? 'Type à choisir' : i.unsure ? 'Pas sûr, vérifie le type' : c.one) + '</small></span></button>' +
          (c && !c.noWarm ? '<span class="opts">' + C.WARM.map(function (w) { return chip('rwarm', i.id + ':' + w[0], w[1], i.warm === w[0]); }).join('') + '</span>' : '') + '</li>';
      }).join('') + '</ul></div></div><div class="sheet-foot"><button class="btn" data-act="close">C’est bon</button></div>';
    loadPhotos(el); el.querySelector('.sheet-body').scrollTop = y;
    var f = back && el.querySelector(back); if (f) f.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ Fiche
  function open(id) {
    if (!openId) lastFocus = document.activeElement && document.activeElement.dataset.v;
    openId = id; confirmDel = false;
    document.body.classList.add('locked');
    $('sheet').hidden = false; $('sheet').innerHTML = '';
    renderSheet();
    $('sheet').querySelector('[data-act="close"]').focus();
  }
  function close() {
    if (reviewIds && openId !== 'review') { openId = 'review'; confirmDel = false; $('sheet').innerHTML = ''; return renderReview(); }
    if (reviewIds) reviewIds.forEach(function (id) { if (S.get(id)) S.update(id, { check: false }); });
    reviewIds = null; openId = null; $('sheet').hidden = true; $('sheet').innerHTML = '';
    document.body.classList.remove('locked');
    render();
    var b = lastFocus && $('grid').querySelector('[data-v="' + lastFocus + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function chip(act, v, label, on) { return '<button type="button" class="chip" data-act="' + act + '" data-v="' + v + '" aria-pressed="' + !!on + '">' + label + '</button>'; }
  function field(legend, body, hint) { return '<fieldset class="f"><legend>' + legend + '</legend>' + body + (hint ? '<p class="hint">' + hint + '</p>' : '') + '</fieldset>'; }

  function renderForm(i) {
    var c = C.cat(i.cat);
    var h = field('Type', '<div class="opts">' + C.CATS.map(function (x) { return chip('cat', x.id, x.one, i.cat === x.id); }).join('') + '</div>');
    if (c) h += field('Plus précisément', '<div class="opts">' + c.subs.map(function (s) { return chip('sub', s[0], s[1], i.sub === s[0]); }).join('') + '</div>');
    h += field('Couleurs', '<div class="sw">' + C.COLORS.map(function (x) {
      return '<button type="button" data-act="color" data-v="' + x.id + '" aria-pressed="' + (i.colors.indexOf(x.id) !== -1) + '"><i style="background:' + x.hex + '"></i>' + x.label + '</button>';
    }).join('') + '</div>', i.guess ? 'Couleur devinée d’après la photo, corrige-la si besoin.' : 'La première choisie compte comme couleur principale.');
    h += field('Motif', '<div class="opts">' + chip('pattern', '0', 'Uni', !i.pattern) + chip('pattern', '1', 'À motif', i.pattern) + '</div>');
    if (c && !c.noWarm) h += field('Chaleur', '<div class="opts">' + C.WARM.map(function (w) { return chip('warm', w[0], w[1], i.warm === w[0]); }).join('') + '</div>');
    if (c && c.wet) h += field('Sous la pluie', '<div class="opts">' + chip('rain', '1', 'Ça va', i.rain) + chip('rain', '0', 'À éviter', !i.rain) + '</div>');
    h += field('Pour quelles occasions', '<div class="opts">' + C.STYLES.map(function (s) { return chip('style', s[0], s[1], i.styles.indexOf(s[0]) !== -1); }).join('') + '</div>');
    h += field('Disponible', '<div class="opts">' + chip('out', '0', 'Oui', !i.out) + chip('out', '1', 'Non, au lavage ou prêté', i.out) + '</div>');
    return h;
  }

  function renderSheet() {
    var i = S.get(openId); if (!i) return close();
    var el = $('sheet');
    if (!el.firstChild) {
      el.innerHTML = '<div class="sheet-top"><span>Fiche</span><button data-act="close" aria-label="Fermer la fiche"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
        '<div class="sheet-body"><div class="sheet-in"><div class="photo">' + photoBox(i) + '<button class="btn ghost" data-act="photo">Changer la photo</button>' + (P.isCut(i.photo) ? '<button class="btn ghost" data-act="whole">' + (i.whole ? 'Effacer le fond' : 'Remettre le fond') + '</button>' : '') + '</div>' +
        '<div><div id="form"></div><div class="f"><label class="l" for="name">Petit nom (facultatif)</label><input class="text" id="name" maxlength="60" autocomplete="off" placeholder="Mon jean préféré" value="' + esc(i.name) + '"></div><div id="del"></div></div>' +
        '</div></div><div class="sheet-foot" id="foot"></div>';
      loadPhotos(el);
    }
    // Seul le formulaire est redessiné : la position de lecture et le champ texte ne bougent pas.
    var body = el.querySelector('.sheet-body'), y = body.scrollTop, a = document.activeElement;
    var back = a && a.closest && a.closest('#form') ? '[data-act="' + a.dataset.act + '"][data-v="' + a.dataset.v + '"]' : '';
    $('form').innerHTML = renderForm(i);
    $('del').innerHTML = confirmDel
      ? '<p>Supprimer cette pièce et sa photo ? C’est définitif.</p><button class="btn danger" data-act="del-yes">Oui, supprimer</button><button class="btn ghost" data-act="del-no">Garder</button>'
      : '<button class="btn danger" data-act="del">Supprimer cette pièce</button>';
    var next = reviewIds ? [] : incomplete().filter(function (x) { return x.id !== i.id; });
    $('foot').innerHTML = next.length ? '<button class="btn" data-act="next">Pièce suivante (' + next.length + ' à compléter)</button>' : '<button class="btn" data-act="close">Terminé</button>';
    body.scrollTop = y;
    var f = back && $('form').querySelector(back); if (f) f.focus({ preventScroll: true });
  }

  function set(fields) { S.update(openId, fields); renderSheet(); }
  function toggled(list, v) { return list.indexOf(v) === -1 ? list.concat(v) : list.filter(function (x) { return x !== v; }); }

  var acts = {
    pick: function () { $('file').click(); },
    filter: function (v) { filter = v; render(); },
    open: open, close: close, fix: open,
    rwarm: function (v) { v = v.split(':'); S.update(v[0], { warm: +v[1] }); renderReview(); },
    retry: function () { work(true); },
    review: function () { review(toCheck().map(function (i) { return i.id; })); },
    camera: function () { window.DressCamera.open(function (b) { addFiles([b]); }, function () { $('file-cam').click(); }); },
    whole: function () { var i = S.get(openId); S.update(openId, { whole: !i.whole }); $('sheet').innerHTML = ''; renderSheet(); },
    next: function () { var n = incomplete().filter(function (x) { return x.id !== openId; })[0]; n ? open(n.id) : close(); },
    photo: function () { $('file-one').click(); },
    cat: function (v) { var c = C.cat(v), i = S.get(openId); if (i.cat !== v) set({ cat: v, sub: '', warm: c.noWarm ? 0 : c.warm, rain: false, unsure: false }); },
    // Le type précis règle la chaleur et la pluie ; tu peux ensuite les corriger.
    sub: function (v) { var i = S.get(openId), s = C.sub(i.cat, v); if (i.sub !== v) set({ sub: v, warm: s.warm, rain: s.rain, unsure: false }); },
    color: function (v) { var i = S.get(openId); set({ colors: i.guess && i.colors[0] !== v ? [v] : toggled(i.colors, v), guess: false }); },
    pattern: function (v) { set({ pattern: v === '1' }); },
    warm: function (v) { set({ warm: +v }); },
    rain: function (v) { set({ rain: v === '1' }); },
    style: function (v) { set({ styles: toggled(S.get(openId).styles, v) }); },
    out: function (v) { set({ out: v === '1' }); },
    del: function () { confirmDel = true; renderSheet(); },
    'del-no': function () { confirmDel = false; renderSheet(); },
    'del-yes': function () { var i = S.get(openId); S.remove(i.id); P.remove(i.photo).catch(function () {}); close(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    if (openId && openId !== 'review' && !S.get(openId) && b.closest('#sheet')) return close(); // supprimée depuis un autre appareil
    acts[b.dataset.act](b.dataset.v);
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'name') S.update(openId, { name: e.target.value.trim() }); });
  document.addEventListener('keydown', function (e) {
    if (!openId) return;
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    var f = $('sheet').querySelectorAll('button, input'), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  ['file', 'file-cam'].forEach(function (id) { $(id).addEventListener('change', function () { addFiles(this.files); this.value = ''; }); });
  $('file-one').addEventListener('change', function () {
    var f = this.files[0], id = openId; this.value = ''; if (!f || !id) return;
    P.add(f).then(function (n) {
      var i = S.get(id); if (!i) return P.remove(n);
      var old = i.photo; S.update(id, { photo: n, cut: false, whole: false });
      if (openId === id) { $('sheet').innerHTML = ''; renderSheet(); }
      if (old) P.remove(old); else P.sync();
      work();
    }).catch(function () { message = 'Cette photo n’a pas pu être lue. Essaie en JPEG ou PNG.'; if (openId === id) close(); renderNotice(); });
  });

  window.DressUI = { loadPhotos: loadPhotos };

  // ------------------------------------------------------------ Démarrage et synchro
  P.onStatus(renderNotice);
  render();
  function ready() { started = true; render(); P.sync(); work(); }
  if (window.__coUser) ready(); else document.addEventListener('co-ready', ready);
  window.addEventListener('online', function () { P.sync(); skip = {}; stuck = ''; work(); });
  setInterval(function () { if (P.state.pending) P.sync(); }, 60000);
  // sync.js écrit dans localStorage sans prévenir : on regarde si une autre version est arrivée.
  setInterval(function () { if (!openId && JSON.stringify(S.all()) !== sig) { render(); work(); } }, 5000);
})();
