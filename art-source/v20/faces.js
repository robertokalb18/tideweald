// Tideweald v20: the cast, painted in code. Nine medallions, 3 x 4 cells of 512 px.
// Each figure is a cartoon redrawn after a public-domain drawing: the pose, dress and headgear come from the 1899
// Norwegian Heimskringla illustrations (Project Gutenberg #22093); see public/art/credits.txt for which is which.
const F = 512, INK = '#2b2118';
const P = (d) => new Path2D(d);
const line = (g, d, w = 5, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(typeof d === 'string' ? P(d) : d); };
const fill = (g, d, c) => { g.fillStyle = c; g.fill(typeof d === 'string' ? P(d) : d); };
const inked = (g, d, c, w = 6) => { const p = typeof d === 'string' ? P(d) : d; fill(g, p, c); line(g, p, w); };
const within = (g, d, fn) => { g.save(); g.clip(typeof d === 'string' ? P(d) : d); fn(); g.restore(); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
/** Short parallel pen strokes, the hatching of the source drawings, as one step of shade. */
function hatch(g, x0, y0, dx, dy, n, lx, ly, c, w = 3) {
  g.strokeStyle = c; g.lineWidth = w; g.beginPath();
  for (let i = 0; i < n; i++) { g.moveTo(x0 + dx * i, y0 + dy * i); g.lineTo(x0 + dx * i + lx, y0 + dy * i + ly); }
  g.stroke();
}
function sky(g, top, bottom, extra) {
  const l = g.createLinearGradient(0, 0, 0, F); l.addColorStop(0, top); l.addColorStop(1, bottom);
  g.fillStyle = l; g.fillRect(0, 0, F, F); extra?.();
}
// The face: turned a little to the right. `o` holds the differences between people.
const FACE = 'M184 196 C180 250 190 290 218 322 C238 344 270 346 292 324 C320 294 330 250 328 196 C326 108 186 106 184 196 Z';
const DROP = 30; // the head sits this much lower than it is drawn, so necks stay short; `low` undoes it
const low = (g, fn) => { g.save(); g.translate(0, -DROP); fn(); g.restore(); };
const glowDot = (g, x, y, r, c) => { const l = g.createRadialGradient(x, y, 2, x, y, r); l.addColorStop(0, c); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); };
function face(g, o) {
  g.translate(0, DROP);
  const shape = o.shape ?? FACE;
  // neck: filled down behind the neckline, inked only at the sides
  const neck = `M216 300 C218 334 212 350 ${(o.neck ?? 196) + 4} 360 Q258 ${o.dip ?? 384} ${(o.neckR ?? 318) - 4} 360 C302 350 296 334 298 300 Z`;
  fill(g, neck, o.skin);
  within(g, neck, () => fill(g, 'M200 318 C240 366 290 360 310 312 L310 334 C290 374 226 376 200 342 Z', o.dark));
  line(g, `M216 300 C218 334 212 350 ${(o.neck ?? 196) + 4} 360 M298 300 C296 334 302 350 ${(o.neckR ?? 318) - 4} 360`, 6);
  line(g, `M${(o.neck ?? 196) + 4} 360 Q258 ${o.dip ?? 384} ${(o.neckR ?? 318) - 4} 360`, 4.5);
  if (o.ear !== false) { inked(g, 'M188 214 C168 200 160 226 170 246 C176 260 190 262 194 252 Z', o.skin, 5); line(g, 'M176 222 C172 234 178 244 186 246', 3); }
  fill(g, shape, o.skin);
  within(g, shape, () => {
    fill(g, 'M170 120 L212 120 C200 190 204 262 242 350 L170 350 Z', o.dark);
    g.globalAlpha = 0.85; glowDot(g, 217, 266, 32, o.blush); glowDot(g, 306, 266, 27, o.blush); g.globalAlpha = 1;
    o.under?.();
  });
  line(g, shape, 6);
  // eyes
  const ey = o.eyeY ?? 226, open = o.open ?? 9;
  for (const [x, w] of [[232, 19], [296, 16]]) {
    const e = `M${x - w} ${ey} Q${x} ${ey - open * 1.5} ${x + w} ${ey + 1} Q${x} ${ey + open} ${x - w} ${ey} Z`;
    fill(g, e, '#fbf6ea');
    within(g, e, () => { dot(g, x + 4 + (o.look ?? 0), ey - 1, 8.2, o.eyes); dot(g, x + 4 + (o.look ?? 0), ey - 1, 4.6, INK); dot(g, x + 7 + (o.look ?? 0), ey - 5, 2.1, '#fff'); });
    line(g, `M${x - w - 2} ${ey + 1} Q${x} ${ey - open * 1.6} ${x + w + 1} ${ey + 1}`, 5);
    line(g, `M${x - w + 6} ${ey + open * 0.7} Q${x} ${ey + open * 1.1} ${x + w - 5} ${ey + open * 0.6}`, 2);
  }
  // brows
  const b = o.brow ?? { l: [206, 200, 232, 190, 256, 202], r: [280, 202, 298, 191, 318, 201], w: 9 };
  g.lineCap = 'round';
  line(g, `M${b.l[0]} ${b.l[1]} Q${b.l[2]} ${b.l[3]} ${b.l[4]} ${b.l[5]}`, b.w, o.browC ?? o.hair);
  line(g, `M${b.r[0]} ${b.r[1]} Q${b.r[2]} ${b.r[3]} ${b.r[4]} ${b.r[5]}`, b.w, o.browC ?? o.hair);
  // nose
  line(g, o.nose ?? 'M270 218 C272 238 280 250 284 260 C282 270 268 272 260 268', 4.5);
  // mouth
  if (o.mouth !== null) line(g, o.mouth ?? 'M244 298 Q266 308 290 296', 5);
  o.over?.();
}
const brooch = (g, x, y, r = 19) => { inked(g, (() => { const p = new Path2D(); p.ellipse(x, y, r * 0.86, r, 0, 0, 7); return p; })(), '#c8962e', 5); line(g, `M${x - 7} ${y} L${x + 7} ${y} M${x} ${y - 9} L${x} ${y + 9}`, 2.5, '#6d4a12'); dot(g, x - 5, y - 7, 3, '#f4dc9a'); };
const fur = (g, d, c, seed = 3) => { inked(g, d, c, 6); };

const CAST = {
  thora(g, old) {
    sky(g, old ? '#f0dcc0' : '#dcebe6', old ? '#c9a78c' : '#a9c9cb');
    const skin = '#f2c39c', dark = '#dda57c';
    // hair and scarf behind
    inked(g, 'M176 150 C140 176 130 236 146 300 C150 338 134 366 124 388 L196 392 C214 330 196 250 200 190 Z', '#ece0c2');
    // shoulders: linen shift, blue apron dress, brooches and beads
    inked(g, 'M42 530 C46 444 104 404 190 382 L324 382 C410 402 468 444 474 530 Z', '#efe3c6');
    hatch(g, 78, 470, 12, -6, 6, -10, 34, 'rgba(120,96,60,.5)');
    hatch(g, 398, 440, 12, 7, 6, 10, 34, 'rgba(120,96,60,.5)');
    inked(g, 'M138 530 L150 424 C170 412 190 420 196 430 C230 468 290 468 322 430 C330 418 350 412 368 424 L380 530 Z', '#3d6f9e');
    within(g, 'M138 530 L150 424 C170 412 190 420 196 430 C230 468 290 468 322 430 C330 418 350 412 368 424 L380 530 Z', () => { fill(g, 'M130 420 L200 420 C196 460 200 500 210 540 L120 540 Z', '#2f5880'); hatch(g, 300, 480, 14, 0, 6, -8, 46, 'rgba(20,40,66,.45)'); });
    line(g, 'M168 440 Q258 520 350 440', 3); for (let i = 0; i < 9; i++) { const t = i / 8, x = 172 + t * 176, y = 446 + Math.sin(t * Math.PI) * 38; dot(g, x, y, 8, INK); dot(g, x, y, 6, ['#b8452f', '#d9a441', '#3f8f82'][i % 3]); }
    face(g, {
      skin, dark, blush: old ? '#dd9a80' : '#e58c70', hair: old ? '#b9b2a6' : '#7a4b2a', eyes: '#4a6e7d', browC: old ? '#a39b8e' : '#6b4125',
      brow: { l: [208, 202, 232, 192, 256, 201], r: [280, 201, 298, 191, 317, 199], w: 8 },
      under: old ? () => line(g, 'M210 246 Q224 255 242 249 M286 249 Q299 255 313 246 M206 238 L196 234 M206 246 L197 247 M318 238 L326 235 M238 280 Q229 296 236 312 M298 278 Q306 294 298 310 M226 168 Q258 160 300 168 M232 180 Q260 174 294 180', 2.8, '#b98566') : null,
      mouth: 'M244 300 Q268 312 292 296',
      ear: false,
    });
    // a lock of hair and the headscarf over the brow
    inked(g, 'M186 212 C178 176 196 150 226 146 C210 166 202 186 200 226 C196 240 190 232 186 212 Z', old ? '#c9c2b6' : '#7a4b2a', 5);
    inked(g, 'M178 214 C160 120 206 84 262 84 C318 84 346 122 334 196 C322 152 292 138 252 142 C214 146 190 170 178 214 Z', '#f3ead0');
    within(g, 'M178 214 C160 120 206 84 262 84 C318 84 346 122 334 196 C322 152 292 138 252 142 C214 146 190 170 178 214 Z', () => fill(g, 'M150 220 C160 150 190 120 240 104 L150 80 Z', '#d9caa2'));
    line(g, 'M196 160 C214 126 246 112 286 112 M320 160 C310 132 296 122 280 118', 3.5);
    line(g, 'M148 300 C158 270 156 230 164 200 M168 330 C176 290 172 250 178 220', 3.5);
    low(g, () => { brooch(g, 172, 436); brooch(g, 346, 436); });
  },
  ivar(g) {
    sky(g, '#e3ebcf', '#b3c79c', () => { fill(g, 'M0 330 C80 250 120 320 170 290 C260 240 330 330 400 270 C450 236 480 280 512 262 V512 H0 Z', '#9cb77f'); });
    const skin = '#eebd94', dark = '#d59a6e', hair = '#d9ab4e', hs = '#b78531';
    inked(g, 'M172 160 C140 210 152 286 168 326 C188 340 214 330 210 300 L200 180 Z', hs);
    inked(g, 'M322 160 C356 210 350 280 334 322 C318 336 300 326 302 300 L314 180 Z', hs);
    inked(g, 'M30 530 C40 440 104 402 192 380 L322 380 C412 400 474 440 484 530 Z', '#587c3c');
    within(g, 'M30 530 C40 440 104 402 192 380 L322 380 C412 400 474 440 484 530 Z', () => { fill(g, 'M20 540 C50 430 120 410 190 384 C170 440 180 500 190 540 Z', '#456329'); hatch(g, 380, 440, 13, 9, 7, 12, 40, 'rgba(30,50,16,.5)', 3.5); });
    inked(g, 'M190 380 C206 430 236 470 258 482 C284 466 312 428 324 380 C300 398 216 398 190 380 Z', '#e9d7ac');
    line(g, 'M182 384 C200 444 232 484 258 498 C290 480 322 438 334 384', 10, '#a3402c'); line(g, 'M182 384 C200 444 232 484 258 498 C290 480 322 438 334 384', 3, '#f0cf83');
    face(g, {
      skin, dark, blush: '#dd8560', hair, eyes: '#4f7a4a', browC: '#a87527', ear: false,
      brow: { l: [206, 200, 230, 188, 256, 198], r: [280, 198, 298, 187, 318, 197], w: 11 },
      nose: 'M270 218 C272 238 282 250 287 262 C284 273 268 275 258 270',
      mouth: null,
      under: () => { fill(g, 'M176 252 C196 262 206 282 216 288 C236 276 300 276 312 286 C322 272 326 262 334 250 L330 350 L180 350 Z', hair); fill(g, 'M176 252 C196 270 204 300 232 344 L176 350 Z', hs); },
      over: () => { inked(g, 'M232 288 C248 280 260 282 267 286 C276 281 290 280 304 287 C296 302 280 298 268 296 C256 300 242 302 232 288 Z', hair, 4); line(g, 'M250 306 Q268 316 288 305', 5); hatch(g, 226, 316, 14, 2, 6, 5, 15, 'rgba(110,70,20,.75)', 3); },
    });
    inked(g, 'M176 210 C156 118 212 74 272 80 C334 86 352 142 334 208 C330 172 316 150 296 140 C284 156 246 160 222 150 C204 160 188 180 176 210 Z', hair);
    within(g, 'M176 210 C156 118 212 74 272 80 C334 86 352 142 334 208 C330 172 316 150 296 140 C284 156 246 160 222 150 C204 160 188 180 176 210 Z', () => fill(g, 'M160 220 C160 140 190 110 230 86 L150 80 Z', hs));
    line(g, 'M200 150 C214 116 240 98 272 96 M296 138 C292 116 284 106 276 100 M222 148 C234 124 250 114 268 110', 3.5, '#7d571b');
    // a sprig of oak at the shoulder
    low(g, () => { line(g, 'M392 470 C404 440 420 420 444 404', 6); for (const [x, y, r] of [[408, 432, -0.7], [430, 410, -0.2], [424, 440, 0.6], [448, 402, 0.2]]) { g.save(); g.translate(x, y); g.rotate(r); inked(g, 'M0 0 C-14 -10 -12 -32 0 -42 C12 -32 14 -10 0 0 Z', '#8fae55', 4); g.restore(); } });
  },
  astrid(g) {
    sky(g, '#d9e8f0', '#8fb5c6', () => { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; for (const [x, y, l] of [[20, 356, 90], [130, 392, 70], [380, 370, 100], [420, 410, 70]]) line(g, `M${x} ${y} q${l / 4} -12 ${l / 2} 0 t${l / 2} 0`, 5, 'rgba(255,255,255,.8)'); });
    const skin = '#eeb98f', dark = '#d6966a', hair = '#b4512a', hs = '#8f3b1c';
    inked(g, 'M170 170 C140 220 150 300 160 350 C158 396 150 420 150 440 L206 424 L204 190 Z', hs);
    inked(g, 'M28 530 C36 440 100 408 186 384 L328 384 C414 406 476 440 486 530 Z', '#2f7d7a');
    within(g, 'M28 530 C36 440 100 408 186 384 L328 384 C414 406 476 440 486 530 Z', () => { fill(g, 'M20 540 C50 440 110 420 180 390 C164 440 172 500 184 540 Z', '#22605e'); hatch(g, 388, 450, 13, 8, 7, 12, 40, 'rgba(10,46,46,.55)', 3.5); });
    // fur collar
    g.beginPath(); { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26, x = 150 + t * 216, y = 396 + Math.sin(t * Math.PI) * 66; pts.push([x + (i % 2 ? 7 : -5), y + (i % 2 ? 16 : 34)]); } const p = new Path2D(); p.moveTo(178, 372); for (const q of pts) p.lineTo(...q); p.lineTo(338, 372); p.quadraticCurveTo(258, 420, 178, 372); p.closePath(); inked(g, p, '#a98a63', 5); hatch(g, 176, 404, 13, 0, 13, -2, 18, 'rgba(70,46,22,.6)', 3); }
    face(g, {
      skin, dark, blush: '#d9704f', hair, eyes: '#3f7ea3', browC: '#8f3b1c', ear: false, open: 7.5,
      brow: { l: [206, 203, 234, 194, 258, 207], r: [280, 207, 300, 193, 319, 200], w: 8 },
      mouth: 'M246 300 Q262 304 296 292',
      under: () => { for (const [x, y] of [[214, 252], [226, 262], [238, 252], [294, 256], [304, 248], [312, 260], [252, 246]]) dot(g, x, y, 2.6, '#b8693f'); },
      over: () => line(g, 'M314 276 L322 252', 3.5, '#b8693f'),
    });
    inked(g, 'M174 216 C152 120 206 78 266 80 C326 82 354 130 334 206 C328 168 306 144 268 138 C224 144 194 166 184 216 C182 232 176 230 174 216 Z', hair);
    within(g, 'M174 216 C152 120 206 78 266 80 C326 82 354 130 334 206 C328 168 306 144 268 138 C224 144 194 166 184 216 Z', () => fill(g, 'M160 230 C160 140 196 110 246 84 L150 70 Z', hs));
    line(g, 'M266 84 C262 104 264 122 268 138 M206 150 C218 122 240 104 260 98 M320 158 C312 128 296 110 276 100', 3.5, '#6d2a12');
    // the braids
    for (const [x, y, n, s] of [[172, 230, 10, -1], [337, 222, 10, 1]]) for (let i = 0; i < n; i++) { const p = new Path2D(); p.ellipse(x + s * (i * 2) + (i % 2 ? 5 : -5), y + i * 18, 13, 19, s * (i % 2 ? 0.7 : -0.7), 0, 7); inked(g, p, i % 2 ? hair : hs, 4.5); }
    inked(g, 'M136 408 h36 v13 h-36 Z', '#d9a441', 4); inked(g, 'M338 400 h36 v13 h-36 Z', '#d9a441', 4);
  },
  hallvard(g, bare) {
    bare ? sky(g, '#d9e2e4', '#9fb4bd') : sky(g, '#e9c9a4', '#a9624a', () => { inked(g, 'M392 60 L512 40 L512 300 L404 280 C420 210 416 130 392 60 Z', '#b13a26', 5); line(g, 'M400 130 L512 118 M410 206 L512 208', 9, '#ead9b4'); });
    const skin = '#dca67c', dark = '#bb8158', hair = '#6a5140', hs = '#4a372b';
    // long hair behind
    inked(g, 'M172 180 C128 236 124 330 104 400 C150 420 196 410 214 380 L206 190 Z', hs);
    inked(g, 'M330 180 C372 236 378 330 402 396 C360 420 316 410 298 380 L312 190 Z', hs);
    inked(g, 'M22 530 C30 440 92 404 178 384 L336 384 C424 404 484 440 492 530 Z', '#9c3324');
    within(g, 'M22 530 C30 440 92 404 178 384 L336 384 C424 404 484 440 492 530 Z', () => { fill(g, 'M10 540 C44 440 100 420 170 392 C150 450 160 500 170 540 Z', '#742316'); hatch(g, 392, 444, 13, 9, 7, 12, 42, 'rgba(60,10,4,.55)', 3.5); });
    { const p = new Path2D(); p.moveTo(140, 396); for (let i = 0; i <= 24; i++) { const t = i / 24; p.lineTo(136 + t * 244 + (i % 2 ? 6 : -4), 414 + Math.sin(t * Math.PI) * 54 + (i % 2 ? 6 : 26)); } p.lineTo(376, 396); p.quadraticCurveTo(258, 442, 140, 396); p.closePath(); inked(g, p, '#5b5048', 5); }
    face(g, {
      skin, dark, blush: '#b8603f', hair, eyes: '#5d6b6e', browC: hs, ear: false, open: bare ? 8.5 : 6.5, eyeY: 230,
      brow: bare ? { l: [206, 208, 232, 197, 257, 204], r: [280, 204, 299, 196, 319, 206], w: 11 } : { l: [204, 202, 232, 200, 260, 218], r: [280, 218, 300, 199, 322, 202], w: 13 },
      nose: 'M272 222 C276 244 286 254 291 266 C288 278 268 280 256 274',
      mouth: null,
      over: () => { line(g, 'M300 206 L316 270', 4, '#8d4f36'); line(g, 'M212 246 C220 252 232 252 240 248 M284 250 C294 254 304 252 312 246', 3, '#8d5a3a'); },
    });
    // beard, to the chest, with two plaits
    const beard = bare ? 'M184 252 C197 272 208 282 226 288 C246 278 260 282 270 288 C282 280 300 280 312 290 C324 280 328 266 332 248 C340 300 334 352 304 378 C284 392 238 392 218 376 C190 350 180 304 184 252 Z' : 'M182 250 C196 268 206 280 226 286 C246 276 260 280 270 286 C282 278 300 278 312 288 C324 278 330 264 334 246 C346 320 344 392 312 452 C296 484 282 470 270 500 C258 474 236 486 218 452 C182 392 170 320 182 250 Z';
    inked(g, beard, hair);
    within(g, beard, () => { fill(g, 'M170 250 C190 320 196 400 238 470 L160 470 Z', hs); line(g, 'M214 306 C214 350 226 400 240 440 M246 318 C246 360 254 410 262 462 M288 318 C292 360 288 410 280 456 M314 306 C318 350 312 390 302 430', 4, '#38281d'); line(g, 'M232 300 C240 330 238 350 244 372 M302 300 C300 330 302 350 296 372', 3, '#8d7560'); });
    line(g, 'M240 302 Q270 296 298 303', 5.5); inked(g, 'M224 286 C244 276 262 280 270 288 C280 279 300 277 316 288 C300 300 284 296 270 296 C256 298 240 302 224 286 Z', hair, 4.5);
    if (bare) {
      // his own hair, flattened by the helmet, with a braid at the temple; and his mother's brow
      const top = 'M170 232 C150 122 206 78 262 78 C326 78 358 126 340 226 C336 184 322 156 300 142 C280 150 262 146 250 140 C232 158 212 168 200 178 C186 194 178 210 170 232 Z';
      inked(g, top, hair); within(g, top, () => fill(g, 'M150 240 C156 140 196 108 240 80 L140 60 Z', hs));
      line(g, 'M250 140 C246 118 250 98 258 82 M206 168 C212 138 230 112 250 98 M318 156 C314 130 300 108 284 96', 3.5, '#38281d');
      return;
    }
    inked(g, 'M206 440 h30 v15 h-30 Z', '#c8962e', 4); inked(g, 'M296 440 h30 v15 h-30 Z', '#c8962e', 4);
    // helmet, conical, after the source drawing
    const helm = 'M166 204 C168 150 214 84 262 30 C306 84 344 146 346 200 C300 178 214 178 166 204 Z';
    inked(g, helm, '#8f979b');
    within(g, helm, () => { fill(g, 'M160 210 C176 140 220 84 262 30 C250 90 232 140 236 210 Z', '#6c757a'); line(g, 'M262 30 C272 90 276 140 276 200', 5, '#4e565a'); fill(g, 'M286 90 C304 116 314 140 318 168 L306 166 C300 140 292 114 280 96 Z', '#c3cacc'); });
    inked(g, 'M160 208 C212 176 302 176 352 206 L350 224 C300 196 214 196 164 226 Z', '#b98a35'); for (const x of [186, 222, 260, 298, 330]) dot(g, x, 206 - Math.sin(((x - 160) / 192) * Math.PI) * 11 + 2, 4, INK);
    inked(g, 'M250 192 L278 192 L276 246 C268 254 260 254 254 246 Z', '#8f979b', 5);
  },
  hild(g) {
    sky(g, '#cfd9e2', '#8197ac', () => { fill(g, 'M0 300 H512 V512 H0 Z', '#6f8ba0'); line(g, 'M0 300 H512', 4, 'rgba(43,33,24,.6)'); for (const [x, y] of [[20, 336], [90, 366], [400, 340], [440, 380]]) line(g, `M${x} ${y} q14 -8 28 0 t28 0`, 4, 'rgba(240,246,246,.7)'); });
    const skin = '#e7bd9b', dark = '#c99570';
    inked(g, 'M170 160 C136 210 140 300 120 380 L210 400 L204 180 Z', '#4f4a55');
    inked(g, 'M330 160 C368 210 366 300 392 380 L302 400 L310 180 Z', '#4f4a55');
    inked(g, 'M26 530 C40 430 100 400 176 372 L336 372 C414 398 474 430 488 530 Z', '#4f4a55');
    within(g, 'M26 530 C40 430 100 400 176 372 L336 372 C414 398 474 430 488 530 Z', () => { fill(g, 'M10 540 C40 440 100 410 170 380 C150 440 160 500 170 540 Z', '#3a3641'); hatch(g, 400, 440, 12, 9, 7, 10, 42, 'rgba(20,16,26,.6)', 3.5); });
    inked(g, 'M196 378 C226 420 290 420 318 378 L334 392 C300 446 216 446 180 392 Z', '#c9b48a');
    face(g, {
      skin, dark, blush: '#d58a6c', hair: '#d9d5cc', eyes: '#6f8794', browC: '#b9b3a7', ear: false, open: 6.5,
      shape: 'M186 198 C182 250 188 290 214 324 C236 350 272 350 294 326 C320 294 328 250 326 198 C324 112 188 110 186 198 Z',
      brow: { l: [208, 206, 232, 196, 256, 208], r: [280, 208, 298, 197, 316, 205], w: 7 },
      mouth: 'M246 302 Q268 308 290 300',
      under: () => {
        line(g, 'M206 180 Q256 168 306 180 M216 166 Q256 156 298 166', 2.8, '#b27f5c');
        line(g, 'M208 244 Q222 254 240 248 M284 248 Q298 254 312 242 M212 256 Q224 262 236 258', 2.8, '#b27f5c');
        line(g, 'M242 274 C236 286 236 298 240 308 M298 272 C304 284 304 296 300 306 M256 322 Q270 328 284 322', 2.8, '#b27f5c');
      },
    });
    inked(g, 'M180 206 C176 150 210 124 256 124 C304 124 336 152 332 206 C322 168 296 150 256 150 C216 150 192 170 180 206 Z', '#e6e2d8', 5);
    line(g, 'M256 126 V150 M220 134 C212 146 204 156 200 170 M294 134 C304 146 312 156 316 170', 3, '#a39d90');
    const hood = 'M170 220 C140 112 196 62 258 62 C322 62 372 114 342 220 C340 158 306 122 256 122 C206 122 174 158 170 220 Z';
    inked(g, hood, '#5d5765'); within(g, hood, () => fill(g, 'M150 230 C150 130 200 90 256 62 L130 60 Z', '#46414d'));
    // her lamp
    g.translate(-26, -DROP - 26);
    const glow = g.createRadialGradient(392, 432, 6, 392, 432, 120); glow.addColorStop(0, 'rgba(255,214,120,.95)'); glow.addColorStop(0.35, 'rgba(255,186,84,.5)'); glow.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = glow; g.fillRect(260, 300, 252, 212);
    inked(g, 'M344 462 C352 492 432 492 440 462 C420 474 364 474 344 462 Z', '#7d6b57', 5); inked(g, 'M392 398 C408 424 410 444 392 460 C374 444 376 424 392 398 Z', '#ffd46b', 5); fill(g, 'M392 428 C400 440 400 450 392 456 C384 450 384 440 392 428 Z', '#e8742c');
  },
  una(g, grave) {
    grave ? sky(g, '#dfe6dc', '#b4c1b4') : sky(g, '#f3e9c6', '#cfd49a', () => { for (const [x, y, c] of [[70, 420, '#fff'], [120, 380, '#e6c04a'], [420, 400, '#fff'], [460, 350, '#e6c04a'], [50, 340, '#d96f7f']]) { for (let a = 0; a < 5; a++) dot(g, x + Math.cos(a * 1.257) * 11, y + Math.sin(a * 1.257) * 11, 8, c); dot(g, x, y, 6, '#b8782a'); } });
    const skin = '#f5cba6', dark = '#e2ab82', hair = '#8a5a30', hs = '#6b4222';
    inked(g, 'M92 530 C96 456 140 424 206 404 L308 404 C372 424 418 456 424 530 Z', '#d9a03c');
    within(g, 'M92 530 C96 456 140 424 206 404 L308 404 C372 424 418 456 424 530 Z', () => { fill(g, 'M80 540 C100 456 150 430 200 410 C190 450 196 500 204 540 Z', '#b57f26'); hatch(g, 352, 456, 11, 8, 6, 9, 34, 'rgba(90,54,8,.55)', 3.5); });
    inked(g, 'M206 400 C232 424 284 424 310 400 L318 414 C286 446 228 446 198 414 Z', '#f0e4c8', 5);
    face(g, {
      skin, dark, blush: '#ef8f78', hair, eyes: '#5a7d4a', browC: hs, ear: false, open: grave ? 10 : 11.5, eyeY: 236, neck: 212, neckR: 304,
      shape: 'M180 206 C178 256 190 300 220 326 C242 344 272 344 294 326 C322 300 334 256 332 206 C330 108 182 108 180 206 Z',
      brow: grave ? { l: [209, 207, 232, 198, 255, 197], r: [281, 197, 300, 198, 319, 205], w: 7 } : { l: [210, 206, 232, 194, 254, 202], r: [282, 202, 300, 193, 318, 203], w: 7 },
      nose: 'M268 242 C272 252 276 258 278 264 C274 270 266 270 260 266', mouth: null,
      under: () => { for (const [x, y] of [[212, 264], [224, 272], [236, 262], [292, 266], [304, 260], [312, 270], [246, 254], [284, 254]]) dot(g, x, y, 2.6, '#c07a4c'); },
      over: () => { if (grave) return line(g, 'M250 300 Q268 302 287 298', 5); const m = 'M238 290 Q268 298 298 286 Q292 318 266 318 Q244 316 238 290 Z'; fill(g, m, '#8d3a2c'); within(g, m, () => { fill(g, 'M234 284 L302 280 L298 298 L240 301 Z', '#fdf8ec'); fill(g, 'M262 286 h13 v18 h-13 Z', '#6b2a20'); }); line(g, m, 5); },
    });
    inked(g, 'M172 220 C152 120 206 80 262 80 C322 80 360 124 338 214 C330 176 310 152 274 142 C262 158 228 168 204 170 C190 182 180 200 172 220 Z', hair);
    within(g, 'M172 220 C152 120 206 80 262 80 C322 80 360 124 338 214 C330 176 310 152 274 142 C262 158 228 168 204 170 Z', () => fill(g, 'M150 230 C160 140 190 110 240 82 L140 70 Z', hs));
    line(g, 'M262 84 C268 104 272 122 274 142 M200 160 C212 130 232 110 256 102 M322 162 C316 132 300 112 280 104', 3.5, '#4d2e15');
    for (const [x, y, s] of [[166, 244, -1], [342, 240, 1]]) { for (let i = 0; i < 8; i++) { const p = new Path2D(); p.ellipse(x + s * i * 4 + (i % 2 ? 5 : -5), y + i * 16, 12, 17, s * (i % 2 ? 0.7 : -0.7), 0, 7); inked(g, p, i % 2 ? hair : hs, 4.5); } inked(g, `M${x + s * 28 - 15} ${y + 132} h30 l-6 14 l8 16 l-17 -9 l-17 9 l8 -16 Z`, '#b8452f', 4); }
  },
  unaGrown(g) {
    sky(g, '#dfeaf2', '#a8c3d2');
    const skin = '#f1c39c', dark = '#dba27a', hair = '#8a5a30', hs = '#6b4222';
    inked(g, 'M172 180 C142 230 150 300 160 360 L214 380 L206 190 Z', hs);
    inked(g, 'M42 530 C48 446 106 408 190 384 L324 384 C408 406 464 446 470 530 Z', '#3f73a8');
    within(g, 'M42 530 C48 446 106 408 190 384 L324 384 C408 406 464 446 470 530 Z', () => { fill(g, 'M30 540 C54 450 112 420 180 392 C162 446 172 500 182 540 Z', '#2f5880'); hatch(g, 384, 446, 13, 8, 7, 12, 40, 'rgba(14,34,60,.55)', 3.5); });
    inked(g, 'M186 382 C214 420 302 420 328 382 L340 396 C306 446 208 446 174 396 Z', '#d9caa2', 5);
    face(g, {
      skin, dark, blush: '#e58c70', hair, eyes: '#5a7d4a', browC: hs, ear: false,
      brow: { l: [207, 201, 232, 189, 257, 202], r: [280, 202, 299, 189, 318, 199], w: 8 },
      mouth: 'M242 296 Q268 314 296 292',
      under: () => { for (const [x, y] of [[214, 256], [226, 264], [238, 254], [294, 258], [304, 250], [312, 262]]) dot(g, x, y, 2.4, '#c07a4c'); },
    });
    inked(g, 'M174 214 C152 116 208 76 264 78 C326 80 356 128 336 210 C330 172 312 150 284 140 C262 160 226 166 202 168 C188 180 180 196 174 214 Z', hair);
    within(g, 'M174 214 C152 116 208 76 264 78 C326 80 356 128 336 210 C330 172 312 150 284 140 C262 160 226 166 202 168 Z', () => fill(g, 'M150 230 C160 140 190 110 240 82 L140 70 Z', hs));
    line(g, 'M284 140 C280 118 272 100 262 84 M202 158 C214 128 234 108 258 100 M322 160 C314 130 300 112 280 104', 3.5, '#4d2e15');
    // the red ribbon she wore as a child
    for (let i = 0; i < 10; i++) { const p = new Path2D(); p.ellipse(340 + i * 1.2 + (i % 2 ? 6 : -6), 232 + i * 18, 14, 20, i % 2 ? 0.7 : -0.7, 0, 7); inked(g, p, i % 2 ? hair : hs, 4.5); }
    inked(g, 'M330 410 h38 l-6 14 l9 16 l-22 -9 l-21 9 l8 -16 Z', '#b8452f', 4.5);
    // spear over the shoulder, bronze pin
    low(g, () => { line(g, 'M96 530 L70 96', 12); line(g, 'M96 530 L70 96', 6, '#8a6136'); inked(g, 'M68 100 C52 66 56 40 66 14 C80 38 86 66 74 98 Z', '#b9c1c4', 5);
    brooch(g, 206, 430, 16); });
  },
  colman(g) {
    sky(g, '#e6e4d2', '#b5bfa2');
    const skin = '#eec3a0', dark = '#d29f78', hair = '#a7a197';
    inked(g, 'M34 530 C44 440 100 400 170 376 L342 376 C414 400 470 440 480 530 Z', '#7a5f43');
    within(g, 'M34 530 C44 440 100 400 170 376 L342 376 C414 400 470 440 480 530 Z', () => { fill(g, 'M20 540 C46 440 104 410 164 382 C150 440 158 500 168 540 Z', '#5d4630'); hatch(g, 396, 440, 12, 9, 7, 10, 42, 'rgba(40,24,10,.6)', 3.5); });
    inked(g, 'M148 372 C130 330 150 290 184 280 L330 280 C364 292 382 330 364 372 C330 440 186 440 148 372 Z', '#8c6e4f');
    within(g, 'M148 372 C130 330 150 290 184 280 L330 280 C364 292 382 330 364 372 C330 440 186 440 148 372 Z', () => fill(g, 'M130 360 C140 300 170 280 200 276 C184 330 190 380 220 424 L130 420 Z', '#6d5338'));
    face(g, {
      skin, dark, blush: '#dd8d6c', hair, eyes: '#6b5a3a', browC: '#8f897f', open: 7.5,
      brow: { l: [206, 199, 230, 188, 256, 202], r: [280, 202, 300, 188, 320, 199], w: 10 },
      nose: 'M270 218 C273 240 284 252 289 264 C286 276 268 277 258 271',
      mouth: 'M240 298 Q268 316 298 294',
      under: () => { hatch(g, 206, 296, 10, 4, 5, 3, 9, 'rgba(120,112,100,.8)', 3); hatch(g, 246, 324, 10, 0, 6, 1, 9, 'rgba(120,112,100,.8)', 3); hatch(g, 304, 306, 7, -5, 4, 2, 9, 'rgba(120,112,100,.8)', 3); line(g, 'M206 246 Q222 256 238 250 M284 250 Q298 256 314 244', 2.8, '#b27f5c'); line(g, 'M212 170 Q256 160 300 170', 2.8, '#b27f5c'); },
    });
    // the tonsure
    inked(g, 'M180 206 C166 176 172 150 188 140 C196 158 206 162 214 150 C226 160 244 160 256 148 C270 160 288 160 298 148 C308 160 318 156 324 140 C340 152 344 178 332 204 C328 184 322 176 314 170 C286 180 228 180 200 170 C190 178 184 190 180 206 Z', hair, 5);
    line(g, 'M190 140 C206 112 230 100 258 100 C286 100 310 114 324 140', 5);
    fill(g, 'M194 142 C210 118 232 106 258 106 C284 106 304 118 319 140 C306 154 300 146 296 142 C286 154 272 154 256 142 C242 154 228 154 214 144 C206 154 200 152 194 142 Z', skin);
    line(g, 'M236 118 Q248 112 262 114', 3, '#fbe3cc');
    // a little wooden cross on a cord
    low(g, () => { line(g, 'M206 400 C226 446 292 446 310 400', 3.5); inked(g, 'M250 432 h14 v14 h13 v12 h-13 v30 h-14 v-30 h-13 v-12 h13 Z', '#b98a4e', 4); });
  },
  runa(g) {
    sky(g, '#e2ddd2', '#b0a898');
    const skin = '#e3b48e', dark = '#c28e66', hair = '#33291f', hs = '#1f1812';
    inked(g, 'M174 170 C150 214 152 280 170 318 L214 330 L206 190 Z', hs);
    inked(g, 'M328 170 C352 214 350 270 336 306 L300 322 L312 190 Z', hs);
    inked(g, 'M52 530 C58 450 110 410 190 384 L324 384 C402 408 456 450 462 530 Z', '#7a4c3c');
    within(g, 'M52 530 C58 450 110 410 190 384 L324 384 C402 408 456 450 462 530 Z', () => { fill(g, 'M40 540 C60 450 116 420 180 392 C164 446 172 500 182 540 Z', '#5a3529'); fill(g, 'M360 440 l58 14 l-10 60 l-60 -12 Z', '#a3402c'); line(g, 'M360 440 l58 14 l-10 60 l-60 -12 Z', 3); hatch(g, 364, 446, 12, 3, 5, 0, 8, '#ead9b4', 2.5); });
    inked(g, 'M184 380 C204 356 312 356 330 380 C340 404 322 426 300 430 C270 440 232 438 206 428 C184 420 176 400 184 380 Z', '#8f5b46');
    line(g, 'M200 396 C236 412 284 410 316 392 M206 414 C240 426 280 424 308 410', 3.5);
    face(g, {
      skin, dark, blush: '#cf7a58', hair, eyes: '#4d4032', browC: hs, ear: false, open: 8.5,
      shape: 'M186 196 C182 250 194 288 222 324 C242 344 268 344 288 324 C314 290 328 250 326 196 C324 108 188 106 186 196 Z',
      brow: { l: [208, 206, 232, 193, 256, 200], r: [280, 200, 298, 192, 317, 204], w: 8.5 },
      mouth: 'M248 302 Q268 300 288 303',
      under: () => { g.globalAlpha = 0.55; fill(g, 'M196 262 C210 276 214 296 222 318 L190 300 Z', dark); fill(g, 'M322 262 C308 276 304 296 296 314 L324 296 Z', dark); g.globalAlpha = 1; line(g, 'M212 244 Q224 252 240 247 M286 247 Q298 252 310 243', 2.6, '#a8714c'); },
    });
    inked(g, 'M176 224 C156 122 208 80 262 82 C324 84 354 132 334 222 C332 184 318 160 306 154 C296 176 276 162 262 158 C246 178 224 172 212 164 C196 180 184 196 176 224 Z', hair);
    line(g, 'M212 160 C218 134 232 116 252 106 M262 156 C260 134 262 118 268 104 M306 152 C304 130 294 114 280 104', 3.5, '#6a5744');
  },
};
// the last three are the same people at another moment: Una grave, Hallvard without his helmet, Thora grown old
const ORDER = ['thora', 'ivar', 'astrid', 'hallvard', 'hild', 'una', 'unaGrown', 'colman', 'runa', 'una+', 'hallvard+', 'thora+'];

function medallion(g, fn, k) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.save(); g.beginPath(); g.arc(256, 256, 244, 0, 7); g.clip();
  // the bust is drawn a little larger and lower than the disc, so the head fills it
  g.translate(256, 256); g.scale(1.1, 1.1); g.translate(-258, k.startsWith('hallvard') ? -262 : -272);
  fn(g, k.endsWith('+')); g.restore();
  g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(256, 256, 246, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(250,244,230,.9)'; g.lineWidth = 5; g.beginPath(); g.arc(256, 256, 238, 0, 7); g.stroke();
}
window.paintFaces = (cv) => {
  cv.width = F * 3; cv.height = F * 4;
  const g = cv.getContext('2d');
  ORDER.forEach((k, i) => { g.save(); g.translate((i % 3) * F, Math.floor(i / 3) * F); medallion(g, CAST[k.replace('+', '')], k); g.restore(); });
};
