// Zaagjeszoeker: camera -> kandidaten (detector.js) -> MobileNet-kenmerken -> lineaire kop -> kaders.
(() => {
  const VERSIE = 'v5';
  const $ = id => document.getElementById(id);
  const video = $('video'), overlay = $('overlay'), ctx = overlay.getContext('2d');
  const small = document.createElement('canvas'), sctx = small.getContext('2d', { willReadFrequently: true });
  const SMALL = 480, MAX_KANDIDATEN = 10, MIN_INTERVAL = 110; // ms tussen analyses: houdt de knoppen vlot
  const pool = Array.from({ length: MAX_KANDIDATEN }, () => { const c = document.createElement('canvas'); c.width = c.height = 224; return c; });
  const tikCanvas = document.createElement('canvas');
  addEventListener('error', e => toonFout(e.message));
  addEventListener('unhandledrejection', e => toonFout(e.reason && e.reason.message || String(e.reason)));
  function toonFout(m) { const st = document.getElementById('status'); if (st) st.textContent = 'fout: ' + m; }
  const instel = Object.assign({ drempel: 0.6, toonAlle: false, tril: true },
    JSON.parse(localStorage.getItem('zaagjes.instel') || '{}'));
  const bewaarInstel = () => localStorage.setItem('zaagjes.instel', JSON.stringify(instel));

  let tracks = [], nextId = 1, running = false, paused = false, klaar = false;
  let fps = 0, lastT = performance.now(), gekozen = null;

  // ---------- opstart ----------
  const modelsKlaar = (async () => {
    const base = new URL('.', location.href).href;
    await ShellEmbedder.load(base);
    const info = await ShellClassifier.load(base);
    klaar = true; toonGeleerd();
    return info;
  })().catch(e => { $('fout').textContent = 'Model laden mislukt: ' + e.message; throw e; });

  $('startKnop').onclick = async () => {
    $('fout').textContent = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      video.srcObject = stream; await video.play();
      const track = stream.getVideoTracks()[0];
      try { await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}
      $('start').style.display = 'none';
      $('status').textContent = 'model laden…';
      await modelsKlaar;
      running = true; loop(); analyseLus();
    } catch (e) {
      $('fout').textContent = e.name === 'NotAllowedError'
        ? 'Geen toegang tot de camera. Sta de camera toe in je browserinstellingen en probeer opnieuw.'
        : 'Camera starten mislukt: ' + e.message;
    }
  };

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');

  // ---------- geometrie: videopixels <-> scherm (object-fit: cover) ----------
  function view() {
    const W = innerWidth, H = innerHeight, vw = video.videoWidth, vh = video.videoHeight;
    const s = Math.max(W / vw, H / vh);
    return { W, H, s, ox: (W - vw * s) / 2, oy: (H - vh * s) / 2 };
  }
  function resizeOverlay() {
    const d = devicePixelRatio || 1;
    overlay.width = innerWidth * d; overlay.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', resizeOverlay); resizeOverlay();

  // ---------- lussen: tekenen (elk schermbeeld, licht) en analyseren (apart, met pauzes) ----------
  function loop() {
    if (!running) return;
    teken();
    requestAnimationFrame(loop);
  }
  const slaap = ms => new Promise(r => setTimeout(r, ms));
  const menuOpen = () => $('menu').classList.contains('open') || document.hidden;
  async function analyseLus() {
    while (running) {
      const t0 = performance.now();
      if (!paused && !menuOpen() && video.readyState >= 2) {
        try { await verwerk(); } catch (e) { toonFout(e.message); }
        const t = performance.now(); fps = 0.8 * fps + 0.2 * (1000 / (t - lastT)); lastT = t;
        $('status').textContent = `${VERSIE} · ${fps.toFixed(1)} analyses/s`;
      }
      await slaap(Math.max(15, MIN_INTERVAL - (performance.now() - t0)));
    }
  }

  async function verwerk() {
    const vw = video.videoWidth, vh = video.videoHeight, k = SMALL / Math.max(vw, vh);
    const sw = Math.round(vw * k), sh = Math.round(vh * k);
    if (small.width !== sw || small.height !== sh) { small.width = sw; small.height = sh; }
    sctx.drawImage(video, 0, 0, small.width, small.height);
    const det = ShellDetector.detect(sctx.getImageData(0, 0, small.width, small.height), { maxBoxes: MAX_KANDIDATEN });
    // naar videopixels
    const boxes = det.map(d => ({ cx: (d.x + d.w / 2) / k, cy: (d.y + d.h / 2) / k, w: d.w / k, h: d.h / k }));
    const vecs = boxes.length ? await ShellEmbedder.embedAsync(boxes.map((b, i) => ShellEmbedder.cropTo224(video, b.cx, b.cy, 1.3 * Math.max(b.w, b.h), 0, 0, pool[i]))) : [];
    if (paused) return; // tijdens het rekenen gepauzeerd: bevroren kaders niet overschrijven
    boxes.forEach((b, i) => { b.v = vecs[i]; b.p = ShellClassifier.prob(vecs[i]); });
    volg(boxes);
  }

  // eenvoudige tracker: dichtstbijzijnde centrum, probabiliteit uitvlakken tegen flikkeren
  function volg(boxes) {
    tracks.forEach(t => t.miss++);
    for (const b of boxes) {
      let best = null, bd = Infinity;
      for (const t of tracks) {
        if (t.miss === 0) continue;
        const d = Math.hypot(t.cx - b.cx, t.cy - b.cy);
        if (d < 0.7 * Math.max(t.w, t.h, b.w, b.h) && d < bd) { bd = d; best = t; }
      }
      if (best) {
        Object.assign(best, { cx: b.cx, cy: b.cy, w: 0.5 * best.w + 0.5 * b.w, h: 0.5 * best.h + 0.5 * b.h, v: b.v, miss: 0 });
        best.p = 0.55 * b.p + 0.45 * best.p; best.hits++;
      } else tracks.push({ ...b, id: nextId++, miss: 0, hits: 1, gemeld: false });
    }
    tracks = tracks.filter(t => t.miss <= 3);
    for (const t of tracks) {
      if (!t.gemeld && t.hits >= 2 && t.p >= instel.drempel) {
        t.gemeld = true;
        if (instel.tril && navigator.vibrate) navigator.vibrate(40);
      }
    }
  }

  function teken() {
    const { W, H, s, ox, oy } = view();
    ctx.clearRect(0, 0, W, H);
    let n = 0;
    for (const t of tracks) {
      if (t.miss > 1) continue;
      const x = ox + (t.cx - t.w / 2) * s, y = oy + (t.cy - t.h / 2) * s, w = t.w * s, h = t.h * s;
      const ja = t.p >= instel.drempel && t.hits >= 2;
      const zichtbaar = x + w > 0 && y + h > 0 && x < W && y < H;
      if (!zichtbaar) continue;
      if (ja) n++;
      if (!ja && !instel.toonAlle && t !== gekozen) continue;
      const pad = 6;
      ctx.lineWidth = ja ? 4 : 2;
      ctx.strokeStyle = t === gekozen ? '#f0c419' : ja ? '#35e07a' : 'rgba(255,255,255,.45)';
      ctx.beginPath(); ctx.roundRect(x - pad, y - pad, w + 2 * pad, h + 2 * pad, 10); ctx.stroke();
      if (ja || t === gekozen) {
        const label = `${Math.round(t.p * 100)}%`;
        ctx.font = '600 14px system-ui'; const tw = ctx.measureText(label).width;
        ctx.fillStyle = ja ? '#35e07a' : '#f0c419';
        ctx.beginPath(); ctx.roundRect(x - pad, y - pad - 22, tw + 12, 20, 6); ctx.fill();
        ctx.fillStyle = '#062'; if (!ja) ctx.fillStyle = '#111';
        ctx.fillText(label, x - pad + 6, y - pad - 7);
      }
    }
    $('teller').firstChild.nodeValue = n + ' ';
  }

  // ---------- pauze & leren ----------
  function zetPauze(p) {
    paused = p;
    $('pauze').textContent = p ? '▶ Verder' : '⏸ Pauze';
    $('pauze').classList.toggle('actief', p);
    if (p) video.pause(); else { video.play(); sluitSheet(); }
  }
  $('pauze').onclick = () => zetPauze(!paused);

  overlay.addEventListener('click', ev => {
    if (!klaar || !video.videoWidth) return;
    if (!paused) zetPauze(true);
    const { s, ox, oy } = view();
    const vx = (ev.clientX - ox) / s, vy = (ev.clientY - oy) / s;
    let best = null, bd = Infinity;
    for (const t of tracks) {
      if (t.miss > 1) continue;
      const d = Math.hypot(t.cx - vx, t.cy - vy);
      if (d < Math.max(t.w, t.h) * 0.9 + 25 / s && d < bd) { bd = d; best = t; }
    }
    if (!best) { // niets gevonden: uitsnede rond de tik zelf, zodat ook gemiste schelpen geleerd kunnen worden
      const side = 0.12 * Math.min(video.videoWidth, video.videoHeight);
      best = { cx: vx, cy: vy, w: side / 1.3, h: side / 1.3, miss: 0, hits: 0, handmatig: true };
      best.v = ShellEmbedder.embed([ShellEmbedder.cropTo224(video, vx, vy, side, 0, 0, tikCanvas)])[0];
      best.p = ShellClassifier.prob(best.v);
    }
    openSheet(best);
  });

  function openSheet(t) {
    gekozen = t;
    const c = ShellEmbedder.cropTo224(video, t.cx, t.cy, 1.3 * Math.max(t.w, t.h), 0, 0, tikCanvas);
    $('crop').getContext('2d').drawImage(c, 0, 0);
    $('sheetInfo').textContent = t.handmatig
      ? 'Hier zag de app geen schelp. Tik op ✓ als hier een zaagje ligt.'
      : `De app denkt: ${Math.round(t.p * 100)}% zaagje.`;
    $('sheet').classList.add('open');
    teken();
  }
  function sluitSheet() { gekozen = null; $('sheet').classList.remove('open'); }
  $('sluit').onclick = () => { sluitSheet(); teken(); };

  function leer(y) {
    const t = gekozen; if (!t) return;
    const th = document.createElement('canvas'); th.width = th.height = 64;
    th.getContext('2d').drawImage($('crop'), 0, 0, 64, 64);
    ShellClassifier.addExample(t.v, y, th.toDataURL('image/jpeg', 0.7));
    for (const tr of tracks) if (tr.v) tr.p = ShellClassifier.prob(tr.v);
    sluitSheet(); toonGeleerd(); teken();
    toast(y ? 'Geleerd: zaagje ✓' : 'Geleerd: geen zaagje ✗');
  }
  $('ja').onclick = () => leer(1);
  $('nee').onclick = () => leer(0);

  // ---------- menu ----------
  function toonGeleerd() {
    const c = ShellClassifier.counts();
    $('geleerd').textContent = `Eigen voorbeelden: ${c.ja} zaagjes en ${c.nee} andere. ` +
      (c.nee < 10 ? 'Tip: leer de app vooral andere schelpen herkennen (kokkels, nonnetjes …). Tik ze aan en kies ✗.' : '');
  }
  $('menuKnop').onclick = () => {
    $('drempel').value = instel.drempel; $('drempelTxt').textContent = Math.round(instel.drempel * 100) + '%';
    $('toonAlle').checked = instel.toonAlle; $('tril').checked = instel.tril;
    toonGeleerd(); $('menu').classList.add('open');
  };
  $('menuDicht').onclick = () => $('menu').classList.remove('open');
  $('drempel').oninput = e => { instel.drempel = +e.target.value; $('drempelTxt').textContent = Math.round(instel.drempel * 100) + '%'; bewaarInstel(); };
  $('toonAlle').onchange = e => { instel.toonAlle = e.target.checked; bewaarInstel(); };
  $('tril').onchange = e => { instel.tril = e.target.checked; bewaarInstel(); };
  $('ongedaan').onclick = () => { ShellClassifier.undo(); toonGeleerd(); toast('Laatste voorbeeld verwijderd'); };
  $('reset').onclick = () => { ShellClassifier.reset(); toonGeleerd(); toast('Eigen voorbeelden gewist'); };
  $('export').onclick = async () => {
    const blob = new Blob([ShellClassifier.exportJSON()], { type: 'application/json' });
    const file = new File([blob], `zaagjes-voorbeelden-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Zaagjes-voorbeelden' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  };
  $('importKnop').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const n = ShellClassifier.importJSON(await f.text()); toonGeleerd(); toast(`Geladen: nu ${n} eigen voorbeelden`); }
    catch (err) { toast('Laden mislukt: ' + err.message); }
  };

  let toastT;
  function toast(msg) {
    $('toast').textContent = msg; $('toast').classList.add('zie');
    clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('zie'), 1400);
  }
})();
