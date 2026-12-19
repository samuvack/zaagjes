// Kandidaat-detectie: heldere, ovale vlekken (schelpen) op zand.
// Werkt op een verkleind beeld (ImageData). Geen externe bibliotheken.
(function (root) {
  function boxBlur(src, w, h, r) {
    // integraalbeeld -> gemiddelde in venster (2r+1)^2
    const I = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) {
        row += src[y * w + x];
        I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
      }
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
        const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
        out[y * w + x] = s / ((y1 - y0) * (x1 - x0));
      }
    }
    return out;
  }

  function detect(img, opts) {
    const o = Object.assign({ diff: 52, strong: 72, minStrongFrac: 0.2, minAreaFrac: 0.0002, maxAreaFrac: 0.12, maxBoxes: 30 }, opts || {});
    const w = img.width, h = img.height, d = img.data, n = w * h;
    // helderheid en twee kleurassen (rood-groen, geel-blauw)
    const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), S = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const r = d[p], g = d[p + 1], b = d[p + 2];
      L[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      A[i] = r - g; B[i] = 0.5 * (r + g) - b;
      S[i] = Math.max(r, g, b) - Math.min(r, g, b);
    }
    // ruime achtergrond: ook schelpen die groot in beeld liggen steken af
    const rad = Math.round(Math.max(w, h) / 7);
    const bg = boxBlur(L, w, h, rad), bgA = boxBlur(A, w, h, rad), bgB = boxBlur(B, w, h, rad);
    // score: lichter dan de achtergrond telt volledig, kleurverschil (bv. oranje op grijs) half
    const sc = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const dl = L[i] - bg[i], dc = Math.hypot(A[i] - bgA[i], B[i] - bgB[i]);
      sc[i] = Math.max(0, dl) + 0.5 * dc;
    }
    // drempels aanpassen aan de ruis van de ondergrond (zand is korrelig, een tafel glad)
    const smp = []; for (let i = 0; i < n; i += 7) smp.push(sc[i]);
    smp.sort((a, b) => a - b);
    const med = smp[smp.length >> 1], q75 = smp[Math.floor(smp.length * 0.75)];
    const noise = Math.max(4, (q75 - med) * 1.5);
    const strong = Math.min(o.strong, Math.max(34, med + 6 * noise));
    const low = Math.min(o.diff, Math.max(24, med + 4 * noise));
    const m = new Uint8Array(n);
    for (let i = 0; i < n; i++) m[i] = sc[i] > strong ? 2 : (sc[i] > low ? 1 : 0);
    o._drempels = { med, noise, strong, low };
    // sluiten: dilatie dan erosie (3x3) om schelpen met zand erop te verbinden
    const dil = new Uint8Array(n), ero = new Uint8Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      dil[i] = (m[i]>0) | (m[i - 1]>0) | (m[i + 1]>0) | (m[i - w]>0) | (m[i + w]>0) | (m[i - w - 1]>0) | (m[i - w + 1]>0) | (m[i + w - 1]>0) | (m[i + w + 1]>0);
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      ero[i] = dil[i] & dil[i - 1] & dil[i + 1] & dil[i - w] & dil[i + w];
    }
    // samenhangende componenten
    const lab = new Int32Array(n), stack = new Int32Array(n);
    const comps = [];
    let next = 1;
    for (let s = 0; s < n; s++) {
      if (!ero[s] || lab[s]) continue;
      let sp = 0; stack[sp++] = s; lab[s] = next;
      let area = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, sumS = 0, sumD = 0, strongN = 0;
      while (sp) {
        const i = stack[--sp], x = i % w, y = (i / w) | 0;
        area++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
        sumS += S[i]; sumD += sc[i]; if (m[i] === 2) strongN++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        const nb = [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1];
        for (const j of nb) if (j >= 0 && j < n && ero[j] && !lab[j] && Math.abs((j % w) - x) <= 1) { lab[j] = next; stack[sp++] = j; }
      }
      next++;
      const minA = o.minAreaFrac * n, maxA = o.maxAreaFrac * n;
      if (o.debug) o.debug.push({x0,y0,x1,y1,area,strongN});
      if (area < minA || area > maxA) continue;
      const mx = sx / area, my = sy / area;
      const cxx = sxx / area - mx * mx, cyy = syy / area - my * my, cxy = sxy / area - mx * my;
      const tr = cxx + cyy, det = cxx * cyy - cxy * cxy;
      const l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr / 2 - Math.sqrt(Math.max(0, tr * tr / 4 - det));
      const major = 4 * Math.sqrt(Math.max(l1, 1e-6)), minor = 4 * Math.sqrt(Math.max(l2, 1e-6));
      const fill = area / (Math.PI * major * minor / 4); // 1 = perfecte ellips
      const elong = major / Math.max(minor, 1e-6);
      const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
      if (strongN < o.minStrongFrac * area) continue;
      if (fill < 0.55 || elong > 4.5) continue;
      comps.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: mx, cy: my, area, major, minor, elong, fill, angle,
        sat: sumS / area, contrast: sumD / area });
    }
    comps.sort((a, b) => b.contrast * b.area - a.contrast * a.area);
    return comps.slice(0, o.maxBoxes);
  }

  root.ShellDetector = { detect };
})(typeof window !== 'undefined' ? window : globalThis);
