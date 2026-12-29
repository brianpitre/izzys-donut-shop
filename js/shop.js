/* =====================================================================
   SHOP: the building, the counter, the donut case, and everything on them.

   An old-fashioned mom-and-pop donut shop: butter-yellow walls, honey
   wood, red-checked curtains and tablecloths, a brass cash register and
   a pot of coffee that's always on.

   There are two floor plans. "wide" suits a computer or an iPad on its
   side; "tall" suits a phone or a narrow window. The game picks
   whichever one makes things biggest on the screen it's on.

   x runs left to right, z runs toward the player, y is up.
   ===================================================================== */

// slope: how many degrees the donut case tips toward the player. high: how tall the back wall is.
// rows: the trays of donuts, back row first, in the order the flavors are listed in settings.js: how far forward, where each one is, how wide and how deep
const PLANS = {
  wide: {
    slope: 18, high: 3.36, halfWidth: 7.05, counter: 7.2, back: 1.94, front: 4.46, deck: 3.08,
    rows: [{ z: 2.54, at: [-2.36, -1.18, 0, 1.18, 2.36], w: 1.10, d: 1.14, size: .50 }, { z: 3.82, at: [-2.36, -1.18, 0, 1.18, 2.36], w: 1.10, d: 1.14, size: .50 }],
    door: 5.55, sign: { over: [-.14, 2.82, .56, -.16, .84] }, step: .42, frames: { dollar: [-1.29, 1.86], ribbon: [1.10, 1.90] }, windows: [-5.15, 2.75, -9.6, 9.6], tables: [-5.15, 2.75, -9.6], chalkboard: [4.20, 1.70, .74], hutch: -2.98, sacks: 1.62, icebox: 7.0,
    register: 4.75, stools: [-6.10, -3.78, -1.32, .62, 3.34],
    props: { dome: -4.32, coffee: -3.22, sugar: .98, bell: -.98, tips: 5.92 },
  },
  tall: {
    slope: 9.5, high: 7.2, halfWidth: 3.42, counter: 3.62, back: 1.94, front: 5.84, deck: 3.62,
    rows: [{ z: 2.50, at: [-1.92, -.64, .64, 1.92], w: 1.20, d: 1.10, size: .53 }, { z: 3.76, at: [-1.62, 0, 1.62], w: 1.52, d: 1.20, size: .62 }, { z: 5.10, at: [-1.62, 0, 1.62], w: 1.52, d: 1.20, size: .62 }],
    door: 2.52, sign: { over: [0, 4.02, .50, -.56, 1.26], under: [-.70, 1.92, .58, -.50, 1], beside: [-.10, 1.98, .54, -.50, .69] }, step: .20, frames: { shopfront: [-.86, 1.90], dollar: [.04, 1.88], ribbon: [.70, 1.90] }, windows: [-2.72, 6.2, -7.0], tables: [-2.72, -7.0, 6.6], hutch: -5.0, icebox: 4.7,
    register: 2.62, stools: [-2.95, .14],
    props: { coffee: -2.74, bell: -.86 },
  },
};

const Shop = (() => {
  const COUNTER = 1.04, BENCH = .98, WALL = -4.3, SHELF = 2.56, RAIL = 1.16;
  const DISPLAY = '"Corben", "Cooper Black", Georgia, serif';
  const SCRIPT = '"Lobster", "Snell Roundhand", "Brush Script MT", cursive';
  const PLAIN = '"Nunito", "Avenir Next", "Segoe UI", sans-serif';
  const slopeOf = P => P.slope * Math.PI / 180, deckAt = (P, z) => BENCH - Math.max(0, z - P.back) * Math.tan(slopeOf(P));          // how high the top of the case is

  /* ---- Drawn surfaces ---------------------------------------------------- */

  const wood = (base, dark, light, planks, seed) => canvasTex(1024, 512, (c, w, h) => {
    const r = seeded(seed), ph = h / planks;
    for (let p = 0; p < planks; p++) {
      c.save(); c.beginPath(); c.rect(0, p * ph, w, ph); c.clip();
      c.fillStyle = base; c.fillRect(0, p * ph, w, ph); c.globalAlpha = .08 + r() * .18; c.fillStyle = p % 2 ? light : dark; c.fillRect(0, p * ph, w, ph);
      for (let i = 0; i < 30; i++) {
        const y = (p + r()) * ph, a = 2 + r() * 8, k = 1 + Math.floor(r() * 2), f = r() * TAU, f2 = r() * TAU;
        c.globalAlpha = .07 + r() * .20; c.strokeStyle = r() > .4 ? dark : light; c.lineWidth = .8 + r() * 3; c.beginPath();
        for (let x = 0; x <= w; x += 16) { const t = x / w * TAU; c.lineTo(x, y + Math.sin(t * k + f) * a + Math.sin(t * (k + 2) + f2) * a * .35); }
        c.stroke();
      }
      c.restore(); c.globalAlpha = .50; c.fillStyle = dark; c.fillRect(0, p * ph, w, 3); c.globalAlpha = .35; c.fillStyle = light; c.fillRect(0, p * ph + 3, w, 2); c.globalAlpha = 1;
    }
  }, { repeat: [1, 1] });

  const lino = () => canvasTex(512, 512, (c, w) => {      // old linoleum squares
    const r = seeded(2), q = w / 2;
    for (const [x, y, a, b] of [[0, 0, '#FFF7E4', '#E4CFA6'], [q, q, '#FFF7E4', '#E4CFA6'], [q, 0, '#A9D3C8', '#7FB5A8'], [0, q, '#A9D3C8', '#7FB5A8']]) {
      c.fillStyle = a; c.fillRect(x, y, q, q); c.fillStyle = b;
      for (let i = 0; i < 90; i++) { c.globalAlpha = .06 + r() * .14; c.beginPath(); c.ellipse(x + 8 + r() * (q - 16), y + 8 + r() * (q - 16), 3 + r() * 20, 1 + r() * 3, r() * 3, 0, TAU); c.fill(); }
      c.globalAlpha = .35; c.strokeStyle = b; c.lineWidth = 3; c.strokeRect(x, y, q, q); c.globalAlpha = 1;
    }
  }, { repeat: [1, 1] });

  // butter-yellow paper with little cherries, and the cream beadboard under it
  const PAPER = 1.5, wallpaper = () => canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#FBE6AA'; c.fillRect(0, 0, w, h); c.fillStyle = '#FDF0CB'; for (let i = 0; i < 12; i++) c.fillRect(i * w / 12, 0, w / 24, h);
    const cherries = (x, y, s) => {
      c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.strokeStyle = '#9DBE92'; c.lineWidth = 2.6;
      for (const [a, b] of [[-9, 12], [8, 14]]) { c.beginPath(); c.moveTo(2, -14); c.quadraticCurveTo(a * .4, -2, a, b - 6); c.stroke(); }
      c.fillStyle = '#A9CBA0'; c.beginPath(); c.ellipse(10, -14, 9, 4.5, -.4, 0, TAU); c.fill();
      for (const [a, b] of [[-9, 12], [8, 14]]) { c.fillStyle = '#E58673'; c.beginPath(); c.arc(a, b, 7.2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(a - 2.4, b - 2.6, 1.9, 0, TAU); c.fill(); }
      c.restore();
    };
    for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) cherries(((i + (row % 2 ? .75 : .25)) / 3) * w, (row + .5) * h / 4, .92);
  }, { repeat: [1, 1] });
  const beadboard = () => canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#FFF9EA'; c.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { const x = i * w / 14; c.fillStyle = 'rgba(176,138,84,.42)'; c.fillRect(x, 0, 2.5, h); c.fillStyle = 'rgba(176,138,84,.13)'; c.fillRect(x + 2.5, 0, 6, h); } }, { repeat: [1, 1] });

  const TIN = 1.10, pressedTin = () => canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#FFF6E0'; c.fillRect(0, 0, w, w); const line = (d, r, up) => { c.strokeStyle = up ? 'rgba(255,255,255,.95)' : 'rgba(186,148,92,.42)'; c.lineWidth = 3; c.beginPath(); c.roundRect(d, d, w - d * 2, w - d * 2, r); c.stroke(); };
    c.fillStyle = 'rgba(186,148,92,.36)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, w); line(17, 10); line(20, 10, true); line(38, 22); line(41, 22, true);
    for (const [q, up] of [[0, false], [2.5, true]]) { c.strokeStyle = up ? 'rgba(255,255,255,.95)' : 'rgba(186,148,92,.46)'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = w / 2 + q, y = w / 2 + q; c.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.quadraticCurveTo(x + Math.cos(a + .36) * 46, y + Math.sin(a + .36) * 46, x + Math.cos(a) * 62, y + Math.sin(a) * 62); c.quadraticCurveTo(x + Math.cos(a - .36) * 46, y + Math.sin(a - .36) * 46, x + Math.cos(a) * 14, y + Math.sin(a) * 14); } c.moveTo(w / 2 + 12 + q, w / 2 + q); c.arc(w / 2 + q, w / 2 + q, 12, 0, TAU); c.stroke(); }
  }, { repeat: [1, 1] });

  // out the window: a sunny little main street
  const street = (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9CD6EE'); g.addColorStop(.7, '#E9F7F6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#FFFFFF'; for (const [a, b, r] of [[34, 20, 7], [43, 17, 10], [54, 21, 7], [142, 26, 7], [152, 23, 9], [161, 27, 6]]) { c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); }
    c.fillStyle = '#A9D3A0'; for (const [a, r] of [[14, 24], [96, 20], [186, 26]]) { c.beginPath(); c.arc(a, H * .62, r, 0, TAU); c.fill(); }
    for (const [x, w, top, wall, roof] of [[24, 42, 46, '#D98A6E', '#A9543F'], [70, 34, 54, '#F6E7C3', '#C79B5E'], [112, 40, 42, '#A9CFC6', '#5F9C90'], [156, 30, 52, '#F0C8A0', '#B5714A']]) {
      c.fillStyle = wall; c.fillRect(x, top, w, H); c.fillStyle = roof; c.fillRect(x - 2, top - 5, w + 4, 6);
      c.fillStyle = 'rgba(255,255,255,.75)'; for (const q of [.24, .72]) c.fillRect(x + w * q - 5, top + 9, 9, 13);
    }
  };

  // a flat printed thing (label, sign, mat). It is drawn in hundredths: 100 across is 1 in the shop.
  function plate(draw, w, h, px = 200, finish = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: canvasTex(Math.round(w * px), Math.round(h * px), c => { c.scale(px / 100, px / 100); draw(c, w * 100, h * 100); }), transparent: true, roughness: .6, ...finish }));
    m.receiveShadow = true; m.renderOrder = 1;
    return m;
  }
  const pillPath = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  // a painted donut, seen from the front, for signs
  function ringo(c, x, y, r, ice = '#F78FA7', bits = ['#FFF6E3', '#FFD766', '#8FD6C6']) {
    const wavy = (q, by, n, f) => { for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, e = q + by * Math.sin(a * n + f); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * e, y + Math.sin(a) * e); } c.closePath(); };
    c.fillStyle = '#E9AF62'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.moveTo(x + r * .30, y); c.arc(x, y, r * .30, 0, TAU); c.fill('evenodd');
    c.fillStyle = ice; c.beginPath(); wavy(r * .85, r * .055, 7, .5); wavy(r * .40, r * .02, 5, 1); c.fill('evenodd');
    c.lineCap = 'round'; c.lineWidth = r * .10; for (let i = 0; i < 11; i++) { const a = i * 2.4 + .4, q = r * (.54 + .20 * ((i * 7) % 5) / 5), t = i * 1.7; c.strokeStyle = bits[i % bits.length]; c.beginPath(); c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); c.lineTo(x + Math.cos(a) * q + Math.cos(t) * r * .13, y + Math.sin(a) * q + Math.sin(t) * r * .13); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = r * .07; c.beginPath(); c.arc(x, y, r * .74, Math.PI * 1.12, Math.PI * 1.40); c.stroke();
  }
  // "Donut Shop", with real donuts for the o's
  function donutShop(c, x, y, size, color, shade) {
    c.font = `700 ${size}px ${DISPLAY}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const r = size * .375, o = r * 2 + size * .07, parts = ['D', 0, 'nut Sh', 1, 'p'], wide = parts.reduce((n, p) => n + (typeof p === 'string' ? c.measureText(p).width : o), 0); let at = x - wide / 2;
    for (const p of parts) {
      if (typeof p !== 'string') { ringo(c, at + o / 2, y - size * .295, r, p ? '#6B351D' : '#F78FA7', p ? ['#FFF6E3', '#FFD766', '#F78FA7'] : undefined); at += o; continue; }
      if (shade) { c.fillStyle = shade; c.fillText(p, at + size * .045, y + size * .05); } c.fillStyle = color; c.fillText(p, at, y); at += c.measureText(p).width;
    }
    return wide;
  }

  // Each tray wears a name card that stands up to face the player. A long name comes on one line and on two, and towers.js shows
  // whichever fits the screen. The card stands on its bottom edge.
  const TRAY_TEXT = 15, pen = document.createElement('canvas').getContext('2d');
  function trayLabel(text) {
    const words = text.split(' '), ways = [[text]]; if (text.length > 10 && words.length > 1) ways.push([words[0], words.slice(1).join(' ')]);
    const label = new THREE.Group(); label.visible = false;
    label.userData = { text, size: 1, letters: TRAY_TEXT / 100, ways: ways.map((lines, i) => {
      pen.font = `800 ${TRAY_TEXT}px ${PLAIN}`; const w = (Math.max(...lines.map(t => pen.measureText(t).width)) + 13) / 100, h = lines.length > 1 ? .37 : .22;
      const m = plate((c, W, H) => {
        c.fillStyle = '#FFFBEF'; pillPath(c, 1.2, 1.2, W - 2.4, H - 2.4, 4.5); c.fill();
        c.strokeStyle = PAL.red; c.lineWidth = 2; c.stroke();
        c.fillStyle = PAL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${TRAY_TEXT}px ${PLAIN}`;
        lines.forEach((t, j) => c.fillText(t, W / 2, H / 2 + .8 + (j - (lines.length - 1) / 2) * 14.6));
      }, w, h, 300, { depthTest: false, depthWrite: false });
      m.renderOrder = 4; m.receiveShadow = false; m.position.y = h / 2; m.visible = !i; label.add(m); return { m, w, h };
    }) };
    return label;
  }

  /* ---- Cloth: curtains, tablecloths and the paper in the trays --------------- */

  const sew = (tex, more) => std({ map: tex, roughness: .92, side: THREE.DoubleSide, ...more });
  // gathered cloth, hanging in soft folds
  function curtain(finish, w, h, waves, deep, unit = .22) {
    const g = new THREE.PlaneGeometry(w, h, waves * 8, 3), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x / w * TAU * waves) * deep * (1.1 - .5 * (y / h + .5))); uv.setXY(i, x * 1.3 / unit, (y + h / 2) / unit); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, finish); m.castShadow = m.receiveShadow = true;
    return m;
  }
  // a round tablecloth: flat on top, then over the edge in folds
  function tablecloth(finish, R, drop, folds = 9, unit = .30) {
    const P = [], T = [], I = [], A = 108, S = [0, R * .5, R * .97, R, R + drop * .12, R + drop * .4, R + drop * .7, R + drop];
    S.forEach(s => { for (let i = 0; i <= A; i++) {
      const a = i / A * TAU, t = Math.max(0, (s - R) / drop), r = s <= R ? s : R + .018 + t * drop * (.20 + .24 * Math.cos(a * folds)); P.push(Math.cos(a) * r, s <= R ? (s === R ? -.006 : 0) : -(s - R), Math.sin(a) * r); T.push(Math.cos(a) * s / unit, Math.sin(a) * s / unit);
    } });
    for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, d = a + A + 1, e = d + 1; I.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, finish); m.castShadow = m.receiveShadow = true;
    return m;
  }

  /* ---- Building the set ----------------------------------------------------- */

  SETTINGS.flavors.splice(10);                            // there are ten trays

  function build(name) {
    const P = PLANS[name], SLOPE = slopeOf(P), HIGH = P.high, deckY = z => deckAt(P, z), shop = new THREE.Group(), k = new Kit(), moving = [];
    const place = (o, x, y, z) => { o.position.set(x, y, z); shop.add(o); return o; };
    const honey = wood('#DDA05A', '#A9682F', '#F4C988', 4, 3), red = check('#D8402F'), linen = sew(red), panes = std({ map: canvasTex(480, 280, c => { c.scale(2.4, 2.4); street(c, 200, 116.7); }), roughness: .5 });
    // a flat top with its picture laid out in shop units, so nothing stretches; lean tips it toward the player
    const flat = (w, d, tex, unit, x, y, z, finish = {}, lean = 0) => {
      const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv, p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + x) / unit[0], (p.getY(i) - z) / unit[1]);
      const m = new THREE.Mesh(g.rotateX(-Math.PI / 2 + lean), std({ map: tex, ...finish })); m.receiveShadow = true;
      return place(m, x, y, z);
    };
    const DARK = '#7A4526', OAK = '#C98645', LIGHT = '#E3AC68', CREAM = '#FFF8E6';

    /* floor and street */
    flat(44, 19.7, lino(), [1.64, 1.64], 0, 0, 5.45, { roughness: .38, envMapIntensity: .50 });
    k.add(new THREE.PlaneGeometry(44, 4).rotateX(-Math.PI / 2), '#EFE3CE', 'matte', 0, -.02, -6.4);
    for (let i = -14; i <= 14; i++) k.add(SHAPE.box(.03, .01, 4, .004), '#D8C6A6', 'matte', i * 1.5, -.012, -6.4);
    k.add(SHAPE.box(44, .16, .24, .05), '#FFFDF6', 'matte', 0, -.04, -8.5); k.add(new THREE.PlaneGeometry(44, 14).rotateX(-Math.PI / 2), '#B9CDBB', 'matte', 0, -.10, -15.5);
    for (let i = -8; i <= 8; i++) k.add(SHAPE.box(1.3, .01, .13, .004), '#FFF3C9', 'matte', i * 2.6, -.09, -11.6);

    /* back wall, with a gap for the door */
    const gap = .80, paper = std({ map: wallpaper(), roughness: .85 }), bead = std({ map: beadboard(), roughness: .7 });
    const piece = (finish, x0, x1, y0, y1, unit = PAPER, base = RAIL) => {
      const w = x1 - x0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + (x0 + x1) / 2) / unit, (p.getY(i) + (y0 + y1) / 2 - base) / unit);
      const m = new THREE.Mesh(g, finish); m.receiveShadow = true; place(m, (x0 + x1) / 2, (y0 + y1) / 2, WALL);
    };
    const wall = (x0, x1, y0) => { if (y0 < RAIL) piece(bead, x0, x1, y0, RAIL); piece(paper, x0, x1, Math.max(y0, RAIL), HIGH); k.add(SHAPE.box(x1 - x0, HIGH - y0, .3, .01), '#E9C98F', 'matte', (x0 + x1) / 2, (y0 + HIGH) / 2, WALL - .155); };
    wall(-20, P.door - gap, 0); wall(P.door + gap, 20, 0); wall(P.door - gap, P.door + gap, 2.22); piece(std({ map: pressedTin(), roughness: .6 }), -20, 20, HIGH + .10, HIGH + 6, TIN, HIGH + .16);
    // wood trim: a chair rail, a baseboard and a crown
    for (const [x0, x1] of [[-20, P.door - gap - .12], [P.door + gap + .12, 20]]) {
      const w = x1 - x0, x = (x0 + x1) / 2;
      k.add(SHAPE.box(w, .085, .075, .025), OAK, 'gloss', x, RAIL, WALL + .03); k.add(SHAPE.box(w, .03, .11, .012), LIGHT, 'gloss', x, RAIL + .05, WALL + .045); k.add(SHAPE.box(w, .20, .06, .02), OAK, 'gloss', x, .10, WALL + .025);
    }
    k.add(SHAPE.box(40, .17, .40, .05), OAK, 'gloss', 0, HIGH + .03, WALL - .05); k.add(SHAPE.box(40, .07, .50, .03), LIGHT, 'gloss', 0, HIGH + .13, WALL - .05);
    // a long shelf up high, for all the old things
    k.add(SHAPE.box(40, .055, .46, .018), LIGHT, 'gloss', 0, SHELF - .028, WALL + .23); k.add(SHAPE.box(40, .05, .03, .012), OAK, 'gloss', 0, SHELF + .02, WALL + .455);
    for (let i = -13; i <= 13; i++) { const x = i * 1.38 + .42; k.add(SHAPE.slab(c => { c.moveTo(0, 0); c.lineTo(.36, 0); c.quadraticCurveTo(.30, -.12, .16, -.14); c.quadraticCurveTo(.06, -.17, .05, -.30); c.lineTo(0, -.32); c.closePath(); }, .05, .008), OAK, 'gloss', x, SHELF - .06, WALL + .01, { ry: -Math.PI / 2 }); }
    highShelf();
    // striped awning over the street side
    for (let i = -26; i <= 26; i++) { const c = i % 2 ? CREAM : PAL.red; k.add(SHAPE.box(.72, .05, 2.3, .02), c, 'matte', i * .72, 2.62, -5.72, { rx: -.36 }); k.add(SHAPE.cyl(.36, .36, .05, 24), c, 'matte', i * .72, 2.21, -6.80, { rx: -.36 }); }

    const frames = P.frames && buildFrames(P.frames); buildDoor(); buildSign();
    P.windows.forEach(buildWindow); P.tables.forEach(buildTable);
    if (P.chalkboard) buildChalkboard(...P.chalkboard);
    buildHutch(P.hutch); if (P.sacks !== undefined) buildSacks(P.sacks); buildIcebox(P.icebox);

    /* ---- the front counter, where customers stand ---- */
    const half = P.counter, GREEN = '#8CC9BB', PALE = '#B4DDD2';
    k.add(SHAPE.box(half * 2, .92, .62, .04), GREEN, 'matte', 0, .47, 0); k.add(SHAPE.box(half * 2 + .02, .13, .56, .03), DARK, 'gloss', 0, .065, 0);
    const panels = Math.round(half * 2 / 1.20), step = half * 2 / panels;
    for (let i = 0; i < panels; i++) for (const s of [-1, 1]) {          // painted panels, each a frame around beadboard
      const x = -half + (i + .5) * step, z = .315 * s, w = step * .90, n = 7;
      for (const y of [.20, .86]) k.add(SHAPE.box(w, .10, .055, .02), PALE, 'gloss', x, y, z); for (const e of [-1, 1]) k.add(SHAPE.box(.10, .76, .055, .02), PALE, 'gloss', x + e * (w / 2 - .05), .53, z);
      for (let j = 0; j < n; j++) k.add(SHAPE.box((w - .2) / n - .012, .58, .03, .013), GREEN, 'gloss', x - (w - .2) / 2 + (j + .5) * (w - .2) / n, .53, z);
    }
    k.add(SHAPE.box(half * 2 + .16, .10, .92, .045), OAK, 'gloss', 0, COUNTER - .052, 0);
    flat(half * 2 + .06, .84, honey, [3.4, 1.4], 0, COUNTER + .002, .06, { roughness: .32 });
    P.stools.forEach(x => buildStool(x, -1.02));
    { const w = 2.5, d = 1.02, z = 1.18, n = 7; for (const s of [-1, 1]) k.add(SHAPE.box(.07, P.step - .04, d, .015), DARK, 'gloss', s * (w / 2 - .10), (P.step - .04) / 2, z); k.add(SHAPE.box(w - .2, P.step - .10, .05, .012), OAK, 'gloss', 0, (P.step - .10) / 2, z + d / 2 - .06);
      for (let i = 0; i < n; i++) k.add(SHAPE.box(w, .05, d / n - .018, .014), i % 2 ? LIGHT : '#DDA25C', 'gloss', 0, P.step - .025, z - d / 2 + (i + .5) * d / n); }

    /* ---- the donut case: a long wooden rack, tipped so all the donuts show ---- */
    const deep = P.front - P.back, long = deep / Math.cos(SLOPE), mid = (P.front + P.back) / 2, low = deckY(P.front), W = P.deck;
    k.add(SHAPE.slab(c => { c.moveTo(0, 0); c.lineTo(0, BENCH - .05); c.lineTo(deep, low - .05); c.lineTo(deep, 0); c.closePath(); }, W * 2, .01), OAK, 'gloss', 0, 0, P.back, { ry: -Math.PI / 2 });
    flat(W * 2, long, honey, [3.4, 1.7], 0, deckY(mid) + .004, mid, { roughness: .46 }, SLOPE);
    k.add(SHAPE.box(W * 2 + .10, .12, .11, .035), DARK, 'gloss', 0, BENCH - .015, P.back); k.add(SHAPE.box(W * 2 + .10, .15, .09, .03), DARK, 'gloss', 0, low - .005, P.front + .02, { rx: SLOPE });
    for (const s of [-1, 1]) k.add(SHAPE.box(.11, .15, long + .06, .035), DARK, 'gloss', s * (W + .02), deckY(mid) - .01, mid, { rx: SLOPE });
    const slats = Math.round(W * 2 / .19); for (let i = 0; i < slats; i++) k.add(SHAPE.box(W * 2 / slats - .014, low - .12, .03, .012), i % 2 ? LIGHT : '#DDA25C', 'gloss', -W + (i + .5) * W * 2 / slats, (low - .10) / 2, P.front + .035);
    // on a wide screen there's a baker's table on each side of it
    if (half - W > 1) for (const s of [-1, 1]) {
      const w = half - W - .16, x = s * (W + .16 + w / 2);
      k.add(SHAPE.box(w, .88, deep - .06, .05), CREAM, 'gloss', x, .45, mid); k.add(SHAPE.box(w + .08, .10, deep + .10, .045), OAK, 'gloss', x, BENCH - .05, mid); flat(w + .02, deep + .04, honey, [3.4, 1.7], x, BENCH + .003, mid, { roughness: .40 });
      s < 0 ? bakersTable(x) : icingTable(x);
    }

    /* ---- the ten trays ---- */
    const stations = [], signs = [shop.userData.sign], labels = [], spots = P.rows.flatMap(r => r.at.map(x => ({ ...r, x }))), blue = sew(check('#7FC2B4', '#FFFEFA', .34), { side: THREE.FrontSide }), pink = sew(check('#EE8A7A', '#FFFEFA', .34), { side: THREE.FrontSide });
    SETTINGS.flavors.forEach((f, i) => {
      const { x, z, w, d, size } = spots[i], y = deckY(z) + .006, g = place(new THREE.Group(), x, y, z), s = { id: 'flavor:' + f.id, kind: 'flavor', item: f, x, y, z, w, d, size, lip: d / 2 - .06, group: g, pop: 0, glow: 0 };
      g.rotation.x = SLOPE; tray(g, f.id, w, d, size, i % 2 ? blue : pink); s.label = trayLabel(f.name); g.add(s.label); labels.push(s.label); stations.push(s);
    });

    /* ---- things on the counter ---- */
    const till = place(new THREE.Group(), P.register, COUNTER, 0), register = buildRegister(till), on = P.props;
    if (on.dome !== undefined) buildDome(on.dome); if (on.coffee !== undefined) buildCoffee(on.coffee); if (on.sugar !== undefined) buildSugar(on.sugar); if (on.bell !== undefined) buildBell(on.bell); if (on.tips !== undefined) buildTips(on.tips);

    shop.add(k.build());
    return { group: shop, plan: P, name, hang: shop.userData.sign.userData.hang, get framed() { return shop.userData.framed; }, stations, signs, labels, seats: P.stools, register, door: shop.userData.door, animate(dt, t) { moving.forEach(f => f(dt, t)); } };

    /* =================== the pieces ======================================== */

    // a white enamel tray with a red rim and checked paper, and four donuts leaning so their tops show
    function tray(g, id, w, d, size, paper) {
      const b = new Kit(), rim = [], r = .10; b.add(SHAPE.slab(c => { const x = w / 2 - .012, y = d / 2 - .012; c.moveTo(-x + r, -y); c.lineTo(x - r, -y); c.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); c.lineTo(x, y - r); c.absarc(x - r, y - r, r, 0, Math.PI / 2, false); c.lineTo(-x + r, y); c.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); c.lineTo(-x, -y + r); c.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false); }, .02, .006), '#FFFFFF', 'gloss', 0, .018, 0, { rx: -Math.PI / 2 });
      for (const [cx, cz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; rim.push([cx * (w / 2 - r) + Math.cos(a) * r, .055, cz * (d / 2 - r) + Math.sin(a) * r]); }
      b.add(SHAPE.pipe(rim, .020, 90, 7, true), PAL.red, 'gloss'); g.add(b.build());
      const sheet = new THREE.PlaneGeometry(w - .12, d - .12).rotateX(-Math.PI / 2), uv = sheet.attributes.uv, p = sheet.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / .20, p.getZ(i) / .20);
      const m = new THREE.Mesh(sheet, paper); m.position.y = .038; m.receiveShadow = true; g.add(m);
      const lean = .46, up = size * (.5 * Math.sin(lean) + .15) + .035, x = w / 2 - .035 - size / 2, near = d / 2 - .245 - size * .45, far = -d / 2 + .05 + size * .45;
      g.add(Donuts.pile(id, [[-x, up, far, size, lean], [x, up, far, size, lean], [-x, up, near, size, lean], [x, up, near, size, lean]]));
    }

    function buildDoor() {          // a red screen door that swings, with a brass bell on a spring
      const x = P.door, z = WALL, w = gap * 2 - .20, leaf = new THREE.Group(), d = new Kit(), RED = PAL.red;
      for (const s of [-1, 1]) k.add(SHAPE.box(.15, 2.34, .44, .035), OAK, 'gloss', x + s * (gap + .01), 1.15, z - .09); k.add(SHAPE.box(gap * 2 + .34, .17, .46, .04), OAK, 'gloss', x, 2.29, z - .08);
      for (const s of [0, 1]) d.add(SHAPE.box(.14, 2.12, .06, .02), RED, 'gloss', .07 + s * (w - .14), 1.08, 0); for (const [y, h] of [[.12, .22], [.92, .14], [2.06, .16]]) d.add(SHAPE.box(w, h, .06, .02), RED, 'gloss', w / 2, y, 0);
      for (let i = 1; i < 6; i++) d.add(SHAPE.spin([[.012, 0], [.018, .06], [.032, .14], [.016, .22], [.026, .31], [.016, .40], [.032, .48], [.018, .56], [.012, .62]], 12), '#FFF4DC', 'gloss', .14 + i * (w - .28) / 6, .23, 0);
      for (const s of [-1, 1]) { const g = SHAPE.slab(c => { c.moveTo(0, 0); c.lineTo(.26, 0); c.quadraticCurveTo(.06, -.06, 0, -.26); c.closePath(); }, .04, .006); d.add(g, RED, 'gloss', s < 0 ? .14 : w - .14, 1.98, 0, { ry: s < 0 ? 0 : Math.PI }); }
      d.add(SHAPE.box(.05, .24, .03, .012), PAL.brass, 'chrome', w - .07, .98, .04); d.add(SHAPE.pipe([[w - .07, .90, .05], [w - .07, .92, .11], [w - .07, 1.04, .11], [w - .07, 1.06, .05]], .014, 14, 8), PAL.brass, 'chrome');
      leaf.add(d.build());
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w - .26, .98), std({ map: canvasTex(256, 256, (c, W) => { c.fillStyle = 'rgba(214,236,240,.42)'; c.fillRect(0, 0, W, W); c.strokeStyle = 'rgba(96,88,78,.34)'; c.lineWidth = 1.4; for (let i = 0; i <= 32; i++) { c.beginPath(); c.moveTo(i * 8, 0); c.lineTo(i * 8, W); c.moveTo(0, i * 8); c.lineTo(W, i * 8); c.stroke(); } }), transparent: true, roughness: .8 })); mesh.position.set(w / 2, 1.48, 0); leaf.add(mesh);
      const open = plate((c, W, H) => { c.fillStyle = CREAM; pillPath(c, 1.2, 1.2, W - 2.4, H - 2.4, 5); c.fill(); c.strokeStyle = RED; c.lineWidth = 2.6; c.stroke(); c.fillStyle = PAL.brick; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `400 28px ${SCRIPT}`; c.fillText('Open', W / 2, H / 2 + 1); }, .74, .36);
      open.position.set(w / 2, 1.50, .05); leaf.add(open); const string = new Kit(); string.add(SHAPE.pipe([[w / 2 - .28, 1.67, .045], [w / 2, 1.96, .04], [w / 2 + .28, 1.67, .045]], .007, 12, 5), '#8A6A48', 'matte'); leaf.add(string.build({ cast: false }));
      place(leaf, x - w / 2, 0, z - .06);
      k.add(SHAPE.pipe([[x + .30, 2.40, z + .10], [x + .30, 2.50, z + .22], [x + .30, 2.42, z + .32]], .014, 14, 6), PAL.brass, 'chrome'); k.add(SHAPE.spin([[0, .04], [.085, 0], [.10, 0], [.055, .06], [.04, .15], [0, .16]], 20), PAL.brass, 'chrome', x + .30, 2.24, z + .32);
      const mat = plate((c, W, H) => {
        c.fillStyle = '#C79A5C'; pillPath(c, 0, 0, W, H, 8); c.fill(); c.strokeStyle = 'rgba(122,69,38,.28)'; c.lineWidth = 1; for (let i = 3; i < H; i += 4) { c.beginPath(); c.moveTo(3, i); c.lineTo(W - 3, i); c.stroke(); }
        c.strokeStyle = PAL.brick; c.lineWidth = 3; pillPath(c, 7, 7, W - 14, H - 14, 5); c.stroke(); c.fillStyle = PAL.brick; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `400 34px ${SCRIPT}`; c.fillText('Welcome', W / 2, H / 2 + 1);
      }, 1.62, .78, 220, { roughness: .95 });
      mat.rotation.x = -Math.PI / 2; place(mat, x, .012, z + .62);
      const door = { open: 0, want: 0 }; moving.push(dt => { door.open = lerp(door.open, door.want, Math.min(1, dt * 9)); leaf.rotation.y = door.open * 1.5; }); shop.userData.door = door;
    }

    function buildSign() {          // a painted wooden sign with scooped corners, hung on chains, with two little lamps over it
      const S = new THREE.Group(), W = 3.5, H = 1.36, b = new Kit();
      const board = (w, h, r) => c => { c.moveTo(-w / 2 + r, -h / 2); c.lineTo(w / 2 - r, -h / 2); c.absarc(w / 2, -h / 2, r, Math.PI, Math.PI / 2, true); c.lineTo(w / 2, h / 2 - r); c.absarc(w / 2, h / 2, r, -Math.PI / 2, -Math.PI, true); c.lineTo(-w / 2 + r, h / 2); c.absarc(-w / 2, h / 2, r, 0, -Math.PI / 2, true); c.lineTo(-w / 2, -h / 2 + r); c.absarc(-w / 2, -h / 2, r, Math.PI / 2, 0, true); };
      b.add(SHAPE.slab(board(W, H, .20), .10, .03), PAL.brass, 'gloss'); b.add(SHAPE.slab(board(W - .10, H - .10, .20), .10, .02), PAL.red, 'gloss', 0, 0, .025);
      for (const s of [-1, 1]) for (const q of [-1, 1]) b.add(SHAPE.ball(.045, 14, 10), PAL.brass, 'chrome', s * (W / 2 - .28), q * (H / 2 - .16), .105, { sz: .5 });
      S.add(b.build());
      const face = plate((c, w, h) => {
        c.strokeStyle = '#FCE3A2'; c.lineWidth = 1.6; c.beginPath(); const e = 7, r = 20; c.moveTo(e + r, e); c.lineTo(w - e - r, e); c.arc(w - e, e, r, Math.PI, Math.PI / 2, true); c.lineTo(w - e, h - e - r); c.arc(w - e, h - e, r, -Math.PI / 2, -Math.PI, true); c.lineTo(e + r, h - e); c.arc(e, h - e, r, 0, -Math.PI / 2, true); c.lineTo(e, e + r); c.arc(e, e, r, Math.PI / 2, 0, true); c.closePath(); c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `400 67px ${SCRIPT}`; c.fillStyle = '#6E150D'; c.fillText('Izzy’s', w / 2 - 5.4, h * .53 + 3); c.fillStyle = '#FFF8E6'; c.fillText('Izzy’s', w / 2 - 8, h * .53);          // (over a little, so the tail of the y lands between the two words)
        const wide = donutShop(c, w / 2, h * .845, 28.5, '#FCE3A2', '#6E150D'); c.fillStyle = '#FCE3A2';
        for (const s of [-1, 1]) { const x = w / 2 + s * (wide / 2 + 19); c.beginPath(); c.moveTo(x - 9, h * .775); c.quadraticCurveTo(x, h * .775 - 3.6, x + 9, h * .775); c.quadraticCurveTo(x, h * .775 + 3.6, x - 9, h * .775); c.fill(); }
      }, W - .16, H - .16, 260);
      face.material = new THREE.MeshBasicMaterial({ map: face.material.map, transparent: true }); face.position.z = .100; S.add(face);
      const links = new Kit(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) links.add(SHAPE.ring(.030, .008, 12, 6), PAL.brass, 'chrome', s * 1.37, H / 2 + .03 + i * .050, .02, { ry: i % 2 ? Math.PI / 2 : 0, sx: .8 });
      if (name === 'wide') for (const s of [-1, 1]) { const x = P.sign.over[0] + s * 1.37 * .84, y = 3.56, z = WALL + .455; k.add(SHAPE.pipe([[x, y - .02, WALL + .14], [x, y + .02, WALL + .30], [x, y + .01, z - .03], [x, y - .035, z]], .014, 16, 8), PAL.brass, 'chrome'); }
      const chains = links.build({ cast: false }); S.add(chains); shop.add(S); shop.userData.sign = S;
      S.userData.hang = how => { const [x, y, off, tilt, size] = Array.isArray(how) ? how : P.sign[how]; S.position.set(x, y, WALL + off); S.rotation.x = tilt; S.userData.size = size; shop.userData.framed = how !== 'under' && how !== 'beside'; chains.visible = name === 'wide'; if (frames) frames.visible = shop.userData.framed; }; S.userData.hang('over');
    }
    // on the wall behind the counter: the first dollar the shop ever made, a blue ribbon, and somebody's drawing of the place
    function buildFrames(at) {
      const g = new THREE.Group(), b = new Kit(), z = WALL + .05;
      const frame = ([x, y], w, h, wood, draw) => { const m = plate(draw, w, h, 320, { roughness: .5 }); m.position.set(x, y, z + .012); g.add(m); for (const s of [-1, 1]) { b.add(SHAPE.box(.055, h + .10, .05, .016), wood, 'gloss', x + s * (w / 2 + .012), y, z); b.add(SHAPE.box(w + .085, .055, .05, .016), wood, 'gloss', x, y + s * (h / 2 + .012), z + .001); } };
      if (at.dollar) frame(at.dollar, .74, .50, DARK, (c, W, H) => {
        c.fillStyle = '#FFF9EA'; c.fillRect(0, 0, W, H); const x = 9, y = 7, w = W - 18, h = 25; c.fillStyle = '#CFE3C2'; c.fillRect(x, y, w, h); c.strokeStyle = '#5E8F62'; c.lineWidth = 1.5; c.strokeRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2); c.lineWidth = .7; c.strokeRect(x + 3.6, y + 3.6, w - 7.2, h - 7.2);
        c.fillStyle = '#E6F1DB'; c.beginPath(); c.ellipse(W / 2, y + h / 2, 9, 9.6, 0, 0, TAU); c.fill(); c.stroke(); ringo(c, W / 2, y + h / 2, 6.2); c.fillStyle = '#4C7C52'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 9px ${DISPLAY}`; for (const s of [-1, 1]) c.fillText('1', W / 2 + s * 19, y + h / 2 + .4);
        c.fillStyle = PAL.brick; c.font = `400 9.6px ${SCRIPT}`; c.fillText('Our First Dollar', W / 2, H - 8.4);
      });
      if (at.shopfront) frame(at.shopfront, .56, .60, OAK, (c, W, H) => {          // in crayon
        c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round'; const r = seeded(12), scribble = (x, y, w, h, color, gap = 2.1) => { c.strokeStyle = color; c.lineWidth = 1.7; c.globalAlpha = .82; c.beginPath(); for (let i = 0, q = y; q <= y + h; q += gap, i++) c[i ? 'lineTo' : 'moveTo'](i % 2 ? x + w + r() * 1.2 : x - r() * 1.2, q); c.stroke(); c.globalAlpha = 1; };
        scribble(5, 49, 46, 5, '#7DB46C'); scribble(12, 22, 32, 26, '#F6CF7A'); for (let i = 0; i < 6; i++) scribble(9 + i * 6.4, 15, 5, 8, i % 2 ? '#F3E6CC' : '#D8402F', 1.7); scribble(17, 28, 9, 9, '#9CD6EE', 1.8); scribble(31, 29, 9, 19, '#C0573D', 1.8);
        c.strokeStyle = '#5B3A2B'; c.lineWidth = 1.1; c.strokeRect(12, 22, 32, 27); c.strokeRect(17, 28, 9, 9); c.strokeRect(31, 29, 9, 20); ringo(c, 28, 9, 6.4); c.strokeStyle = '#F2B632'; c.lineWidth = 1.8; c.beginPath(); c.arc(48, 9, 3.2, 0, TAU); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.moveTo(48 + Math.cos(a) * 4.8, 9 + Math.sin(a) * 4.8); c.lineTo(48 + Math.cos(a) * 6.6, 9 + Math.sin(a) * 6.6); } c.stroke();
      });
      if (at.ribbon) {
        const [x, y] = at.ribbon, R = b.at(x, y, z), BLUE = '#3F78B5', SKY = '#8FBCE4';
        for (const s of [-1, 1]) R.add(SHAPE.slab(c => { c.moveTo(-.055, 0); c.lineTo(.055, 0); c.lineTo(.055, -.36); c.lineTo(0, -.31); c.lineTo(-.055, -.36); c.closePath(); }, .010, .003), s < 0 ? BLUE : SKY, 'matte', s * .055, -.08, .004 * s, { rz: s * .16 });
        for (const [q, n, color, up] of [[.200, 26, BLUE, .018], [.158, 22, SKY, .034]]) for (let i = 0; i < n; i++) { const a = i / n * TAU; R.add(SHAPE.ball(1, 8, 6), color, 'matte', Math.cos(a) * q * .82, Math.sin(a) * q * .82, up, { sx: q * .26, sy: q * .15, sz: .016, rz: a }); }
        R.add(SHAPE.cyl(.125, .125, .02, 40), BLUE, 'matte', 0, 0, .040, { rx: Math.PI / 2 });
        const m = plate((c, W, H) => { c.fillStyle = '#FFF9EA'; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - .5, 0, TAU); c.fill(); c.strokeStyle = '#E0AC48'; c.lineWidth = 1; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 1.8, 0, TAU); c.stroke(); c.fillStyle = '#2F5F96'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 10.5px ${DISPLAY}`; c.fillText('1st', W / 2, H / 2 + .8); }, .215, .215, 420); m.position.set(x, y, z + .054); g.add(m);
      }
      g.add(b.build()); shop.add(g); return g;
    }

    function buildWindow(x) {          // a wood window on Main Street, with red-checked café curtains
      const z = WALL + .01, y = 1.80, w = 2.0, h = 1.14, view = place(new THREE.Mesh(new THREE.PlaneGeometry(w, h), panes), x, y, z + .01); view.receiveShadow = false;
      for (const s of [-1, 1]) k.add(SHAPE.box(.13, h + .24, .12, .03), CREAM, 'gloss', x + s * (w / 2 + .05), y, z + .05);
      k.add(SHAPE.box(w + .36, .13, .14, .03), CREAM, 'gloss', x, y + h / 2 + .06, z + .06); k.add(SHAPE.box(w + .44, .075, .26, .025), CREAM, 'gloss', x, y - h / 2 - .05, z + .11);
      k.add(SHAPE.box(.045, h, .05, .015), CREAM, 'gloss', x, y, z + .045); k.add(SHAPE.box(w, .045, .05, .015), CREAM, 'gloss', x, y + .06, z + .045);
      place(curtain(linen, w + .04, h * .50, 11, .036), x, y - h * .25 + .03, z + .125); place(curtain(linen, w + .10, .25, 13, .034), x, y + h / 2 - .10, z + .135);
      for (const q of [y + .045, y + h / 2 + .015]) { k.add(SHAPE.cyl(.016, .016, w + .06, 10), PAL.brass, 'chrome', x, q, z + .125, { rz: Math.PI / 2 }); for (const s of [-1, 1]) k.add(SHAPE.ball(.032, 12, 10), PAL.brass, 'chrome', x + s * (w / 2 + .05), q, z + .125); }
    }

    function buildTable(x) {          // a round table with a checked cloth, two chairs, and coffee for two
      const z = WALL + (name === 'wide' ? 1.06 : 1.34), top = .80;          // (leaving room to walk between the table and the stools)
      place(tablecloth(linen, .62, .30), x, top, z); k.add(SHAPE.spin([[0, .02], [.30, .02], [.32, .05], [.12, .10], [.05, .18], [.05, .76], [0, .76]], 24), DARK, 'gloss', x, 0, z);
      for (const s of x > 0 && name === 'wide' ? [1] : [-1, 1]) chair(x + s * .98, z - .10, s * -1.25);
      mug(x - .27, top, z + .16, .5); mug(x + .30, top, z + .06, 2.4);
      k.add(SHAPE.spin([[0, 0], [.13, 0], [.20, .022], [.205, .030], [.13, .012], [0, .012]], 32), '#FFFFFF', 'gloss', x + .02, top, z - .20);
      const d = Donuts.pile(['strawberry', 'chocolate', 'sprinkles'][Math.abs(Math.round(x)) % 3], [[0, .075, 0, .30, .12]]); place(d, x + .02, top, z - .20);
    }
    function chair(x, z, turn) {          // bentwood, with a round red seat
      const C = k.at(x, 0, z, { ry: turn });
      C.add(SHAPE.cyl(.235, .235, .045, 30), DARK, 'gloss', 0, .50, 0); C.add(SHAPE.cyl(.20, .215, .05, 30), PAL.red, 'gloss', 0, .54, 0);
      for (const [a, b] of [[.15, .15], [-.15, .15], [.15, -.15], [-.15, -.15]]) C.add(SHAPE.pipe([[a, .49, b], [a * 1.2, .24, b * 1.2], [a * 1.42, 0, b * 1.42]], .019, 8, 7), DARK, 'gloss');
      C.add(SHAPE.ring(.185, .012, 28, 6), DARK, 'gloss', 0, .26, 0);
      C.add(SHAPE.pipe([[-.20, .50, -.12], [-.21, .82, -.18], [-.15, 1.06, -.21], [0, 1.13, -.22], [.15, 1.06, -.21], [.21, .82, -.18], [.20, .50, -.12]], .020, 40, 8), DARK, 'gloss'); C.add(SHAPE.pipe([[-.11, .50, -.19], [-.11, .80, -.20], [0, .97, -.21], [.11, .80, -.20], [.11, .50, -.19]], .015, 30, 7), DARK, 'gloss');
    }
    function mug(x, y, z, turn = 0, color = '#FFFFFF', full = true) {
      const m = k.at(x, y, z, { ry: turn });
      m.add(SHAPE.spin([[0, 0], [.058, 0], [.066, .012], [.068, .135], [.062, .138], [.058, .11], [0, .11]], 24), color, 'gloss'); m.add(SHAPE.pipe([[.062, .112, 0], [.112, .108, 0], [.118, .058, 0], [.062, .032, 0]], .012, 16, 7), color, 'gloss'); m.add(SHAPE.ring(.0655, .006, 24, 6), PAL.red, 'gloss', 0, .118, 0);
      if (full) m.add(SHAPE.cyl(.058, .058, .004, 22), '#5A2F18', 'gloss', 0, .117, 0);
    }

    function buildStool(x, z) {          // turned wood, with a red seat
      const s = k.at(x, 0, z);
      for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; s.add(SHAPE.pipe([[Math.cos(a) * .13, .70, Math.sin(a) * .13], [Math.cos(a) * .19, .36, Math.sin(a) * .19], [Math.cos(a) * .25, 0, Math.sin(a) * .25]], .026, 10, 8), OAK, 'gloss'); }
      s.add(SHAPE.ring(.205, .016, 30, 8), PAL.brass, 'chrome', 0, .28, 0); s.add(SHAPE.cyl(.27, .25, .06, 36), OAK, 'gloss', 0, .72, 0);
      s.add(SHAPE.spin([[0, .83], [.10, .835], [.22, .815], [.275, .775], [.27, .74], [0, .74]].reverse(), 36), PAL.red, 'gloss'); s.add(SHAPE.ring(.272, .010, 36, 6), PAL.brass, 'chrome', 0, .752, 0);
    }

    function buildChalkboard(x, y, w) {
      const h = w * 1.22, board = plate((c, W, H) => {
        c.fillStyle = '#3E4B45'; c.fillRect(0, 0, W, H); const r = seeded(4); for (let i = 0; i < 26; i++) { c.globalAlpha = .035; c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(r() * W, r() * H, 10 + r() * 26, 3 + r() * 7, r() * 3, 0, TAU); c.fill(); } c.globalAlpha = 1;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#FFF6E3'; c.font = `400 15.5px ${SCRIPT}`; c.fillText('Fresh', W / 2, H * .15); c.fillText('Every Day', W / 2, H * .335); ringo(c, W / 2, H * .605, W * .175, '#F7A3B5'); c.fillStyle = '#F9D98A'; c.font = `400 12.5px ${SCRIPT}`; c.fillText('Hot Coffee', W / 2, H * .87);
      }, w, h, 300, { roughness: .95 });
      place(board, x, y, WALL + .055); for (const s of [-1, 1]) { k.add(SHAPE.box(.065, h + .12, .05, .018), OAK, 'gloss', x + s * (w / 2 + .02), y, WALL + .035); k.add(SHAPE.box(w + .16, .065, .05, .018), OAK, 'gloss', x, y + s * (h / 2 + .02), WALL + .037); }
    }

    function buildHutch(x) {          // Grandma's cupboard: dishes on top, flour and sugar below
      const H = k.at(x, 0, WALL + .02), w = 1.42;
      H.add(SHAPE.box(w, .92, .50, .025), OAK, 'gloss', 0, .47, .26); H.add(SHAPE.box(w + .10, .055, .60, .02), LIGHT, 'gloss', 0, .95, .28); H.add(SHAPE.box(w, .07, .54, .02), DARK, 'gloss', 0, .035, .26);
      for (const s of [-1, 1]) { H.add(SHAPE.box(w / 2 - .09, .62, .03, .02), LIGHT, 'gloss', s * w * .25, .43, .515); H.add(SHAPE.box(w / 2 - .21, .48, .03, .02), OAK, 'gloss', s * w * .25, .43, .527); H.add(SHAPE.ball(.024, 12, 10), PAL.brass, 'chrome', s * .075, .46, .56); H.add(SHAPE.box(w / 2 - .09, .11, .03, .02), LIGHT, 'gloss', s * w * .25, .835, .515); H.add(SHAPE.ball(.02, 12, 10), PAL.brass, 'chrome', s * w * .25, .835, .55); }
      for (const s of [-1, 1]) H.add(SHAPE.box(.06, 1.30, .30, .02), OAK, 'gloss', s * (w / 2 - .03), 1.62, .16); H.add(SHAPE.box(w, 1.30, .03, .01), '#B9773A', 'matte', 0, 1.62, .02); H.add(SHAPE.box(w + .12, .08, .38, .025), LIGHT, 'gloss', 0, 2.29, .18);
      for (const y of [1.36, 1.80]) H.add(SHAPE.box(w - .08, .035, .28, .012), LIGHT, 'gloss', 0, y, .16);
      [[-.45, '#FFFFFF', PAL.red], [-.13, '#CBE8E0', '#5CA698'], [.19, '#FFFFFF', '#E0AC48'], [.49, '#FFE9B8', PAL.red]].forEach(([px, c, rim]) => { const D = H.at(px, 1.975, .085, { rx: 1.40 }); D.add(SHAPE.spin([[0, 0], [.09, 0], [.145, .018], [.14, .024], [.09, .010], [0, .010]], 28), c, 'gloss'); D.add(SHAPE.ring(.125, .006, 28, 6), rim, 'gloss', 0, .018, 0); });
      for (let i = 0; i < 4; i++) mug(x - .48 + i * .31, 1.378, WALL + .19, 1.1 + i * .3, ['#FFFFFF', '#9CD0C4', '#F6C65A', '#FFFFFF'][i], false);
      [['Flour', -.44, .125, .27], ['Sugar', -.12, .110, .23], ['Coffee', .17, .096, .195]].forEach(([t, px, r, h]) => canister(H, t, px, .98, .27, r, h));
      rollingPin(H.at(.50, 1.03, .30, { ry: .25 }));
    }
    function canister(K, text, x, y, z, r, h) {          // cream enamel, with its name on it
      const C = K.at(x, y, z); C.add(SHAPE.spin([[0, 0], [r, 0], [r * 1.02, .01], [r * 1.02, h], [r, h + .01], [0, h + .01]], 30), CREAM, 'gloss'); C.add(SHAPE.cyl(r * 1.05, r * 1.05, .035, 30), PAL.red, 'gloss', 0, h + .015, 0); C.add(SHAPE.ball(.022, 12, 10), PAL.red, 'gloss', 0, h + .05, 0);
      const s = plate((c, W, H) => { c.fillStyle = PAL.brick; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `400 ${r * 62}px ${SCRIPT}`; c.fillText(text, W / 2, H / 2); }, r * 1.7, r * .9, 400), v = new THREE.Vector3(0, h * .5, r * 1.06).applyMatrix4(C.base); place(s, v.x, v.y, v.z);
    }
    function rollingPin(K) { K.add(SHAPE.cyl(.045, .045, .30, 20), LIGHT, 'gloss', 0, 0, 0, { rz: Math.PI / 2 }); for (const s of [-1, 1]) K.add(SHAPE.pill(.018, .07, 10), PAL.red, 'gloss', s * .20, 0, 0, { rz: Math.PI / 2 }); }

    function sack(K, x, z, turn, s = 1, y = 0) {          // a cloth sack of flour, tied at the top
      const S = K.at(x, y, z, { ry: turn, s }), cloth = '#F4E6C8';
      S.add(SHAPE.loft([[.30, .20, 0], [.335, .235, .06], [.32, .23, .26], [.30, .21, .42], [.20, .14, .53], [.085, .07, .57], [.13, .10, .64], [.17, .11, .69]].map(([a, b, h]) => Array.from({ length: 40 }, (_, i) => { const t = i / 40 * TAU, w = 1 + .035 * Math.sin(t * 7 + h * 9) + .02 * Math.sin(t * 3); return [Math.cos(t) * a * w, h, Math.sin(t) * b * w]; }))), cloth, 'matte'); S.add(SHAPE.ring(.092, .016, 24, 6), PAL.red, 'matte', 0, .575, 0, { sz: .84 });
      const l = plate((c, W, H) => { c.fillStyle = PAL.brick; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 11px ${DISPLAY}`; c.fillText('FLOUR', W / 2, H * .30); c.lineWidth = 1.2; c.strokeStyle = PAL.brick; c.beginPath(); c.arc(W / 2, H * .68, 6.4, 0, TAU); c.stroke(); c.beginPath(); c.arc(W / 2, H * .68, 2.2, 0, TAU); c.stroke(); }, .46, .32, 260, { roughness: .95 });
      const v = new THREE.Vector3(0, .25, .243).applyMatrix4(S.base); place(l, v.x, v.y, v.z); l.rotation.y = turn; l.scale.setScalar(s);
    }
    function buildSacks(x) { sack(k, x - .20, WALL + .42, .16, 1.0); sack(k, x + .42, WALL + .36, -.22, .90); }

    function buildIcebox(x) {
      const F = k.at(x + .55, 0, 1.18); F.add(SHAPE.box(1.1, 1.90, .95, .04), OAK, 'gloss', 0, .98, 0); F.add(SHAPE.box(1.18, .08, 1.02, .03), LIGHT, 'gloss', 0, 1.95, 0);
      [[-.12, .10, .06], [-.08, .07, -.10], [-.13, .11, .16]].forEach(([bx, bz, turn], i) => { const B = F.at(bx, 2.08 + i * .185, bz, { ry: turn }); B.add(SHAPE.box(.74, .18, .58, .02), '#FFFDF7', 'matte'); B.add(SHAPE.box(.022, .186, .588, .004), PAL.red, 'matte'); B.add(SHAPE.box(.748, .186, .022, .004), PAL.red, 'matte'); if (i === 2) { for (const s of [-1, 1]) B.add(SHAPE.ring(.055, .010, 18, 6), PAL.red, 'matte', s * .055, .108, 0, { rx: 1.35, rz: s * .3, sy: .7 }); B.add(SHAPE.ball(.020, 10, 8), PAL.red, 'matte', 0, .105, 0); } });
      F.add(SHAPE.spin([[0, 0], [.10, 0], [.13, .16], [.14, .16], [.14, .19], [.12, .19], [0, .17]], 28), '#5FAFA3', 'gloss', .40, 1.99, -.16); for (let i = 0; i < 16; i++) { const a = i * 2.39996, q = .05 + (i % 4) * .035; F.at(.40 + Math.cos(a) * q, 2.18, -.16 + Math.sin(a) * q, { ry: -a, rz: -.35 - (i % 4) * .22 }).add(SHAPE.ball(1, 10, 7), i % 3 ? '#6BA85A' : '#8CC46F', 'matte', 0, .10, 0, { sx: .028, sy: .125, sz: .045 }); }
      for (const [y, h] of [[1.44, .82], [.52, .82]]) { F.add(SHAPE.box(.92, h, .05, .02), LIGHT, 'gloss', 0, y, .48); F.add(SHAPE.box(.70, h - .20, .04, .02), OAK, 'gloss', 0, y, .495); F.add(SHAPE.box(.14, .05, .05, .015), PAL.brass, 'chrome', -.40, y, .53); for (const e of [-1, 1]) F.add(SHAPE.box(.12, .04, .04, .012), PAL.brass, 'chrome', .42, y + e * h * .32, .52); }
    }

    // jars, tins and teapots up on the high shelf, in little groups with room in between
    function highShelf() {
      const y = SHELF, z = WALL + .15, r = seeded(9), jar = (x, fill, s = 1) => {
        const J = k.at(x, y, z, { s }), kinds = { gum: ['#F25C54', '#F7B32B', '#5BC0BE', '#FFF6E3', '#8FCB6B', '#F28CB1'], bean: ['#5A2F18', '#6E3D20', '#4A2614'], sugar: ['#FFFFFF', '#FFF9EE', '#F4EBDD'], mint: ['#FFFFFF', '#E2483B', '#FFFFFF'] }[fill];
        J.add(SHAPE.cyl(.088, .088, .006, 20), kinds[0], 'gloss', 0, .012, 0); for (let i = 0; i < 40; i++) { const a = i * 2.39996, h = .03 + Math.floor(i / 9) * .042, q = i % 9 ? .066 : .01; J.add(SHAPE.ball(.026, 7, 5), kinds[Math.floor(r() * kinds.length)], 'gloss', Math.cos(a) * q, h, Math.sin(a) * q); }
        J.add(SHAPE.spin([[0, 0], [.10, 0], [.108, .02], [.108, .22], [.085, .25], [.085, .27]], 24), '#EAF6F4', 'glass'); J.add(SHAPE.cyl(.092, .092, .035, 24), PAL.chrome, 'chrome', 0, .285, 0); J.add(SHAPE.ball(.026, 12, 10), PAL.chrome, 'chrome', 0, .318, 0);
      };
      const tin = (x, c, band, h = .26, w = .20) => { k.add(SHAPE.box(w, h, w * .8, .018), c, 'gloss', x, y + h / 2, z); k.add(SHAPE.box(w + .006, h * .34, w * .8 + .006, .016), band, 'gloss', x, y + h * .52, z); k.add(SHAPE.box(w + .014, .03, w * .8 + .014, .012), c, 'gloss', x, y + h - .005, z); };
      const teapot = (x, c, dot) => { const T = k.at(x, y, z, { ry: -.4 }); T.add(SHAPE.spin([[0, 0], [.07, 0], [.115, .05], [.125, .10], [.10, .165], [.06, .185], [0, .185]], 28), c, 'gloss'); T.add(SHAPE.spin([[.062, 0], [.045, .025], [0, .035]], 20), c, 'gloss', 0, .183, 0); T.add(SHAPE.ball(.018, 10, 8), dot, 'gloss', 0, .228, 0); T.add(SHAPE.pipe([[.10, .07, 0], [.165, .10, 0], [.195, .165, 0]], .020, 12, 8), c, 'gloss'); T.add(SHAPE.pipe([[-.10, .145, 0], [-.175, .15, 0], [-.18, .075, 0], [-.11, .05, 0]], .013, 16, 7), c, 'gloss'); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; T.add(SHAPE.ball(.014, 8, 6), dot, 'gloss', Math.cos(a) * .122, .10, Math.sin(a) * .122); } };
      const plateUp = (x, c, rim) => { const D = k.at(x, y + .135, WALL + .055, { rx: 1.42 }); D.add(SHAPE.spin([[0, 0], [.08, 0], [.135, .018], [.13, .024], [.08, .010], [0, .010]], 28), c, 'gloss'); D.add(SHAPE.ring(.116, .007, 28, 6), rim, 'gloss', 0, .019, 0); };
      const sets = [x => { jar(x - .26, 'gum'); jar(x, 'mint', .88); jar(x + .24, 'bean', 1.05); }, x => { teapot(x, '#9CD0C4', '#FFF6E3'); tin(x + .33, PAL.red, '#FFF1CC'); }, x => { plateUp(x - .30, '#FFFFFF', PAL.red); plateUp(x, '#FFE9B8', '#5CA698'); plateUp(x + .30, '#FFFFFF', '#E0AC48'); }, x => { tin(x - .24, '#5CA698', '#FFF6E3', .30); tin(x, '#EFC36A', PAL.brick, .22, .18); jar(x + .25, 'sugar', .95); }, x => { teapot(x - .15, PAL.red, '#FFF6E3'); jar(x + .22, 'gum', .9); }];
      for (let i = -6; i <= 6; i++) { const x = i * 1.72 + .15, from = P.sign.over[0] - x; if (name === 'wide' && Math.abs(from) < 1.75) { if (x < P.sign.over[0] - 1) sets[((i % 5) + 5) % 5](x - .72); } else sets[((i % 5) + 5) % 5](x); }
    }

    function buildRegister(g) {          // an old brass cash register: round keys, a crank, and a little flag that pops up with the price
      const b = new Kit(), BR = '#D9A441', DK = '#A9742A';
      b.add(SHAPE.box(1.06, .24, .78, .03), '#7A4526', 'gloss', 0, .125, -.01); b.add(SHAPE.box(1.12, .045, .84, .018), DK, 'chrome', 0, .025, -.01); b.add(SHAPE.box(1.12, .035, .84, .015), BR, 'chrome', 0, .255, -.01);
      b.add(SHAPE.loft([[.27, .36], [.40, .30], [.52, .12], [.66, .00], [.74, -.02]].map(([y, z]) => [[-.47, y, -.36], [-.47, y, z], [.47, y, z], [.47, y, -.36]].reverse())), BR, 'chrome');
      for (const s of [-1, 1]) { b.add(SHAPE.spin([[0, 0], [.05, 0], [.055, .02], [.035, .06], [.045, .12], [.035, .40], [.05, .44], [0, .45]], 16), DK, 'chrome', s * .47, .29, .02); b.add(SHAPE.ball(.05, 14, 10), BR, 'chrome', s * .47, .78, .02); }
      const K = b.at(0, .475, .205, { rx: .86 }), keys = ['#FFFFFF', '#FFFFFF', '#CF3B2C', '#FFFFFF', '#FFFFFF', '#2F8F83']; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = -.32 + c * .128, z = -.085 + r * .095; K.add(SHAPE.cyl(.012, .012, .07, 8), DK, 'chrome', x, .035, z); K.add(SHAPE.cyl(.040, .040, .018, 18), BR, 'chrome', x, .070, z); K.add(SHAPE.cyl(.033, .033, .008, 18), keys[c], 'gloss', x, .082, z); }
      b.add(SHAPE.box(.98, .36, .24, .05), BR, 'chrome', 0, .92, -.21); b.add(SHAPE.slab(c => { c.moveTo(-.44, 0); c.quadraticCurveTo(-.30, .06, -.20, .05); c.quadraticCurveTo(0, .20, .20, .05); c.quadraticCurveTo(.30, .06, .44, 0); c.closePath(); }, .12, .015), BR, 'chrome', 0, 1.10, -.21); b.add(SHAPE.box(.86, .26, .06, .02), '#4A2A1B', 'gloss', 0, .92, -.112);
      b.add(SHAPE.pipe([[.53, .46, -.04], [.62, .46, -.04], [.63, .56, .02], [.63, .66, .08]], .020, 16, 8), DK, 'chrome'); b.add(SHAPE.pill(.034, .06, 12), PAL.red, 'gloss', .68, .67, .085, { rz: Math.PI / 2 }); b.add(SHAPE.cyl(.06, .06, .03, 20), BR, 'chrome', .50, .46, -.04, { rz: Math.PI / 2 });
      g.add(b.build());
      const screen = document.createElement('canvas'); screen.width = 320; screen.height = 92; const tex = new THREE.CanvasTexture(screen); tex.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(.76, .22), new THREE.MeshBasicMaterial({ map: tex })); flag.position.set(0, .92, -.078); g.add(flag);
      const drawer = new THREE.Group(), d = new Kit(); d.add(SHAPE.box(.94, .15, .05, .018), '#8E5430', 'gloss', 0, 0, .37); d.add(SHAPE.box(.88, .09, .55, .02), '#E9C98F', 'matte', 0, -.02, .08); d.add(SHAPE.pipe([[-.09, .01, .40], [-.07, -.03, .425], [.07, -.03, .425], [.09, .01, .40]], .013, 14, 7), BR, 'chrome');
      for (const [i, c] of ['#A9C99A', '#A9C99A', '#E0AC48', '#D9DDE6'].entries()) d.add(i < 2 ? SHAPE.box(.17, .03, .30, .008) : SHAPE.cyl(.06, .06, .05, 18), c, 'gloss', -.31 + i * .205, .045, .14);
      drawer.add(d.build()); drawer.position.set(0, .135, 0); g.add(drawer);
      const reg = {
        out: 0, hold: 0, text: null, pop: 1,
        show(text) { if (text === reg.text) return; reg.text = text; reg.pop = 0; const c = screen.getContext('2d'); c.fillStyle = '#FFF8E6'; c.fillRect(0, 0, 320, 92); c.fillStyle = /\d/.test(text) ? '#4A2A1B' : PAL.brick; c.font = /\d/.test(text) ? `700 64px ${DISPLAY}` : `400 70px ${SCRIPT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 160, 50); tex.needsUpdate = true; },
        ring() { reg.hold = .8; },
      };
      reg.show('Izzy’s');
      moving.push(dt => { reg.hold = Math.max(0, reg.hold - dt); reg.out = lerp(reg.out, reg.hold > 0 ? 1 : 0, Math.min(1, dt * (reg.hold > 0 ? 20 : 9))); drawer.position.z = reg.out * .34; reg.pop = Math.min(1, reg.pop + dt / .22); flag.scale.y = Math.max(.02, reg.pop); flag.position.y = .81 + .11 * reg.pop; });
      return reg;
    }

    function buildDome(x) {          // a cherry pie under glass
      const C = k.at(x, COUNTER, -.02); C.add(SHAPE.spin([[0, 0], [.17, 0], [.18, .02], [.05, .06], [.045, .13], [.10, .16], [.38, .17], [.40, .19], [.39, .205], [0, .20]], 40), '#FFFFFF', 'gloss'); C.add(SHAPE.ring(.385, .012, 40, 6), PAL.red, 'gloss', 0, .20, 0);
      C.add(SHAPE.spin([[.20, .205], [.28, .30], [.27, .31], [0, .30]], 36), '#D79A55', 'matte'); C.add(SHAPE.cyl(.265, .265, .02, 36), '#B52A22', 'gloss', 0, .312, 0);
      for (let i = -2; i <= 2; i++) { const l = 2 * Math.sqrt(.265 ** 2 - (i * .10) ** 2); C.add(SHAPE.box(l, .022, .045, .010), '#EDB96E', 'matte', 0, .330, i * .10); C.add(SHAPE.box(.045, .022, l, .010), '#EDB96E', 'matte', i * .10, .338, 0); } for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; C.add(SHAPE.ball(.034, 9, 7), '#E3A85C', 'matte', Math.cos(a) * .275, .320, Math.sin(a) * .275, { sy: .7 }); }
      C.add(SHAPE.spin([[.36, .205], [.36, .40], [.30, .54], [.16, .61], [0, .63]], 36), '#FFFFFF', 'glass'); C.add(SHAPE.ball(.04), PAL.red, 'gloss', 0, .655, 0);
    }
    function buildCoffee(x) {          // a speckled enamel coffee pot, and clean mugs
      const C = k.at(x, COUNTER, -.06), r = seeded(6), blue = (a, b, c) => noise3(a * 46, b * 46, c * 46) > .42 ? '#E9F3F5' : '#3F6E8C';
      C.add(SHAPE.cyl(.19, .21, .025, 32), '#5B4636', 'gloss', 0, .012, 0); C.add(SHAPE.spin([[0, .02], [.155, .02], [.16, .035], [.15, .10], [.135, .20], [.115, .30], [.10, .36], [.10, .375], [0, .375]], 64), blue, 'gloss'); C.add(SHAPE.spin([[.102, .372], [.085, .41], [.03, .43], [0, .43]], 40), blue, 'gloss'); C.add(SHAPE.ball(.026, 12, 10), '#EAF6F4', 'gloss', 0, .452, 0);
      C.add(SHAPE.pipe([[-.12, .20, 0], [-.19, .27, 0], [-.215, .345, 0]], .024, 14, 9), '#3F6E8C', 'gloss'); C.add(SHAPE.pipe([[.10, .345, 0], [.205, .335, 0], [.215, .20, 0], [.145, .12, 0]], .017, 20, 8), '#2E2A2A', 'gloss'); C.add(SHAPE.ring(.158, .007, 36, 6), '#2B3A45', 'gloss', 0, .03, 0);
      mug(x + (name === 'wide' ? .34 : .36), COUNTER, .05, .4, '#FFFFFF', false);
    }
    function buildSugar(x) { const S = k.at(x, COUNTER, .02); S.add(SHAPE.cyl(.070, .074, .15, 24), '#FFFFFF', 'matte', 0, .085, 0); S.add(SHAPE.spin([[0, 0], [.080, 0], [.084, .01], [.084, .20], [.070, .235]], 26), '#EAF6F4', 'glass'); S.add(SHAPE.spin([[.074, .23], [.070, .26], [.03, .295], [0, .30]], 24), PAL.chrome, 'chrome'); S.add(SHAPE.pipe([[0, .285, 0], [.03, .315, 0], [.055, .345, 0]], .012, 8, 8), PAL.chrome, 'chrome'); S.add(SHAPE.box(.24, .20, .13, .02), PAL.red, 'gloss', .26, .105, -.05); S.add(SHAPE.box(.20, .06, .09, .008), '#FFFFFF', 'matte', .26, .215, -.05); }
    function buildBell(x) { const B = k.at(x, COUNTER, .16); B.add(SHAPE.cyl(.10, .11, .03, 30), DARK, 'gloss', 0, .015, 0); B.add(SHAPE.spin([[.092, .035], [.088, .06], [.060, .10], [.02, .118], [0, .12]], 30), PAL.brass, 'chrome'); B.add(SHAPE.cyl(.008, .008, .03, 8), PAL.brass, 'chrome', 0, .13, 0); B.add(SHAPE.ball(.016, 12, 10), PAL.brass, 'chrome', 0, .148, 0); }
    function buildTips(x) {
      const T = k.at(x, COUNTER, .08), r = seeded(3); for (let i = 0; i < 22; i++) T.add(SHAPE.cyl(.035, .035, .010, 14), i % 3 ? '#E0AC48' : '#D9DDE6', 'chrome', (r() - .5) * .16, .03 + i * .006, (r() - .5) * .16, { rx: (r() - .5) * .9, rz: (r() - .5) * .9 });
      T.add(SHAPE.spin([[.10, .30], [.10, .27], [.135, .23], [.135, .02], [.12, 0], [0, 0]].reverse(), 28), '#EAF6F4', 'glass'); T.add(SHAPE.ring(.10, .012, 26, 8), PAL.brass, 'chrome', 0, .30, 0);
    }

    // the baker's table on the left: a bowl of dough, a rolling pin, and rings just cut
    function bakersTable(x) {
      const T = k.at(x, BENCH + .01, 0), far = x + 1.2; T.add(SHAPE.spin([[0, 0], [.22, 0], [.24, .02], [.42, .24], [.47, .33], [.445, .34], [.40, .26], [0, .20]], 44), '#FFF4DC', 'gloss', -.95, 0, 2.70); T.add(SHAPE.ring(.462, .018, 44, 8), '#8CC9BB', 'gloss', -.95, .325, 2.70); T.add(SHAPE.ball(1, 30, 18), '#F6DFAF', 'matte', -.95, .27, 2.70, { sx: .38, sy: .19, sz: .38 });
      T.add(SHAPE.cyl(.62, .64, .03, 48), '#F8E6BC', 'matte', .62, .016, 3.30, { sx: 1.25 }); const pin = T.at(.55, .085, 2.62, { ry: .22, s: 1.9 }); rollingPin(pin);
      for (const [a, b] of [[.12, 3.18], [.55, 3.05], [.98, 3.20], [.34, 3.58], [.80, 3.62]]) T.add(SHAPE.ring(.115, .062, 30, 10), '#F3D59B', 'matte', a, .07, b, { sy: .8 });
      sack(k, x - 1.3, 3.75, .3, 1.05, BENCH);
    }
    // the icing table on the right: three bowls of icing, each with its spatula
    function icingTable(x) {
      const T = k.at(x, BENCH + .01, 0); [[-.62, 2.80, '#F78FA7', '#FFFFFF'], [.42, 2.66, '#5B2A14', '#8CC9BB'], [-.30, 3.78, '#8E86EA', '#F6C65A']].forEach(([a, z, ice, bowl], i) => {
        const B = T.at(a, 0, z); B.add(SHAPE.spin([[0, 0], [.18, 0], [.20, .02], [.34, .20], [.38, .30], [.36, .31], [.32, .24], [0, .18]], 40), bowl, 'gloss'); B.add(SHAPE.spin([[0, .275], [.08, .262], [.16, .278], [.25, .256], [.335, .262]].reverse(), 40), ice, 'gloss'); B.add(SHAPE.ring(.15, .022, 30, 8), ice, 'gloss', .02, .266, 0);
        B.add(SHAPE.pipe([[.08, .27, .04], [.24, .42, -.10], [.42, .60, -.26]], .022, 12, 8), LIGHT, 'gloss');
      });
      const S = T.at(.85, 0, 3.72); S.add(SHAPE.spin([[0, 0], [.17, 0], [.18, .02], [.18, .26], [.15, .30], [.15, .32]], 30), '#EAF6F4', 'glass'); S.add(SHAPE.cyl(.155, .155, .05, 30), PAL.red, 'gloss', 0, .335, 0); const r = seeded(15), up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 150; i++) { const a = i * 2.39996, q = Math.sqrt(r()) * .155, t = new THREE.Vector3(r() - .5, (r() - .5) * .6, r() - .5).normalize(); S.put(Donuts.sprinkle, Donuts.RAINBOW[Math.floor(r() * 7)], 'gloss', new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * q, .02 + r() * .20, Math.sin(a) * q), new THREE.Quaternion().setFromUnitVectors(up, t), new THREE.Vector3(1.5, 1.5, 1.5))); }
    }
  }

  // warm sun from the window side, a soft light on people's faces, and honey in the shadows
  function light(scene) {
    const sun = new THREE.DirectionalLight('#FFF6E4', 1.50); sun.position.set(-5.5, 12.5, 6.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 34 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035; sun.shadow.radius = 5;
    const front = new THREE.DirectionalLight('#FFFFFF', .62); front.position.set(2, 4, 11);
    scene.add(sun, front, new THREE.AmbientLight('#FFDCB4', .46));
    return sun;
  }

  return { build, light, deckAt, slopeOf, ringo, COUNTER, BENCH, WALL, SHELF, DISPLAY, SCRIPT, PLAIN };
})();
