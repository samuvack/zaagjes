// Lineaire kop (logistische regressie) bovenop de MobileNet-kenmerken.
// Startkennis komt uit seeds.json; eigen voorbeelden (tikken in de app) wegen zwaarder.
(function (root) {
  const OWN_WEIGHT = 3;
  const KEY = 'zaagjes.voorbeelden.v1';
  let seed = null;           // {dim, X: Float32Array[], y: number[]}
  let w = null, b = 0;       // huidige kop
  let w0 = null, b0 = 0;     // kop getraind op enkel de startvoorbeelden
  let own = [];              // [{y, v: number[], thumb, t}]

  function b64ToInt8(s) {
    const bin = atob(s), out = new Int8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = (bin.charCodeAt(i) << 24) >> 24;
    return out;
  }

  async function load(base) {
    const j = await (await fetch(base + 'models/seeds.json')).json();
    const q = b64ToInt8(j.vecs), X = [];
    for (let i = 0; i < j.y.length; i++) {
      const v = new Float32Array(j.dim), s = j.scales[i];
      for (let k = 0; k < j.dim; k++) v[k] = q[i * j.dim + k] * s;
      X.push(v);
    }
    seed = { dim: j.dim, X, y: j.y, sw: j.sw };
    w0 = Float32Array.from(j.w); b0 = j.b; w = w0; b = b0;
    try { own = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { own = []; }
    retrain();
    return { seeds: j.y.length, own: own.length };
  }

  function prob(v) {
    let s = b;
    for (let k = 0; k < v.length; k++) s += w[k] * v[k];
    return 1 / (1 + Math.exp(-s));
  }

  // zelfde algoritme als tools/build_seeds.py (gewogen, L2, batch-gradiëntdaling)
  function retrain(iters = 120, lr = 0.5, l2 = 1e-3) { // start vanaf de startkop: snel én reset/undo blijven zuiver
    if (!own.length) { w = w0; b = b0; return; }
    const X = seed.X.slice(), y = seed.y.slice(), sw = seed.sw.slice();
    for (const o of own) { X.push(Float32Array.from(o.v)); y.push(o.y); sw.push(OWN_WEIGHT); }
    // klassen in evenwicht
    let wp = 0, wn = 0;
    for (let i = 0; i < y.length; i++) (y[i] ? (wp += sw[i]) : (wn += sw[i]));
    const cw = y.map((yy, i) => sw[i] * (yy ? 1 : wp / Math.max(wn, 1e-6)));
    const W = cw.reduce((a, c) => a + c, 0), d = seed.dim, n = X.length;
    const ww = Float32Array.from(w0); let bb = b0;
    const g = new Float32Array(d);
    for (let it = 0; it < iters; it++) {
      g.fill(0); let gb = 0;
      for (let i = 0; i < n; i++) {
        const x = X[i]; let s = bb;
        for (let k = 0; k < d; k++) s += ww[k] * x[k];
        const e = (1 / (1 + Math.exp(-s)) - y[i]) * cw[i];
        gb += e;
        for (let k = 0; k < d; k++) g[k] += e * x[k];
      }
      for (let k = 0; k < d; k++) ww[k] -= lr * (g[k] / W + l2 * ww[k]);
      bb -= lr * gb / W;
    }
    w = ww; b = bb;
  }

  function addExample(v, y, thumb) {
    own.push({ y: y ? 1 : 0, v: Array.from(v, x => +x.toFixed(4)), thumb, t: Date.now() });
    save(); retrain();
  }
  function undo() { own.pop(); save(); retrain(); }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(own)); }
    catch (e) { // te vol: oudste miniaturen weglaten
      own.forEach((o, i) => { if (i < own.length - 50) o.thumb = null; });
      localStorage.setItem(KEY, JSON.stringify(own));
    }
  }
  function exportJSON() { return JSON.stringify({ versie: 1, dim: seed.dim, voorbeelden: own }); }
  function importJSON(txt) {
    const j = JSON.parse(txt);
    if (j.dim !== seed.dim || !Array.isArray(j.voorbeelden)) throw new Error('Ongeldig bestand');
    own = own.concat(j.voorbeelden.filter(o => Array.isArray(o.v) && o.v.length === seed.dim));
    save(); retrain(); return own.length;
  }
  function reset() { own = []; save(); retrain(); }
  function counts() {
    return { ja: own.filter(o => o.y).length, nee: own.filter(o => !o.y).length };
  }
  root.ShellClassifier = { load, prob, addExample, undo, exportJSON, importJSON, reset, counts };
})(window);
