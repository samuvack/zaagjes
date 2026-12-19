// MobileNet v2 kenmerkvector (1280) voor schelp-uitsnedes. Vereist tf.min.js.
(function (root) {
  let model = null;
  async function load(base) {
    if (model) return model;
    try { await tf.setBackend('webgl'); } catch (e) {}
    await tf.ready();
    model = await tf.loadGraphModel(base + 'models/mnv2/model.json');
    tf.tidy(() => model.predict(tf.zeros([1, 224, 224, 3])));
    return model;
  }
  function features(canvases) {
    return tf.tidy(() => {
      const x = tf.stack(canvases.map(c => tf.browser.fromPixels(c))).toFloat().div(255);
      const f = model.predict(x);
      return f.div(f.norm('euclidean', 1, true).add(1e-8));
    });
  }
  function split(arr, n, d) { const out = []; for (let i = 0; i < n; i++) out.push(arr.slice(i * d, (i + 1) * d)); return out; }
  // canvases: array van 224x224 canvassen -> array van Float32Array (L2-genormaliseerd)
  function embed(canvases) {
    const f = features(canvases); const arr = f.dataSync(), d = f.shape[1]; f.dispose();
    return split(arr, canvases.length, d);
  }
  // zelfde, maar blokkeert de pagina niet terwijl de GPU rekent (gebruikt in de app)
  async function embedAsync(canvases) {
    const f = features(canvases); const d = f.shape[1];
    try { return split(await f.data(), canvases.length, d); } finally { f.dispose(); }
  }
  // vierkante uitsnede rond een doos (in bronpixels), geschaald naar 224
  // target: optioneel een bestaand canvas hergebruiken (iOS Safari loopt vast op duizenden nieuwe canvassen)
  function cropTo224(src, cx, cy, side, rot, flip, target) {
    const c = target || document.createElement('canvas'); c.width = c.height = 224;
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 224, 224);
    g.translate(112, 112); if (rot) g.rotate(rot * Math.PI / 2); if (flip) g.scale(-1, 1);
    g.drawImage(src, cx - side / 2, cy - side / 2, side, side, -112, -112, 224, 224);
    return c;
  }
  root.ShellEmbedder = { load, embed, embedAsync, cropTo224 };
})(window);
