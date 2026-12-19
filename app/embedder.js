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
  // canvases: array van 224x224 canvassen -> array van Float32Array (L2-genormaliseerd)
  function embed(canvases) {
    return tf.tidy(() => {
      const x = tf.stack(canvases.map(c => tf.browser.fromPixels(c))).toFloat().div(255);
      let f = model.predict(x);
      f = f.div(f.norm('euclidean', 1, true).add(1e-8));
      const arr = f.dataSync(), d = f.shape[1], out = [];
      for (let i = 0; i < canvases.length; i++) out.push(arr.slice(i * d, (i + 1) * d));
      return out;
    });
  }
  // vierkante uitsnede rond een doos (in bronpixels), geschaald naar 224
  function cropTo224(src, cx, cy, side, rot, flip) {
    const c = document.createElement('canvas'); c.width = c.height = 224;
    const g = c.getContext('2d');
    g.translate(112, 112); if (rot) g.rotate(rot * Math.PI / 2); if (flip) g.scale(-1, 1);
    g.drawImage(src, cx - side / 2, cy - side / 2, side, side, -112, -112, 224, 224);
    return c;
  }
  root.ShellEmbedder = { load, embed, cropTo224 };
})(window);
