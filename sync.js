// Cloud sync for Plan the Day + Content OS — transparent Supabase-backed mirror of localStorage.
// Loaded before any app code. Blocks behind #sync-gate (already in the HTML, no flash) until
// the user is authenticated and their data has been hydrated into localStorage, then reveals the app.
(function () {
  var SUPABASE_URL = 'https://zvffibgkikkllmkpfarh.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2ZmZpYmdraWtrbGxta3BmYXJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUwMDc4NjcsImV4cCI6MjEwMDU4Mzg2N30.Uyr9CQT3FBUwFTwh5DfzQLGjg_Pwl4zlCMUwMTFfBUc';
  var HYDRATED_FLAG = '__co_sync_hydrated__';
  var META_KEY = '__co_sync_meta__';

  function gate() { return document.getElementById('sync-gate'); }
  function setGateHtml(html) { var g = gate(); if (g) g.innerHTML = html; }
  function hideGate() { var g = gate(); if (g) g.remove(); }
  function skipKey(key) { return key.indexOf('sb-') === 0 || key === HYDRATED_FLAG || key === META_KEY; }
  function hasLocalData() {
    for (var i = 0; i < localStorage.length; i++) {
      if (!skipKey(localStorage.key(i))) return true;
    }
    return false;
  }

  function getMeta() {
    try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; }
  }
  function setSyncStatus(text) {
    document.querySelectorAll('.co-sync-status').forEach(function (el) { el.textContent = text; });
  }
  function fmtTime() {
    return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function loadingHtml(msg) {
    return '<div style="text-align:center;font-family:-apple-system,BlinkMacSystemFont,sans-serif;">' +
      '<div style="width:28px;height:28px;border:3px solid #EAEAEA;border-top-color:#E37DA6;border-radius:50%;margin:0 auto 16px;animation:co-spin 0.8s linear infinite;"></div>' +
      '<div style="font-size:13px;color:#666;">' + (msg || 'Chargement…') + '</div>' +
      '</div><style>@keyframes co-spin{to{transform:rotate(360deg)}}</style>';
  }

  function errorHtml(msg) {
    return '<div style="max-width:340px;text-align:center;font-family:-apple-system,BlinkMacSystemFont,sans-serif;">' +
      '<div style="font-size:14px;font-weight:700;color:#111;margin-bottom:8px;">Connexion impossible</div>' +
      '<div style="font-size:12.5px;color:#666;line-height:1.6;margin-bottom:16px;">' + msg + '</div>' +
      '<button onclick="location.reload()" style="background:#111;color:#fff;border:none;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:600;cursor:pointer;">Réessayer</button>' +
      '</div>';
  }

  function loginHtml(mode, errorMsg, notice) {
    var isSignup = mode === 'signup';
    return '<div style="width:320px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;">' +
      '<div style="font-size:17px;font-weight:800;color:#111;margin-bottom:4px;">' + (isSignup ? 'Créer un compte' : 'Connexion') + '</div>' +
      '<div style="font-size:12.5px;color:#666;margin-bottom:20px;">Tes données te suivent sur tous tes appareils.</div>' +
      (errorMsg ? '<div style="background:#FCEBEB;color:#B33;font-size:12px;padding:9px 12px;border-radius:8px;margin-bottom:14px;">' + errorMsg + '</div>' : '') +
      (notice ? '<div style="background:#EEF4FC;color:#2F5FA0;font-size:12px;padding:9px 12px;border-radius:8px;margin-bottom:14px;">' + notice + '</div>' : '') +
      '<input id="sync-email" type="email" placeholder="Email" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #DEDEDE;border-radius:9px;font-size:13.5px;margin-bottom:10px;outline:none;">' +
      '<input id="sync-password" type="password" placeholder="Mot de passe" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #DEDEDE;border-radius:9px;font-size:13.5px;margin-bottom:16px;outline:none;">' +
      '<button id="sync-submit" style="width:100%;background:#E37DA6;color:#fff;border:none;border-radius:9px;padding:11px;font-size:13.5px;font-weight:700;cursor:pointer;margin-bottom:12px;">' + (isSignup ? 'Créer mon compte' : 'Se connecter') + '</button>' +
      '<div style="text-align:center;font-size:12.5px;color:#666;">' +
      (isSignup ? 'Déjà un compte ? ' : "Pas encore de compte ? ") +
      '<a id="sync-toggle" href="#" style="color:#E37DA6;font-weight:600;text-decoration:none;">' + (isSignup ? 'Se connecter' : 'Créer un compte') + '</a>' +
      '</div></div>';
  }

  function wireLoginForm(client, mode, errorMsg, notice) {
    setGateHtml(loginHtml(mode, errorMsg, notice));
    document.getElementById('sync-toggle').onclick = function (e) {
      e.preventDefault();
      wireLoginForm(client, mode === 'signup' ? 'signin' : 'signup');
    };
    document.getElementById('sync-submit').onclick = function () { submit(client, mode); };
    document.getElementById('sync-password').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') submit(client, mode);
    });
  }

  function submit(client, mode) {
    var email = document.getElementById('sync-email').value.trim();
    var password = document.getElementById('sync-password').value;
    if (!email || !password) { wireLoginForm(client, mode, 'Email et mot de passe obligatoires.'); return; }
    setGateHtml(loadingHtml('Un instant…'));

    var action = mode === 'signup'
      ? client.auth.signUp({ email: email, password: password })
      : client.auth.signInWithPassword({ email: email, password: password });

    action.then(function (res) {
      if (res.error) { wireLoginForm(client, mode, res.error.message); return; }
      if (mode === 'signup' && !res.data.session) {
        // Email confirmation is required on the Supabase project — no session yet.
        wireLoginForm(client, 'signin', null, 'Compte créé ! Vérifie ta boîte mail pour confirmer, puis connecte-toi.');
        return;
      }
      afterAuth(client, res.data.session);
    }).catch(function (err) {
      wireLoginForm(client, mode, (err && err.message) || 'Une erreur inattendue est survenue.');
    });
  }

  function mergeFromCloud(client, userId) {
    // Last-write-wins per key: compare each cloud row's timestamp against this
    // device's own record of when it last touched that key. Only pull if the
    // cloud value is genuinely newer (or this device has never seen the key at
    // all) — so a fresh session on device A never clobbers a very recent edit
    // just because device B happened to sync first, but a real update made on
    // another device still propagates here.
    var meta = getMeta();
    return client.from('kv_store').select('key,value,updated_at').eq('user_id', userId).then(function (res) {
      if (res.error) throw res.error;
      (res.data || []).forEach(function (row) {
        var localTs = meta[row.key] ? new Date(meta[row.key]).getTime() : -Infinity;
        var cloudTs = row.updated_at ? new Date(row.updated_at).getTime() : 0;
        if (cloudTs > localTs) {
          try {
            if (row.value && row.value.__co_tombstone__) {
              localStorage.removeItem(row.key);
            } else {
              localStorage.setItem(row.key, JSON.stringify(row.value));
            }
            meta[row.key] = row.updated_at || new Date().toISOString();
          } catch (e) {}
        }
      });
      try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
    });
  }

  function pushAllLocal(client, userId) {
    var rows = [];
    var meta = getMeta();
    var now = new Date().toISOString();
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (skipKey(key)) continue;
      var raw = localStorage.getItem(key), value;
      try { value = JSON.parse(raw); } catch (e) { value = raw; }
      rows.push({ user_id: userId, key: key, value: value, updated_at: now });
      meta[key] = now;
    }
    if (!rows.length) return Promise.resolve();
    return client.from('kv_store').upsert(rows).then(function (res) {
      if (res.error) throw res.error;
      try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
    });
  }

  function revealApp(session) {
    hideGate();
    window.__coUserEmail = session.user.email;
    window.__coUser = session.user;
    try { document.dispatchEvent(new CustomEvent('co-ready', { detail: session.user })); } catch (e) {}
    document.querySelectorAll('.co-account-email').forEach(function (el) {
      el.textContent = session.user.email;
    });
  }

  function afterAuth(client, session) {
    var hydrated = sessionStorage.getItem(HYDRATED_FLAG) === '1';
    if (!hydrated) {
      setGateHtml(loadingHtml('Synchronisation de tes données…'));
      // Pull whatever's genuinely newer from the cloud, then push the
      // (now up-to-date) local state back up so both sides converge.
      mergeFromCloud(client, session.user.id)
        .then(function () { return pushAllLocal(client, session.user.id); })
        .then(function () {
          sessionStorage.setItem(HYDRATED_FLAG, '1');
          location.reload();
        })
        .catch(function (err) {
          if (!hasLocalData()) {
            setGateHtml(errorHtml('Impossible de joindre la base de données. Vérifie que la table "kv_store" existe bien dans ton projet Supabase (voir supabase-setup.sql).<br><br><span style="color:#999;">' + (err && err.message ? err.message : '') + '</span>'));
            return;
          }
          // The service is unreachable (project paused/down), but this device
          // already has data from a previous session — don't lock the user
          // out of their own data. Reveal the app in a degraded/offline
          // state; the periodic sync loop will retry and reconcile once the
          // connection comes back.
          sessionStorage.setItem(HYDRATED_FLAG, '1');
          revealApp(session);
          setSyncStatus('Hors ligne : connexion au service impossible (' + (err && err.message ? err.message : 'inconnue') + ')');
          enableLiveSync(client, session.user.id);
        });
      return;
    }
    revealApp(session);
    setSyncStatus('En attente de modifications');
    enableLiveSync(client, session.user.id);
  }

  // Continuous two-way sync loop. Deliberately does NOT rely on intercepting
  // localStorage writes: every few seconds the ENTIRE localStorage is diffed
  // against the last-pushed snapshot and any change is pushed, no matter how
  // the app wrote it (setItem, bracket assignment, clear, code that captured
  // setItem before we patched it, …). Symmetrically, the cloud is re-pulled
  // periodically and whenever the tab becomes visible again — a long-lived
  // mobile Safari tab previously NEVER pulled after its first hydration, so
  // the phone kept showing stale data forever.
  function enableLiveSync(client, userId) {
    var origSet = localStorage.setItem.bind(localStorage);
    var origRemove = localStorage.removeItem.bind(localStorage);
    var pushInFlight = false;

    function takeSnapshot() {
      var snap = {};
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!skipKey(k)) snap[k] = localStorage.getItem(k);
      }
      return snap;
    }
    var lastSnapshot = takeSnapshot();

    function sweepAndPush() {
      if (pushInFlight) return;
      var snap = takeSnapshot();
      var now = new Date().toISOString();
      var rows = [];
      var meta = getMeta();
      Object.keys(snap).forEach(function (k) {
        if (lastSnapshot[k] === snap[k]) return;
        var value; try { value = JSON.parse(snap[k]); } catch (e) { value = snap[k]; }
        rows.push({ user_id: userId, key: k, value: value, updated_at: now });
        meta[k] = now;
      });
      Object.keys(lastSnapshot).forEach(function (k) {
        if (k in snap) return;
        // Tombstone instead of deleting the row outright, so another device
        // that still has this key learns it was removed instead of pushing
        // its stale copy back up.
        rows.push({ user_id: userId, key: k, value: { __co_tombstone__: true }, updated_at: now });
        meta[k] = now;
      });
      if (!rows.length) return;
      lastSnapshot = snap;
      try { origSet(META_KEY, JSON.stringify(meta)); } catch (e) {}
      setSyncStatus('Synchronisation…');
      pushWithRetry(rows, true);
    }

    // A session left open for hours (e.g. the computer sleeps) can have its
    // access token expire silently — every write then failed forever with no
    // visible sign. On any failure, refresh the session once and retry.
    function pushWithRetry(rows, allowRetry) {
      pushInFlight = true;
      client.from('kv_store').upsert(rows).then(function (res) {
        pushInFlight = false;
        if (res.error) {
          if (allowRetry) {
            client.auth.refreshSession().then(function () { pushWithRetry(rows, false); });
          } else {
            console.error('sync push failed', res.error);
            setSyncStatus('Erreur de synchro (' + fmtTime() + ') : ' + res.error.message);
          }
        } else {
          setSyncStatus('Synchronisé à ' + fmtTime());
        }
      }).catch(function (err) {
        pushInFlight = false;
        if (allowRetry) {
          client.auth.refreshSession().then(function () { pushWithRetry(rows, false); }).catch(function () {
            setSyncStatus('Erreur réseau (' + fmtTime() + ') : ' + ((err && err.message) || 'inconnue'));
          });
        } else {
          console.error('sync push failed', err);
          setSyncStatus('Erreur réseau (' + fmtTime() + ') : ' + ((err && err.message) || 'inconnue'));
        }
      });
    }

    function pullLatest(reloadIfChanged) {
      var meta = getMeta();
      client.from('kv_store').select('key,value,updated_at').eq('user_id', userId).then(function (res) {
        if (res.error) return;
        var applied = false;
        (res.data || []).forEach(function (row) {
          var localTs = meta[row.key] ? new Date(meta[row.key]).getTime() : -Infinity;
          var cloudTs = row.updated_at ? new Date(row.updated_at).getTime() : 0;
          if (cloudTs <= localTs) return;
          try {
            if (row.value && row.value.__co_tombstone__) origRemove(row.key);
            else origSet(row.key, JSON.stringify(row.value));
            meta[row.key] = row.updated_at;
            applied = true;
          } catch (e) {}
        });
        if (!applied) return;
        try { origSet(META_KEY, JSON.stringify(meta)); } catch (e) {}
        // Refresh the snapshot so the sweep doesn't immediately push the
        // pulled values back up with new (wrong) timestamps.
        lastSnapshot = takeSnapshot();
        setSyncStatus('Synchronisé à ' + fmtTime());
        // The app's UI reads localStorage only at startup, so reload to show
        // the fresh data — but only on the return-to-tab transition, never
        // under the user's feet while they're working.
        if (reloadIfChanged && !window.__coNoReload) location.reload();
      });
    }

    setInterval(sweepAndPush, 3000);
    setInterval(function () { pullLatest(false); }, 20000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') sweepAndPush();
      else pullLatest(true);
    });
    window.addEventListener('beforeunload', sweepAndPush);
    window.addEventListener('pagehide', sweepAndPush);

    window.__coSignOut = function () {
      sweepAndPush();
      client.auth.signOut().then(function () {
        sessionStorage.removeItem(HYDRATED_FLAG);
        location.reload();
      });
    };
  }

  function main() {
    if (!gate()) return; // safety: no-op if the host page forgot the gate div
    setGateHtml(loadingHtml());
    loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2')
      .then(function () {
        var client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        window.__coClient = client; // utilisé par École OS · Révisions (tables partagées rev_*)
        // With an expired token and an unreachable service, getSession keeps
        // retrying the refresh for a very long time: cap the wait.
        var timeout = new Promise(function (_, reject) {
          setTimeout(function () { reject(new Error('le service ne répond pas')); }, 10000);
        });
        return Promise.race([client.auth.getSession(), timeout]).then(function (res) {
          if (res.error) throw res.error;
          if (!res.data.session) { wireLoginForm(client, 'signin'); return; }
          afterAuth(client, res.data.session);
        });
      })
      .catch(function (err) {
        var cached = cachedAuthUser();
        if (cached && hasLocalData()) {
          // The service itself is unreachable (e.g. the Supabase project is
          // paused) but this device was already signed in and holds data:
          // open it offline instead of locking the user out. Edits stay local
          // and are merged on the next successful hydration (the hydrated
          // flag is deliberately left unset).
          revealApp({ user: cached });
          setSyncStatus('Hors ligne : service injoignable (' + ((err && err.message) || 'inconnue') + '). Tes modifs restent sur cet appareil.');
          return;
        }
        setGateHtml(errorHtml('La connexion au service a échoué.<br><br><span style="color:#999;">' + (err && err.message ? err.message : '') + '</span>'));
      });
  }

  // The supabase-js session saved on this device (sb-<ref>-auth-token), if any.
  function cachedAuthUser() {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf('sb-') !== 0 || k.indexOf('-auth-token') === -1) continue;
      try {
        var v = JSON.parse(localStorage.getItem(k));
        var user = v && (v.user || (v.currentSession && v.currentSession.user));
        if (user && user.email) return user;
      } catch (e) {}
    }
    return null;
  }

  main();
})();
