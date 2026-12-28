// Tideweald v20: the landing camp, painted in code in the manner of the folio sheet (art-source/folio/paint.js).
// 4 x 3 cells of 320 px: 0 the Gannet, hauled up on the bank · 1 tent, madder stripes · 2 tent, undyed · 3 cook-fire ·
// 4 the carved beam on trestles · 5 chests and casks · 6 Old Hild with her lamp · 7 a man mending a net ·
// 8 Thora · 9 Una · 10 the Wayfarer under sail · 11 driftwood
const C = 320, INK = '#2b2118';
const rng = (seed) => { let t = seed >>> 0; return () => { t = Math.imul(t ^ (t >>> 15), 2246822507) ^ Math.imul(t ^ (t >>> 13), 3266489909); t ^= t >>> 16; return (t >>> 0) / 4294967296; }; };
const P = (d) => new Path2D(d);
const pp = (d) => (typeof d === 'string' ? P(d) : d);
const fill = (g, d, c) => { g.fillStyle = c; g.fill(pp(d)); };
const line = (g, d, w = 3, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(pp(d)); };
const inked = (g, d, c, w = 4) => { const p = pp(d); fill(g, p, c); line(g, p, w); };
const within = (g, d, fn) => { g.save(); g.clip(pp(d)); fn(); g.restore(); };
const ell = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, 7); return p; };
const shadow = (g, x, y, rx, ry, a = 0.2) => fill(g, ell(x, y, rx, ry), `rgba(42,50,40,${a})`);
const tuft = (g, r, x, y, h, c = '#5d7f3a') => { g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i < 6; i++) { const a = -1.1 + i * 0.44 + (r() - 0.5) * 0.3; g.moveTo(x + (i - 2.5) * 2, y); g.quadraticCurveTo(x + Math.sin(a) * h * 0.4, y - h * 0.6, x + Math.sin(a) * h * 0.9, y - h * (0.7 + r() * 0.3)); } g.stroke(); };
const grain = (g, r, n, x0, y0, x1, y1, lx, ly, c, w = 1.6) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), k = 0.5 + r(); g.moveTo(x, y); g.lineTo(x + lx * k, y + ly * k); } g.stroke(); };

function hull(g, r, o = {}) {
  // a knarr, broad and high-stemmed, seen from the quarter like the longship on the norse sheet
  const h = 'M26 164 C34 140 46 122 54 96 C62 104 66 118 74 134 C120 176 190 208 262 206 C276 190 286 172 294 146 C304 170 300 204 284 236 C222 262 106 238 52 190 C38 182 30 174 26 164 Z';
  const near = 'M30 168 C96 224 200 244 288 214 C284 226 280 236 274 244 C222 264 104 240 52 190 C42 184 34 176 30 168 Z';
  inked(g, 'M74 134 C120 176 190 208 262 206 C240 176 190 154 128 140 C104 134 88 132 74 134 Z', '#5a3c26', 3.5); // inside
  within(g, 'M74 134 C120 176 190 208 262 206 C240 176 190 154 128 140 Z', () => { line(g, 'M96 150 L128 138 M128 166 L160 148 M164 182 L194 162 M202 194 L228 178', 7, '#9a6d40'); line(g, 'M96 150 L128 138 M128 166 L160 148 M164 182 L194 162 M202 194 L228 178', 1.6); o.cargo?.(); });
  inked(g, h, '#8a5e38', 4.5);
  within(g, h, () => {
    fill(g, near, '#6b4527'); grain(g, r, 60, 30, 160, 290, 250, 26, 5, 'rgba(43,28,14,.5)');
    line(g, 'M30 172 C96 226 200 244 290 210 M36 182 C98 236 200 254 284 226', 2.6, 'rgba(43,28,14,.85)');
    line(g, 'M52 124 C64 150 130 206 268 214', 5, '#c79a5a');
  });
  // stem and stern posts, curled
  inked(g, 'M44 122 C52 104 52 84 42 70 C34 60 22 66 24 76 C26 84 36 82 36 76 M54 96 C60 78 56 58 42 52 C24 46 10 62 16 80 C20 92 36 94 42 84', 'rgba(0,0,0,0)', 0.01);
  line(g, 'M50 112 C60 84 54 58 38 56 C22 56 18 76 30 80', 13); line(g, 'M50 112 C60 84 54 58 38 56 C22 56 18 76 30 80', 7, '#8a5e38');
  line(g, 'M292 152 C304 128 304 108 294 96', 13); line(g, 'M292 152 C304 128 304 108 294 96', 7, '#8a5e38');
}
const SPR = [
  function ship(g, r) {
    shadow(g, 164, 252, 136, 20);
    // rollers and props: she is hauled out, not afloat
    for (const [x, y] of [[84, 238], [142, 256], [206, 262], [258, 250]]) { inked(g, ell(x, y, 17, 8, 0.2), '#a57c4a', 3); line(g, ell(x - 9, y - 1, 5, 6), 2); }
    hull(g, r, { cargo: () => { inked(g, 'M108 150 h22 v16 h-22 Z', '#b08a55', 2.5); inked(g, ell(174, 172, 11, 9), '#a57c4a', 2.5); } });
    line(g, 'M66 236 L92 196 M244 262 L238 222', 8); line(g, 'M66 236 L92 196 M244 262 L238 222', 4, '#a57c4a');
    // mast unstepped and laid along her, the sail bundled on it: undyed wool with blue bands
    line(g, 'M70 118 L284 176', 11); line(g, 'M70 118 L284 176', 6, '#a57c4a');
    const sail = 'M96 112 C120 98 150 110 172 120 C204 126 236 142 250 158 C244 172 226 176 206 170 C170 166 126 150 100 136 C90 130 90 118 96 112 Z';
    inked(g, sail, '#efe4c8', 4);
    within(g, sail, () => { line(g, 'M122 96 L112 150 M164 106 L152 166 M206 120 L196 180', 15, '#4d7ea3'); line(g, 'M96 128 C140 132 200 152 250 164', 2, 'rgba(43,33,24,.55)'); line(g, 'M104 118 C150 120 210 142 246 156', 2, 'rgba(43,33,24,.4)'); });
    for (const [x, y] of [[112, 124], [150, 134], [192, 146], [230, 158]]) line(g, `M${x} ${y - 20} q8 18 -4 36`, 3, '#6d4f2c');
    // shields along the rail, blue and undyed: ours
    for (const [x, y, c] of [[92, 180, '#3f73a8'], [126, 200, '#e6d8b4'], [164, 214, '#3f73a8'], [204, 222, '#e6d8b4'], [242, 222, '#3f73a8']]) { inked(g, ell(x, y, 14, 15), c, 3.2); fill(g, ell(x, y, 4.5, 4.5), '#8f979b'); line(g, ell(x, y, 4.5, 4.5), 1.8); }
    tuft(g, r, 40, 244, 18); tuft(g, r, 290, 252, 16);
  },
  (g, r) => tent(g, r, '#e9dcbc', '#b5533c'),
  (g, r) => tent(g, r, '#efe6cf', '#4d7ea3', true),
  function fire(g, r) {
    shadow(g, 160, 240, 84, 18);
    fill(g, ell(160, 236, 62, 22), '#4a3a2c');
    for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, x = 160 + Math.cos(a) * 64, y = 236 + Math.sin(a) * 23; if (a > 3.3 && a < 6.1) inked(g, ell(x, y, 12, 9, a), '#a7a59a', 3); }
    line(g, 'M118 246 L196 222 M200 248 L124 220 M160 254 L160 218', 13); line(g, 'M118 246 L196 222 M200 248 L124 220 M160 254 L160 218', 8, '#7d5632');
    // the flames themselves are drawn by the game (render/camp.js), so they can move
    line(g, 'M96 252 L158 84 M224 252 L162 84 M160 92 L176 262', 8.5); line(g, 'M96 252 L158 84 M224 252 L162 84 M160 92 L176 262', 4.5, '#8d6a40');
    line(g, 'M160 96 V150', 3.5);
    inked(g, 'M124 152 C120 190 134 208 160 208 C186 208 200 190 196 152 Z', '#454346', 4.5); within(g, 'M124 152 C120 190 134 208 160 208 C186 208 200 190 196 152 Z', () => fill(g, 'M118 150 h26 c-2 30 4 50 14 62 h-40 Z', '#2f2d31')); inked(g, ell(160, 152, 37, 9), '#8d6a48', 4); line(g, 'M124 152 Q160 108 196 152', 3.5);
    for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, x = 160 + Math.cos(a) * 64, y = 236 + Math.sin(a) * 23; if (!(a > 3.3 && a < 6.1)) inked(g, ell(x, y, 13, 10, a), ['#b9b6aa', '#96948b', '#c6c2b4'][i % 3], 3.2); }
  },
  function beam(g, r) {
    shadow(g, 160, 236, 128, 18);
    for (const [x, y] of [[66, 210], [240, 236]]) { line(g, `M${x - 22} ${y + 18} L${x + 16} ${y - 40} M${x + 24} ${y + 14} L${x - 14} ${y - 40}`, 10); line(g, `M${x - 22} ${y + 18} L${x + 16} ${y - 40} M${x + 24} ${y + 14} L${x - 14} ${y - 40}`, 5.5, '#8d6a40'); }
    const top = 'M22 150 L46 132 L298 184 L280 204 Z', side = 'M22 150 L280 204 L280 234 L22 178 Z', end = 'M280 204 L298 184 L298 212 L280 234 Z';
    inked(g, side, '#a8703c', 4); inked(g, top, '#c8925a', 4); inked(g, end, '#7d5230', 4); line(g, ell(289, 209, 5, 9, 0.4), 2);
    // carved half its length: a gripping beast in ring-chain, then bare wood where Orm stopped
    within(g, side, () => { grain(g, r, 40, 30, 150, 280, 232, 26, 5.4, 'rgba(70,40,16,.45)'); let d = ''; for (let i = 0; i < 6; i++) { const x = 34 + i * 20, y = 167 + i * 4.2; d += `M${x} ${y} q10 -15 20 4.2 q-10 16 -20 -4.2 `; } line(g, d, 6, '#5c3414'); line(g, d, 2.6, '#e6bd84'); });
    line(g, 'M156 170 l6 26', 2.5, 'rgba(43,28,14,.6)');
    // his chisel and mallet, left on the beam
    line(g, 'M186 164 L214 170', 8); line(g, 'M186 164 L200 167', 4, '#8f979b'); line(g, 'M202 167.5 L214 170', 4, '#b8862f');
    inked(g, 'M228 158 l26 6 l-3 14 l-26 -6 Z', '#9a6d40', 3.5);
    tuft(g, r, 40, 238, 15);
  },
  function stores(g, r) {
    shadow(g, 160, 244, 108, 20);
    const box = (x, y, w, h, d, c, c2, c3) => { inked(g, `M${x} ${y} l${w} ${w * 0.32} v${h} l${-w} ${-w * 0.32} Z`, c, 4); inked(g, `M${x + w} ${y + w * 0.32} l${d} ${-d * 0.5} v${h} l${-d} ${d * 0.5} Z`, c2, 4); inked(g, `M${x} ${y} l${d} ${-d * 0.5} l${w} ${w * 0.32} l${-d} ${d * 0.5} Z`, c3, 4); };
    const cask = (x, y, s) => { inked(g, `M${x - 26 * s} ${y - 62 * s} C${x - 36 * s} ${y - 40 * s} ${x - 36 * s} ${y - 20 * s} ${x - 26 * s} ${y} C${x - 10 * s} ${y + 9 * s} ${x + 10 * s} ${y + 9 * s} ${x + 26 * s} ${y} C${x + 36 * s} ${y - 20 * s} ${x + 36 * s} ${y - 40 * s} ${x + 26 * s} ${y - 62 * s} Z`, '#a8783f', 4); line(g, `M${x - 32 * s} ${y - 44 * s} q${32 * s} ${11 * s} ${64 * s} 0 M${x - 32 * s} ${y - 18 * s} q${32 * s} ${11 * s} ${64 * s} 0`, 5, '#5b4028'); line(g, `M${x - 9 * s} ${y - 58 * s} V${y + 4 * s} M${x + 11 * s} ${y - 58 * s} V${y + 4 * s}`, 1.8, 'rgba(43,28,14,.6)'); inked(g, ell(x, y - 62 * s, 26 * s, 9 * s), '#c89a5c', 3.5); };
    cask(206, 196, 0.95); cask(252, 222, 0.85);
    box(58, 176, 84, 44, 44, '#a4713d', '#7f5429', '#c8925a'); line(g, 'M70 182 v42 M124 200 v42', 5, '#5a5c5e');
    inked(g, 'M150 246 C142 214 156 196 176 200 C196 204 204 224 198 250 C184 260 162 258 150 246 Z', '#d9c79a', 4); line(g, 'M160 204 q14 8 26 2', 5, '#8d6a40'); inked(g, 'M100 262 C94 236 106 222 122 226 C138 230 144 246 138 264 C126 272 110 270 100 262 Z', '#cdb887', 4); line(g, 'M108 230 q11 6 20 2', 4.5, '#8d6a40');
    tuft(g, r, 44, 248, 15);
  },
  function hild(g) {
    shadow(g, 160, 262, 62, 14);
    inked(g, 'M96 262 C92 236 112 226 140 230 L214 232 C232 240 232 256 224 264 C190 276 124 276 96 262 Z', '#a7a59a', 5); // her stone
    inked(g, 'M108 254 C104 206 118 164 140 140 L184 140 C206 164 220 204 222 252 C190 270 136 270 108 254 Z', '#565160', 6);
    within(g, 'M108 254 C104 206 118 164 140 140 L184 140 C206 164 220 204 222 252 C190 270 136 270 108 254 Z', () => { fill(g, 'M100 270 C104 210 120 160 146 136 L150 270 Z', '#413c4a'); line(g, 'M176 160 C184 200 184 230 182 262 M196 176 C204 210 206 230 206 256', 3, 'rgba(20,16,26,.6)'); });
    inked(g, ell(163, 112, 31, 34), '#5f5969', 6); inked(g, 'M144 114 C144 92 154 88 166 88 C180 88 190 96 190 116 C190 134 180 142 168 142 C154 142 144 134 144 114 Z', '#ecc6a4', 4.5);
    line(g, 'M146 104 C152 94 180 92 188 104', 6, '#e6e2d8'); fill(g, ell(160, 116, 3, 3.6), INK); fill(g, ell(178, 116, 3, 3.6), INK); line(g, 'M162 130 q8 3 14 0', 3);
    line(g, 'M150 182 C170 196 196 196 214 188', 15); line(g, 'M150 182 C170 196 196 196 214 188', 8, '#565160'); fill(g, ell(218, 188, 8, 7), '#ecc6a4'); line(g, ell(218, 188, 8, 7), 3);
    inked(g, 'M206 180 C210 196 242 196 246 180 Z', '#7d6b57', 4); inked(g, 'M226 150 C234 162 234 172 226 179 C218 172 218 162 226 150 Z', '#ffd46b', 3.5);
  },
  function mender(g) {
    shadow(g, 160, 264, 76, 14);
    inked(g, 'M100 246 h86 v18 h-86 Z', '#a4713d', 4);
    inked(g, 'M112 248 C106 208 116 172 134 158 L182 158 C198 176 202 214 200 248 Z', '#8f7a46', 6); within(g, 'M112 248 C106 208 116 172 134 158 L182 158 C198 176 202 214 200 248 Z', () => fill(g, 'M100 250 C106 200 120 164 144 154 L142 250 Z', '#6d5c33'));
    line(g, 'M110 224 h92', 7, '#5a3c26');
    inked(g, 'M176 236 C206 232 230 238 236 250 L236 268 L214 268 L212 254 L176 256 Z', '#5d6e78', 5); inked(g, 'M212 262 h30 v11 h-30 Z', '#5a3c26', 4);
    inked(g, ell(158, 128, 28, 30), '#efc49c', 5); inked(g, 'M130 126 C126 92 150 84 166 88 C184 90 190 106 186 122 C170 108 146 108 130 126 Z', '#7a5230', 5); inked(g, 'M138 136 C142 156 152 164 162 164 C174 164 182 152 184 136 C172 146 150 146 138 136 Z', '#7a5230', 4); fill(g, ell(154, 124, 3, 3.6), INK); fill(g, ell(173, 124, 3, 3.6), INK);
    const net = 'M178 196 C214 186 250 206 268 244 C240 268 204 268 182 250 C172 232 170 212 178 196 Z'; fill(g, net, 'rgba(226,212,170,.75)'); within(g, net, () => { g.strokeStyle = '#6d5330'; g.lineWidth = 2.2; g.beginPath(); for (let i = -10; i < 20; i++) { g.moveTo(160 + i * 11, 180); g.lineTo(200 + i * 11, 280); g.moveTo(200 + i * 11, 180); g.lineTo(160 + i * 11, 280); } g.stroke(); }); line(g, net, 3.5);
    line(g, 'M140 184 C156 206 176 212 192 206', 15); line(g, 'M140 184 C156 206 176 212 192 206', 8.5, '#8f7a46'); inked(g, ell(196, 205, 8, 7), '#efc49c', 3);
  },
  function thora(g) {
    shadow(g, 160, 276, 40, 10);
    inked(g, 'M118 272 C116 224 128 172 142 146 L180 146 C194 172 206 224 204 272 C180 282 142 282 118 272 Z', '#3d6f9e', 6);
    within(g, 'M118 272 C116 224 128 172 142 146 L180 146 C194 172 206 224 204 272 C180 282 142 282 118 272 Z', () => { fill(g, 'M110 280 C112 220 126 170 146 142 L146 280 Z', '#2f5880'); fill(g, 'M110 262 C140 272 180 272 210 262 L210 290 H110 Z', '#efe3c6'); line(g, 'M112 262 C140 272 180 272 208 262', 3); });
    line(g, 'M140 158 C124 180 120 200 124 220', 17); line(g, 'M140 158 C124 180 120 200 124 220', 10, '#efe3c6'); line(g, 'M182 158 C202 172 212 166 222 146', 17); line(g, 'M182 158 C202 172 212 166 222 146', 10, '#efe3c6'); inked(g, ell(223, 142, 8, 8), '#f2c39c', 3.5); inked(g, ell(125, 224, 8, 8), '#f2c39c', 3.5);
    inked(g, ell(148, 162, 6, 7), '#c8962e', 3); inked(g, ell(174, 162, 6, 7), '#c8962e', 3);
    inked(g, 'M126 96 C112 120 116 150 122 168 L142 164 L142 100 Z', '#ece0c2', 5);
    inked(g, ell(162, 112, 30, 33), '#f2c39c', 5); inked(g, 'M130 114 C124 78 148 68 166 70 C188 72 198 90 193 110 C178 92 148 92 130 114 Z', '#f3ead0', 5); fill(g, ell(160, 114, 3.2, 4), INK); fill(g, ell(179, 114, 3.2, 4), INK); line(g, 'M162 129 q9 5 16 -1', 3.2);
  },
  function una(g) {
    shadow(g, 160, 274, 32, 9);
    line(g, 'M146 246 V272 M172 246 V272', 12); line(g, 'M146 246 V270 M172 246 V270', 6, '#5a3c26');
    inked(g, 'M122 250 C122 220 132 194 144 182 L176 182 C188 196 198 222 198 250 C176 258 144 258 122 250 Z', '#d9a03c', 5.5); within(g, 'M122 250 C122 220 132 194 144 182 L176 182 C188 196 198 222 198 250 Z', () => fill(g, 'M116 254 C118 220 130 192 148 178 L146 256 Z', '#b57f26'));
    line(g, 'M142 192 C126 200 116 190 108 172', 13); line(g, 'M142 192 C126 200 116 190 108 172', 7.5, '#d9a03c'); line(g, 'M178 192 C194 200 204 192 212 174', 13); line(g, 'M178 192 C194 200 204 192 212 174', 7.5, '#d9a03c'); inked(g, ell(107, 168, 6.5, 6.5), '#f5cba6', 3); inked(g, ell(213, 170, 6.5, 6.5), '#f5cba6', 3);
    inked(g, ell(161, 146, 31, 32), '#f5cba6', 5); inked(g, 'M128 150 C120 110 146 100 164 102 C188 104 200 124 193 148 C184 128 168 124 160 122 C150 132 136 136 128 150 Z', '#8a5a30', 5); fill(g, ell(158, 148, 3.4, 4.4), INK); fill(g, ell(178, 148, 3.4, 4.4), INK); inked(g, 'M158 160 q10 3 20 -1 q-2 11 -10 11 q-8 0 -10 -10 Z', '#8d3a2c', 2.5);
    for (const s of [-1, 1]) { line(g, `M${161 + s * 31} 152 q${s * 14} 16 ${s * 10} 34`, 12); line(g, `M${161 + s * 31} 152 q${s * 14} 16 ${s * 10} 34`, 6.5, '#8a5a30'); fill(g, ell(161 + s * 42, 188, 5.5, 5.5), '#b8452f'); line(g, ell(161 + s * 42, 188, 5.5, 5.5), 2.5); }
  },
  function wayfarer(g, r) {
    fill(g, ell(164, 246, 138, 24), 'rgba(96,150,170,.55)');
    hull(g, r); line(g, 'M162 186 V34', 12); line(g, 'M162 186 V34', 7, '#a57c4a');
    line(g, 'M162 40 L52 110 M162 40 L288 118', 2.6);
    const sail = 'M76 58 C120 44 200 50 250 74 C262 110 256 150 240 176 C190 150 124 140 72 152 C60 120 62 88 76 58 Z';
    inked(g, sail, '#f1e7cd', 5); within(g, sail, () => { line(g, 'M106 40 C96 90 96 130 104 160 M160 40 C156 90 156 130 162 164 M212 48 C212 100 210 140 204 178', 20, '#4d7ea3'); grain(g, r, 40, 70, 50, 250, 170, 3, 22, 'rgba(43,33,24,.22)'); });
    line(g, 'M70 56 L256 74', 11); line(g, 'M70 56 L256 74', 6, '#a57c4a');
    line(g, 'M40 262 q16 -9 32 0 t32 0 M160 270 q16 -9 32 0 t32 0 M250 254 q12 -7 24 0 t24 0', 4, '#f3f7f4');
  },
  function drift(g, r) {
    shadow(g, 160, 236, 100, 14);
    for (const d of ['M70 226 L196 196', 'M92 240 L232 222', 'M126 214 L250 238']) { line(g, d, 19); line(g, d, 12, '#a9977c'); }
    grain(g, r, 24, 80, 200, 230, 240, 18, 0, 'rgba(60,46,30,.6)'); tuft(g, r, 66, 246, 18); tuft(g, r, 254, 250, 14);
  },
];
function tent(g, r, cloth, band, far) {
  shadow(g, 162, 250, 126, 20);
  // an A-frame travelling tent as in the Oseberg ship: crossed gable boards with carved heads, ridge pole, wool cloth
  const L = [58, 244], T = [104, 104], R = [160, 264], L2 = [204, 196], T2 = [238, 78], R2 = [288, 220];
  void L2;
  const sideP = `M${T} L${T2} L${R2} L${R} Z`, front = `M${T} L${R} L${L} Z`;
  inked(g, sideP, cloth, 5);
  within(g, sideP, () => { for (let i = 0; i < 4; i++) { const k = 0.14 + i * 0.25; g.strokeStyle = band; g.lineWidth = 13; g.beginPath(); g.moveTo(T[0] + (T2[0] - T[0]) * k, T[1] + (T2[1] - T[1]) * k); g.lineTo(R[0] + (R2[0] - R[0]) * k, R[1] + (R2[1] - R[1]) * k); g.stroke(); } grain(g, r, 40, 120, 100, 280, 250, 7, 26, 'rgba(43,33,24,.24)'); line(g, 'M118 120 L176 264 M176 104 L236 246', 2, 'rgba(43,33,24,.35)'); });
  line(g, sideP, 5);
  inked(g, front, far ? '#d3c49c' : '#d8c8a0', 5);
  within(g, front, () => { inked(g, `M${T[0] + 2} ${T[1] + 34} L${132} 264 L${84} 252 Z`, '#3d2d20', 4); inked(g, `M${T[0] + 2} ${T[1] + 30} C112 180 128 220 146 262 L132 266 Z`, cloth, 3); });
  // gable boards, crossed, with beast heads
  const board = (a, b, dir) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = 1.24, e = [a[0] + dx * k, a[1] + dy * k]; line(g, `M${a} L${e}`, 13); line(g, `M${a} L${e}`, 7.5, '#a57c4a'); line(g, `M${e} q${dir * 4} -14 ${dir * 16} -13 q${dir * 9} 2 ${dir * 5} 9`, 9); line(g, `M${e} q${dir * 4} -14 ${dir * 16} -13 q${dir * 9} 2 ${dir * 5} 9`, 4.5, '#a57c4a'); };
  board(L, T, 1); board(R, T, -1);
  line(g, `M${T} L${T2}`, 9); line(g, `M${T} L${T2}`, 4.5, '#a57c4a');
  line(g, `M${R2} l18 12 M${R} l10 16 M${L} l-20 8`, 3.5, '#6d4f2c');
  tuft(g, r, 200, 266, 17); tuft(g, r, 60, 258, 14);
}
window.paintCamp = (cv) => {
  cv.width = C * 4; cv.height = C * 3;
  const g = cv.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  SPR.forEach((fn, i) => { g.save(); g.translate((i % 4) * C, Math.floor(i / 4) * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); fn(g, rng(2000 + i * 7919)); g.restore(); });
};
