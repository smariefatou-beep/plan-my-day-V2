// Tenues — l'analyse des photos, faite sur l'appareil (aucune photo n'est envoyée ailleurs, rien à payer).
// 1) U-2-Netp (Apache 2.0) détoure le vêtement ; 2) Marqo FashionSigLIP (Apache 2.0) reconnaît le type.
// Les modèles viennent de Hugging Face la première fois, puis restent dans le cache du navigateur.
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
T.env.allowLocalModels = false;
const CUT = 'BritishWerewolf/U-2-Netp', TAG = 'Marqo/marqo-fashionSigLIP', S = 320;
const once = (fn) => { let p; return () => p || (p = fn().catch((e) => { p = null; throw e; })); };
// Avec la carte graphique quand l'appareil le permet (0,1 s par photo), sinon sans (2 à 3 s).
async function vision() {
  const ad = navigator.gpu && await navigator.gpu.requestAdapter().catch(() => null);
  if (ad) try { return await T.SiglipVisionModel.from_pretrained(TAG, { dtype: 'q4', device: 'webgpu' }); } catch (e) { /* on continue sans */ }
  return T.SiglipVisionModel.from_pretrained(TAG, { dtype: 'q4', device: 'wasm' });
}
const cutter = once(() => T.AutoModel.from_pretrained(CUT, { config: { model_type: 'custom' }, dtype: 'fp32' }));
const tagger = once(async () => {
  const [labels, proc, model] = await Promise.all([
    fetch('vision-labels.json').then((r) => { if (!r.ok) throw new Error('étiquettes'); return r.json(); }),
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
  return { data: big.data, share: area / n };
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
  const out = { id: d.id }, w = d.w, h = d.h, n = w * h, rgb = new Uint8ClampedArray(n * 3);
  for (let i = 0; i < n; i++) { rgb[i * 3] = d.px[i * 4]; rgb[i * 3 + 1] = d.px[i * 4 + 1]; rgb[i * 3 + 2] = d.px[i * 4 + 2]; }
  let img = new T.RawImage(rgb, w, h, 3);
  try {
    const m = await mask(img);
    // Presque rien ou presque tout gardé : le détourage a raté, la photo reste entière.
    if (m.share > 0.02 && m.share < 0.93) {
      out.mask = m.data;
      const white = new Uint8ClampedArray(n * 3);
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) white[i * 3 + c] = 255 + (rgb[i * 3 + c] - 255) * m.data[i] / 255;
      img = new T.RawImage(white, w, h, 3);
    }
  } catch (e) { out.cutError = String(e && e.message || e); }
  try { out.tag = await tag(img); } catch (e) { out.tagError = String(e && e.message || e); }
  postMessage(out);
}
