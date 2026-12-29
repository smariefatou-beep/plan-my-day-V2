// Content OS — Data layer. localStorage-backed, same export/import philosophy as Plan the Day.

const CO_PREFIX = 'contentos_';
const CO_KEYS = ['ideas', 'videos', 'hooks', 'creators', 'experiments', 'reports', 'inspirations', 'settings'];

const STAGES = [
  { key: 'idea', label: 'Idea' },
  { key: 'research', label: 'Research' },
  { key: 'script', label: 'Script' },
  { key: 'filming', label: 'To film' },
  { key: 'editing', label: 'Editing' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'published', label: 'Published' },
];

const PRIORITIES = [
  { key: 'green', label: 'Green · 3 days', short: 'Urgent' },
  { key: 'yellow', label: 'Yellow · this week', short: 'This week' },
  { key: 'red', label: 'Red · later', short: 'Later' },
];

const STATUSES = [
  { key: 'todo', label: 'To do' },
  { key: 'planned', label: 'Planned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

// Names saved in French by the first versions, shown in English.
const CO_WORDS = { 'Voyage': 'Travel', 'Productivité': 'Productivity', 'Études': 'Studies', 'Personnel': 'Personal', 'Matériel': 'Gear', 'Erreur': 'Mistake', 'Curiosité': 'Curiosity' };
function coLabel(v) { return CO_WORDS[v] || v || ''; }
function coGenId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------------------------------------------------------------------------
// Workspaces ("comptes") — every data key below is scoped to the active
// workspace. Workspace metadata itself lives outside that scope.
// ---------------------------------------------------------------------------
function coRawLoad(key, def) {
  try { const v = localStorage.getItem(CO_PREFIX + key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
}
function coRawSave(key, val) {
  try { localStorage.setItem(CO_PREFIX + key, JSON.stringify(val)); } catch (e) {}
}
function coGetWorkspaces() { return coRawLoad('workspaces', []); }
function coGetActiveWorkspaceId() { return coRawLoad('active_workspace', null); }
function coSwitchWorkspace(id) { coRawSave('active_workspace', id); }
function coAddWorkspace(name, emoji) {
  const workspaces = coGetWorkspaces();
  const id = coGenId();
  workspaces.push({ id, name: name || 'New account', emoji: emoji || '📁' });
  coRawSave('workspaces', workspaces);
  // a fresh workspace starts empty — mark it seeded so the demo content never runs into it
  localStorage.setItem(CO_PREFIX + 'ws_' + id + '_' + '_seeded', JSON.stringify(true));
  return id;
}
function coRenameWorkspace(id, name) {
  coRawSave('workspaces', coGetWorkspaces().map(w => w.id === id ? { ...w, name } : w));
}
function coDeleteWorkspace(id) {
  const workspaces = coGetWorkspaces();
  if (workspaces.length <= 1) return false;
  [...CO_KEYS, '_seeded'].forEach(k => localStorage.removeItem(CO_PREFIX + 'ws_' + id + '_' + k));
  const remaining = workspaces.filter(w => w.id !== id);
  coRawSave('workspaces', remaining);
  if (coGetActiveWorkspaceId() === id) coSwitchWorkspace(remaining[0].id);
  return true;
}
// First-ever load: create a default workspace, migrating any pre-workspace
// data (from before this feature existed) so nothing already saved is lost.
function coEnsureWorkspace() {
  const existing = coRawLoad('workspaces', null);
  if (existing && existing.length) {
    if (existing.some(w => w.id === coGetActiveWorkspaceId())) return;
    // No known account chosen on this device: open the first one, and bring in what had been saved without an account.
    const id = existing[0].id;
    coSwitchWorkspace(id);
    CO_KEYS.forEach(k => {
      const from = CO_PREFIX + 'ws_null_' + k, to = CO_PREFIX + 'ws_' + id + '_' + k, lost = localStorage.getItem(from);
      if (lost === null) return;
      try {
        const x = JSON.parse(lost), mine = JSON.parse(localStorage.getItem(to) || 'null');
        if (mine === null) localStorage.setItem(to, lost);
        else if (Array.isArray(x) && Array.isArray(mine)) localStorage.setItem(to, JSON.stringify(mine.concat(x.filter(y => !mine.some(m => m.id === y.id)))));
        localStorage.removeItem(from);
      } catch (e) {}
    });
    return;
  }
  const id = coGenId();
  let hadLegacyData = false;
  CO_KEYS.forEach(k => {
    const legacy = localStorage.getItem(CO_PREFIX + k);
    if (legacy !== null) {
      hadLegacyData = true;
      localStorage.setItem(CO_PREFIX + 'ws_' + id + '_' + k, legacy);
      localStorage.removeItem(CO_PREFIX + k);
    }
  });
  localStorage.removeItem(CO_PREFIX + '_seeded');
  // content already exists (demo seed or real edits) — never seed on top of it
  if (hadLegacyData) localStorage.setItem(CO_PREFIX + 'ws_' + id + '_' + '_seeded', JSON.stringify(true));
  coRawSave('workspaces', [{ id, name: 'Personal', emoji: '👤' }]);
  coRawSave('active_workspace', id);
}

function coStorageKey(key) { return CO_PREFIX + 'ws_' + coGetActiveWorkspaceId() + '_' + key; }
function coLoad(key, def) {
  try {
    const v = localStorage.getItem(coStorageKey(key));
    return v ? JSON.parse(v) : def;
  } catch (e) { return def; }
}
function coSave(key, val) {
  try { localStorage.setItem(coStorageKey(key), JSON.stringify(val)); } catch (e) {}
}

function coStore(key) {
  return {
    getAll() { return coLoad(key, []); },
    get(id) { return coLoad(key, []).find(x => x.id === id) || null; },
    add(obj) {
      const all = coLoad(key, []);
      const item = Object.assign({ id: coGenId(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, obj);
      all.unshift(item);
      coSave(key, all);
      return item;
    },
    update(id, patch) {
      const all = coLoad(key, []);
      const idx = all.findIndex(x => x.id === id);
      if (idx === -1) return null;
      all[idx] = Object.assign({}, all[idx], patch, { updatedAt: new Date().toISOString() });
      coSave(key, all);
      return all[idx];
    },
    remove(id) {
      const all = coLoad(key, []).filter(x => x.id !== id);
      coSave(key, all);
    },
  };
}

const IdeasStore = coStore('ideas');
const VideosStore = coStore('videos');
const HooksStore = coStore('hooks');
const CreatorsStore = coStore('creators');
const ExperimentsStore = coStore('experiments');
const ReportsStore = coStore('reports');
const InspirationsStore = coStore('inspirations');

function coGetSettings() {
  return coLoad('settings', {
    projectName: 'Content OS',
    subscriberGoal: 11000,
    categories: ['Business', 'Lifestyle', 'Podcast', 'Mindset', 'Travel', 'Productivity', 'Studies', 'Personal'],
  });
}
function coSaveSettings(patch) {
  const s = Object.assign({}, coGetSettings(), patch);
  coSave('settings', s);
  return s;
}

// ---------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------
// The first versions filled an empty account with invented examples. Those never touched since are taken out, once.
// A copy stays in 'contentos_ws_<id>_examples'.
const CO_EXAMPLES = {
  ideas: ['title', ['3 erreurs que je faisais en freelance', 'Une journée dans ma vie à Paris', 'Extrait podcast sur la discipline', 'Ma méthode de planification hebdo', "Pourquoi j'ai arrêté de me comparer", 'Routine du matin en 5 étapes']],
  videos: ['title', ['Ma vraie routine productive', 'Routine du matin en 5 étapes', "Comment j'organise ma semaine", 'Mon setup de tournage']],
  hooks: ['text', ["Et si tout ce qu'on t'a appris sur X était faux ?", "J'ai perdu 2 ans à cause de cette erreur.", 'Personne ne te dit ça sur...']],
  creators: ['name', ['Ava Martin', 'Lucas Perrin', 'Sofia Renard']],
  experiments: ['title', ['Publier à 18h au lieu de 12h', 'Sous-titres animés vs statiques', 'Hook question vs hook statistique']],
  reports: ['comment', ['Le format storytime a beaucoup mieux performé cette semaine.', 'Moins de constance cette semaine, à corriger.', 'Meilleure semaine du mois grâce au hook question.']],
  inspirations: ['description', ['Format "POV" très partagé', 'Transition texte → visage', 'Hook "Personne ne te dit ça"']],
};
function coRemoveExamples() {
  coGetWorkspaces().forEach(w => {
    const key = k => CO_PREFIX + 'ws_' + w.id + '_' + k, out = {};
    if (localStorage.getItem(key('examples'))) return;
    Object.keys(CO_EXAMPLES).forEach(k => {
      let all; try { all = JSON.parse(localStorage.getItem(key(k)) || '[]'); } catch (e) { return; }
      const [field, titles] = CO_EXAMPLES[k];
      const old = all.filter(x => titles.includes(x[field]) && Math.abs(new Date(x.updatedAt) - new Date(x.createdAt)) < 2000);
      if (!old.length) return;
      out[k] = old; localStorage.setItem(key(k), JSON.stringify(all.filter(x => !old.includes(x))));
    });
    if (Object.keys(out).length) localStorage.setItem(key('examples'), JSON.stringify(out));
  });
}

// ---------------------------------------------------------------------------
// Export / Import / Reset — same UX as Plan the Day.
// ---------------------------------------------------------------------------
function coExportAllData() {
  const snapshot = { _app: 'ContentOS', _version: 1, _exported: new Date().toISOString() };
  CO_KEYS.forEach(k => { snapshot[k] = coLoad(k, k === 'settings' ? {} : []); });
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'content-os-export-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function coImportDataFromFile(file, onDone) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      CO_KEYS.forEach(k => { if (k in data) coSave(k, data[k]); });
      if (onDone) onDone(true);
    } catch (e) {
      if (onDone) onDone(false);
    }
  };
  reader.readAsText(file);
}

function coResetAllData() {
  CO_KEYS.forEach(k => localStorage.removeItem(coStorageKey(k)));
  coSave('_seeded', true); // wipe to genuinely empty — do not re-seed demo content
}

coEnsureWorkspace();
