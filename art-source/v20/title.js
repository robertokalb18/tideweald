// Tideweald v20: the title picture, painted in code. The crossing at dusk: the Wayfarer in front, the rest of the fleet
// strung out behind her, a red sail nearly out of sight, and a small fire on a far headland (chapter 16 explains it).
// window.paintTitle(canvas, w, h, { ship: [x, y, scale], horizon }) paints either shape of screen from the same parts.
(() => {
  const INK = '#22201f';
  const rng = (seed) => { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
  const P = (d) => (typeof d === 'string' ? new Path2D(d) : d);
  const fill = (g, d, c) => { g.fillStyle = c; g.fill(P(d)); };
  const line = (g, d, w, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P(d)); };
  const inked = (g, d, c, w = 5) => { const p = P(d); fill(g, p, c); line(g, p, w); };
  const within = (g, d, fn) => { g.save(); g.clip(P(d)); fn(); g.restore(); };
  const ell = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, 7); return p; };

  // the ship, in side view, 1000 wide, keel near y = 0, bow to the right
  function ship(g, o = {}) {
    const r = rng(o.seed ?? 5), far = !!o.far, L = far ? 9 : 5.5;
    const rail = 'M-440 -120 C-300 -52 300 -52 430 -132';
    const hull = 'M-472 -196 C-470 -150 -452 -128 -440 -120 C-300 -52 300 -52 430 -132 C446 -144 462 -168 466 -206 C500 -120 430 10 300 44 C160 70 -180 70 -300 44 C-420 14 -500 -100 -472 -196 Z';
    // stern and stem posts
    const post = (s) => `M${s * 468} -200 C${s * 490} -280 ${s * 520} -340 ${s * 482} -388 C${s * 452} -418 ${s * 408} -396 ${s * 416} -360 C${s * 422} -336 ${s * 452} -340 ${s * 448} -362`;
    // mast, stays and yard
    line(g, 'M-6 -80 V-640', far ? 22 : 24); line(g, 'M-6 -80 V-640', far ? 12 : 14, '#8a633c');
    line(g, 'M-6 -632 L-440 -190 M-6 -632 L450 -210', 4, 'rgba(34,32,31,.85)');
    // people first, so the rail covers them
    if (!far) people(g);
    const sail = 'M-256 -600 C-120 -628 130 -628 262 -596 C330 -500 352 -330 296 -196 C130 -160 -90 -150 -250 -186 C-206 -300 -200 -480 -256 -600 Z';
    inked(g, sail, o.sail ?? '#f0e4c6', L + 1);
    within(g, sail, () => {
      for (const x of [-170, -36, 98, 226]) { g.strokeStyle = o.band ?? '#3f6f98'; g.lineWidth = 58; g.beginPath(); g.moveTo(x - 6, -650); g.bezierCurveTo(x + 40, -500, x + 62, -330, x + 22, -120); g.stroke(); }
      const sh = g.createLinearGradient(-260, 0, 340, 0); sh.addColorStop(0, 'rgba(40,30,50,.42)'); sh.addColorStop(0.35, 'rgba(40,30,50,.06)'); sh.addColorStop(0.75, 'rgba(255,190,110,.12)'); sh.addColorStop(1, 'rgba(255,170,90,.34)');
      g.fillStyle = sh; g.fillRect(-300, -660, 720, 560);
      if (!far) { g.strokeStyle = 'rgba(34,32,31,.22)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 240; i++) { const x = -260 + r() * 590, y = -620 + r() * 440, k = 14 + r() * 22; g.moveTo(x, y); g.quadraticCurveTo(x + 5, y + k / 2, x + 3, y + k); } g.stroke(); line(g, 'M-226 -470 C-60 -492 180 -492 336 -452 M-214 -330 C-40 -350 190 -346 338 -312', 2.6, 'rgba(34,32,31,.5)'); for (let i = 0; i < 13; i++) for (const y0 of [-478, -334]) { const x = -200 + i * 42; line(g, `M${x} ${y0 + (Math.abs(i - 6) - 6) * 1.6} v26`, 3, '#6b5238'); } }
    });
    line(g, sail, L + 1);
    line(g, 'M-290 -606 C-120 -632 130 -632 298 -600', 22); line(g, 'M-290 -606 C-120 -632 130 -632 298 -600', 13, '#8a633c');
    line(g, 'M-250 -186 L-400 -150 M296 -196 L400 -160', 4);
    if (!far) { inked(g, 'M-6 -640 L-6 -690 L64 -676 L-2 -656 Z', '#d9a03c', 4); }
    for (const s of [-1, 1]) { line(g, post(s), 40); line(g, post(s), 27, '#7a5230'); if (!far) line(g, post(s), 3, 'rgba(34,20,10,.55)'); }
    inked(g, hull, '#7a5230', L + 1);
    within(g, hull, () => {
      const b = g.createLinearGradient(0, -200, 0, 70); b.addColorStop(0, 'rgba(255,190,120,.25)'); b.addColorStop(0.5, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(18,16,34,.62)'); g.fillStyle = b; g.fillRect(-520, -240, 1040, 330);
      if (!far) {
        for (let k = 1; k < 6; k++) line(g, `M${-476 + k * 6} ${-150 + k * 22} C${-300} ${-52 + k * 20} 300 ${-52 + k * 20} ${470 - k * 6} ${-156 + k * 22}`, 4, 'rgba(34,20,10,.8)');
        g.strokeStyle = 'rgba(34,20,10,.42)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 260; i++) { const x = -450 + r() * 900, y = -130 + r() * 180, k = 16 + r() * 34; g.moveTo(x, y); g.lineTo(x + k, y + (x / 450) * -3); } g.stroke();
        g.fillStyle = 'rgba(34,20,10,.8)'; for (let k = 1; k < 5; k++) for (let i = 0; i < 26; i++) { const t = i / 25, x = -430 + t * 860, y = -120 + 62 * (1 - (2 * t - 1) ** 2) + k * 20 + 9; g.fillRect(x, y, 4, 4); }
      }
      line(g, rail, 15, '#c08a4c');
    });
    line(g, rail, 4);
    // shields on the rail
    if (!far) for (let i = 0; i < 11; i++) {
      const t = (i + 0.5) / 11, x = -372 + t * 744, y = -110 + 50 * (1 - (2 * t - 1) ** 2) + 14, c = ['#3f6f98', '#eadcb8', '#d39b3a'][i % 3];
      inked(g, ell(x, y, 37, 39), c, 5); within(g, ell(x, y, 37, 39), () => { if (i % 3 === 0) { line(g, `M${x - 40} ${y} H${x + 40} M${x} ${y - 40} V${y + 40}`, 12, '#eadcb8'); } if (i % 3 === 1) fill(g, `M${x} ${y} L${x + 60} ${y - 40} L${x + 60} ${y + 40} Z M${x} ${y} L${x - 60} ${y - 40} L${x - 60} ${y + 40} Z`, '#a94433'); fill(g, `M${x - 44} ${y + 44} V${y + 4} C${x - 20} ${y + 26} ${x + 20} ${y + 26} ${x + 44} ${y + 4} V${y + 44} Z`, 'rgba(18,16,34,.25)'); });
      line(g, ell(x, y, 37, 39), 5); inked(g, ell(x, y, 10, 10), '#9aa2a6', 4);
    }
    // steering oar
    line(g, 'M-392 -150 L-452 60', 20); line(g, 'M-392 -150 L-452 60', 11, '#8a633c');
  }
  function people(g) {
    const head = (x, y, s, skin, hair, body, kind) => {
      inked(g, `M${x - 46 * s} ${y + 150 * s} C${x - 50 * s} ${y + 70 * s} ${x - 36 * s} ${y + 40 * s} ${x} ${y + 34 * s} C${x + 36 * s} ${y + 40 * s} ${x + 50 * s} ${y + 70 * s} ${x + 46 * s} ${y + 150 * s} Z`, body, 5);
      if (kind === 'veil') inked(g, `M${x - 30 * s} ${y - 20 * s} C${x - 60 * s} ${y + 10 * s} ${x - 70 * s} ${y + 50 * s} ${x - 58 * s} ${y + 74 * s} L${x - 14 * s} ${y + 40 * s} Z`, hair, 5);
      if (kind === 'braid') { line(g, `M${x - 24 * s} ${y + 4 * s} C${x - 46 * s} ${y + 40 * s} ${x - 40 * s} ${y + 70 * s} ${x - 52 * s} ${y + 100 * s}`, 24 * s); line(g, `M${x - 24 * s} ${y + 4 * s} C${x - 46 * s} ${y + 40 * s} ${x - 40 * s} ${y + 70 * s} ${x - 52 * s} ${y + 100 * s}`, 14 * s, hair); }
      inked(g, ell(x, y, 31 * s, 36 * s), skin, 5);
      if (kind === 'beard') inked(g, `M${x - 26 * s} ${y + 14 * s} C${x - 22 * s} ${y + 54 * s} ${x + 26 * s} ${y + 58 * s} ${x + 30 * s} ${y + 14 * s} C${x + 14 * s} ${y + 24 * s} ${x - 8 * s} ${y + 24 * s} ${x - 26 * s} ${y + 14 * s} Z`, hair, 4.5);
      inked(g, `M${x - 34 * s} ${y + 4 * s} C${x - 42 * s} ${y - 44 * s} ${x + 26 * s} ${y - 58 * s} ${x + 33 * s} ${y - 8 * s} C${x + 12 * s} ${y - 30 * s} ${x - 14 * s} ${y - 30 * s} ${x - 34 * s} ${y + 4 * s} Z`, hair, 5);
      fill(g, ell(x + 10 * s, y + 2 * s, 3.6 * s, 4.6 * s), INK); fill(g, ell(x + 24 * s, y + 2 * s, 3.2 * s, 4.6 * s), INK);
    };
    head(-392, -238, 0.95, '#e9b48c', '#b34a26', '#2f7f86', 'braid'); // Astrid at the steering oar
    line(g, 'M-370 -160 L-330 -150', 16); head(-300, -168, 0.8, '#f0c49e', '#8a5a30', '#8f7a46', 'beard'); head(-222, -150, 0.72, '#ecc6a4', '#5f5969', '#565160', 'veil');
    head(214, -152, 0.74, '#f0c49e', '#caa04a', '#4f7a3a', 'beard'); head(286, -150, 0.55, '#f5cba6', '#8a5a30', '#d9a03c', 'braid');
    // Thora at the stem, an arm out over the water
    head(372, -238, 1, '#f2c39c', '#f3ead0', '#3d6f9e', 'veil');
    line(g, 'M392 -176 C430 -190 462 -214 500 -236', 30); line(g, 'M392 -176 C430 -190 462 -214 500 -236', 20, '#f0e4c6'); inked(g, ell(508, -240, 13, 12), '#f2c39c', 4);
  }
  function waves(g, w, y0, h, cols, seed, amp, step, ink) {
    const r = rng(seed); let d = `M-40 ${y0}`; for (let x = -40; x < w + step; x += step) { const a = amp * (0.6 + r() * 0.8); d += ` q${step * 0.3} ${-a} ${step * 0.62} ${-a * 0.1} q${step * 0.18} ${a * 0.5} ${step * 0.38} ${a * 0.1}`; }
    const shape = `${d} V${y0 + h} H-40 Z`, gr = g.createLinearGradient(0, y0 - amp, 0, y0 + h); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); g.fillStyle = gr; g.fill(P(shape)); line(g, d, ink);
    g.strokeStyle = 'rgba(240,248,244,.5)'; g.lineWidth = ink * 0.8; g.beginPath(); for (let i = 0; i < w / 60; i++) { const x = r() * w, y = y0 + amp * 0.9 + r() * h * 0.5, k = 26 + r() * 60; g.moveTo(x, y); g.quadraticCurveTo(x + k / 2, y - 9, x + k, y); } g.stroke();
    g.strokeStyle = 'rgba(20,34,46,.38)'; g.beginPath(); for (let i = 0; i < w / 34; i++) { const x = r() * w, y = y0 + amp * 0.8 + r() * h * 0.7, k = 20 + r() * 70; g.moveTo(x, y); g.quadraticCurveTo(x + k / 2, y + 8, x + k, y); } g.stroke();
  }
  window.paintTitle = (cv, w = 1920, h = 1080, o = {}) => {
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
    const hz = o.horizon ?? h * 0.6, r = rng(985), sun = o.sun ?? [w * 0.86, hz - 26];
    const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#17303f'); sky.addColorStop(0.42, '#3d6172'); sky.addColorStop(0.74, '#b9927a'); sky.addColorStop(0.92, '#f0b26c'); sky.addColorStop(1, '#f7cf8c');
    g.fillStyle = sky; g.fillRect(0, 0, w, hz + 4);
    const glow = g.createRadialGradient(...sun, 10, ...sun, h * 0.72); glow.addColorStop(0, 'rgba(255,238,184,.95)'); glow.addColorStop(0.12, 'rgba(255,214,136,.6)'); glow.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, hz + 4);
    inked(g, ell(sun[0], sun[1], 58, 58), '#fff0c0', 4);
    // stars where the storm has cleared
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(250,244,220,${0.25 + r() * 0.6})`; const x = r() * w, y = r() * hz * 0.42; g.fillRect(x, y, 3, 3); }
    // storm cloud, drawing off: flat inked banks
    const bank = (x, y, s, c, c2, lw) => { const d = `M${x} ${y} c${30 * s} ${-60 * s} ${110 * s} ${-70 * s} ${150 * s} ${-30 * s} c${40 * s} ${-70 * s} ${170 * s} ${-60 * s} ${190 * s} ${6 * s} c${60 * s} ${-34 * s} ${130 * s} ${-10 * s} ${140 * s} ${30 * s} c${70 * s} ${-10 * s} ${110 * s} ${10 * s} ${120 * s} ${34 * s} H${x - 70 * s} c${4 * s} ${-26 * s} ${40 * s} ${-44 * s} ${70 * s} ${-40 * s} Z`; const gr = g.createLinearGradient(0, y - 90 * s, 0, y + 44 * s); gr.addColorStop(0, c); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill(P(d)); line(g, d, lw, 'rgba(34,32,31,.75)'); };
    for (const [x, y, s, a, b] of o.clouds ?? [[-120, 210, 1.5, '#4c6675', '#7f7f84'], [420, 130, 1.1, '#466071', '#76808a'], [1180, 190, 1.25, '#5b6f7c', '#c39b83'], [1560, 320, 0.9, '#8b8488', '#eab787'], [-60, 420, 1.1, '#7a7c86', '#d9a681']]) bank(x, y, s, a, b, 4);
    // gulls
    for (const [x, y, s] of o.gulls ?? [[1290, 420, 1], [1370, 380, 0.8], [1240, 360, 0.6]]) line(g, `M${x - 34 * s} ${y - 8 * s} q${18 * s} ${-18 * s} ${34 * s} ${4 * s} q${16 * s} ${-22 * s} ${34 * s} ${-4 * s}`, 5 * s + 1.5);
    // the far headland on the left, with the fire
    const hx = o.head ?? 0, head = `M${hx - 40} ${hz + 4} V${hz - 120} C${hx + 60} ${hz - 156} ${hx + 120} ${hz - 104} ${hx + 176} ${hz - 98} C${hx + 230} ${hz - 90} ${hx + 262} ${hz - 40} ${hx + 330} ${hz - 30} C${hx + 380} ${hz - 22} ${hx + 420} ${hz - 6} ${hx + 460} ${hz + 4} Z`;
    inked(g, head, '#34495a', 4); within(g, head, () => { g.strokeStyle = 'rgba(16,24,34,.5)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 50; i++) { const x = hx + r() * 420, y = hz - 120 + r() * 120; g.moveTo(x, y); g.lineTo(x + 16, y + 26); } g.stroke(); });
    const fx = hx + 196, fy = hz - 98, fg = g.createRadialGradient(fx, fy - 6, 2, fx, fy - 6, 84); fg.addColorStop(0, 'rgba(255,196,96,.95)'); fg.addColorStop(0.25, 'rgba(255,146,58,.45)'); fg.addColorStop(1, 'rgba(255,130,50,0)'); g.fillStyle = fg; g.fillRect(fx - 90, fy - 96, 180, 180);
    inked(g, `M${fx - 9} ${fy + 2} C${fx - 14} ${fy - 12} ${fx - 3} ${fy - 18} ${fx} ${fy - 30} C${fx + 4} ${fy - 18} ${fx + 14} ${fy - 12} ${fx + 9} ${fy + 2} Z`, '#ffd873', 2.5); line(g, `M${fx + 2} ${fy - 36} q-10 -26 6 -48 t0 -52`, 5, 'rgba(60,66,76,.55)');
    // the sea, in bands, with the fleet between them
    waves(g, w, hz, h - hz, ['#6f8f92', '#48707c'], 11, 7, 64, 2.4);
    const path = g.createLinearGradient(sun[0] - 200, 0, sun[0] + 200, 0); path.addColorStop(0, 'rgba(255,214,136,0)'); path.addColorStop(0.5, 'rgba(255,220,150,.75)'); path.addColorStop(1, 'rgba(255,214,136,0)'); for (let i = 0; i < 16; i++) { const y = hz + 6 + i * i * 1.1, k = 60 + i * 12; g.fillStyle = 'rgba(255,220,150,.42)'; g.fill(ell(sun[0] + (r() - 0.5) * 50, y, k * (0.5 + r() * 0.6), 3 + i * 0.35)); }
    const small = (x, y, s, sail, band, seed) => { g.save(); g.translate(x, y); g.scale(s, s); g.rotate((seed % 3 - 1) * 0.05); ship(g, { far: true, sail, band, seed }); g.restore(); };
    for (const f of o.fleet ?? [[w * 0.31, hz + 10, 0.085, '#efe3c5', '#3f6f98', 3], [w * 0.4, hz + 16, 0.115, '#efe3c5', '#55798f', 4], [w * 0.17 + 330, hz + 4, 0.05, '#a83a2b', '#8d2c20', 5]]) small(...f);
    waves(g, w, hz + (h - hz) * 0.12, h, ['#527e89', '#335e6c'], 23, 13, 120, 3.4);
    for (const f of o.fleet2 ?? [[w * 0.2, hz + (h - hz) * 0.2, 0.2, '#efe3c5', '#4d7ea3', 7]]) small(...f);
    waves(g, w, hz + (h - hz) * 0.27, h, ['#417382', '#275260'], 37, 19, 180, 4.2);
    const [sx, sy, ss] = o.ship ?? [w * 0.63, hz + (h - hz) * 0.56, 0.86];
    g.save(); g.translate(sx, sy); g.scale(ss, ss); g.rotate(-0.055); ship(g, {}); g.restore();
    // bow wave, then the near water over the keel
    g.save(); g.translate(sx, sy); g.scale(ss, ss); inked(g, 'M300 60 C380 0 452 -20 520 26 C560 -4 620 10 640 44 C560 40 520 80 440 82 C390 90 330 84 300 60 Z', '#eaf3ee', 5); inked(g, 'M-520 60 C-470 10 -430 20 -400 52 C-360 40 -330 56 -320 76 C-390 96 -470 92 -520 60 Z', '#dbe9e4', 5); g.restore();
    waves(g, w, sy + 26 * ss, h, ['#2f6472', '#173d4b'], 51, 27, 260, 5.4);
    waves(g, w, sy + 26 * ss + (h - sy) * 0.42, h, ['#1f4c5b', '#0f2c39'], 67, 34, 340, 6);
    // paper grain and a quiet edge
    const im = g.getImageData(0, 0, w, h), a = im.data; for (let i = 0; i < a.length; i += 4) { const n = (r() - 0.5) * 11; a[i] += n; a[i + 1] += n; a[i + 2] += n; } g.putImageData(im, 0, 0);
  };
})();
