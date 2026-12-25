// Tenues — l'analyse des photos, faite sur l'appareil (aucune photo n'est envoyée ailleurs, rien à payer).
// 1) U-2-Netp (Apache 2.0) détoure le vêtement ; 2) Marqo FashionSigLIP (Apache 2.0) reconnaît le type.
// Les modèles viennent de Hugging Face la première fois, puis restent dans le cache du navigateur.
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
T.env.allowLocalModels = false;
const CUT = 'BritishWerewolf/U-2-Netp', TAG = 'Marqo/marqo-fashionSigLIP', S = 320;
let told = 0;
const progress_callback = (p) => { if (p.status === 'progress' && p.total > 1e6 && Date.now() - told > 400) { told = Date.now(); postMessage({ progress: Math.round(100 * p.loaded / p.total) }); } };
const once = (fn) => { let p; return () => p || (p = fn().catch((e) => { p = null; throw e; })); };
// Avec la carte graphique quand l'appareil le permet (0,1 s par photo), sinon sans (2 à 3 s).
async function vision() {
  const ad = navigator.gpu && await navigator.gpu.requestAdapter().catch(() => null);
  if (ad) try { return await T.SiglipVisionModel.from_pretrained(TAG, { dtype: 'q4', device: 'webgpu', progress_callback }); } catch (e) { /* on continue sans */ }
  return T.SiglipVisionModel.from_pretrained(TAG, { dtype: 'q4', device: 'wasm', progress_callback });
}
const cutter = once(() => T.AutoModel.from_pretrained(CUT, { config: { model_type: 'custom' }, dtype: 'fp32', progress_callback }));
const tagger = once(async () => {
  const [labels, proc, model] = await Promise.all([
    fetch('vision-labels.json?v=2').then((r) => { if (!r.ok) throw new Error('étiquettes'); return r.json(); }),
    T.AutoProcessor.from_pretrained(TAG), vision()]);
  return { labels, proc, model };
});

const step = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

async function mask(img) {
  const model = await cutter(), n = S * S, r = await img.clone().resize(S, S), a = new Float32Array(3 * n);
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) a[c * n + i] = (r.data[i * 3 + c] / 255 - mean[c]) / std[c];
  const name = Object.values(model.sessions)[0].inputNames[0];
  const y = Object.values(await model({ [name]: new T.Tensor('float32', a, [1, 3, S, S]) }))[0].data;
  let lo = 1e9, hi = -1e9; for (const v of y) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const p = new Float32Array(n); for (let i = 0; i < n; i++) p[i] = (y[i] - lo) / (hi - lo || 1);
  holes(p);
  const u = new Uint8ClampedArray(n); let area = 0;
  for (let i = 0; i < n; i++) { u[i] = 255 * step(p[i], 0.4, 0.75); if (u[i] > 127) area++; }
  const big = await new T.RawImage(u, S, S, 1).resize(img.width, img.height);
  const data = Uint8ClampedArray.from(big.data);
  plain(img, data); crumbs(data, img.width, img.height);
  let kept = 0; for (const v of data) if (v > 127) kept++;
  return { data, share: Math.min(area / n, kept / data.length) || 0 };
}
// Remplit une zone de proche en proche ; ok(i) dit si le pixel en fait partie.
function flood(starts, w, h, seen, ok) {
  const q = []; for (const s of starts) if (!seen[s] && ok(s)) { seen[s] = 1; q.push(s); }
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % w;
    if (x && !seen[i - 1] && ok(i - 1)) { seen[i - 1] = 1; q.push(i - 1); }
    if (x < w - 1 && !seen[i + 1] && ok(i + 1)) { seen[i + 1] = 1; q.push(i + 1); }
    if (i >= w && !seen[i - w] && ok(i - w)) { seen[i - w] = 1; q.push(i - w); }
    if (i < w * (h - 1) && !seen[i + w] && ok(i + w)) { seen[i + w] = 1; q.push(i + w); }
  }
  return q;
}
// Fond vraiment uni (photo de boutique, drap blanc) : on suit la couleur du fond au pixel près,
// ce qui garde les détails fins que le modèle perd, comme une anse ou une branche de lunettes.
function plain(img, m) {
  const w = img.width, h = img.height, d = img.data, edge = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const med = [0, 1, 2].map((c) => edge.map((i) => d[i * 3 + c]).sort((a, b) => a - b)[edge.length >> 1]);
  const far = (i) => Math.abs(d[i * 3] - med[0]) + Math.abs(d[i * 3 + 1] - med[1]) + Math.abs(d[i * 3 + 2] - med[2]);
  if (edge.filter((i) => far(i) < 18).length < edge.length * 0.93) return;
  const bg = new Uint8Array(w * h); flood(edge, w, h, bg, (i) => far(i) < 36);
  for (let i = 0; i < m.length; i++) if (!bg[i]) m[i] = Math.max(m[i], Math.min(255, far(i) * 2.2)); else if (far(i) < 12) m[i] = 0;
}
// Enlève les miettes : les petits morceaux isolés, loin derrière le plus grand.
function crumbs(m, w, h) {
  const seen = new Uint8Array(m.length), parts = [];
  for (let s = 0; s < m.length; s++) if (!seen[s] && m[s] > 40) parts.push(flood([s], w, h, seen, (i) => m[i] > 40));
  const max = parts.reduce((a, p) => Math.max(a, p.length), 0);
  for (const p of parts) if (p.length < max * 0.02) for (const i of p) m[i] = 0;
  for (let i = 0; i < m.length; i++) if (!seen[i]) m[i] = 0;
}
// Rebouche les petits trous au milieu du vêtement (rayures claires, imprimés) ; les grands, comme l'anse d'un sac, restent.
function holes(p) {
  const seen = new Uint8Array(S * S);
  for (let s = 0; s < p.length; s++) {
    if (seen[s] || p[s] >= 0.5) continue;
    const q = [s]; let edge = false; seen[s] = 1;
    for (let k = 0; k < q.length; k++) {
      const i = q[k], x = i % S, y = (i / S) | 0;
      if (!x || !y || x === S - 1 || y === S - 1) { edge = true; }
      for (const j of [x && i - 1, x < S - 1 && i + 1, y && i - S, y < S - 1 && i + S]) if (j !== false && j !== 0 && !seen[j] && p[j] < 0.5) { seen[j] = 1; q.push(j); }
    }
    if (!edge && q.length < S * S * 0.012) for (const i of q) p[i] = 1;
  }
}

async function tag(img) {
  const { labels, proc, model } = await tagger(), o = await model(await proc(img)), v = Array.from((o.image_embeds || o.pooler_output).data);
  const len = Math.hypot(...v), pick = (keys) => {
    const r = keys.map((k) => { const b = atob(labels[k]); let d = 0, m = 0; for (let i = 0; i < b.length; i++) { const x = (b.charCodeAt(i) << 24) >> 24; d += x * v[i]; m += x * x; } return [k, 100 * d / len / Math.sqrt(m)]; });
    const top = Math.max(...r.map((x) => x[1])); let z = 0; r.forEach((x) => { x[1] = Math.exp(x[1] - top); z += x[1]; });
    return r.map((x) => [x[0], x[1] / z]).sort((a, b) => b[1] - a[1]);
  };
  const keys = Object.keys(labels), types = pick(keys.filter((k) => k[0] !== '_')), cats = {};
  types.forEach(([k, s]) => { const c = k.split('.')[0]; cats[c] = (cats[c] || 0) + s; });
  // La famille d'abord (haut, bas, chaussures…), puis le type le plus probable dans cette famille.
  const cat = Object.keys(cats).sort((a, b) => cats[b] - cats[a])[0], best = types.find((t) => t[0].startsWith(cat + '.'));
  return { cat, sub: best[0].split('.')[1], sure: cats[cat], motif: pick(keys.filter((k) => k[0] === '_')).find((x) => x[0] === '_motif')[1] };
}

let line = Promise.resolve();
onmessage = ({ data: d }) => { line = line.then(() => run(d)); };
async function run(d) {
  try {
    const n = d.w * d.h, rgb = new Uint8ClampedArray(n * 3);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = d.px[i * 4 + c];
    const img = new T.RawImage(rgb, d.w, d.h, 3);
    if (d.what === 'tag') return postMessage({ id: d.id, tag: await tag(img) });
    const m = await mask(img);
    // Presque rien ou presque tout gardé : le détourage a raté, la photo reste entière.
    postMessage({ id: d.id, mask: m.share > 0.02 && m.share < 0.93 ? m.data : null });
  } catch (e) { postMessage({ id: d.id, error: String(e && e.message || e) }); }
}
