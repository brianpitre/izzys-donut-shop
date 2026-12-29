/* =====================================================================
   DECOR: the decorations Izzy buys with the money she earns.

   Each one knows how to build itself, where it goes in each floor plan,
   how it moves, and how to pose for the picture on its price card.
   Names and prices are in settings.js.
   ===================================================================== */

const Decor = (() => {
  const { COUNTER, WALL, SHELF } = Shop;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GREEN = '#5E9B4E', LEAF = '#86BC62', OAK = '#C98645', LIGHT = '#E3AC68', DARK = '#7A4526', IRON = '#3A3234';

  // where everything goes: [x, z] on the floor, or [x, y, z, size] up on something
  const SPOTS = {
    wide: {
      sunflowers: [[-3.80, COUNTER, -.10, 1.06], [-5.12, .82, -3.14, .84], [2.60, .82, -3.14, .84], [6.20, COUNTER, .02, 1.12]],
      lights: [9, 7.2, -1.72, 1.44], rug: [-.42, -3.02, 1.14], clock: [-2.02, 1.88, WALL + .09, .86], gumballs: [4.42, -3.66, 1], record: [-1.62, -3.70, 1],
      rocker: [1.42, -2.98, .34], train: [9.4, 2.3], cat: [2.95, COUNTER, .02, 1],
    },
    tall: {
      sunflowers: [[-2.46, .82, -2.90, .92], [-3.24, COUNTER, .04, .9]],
      lights: [6.6, 3.62, -2.56, 1.16], rug: [-.30, -2.96, .92], clock: [1.30, 1.92, WALL + .09, .74], gumballs: [-1.14, -3.80, .92], record: [.62, -3.70, .92],
      rocker: [-.42, -3.28, .20], train: [5.6, -.4], cat: [.14, .03, -2.56, 1],
    },
  };

  // a few of the same small thing, drawn in one go
  function many(shape, finish, spots, tint) {
    const m = new THREE.InstancedMesh(shape, finish, spots.length), c = new THREE.Color();
    spots.forEach((s, i) => { m.setMatrixAt(i, placeMatrix(s[0], s[1], s[2], s[3])); if (tint) m.setColorAt(i, c.set(tint(i))); });
    m.frustumCulled = false; m.castShadow = true;
    return m;
  }
  const at = (o, x, y, z, size = 1) => { o.position.set(x, y, z); o.userData.size = size; o.scale.setScalar(size); return o; };
  const part = (fill, more) => { const k = new Kit(); fill(k); return k.build(more); };          // one piece that can move by itself
  const cloth = (color, deep) => std({ map: check(color, '#FFFDF6', deep), roughness: .9, side: THREE.DoubleSide });

  /* ---- Sunflowers in an enamel pitcher ------------------------------------------ */

  const petal = SHAPE.slab(c => { c.moveTo(-.010, 0); c.quadraticCurveTo(-.036, .046, 0, .108); c.quadraticCurveTo(.036, .046, .010, 0); c.closePath(); }, .005, .003);
  function sunflower(k, x, y, z, turn, s = 1) {
    const F = k.at(x, y, z, { ...turn, s });
    for (const [n, r, lean, color, big] of [[14, .052, .14, '#F2A21B', 1.10], [13, .046, .46, '#FFC833', 1]]) for (let i = 0; i < n; i++) F.at(0, 0, 0, { rz: (i + (n === 13 ? .5 : 0)) / n * TAU }).add(petal, color, 'matte', 0, r, 0, { rx: lean, s: big });
    F.add(SHAPE.ball(1, 24, 14), '#7A431C', 'matte', 0, 0, .006, { sx: .076, sy: .076, sz: .034 });
    for (let i = 0; i < 34; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / 34) * .066; F.add(SHAPE.ball(.0075, 6, 5), i < 12 ? '#A9793A' : i % 3 ? '#4E2912' : '#8A5426', 'matte', Math.cos(a) * q, Math.sin(a) * q, .040 - (q / .066) ** 2 * .020); }
  }
  function sunflowers(blooms = 7) {
    const k = new Kit(), BLUE = '#5FAFA3', heads = [[0, .70, -.02, -.42, 0, 1.12], [-.20, .60, .03, -.34, -.50, 1], [.20, .62, .02, -.34, .50, 1.04], [-.09, .49, .14, -.12, -.24, .94], [.13, .48, .13, -.12, .30, .90], [-.29, .43, -.02, -.16, -.85, .80], [.29, .44, -.03, -.16, .85, .80]].slice(0, blooms);
    k.add(SHAPE.spin([[0, 0], [.088, 0], [.096, .012], [.124, .075], [.122, .130], [.094, .205], [.088, .240], [.108, .290], [.100, .290], [.080, .240], [0, .22]].reverse(), 40), BLUE, 'gloss');
    k.add(SHAPE.ring(.104, .009, 40, 6), '#FFFFFF', 'gloss', 0, .290, 0); k.add(SHAPE.ring(.092, .007, 40, 6), '#FFFFFF', 'gloss', 0, .012, 0);
    k.add(SHAPE.pipe([[.094, .262, 0], [.180, .250, 0], [.196, .160, 0], [.118, .095, 0]], .014, 18, 8), BLUE, 'gloss');
    for (const s of [-1, 1]) { k.add(SHAPE.ball(1, 14, 10), PAL.red, 'gloss', .050 * s, .215, .098, { sx: .052, sy: .032, sz: .020, rz: .35 * s }); k.add(SHAPE.box(.022, .085, .010, .004), PAL.red, 'gloss', .024 * s, .165, .112, { rz: .35 * s }); } k.add(SHAPE.ball(.019, 12, 9), PAL.brick, 'gloss', 0, .212, .108); k.add(SHAPE.ring(.093, .010, 36, 6), PAL.red, 'gloss', 0, .212, 0);
    heads.forEach(([x, y, z, rx, ry, s], i) => {
      k.add(SHAPE.pipe([[x * .15, .22, z * .2], [x * .55, .34, z * .5], [x, y - .02, z - .03]], .010, 10, 6), GREEN, 'matte'); sunflower(k, x, y, z, { rx, ry }, s);
      if (i < 5) k.at(x * .62, .335 + (i % 3) * .035, z * .6 + .02, { ry: ry * 2.4 + (i % 2 ? .7 : -.7), rx: .35 }).add(SHAPE.ball(1, 12, 8), i % 2 ? GREEN : LEAF, 'matte', 0, 0, .06, { sx: .055, sy: .010, sz: .085 });
    });
    return k.build();
  }

  /* ---- Donut lights: a string along the wall and one along the counter ----------- */

  const DOUGH = new THREE.TorusGeometry(.30, .185, 9, 20).scale(1, 1, .82), ICED = new THREE.TorusGeometry(.30, .172, 9, 20).scale(1, 1, .82).translate(0, 0, .042), ICES = ['#F78FA7', '#FFF6E3', '#7A3F22', '#F6C65A', '#8FD0C4'];
  function strings(rows) {
    const g = new THREE.Group(), k = new Kit(), rings = [], bulbs = [[], [], []]; let n = 0;
    for (const { x0, x1, wide, y, z, sag, bits, size, lean } of rows) {
      const count = Math.max(1, Math.round((x1 - x0) / wide)), w = (x1 - x0) / count;
      for (let i = 0; i < count; i++) {
        const a = x0 + i * w, drop = t => y - sag * 4 * t * (1 - t);
        k.add(SHAPE.pipe([0, .25, .5, .75, 1].map(t => [a + t * w, drop(t), z]), .009, 18, 5), '#5E8F6B', 'matte'); k.add(SHAPE.ball(.022, 10, 8), PAL.brass, 'chrome', a, y, z);
        for (let b = 1; b < bits; b++, n++) { const t = b / bits, x = a + t * w, yy = drop(t); if (b % 2) rings.push([x, yy - size * .50, z + .02, { s: size, rx: lean, rz: (t - .5) * -.5 }]); else bulbs[n % 3].push([x, yy - .045, z + .015, { s: 1 }]); }
      }
    }
    g.add(k.build({ cast: false }), many(DOUGH, std({ color: '#E3A85C', roughness: .7 }), rings), many(ICED, std({ roughness: .26 }), rings, i => ICES[i % 5]));
    const glow = ['#FFE7A0', '#FFD0B8', '#FFF3CF'].map(c => new THREE.MeshBasicMaterial({ color: c })), tone = glow.map(m => m.color.clone());
    bulbs.forEach((list, i) => { if (list.length) { const b = many(SHAPE.ball(.040, 12, 9), glow[i], list); b.castShadow = false; g.add(b); } });
    g.userData.move = (dt, t, w) => { if (!calm) glow.forEach((m, i) => m.color.copy(tone[i]).multiplyScalar(.80 + .20 * Math.sin(t * 1.7 + i * 2.1))); g.position.y = Math.sin(w * 14) * w * .05; };
    return g;
  }
  // the one on the wall stops on each side of the sign
  const onWall = ([x0, x1]) => ({ x0, x1, wide: 1.5, y: SHELF - .05, z: WALL + .50, sag: .20, bits: 6, size: .22, lean: -.36 });
  const lights = (wall, counter, left, right) => strings([
    ...[[-wall, left], [right, wall]].map(onWall),
    { x0: -counter, x1: counter, wide: 1.2, y: COUNTER - .055, z: .485, sag: .13, bits: 6, size: .155, lean: -.28 },
  ]);

  /* ---- The braided rug, wound around and around ------------------------------------ */

  function rug() {
    const k = new Kit(), RED = ['#B93A2B', '#D9624F', '#FBE3BC'], CREAM = ['#FFF1D2', '#E9CF9C', '#C98645'], TEAL = ['#3F7F78', '#74B5AB', '#FFF1D2'], GOLD = ['#E0A23C', '#F6CE78', '#B93A2B'], half = .40;
    [GOLD, RED, CREAM, TEAL, CREAM, RED, GOLD, CREAM, TEAL, RED].forEach((tones, j) => {
      const r = .045 + j * .078, pts = []; for (const s of [1, -1]) { pts.push([half * -s, 0, r * s], [0, 0, r * s]); for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 - i / 8 * Math.PI; pts.push([(half + Math.cos(a) * r) * s, 0, Math.sin(a) * r * s]); } pts.pop(); }
      const n = Math.max(40, Math.round((half * 4 + TAU * r) / .036));
      k.add(SHAPE.pipe(pts, .043, n, 6, true), (x, y, z, i) => { const along = Math.floor(i / 7), around = i % 7; return tones[(along + around) % 6 < 2 ? 1 : (along + around * 2) % 9 === 0 ? 2 : 0]; }, 'matte', 0, .020, 0, { sy: .46 });
    });
    return k.build();
  }

  /* ---- Donut tops for the stools ------------------------------------------------ */

  const TOPS = ['strawberry', 'sprinkles', 'chocolate', 'blueberry', 'maple'];
  function donutTop(i) { const g = new THREE.Group(), d = Donuts.piece(TOPS[i % TOPS.length], i); d.scale.setScalar(.66); g.add(d); return g; }

  /* ---- The cuckoo clock, which tells the real time ------------------------------- */

  function clock() {
    const g = new THREE.Group(), k = new Kit(), HOUSE = '#A9683A', TRIM = '#6B3B1F';
    k.add(SHAPE.slab(c => { c.moveTo(-.20, -.25); c.lineTo(.20, -.25); c.lineTo(.20, .15); c.lineTo(0, .33); c.lineTo(-.20, .15); c.closePath(); }, .13, .01), HOUSE, 'gloss');
    for (const s of [-1, 1]) {
      const R = k.at(s * .150, .262, .015, { rz: -.76 * s }); R.add(SHAPE.box(.42, .040, .24, .012), TRIM, 'gloss');
      for (let i = 0; i < 5; i++) R.add(SHAPE.ball(1, 12, 8), i % 2 ? GREEN : LEAF, 'matte', (-.14 + i * .075) * s, .010, .125, { sx: .048, sy: .026, sz: .014, rz: .5 * s });
      k.add(SHAPE.ball(1, 14, 10), GREEN, 'matte', s * .205, -.225, .055, { sx: .070, sy: .034, sz: .020, rz: -.55 * s }); k.add(SHAPE.ball(1, 14, 10), LEAF, 'matte', s * .130, -.262, .070, { sx: .070, sy: .030, sz: .020, rz: -.12 * s });
      k.add(SHAPE.box(.035, .36, .03, .010), TRIM, 'gloss', s * .183, -.04, .072); k.add(SHAPE.ball(.018, 10, 8), PAL.red, 'gloss', s * .165, -.245, .085);
    }
    k.add(SHAPE.box(.46, .035, .20, .012), TRIM, 'gloss', 0, -.262, .02); const top = k.at(0, .392, .06); top.add(new THREE.TorusGeometry(.058, .032, 10, 26), '#E3A85C', 'matte', 0, 0, 0, { sz: .8 }); top.add(new THREE.TorusGeometry(.058, .030, 10, 26), '#F78FA7', 'gloss', 0, 0, .010, { sz: .8 });
    const flat = { rx: Math.PI / 2 }; k.add(SHAPE.cyl(.142, .142, .028, 40), TRIM, 'gloss', 0, -.085, .082, flat); k.add(SHAPE.cyl(.124, .124, .020, 40), '#FFF6E0', 'gloss', 0, -.085, .092, flat);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add(SHAPE.box(i % 3 ? .008 : .013, i % 3 ? .018 : .028, .006, .002), PAL.brick, 'matte', Math.sin(a) * .100, -.085 + Math.cos(a) * .100, .1035, { rz: -a }); }
    k.add(SHAPE.slab(c => { c.moveTo(-.052, 0); c.lineTo(.052, 0); c.lineTo(.052, .070); c.absarc(0, .070, .052, 0, Math.PI, false); c.closePath(); }, .008, .002), '#3B2114', 'matte', 0, .078, .078);
    for (const [x, l] of [[-.075, .30], [.075, .44]]) { k.add(SHAPE.cyl(.004, .004, l, 6), PAL.brass, 'chrome', x, -.27 - l / 2, .03); k.add(SHAPE.ball(1, 14, 12), (a, b) => Math.sin(b * 22 + a * 9) > .1 ? '#8A552B' : '#6B3B1F', 'matte', x, -.27 - l - .06, .03, { sx: .030, sy: .066, sz: .030 }); }
    g.add(k.build());
    const swing = new THREE.Group(); swing.position.set(0, -.24, -.005); swing.add(part(p => { p.add(SHAPE.box(.010, .22, .006, .002), PAL.brass, 'chrome', 0, -.11, 0); p.add(SHAPE.cyl(.042, .042, .010, 26), PAL.brass, 'chrome', 0, -.235, 0, flat); p.add(SHAPE.ball(.013, 10, 8), PAL.red, 'gloss', 0, -.235, .006); })); g.add(swing);
    const doors = [-1, 1].map(s => { const d = new THREE.Group(); d.position.set(s * .054, .078, .086); d.add(part(p => { p.add(SHAPE.box(.052, .115, .010, .004), PAL.red, 'gloss', -s * .027, .058, 0); p.add(SHAPE.ball(.006, 8, 6), PAL.brass, 'chrome', -s * .042, .055, .008); }, { cast: false })); g.add(d); return d; });
    const bird = new THREE.Group(); bird.position.set(0, .095, .02); bird.add(part(p => {
      p.add(SHAPE.box(.012, .010, .10, .004), TRIM, 'matte', 0, -.012, -.02); p.add(SHAPE.ball(1, 16, 12), '#4F9FC9', 'gloss', 0, .018, .010, { sx: .030, sy: .029, sz: .040 }); p.add(SHAPE.ball(.026, 16, 12), '#4F9FC9', 'gloss', 0, .050, .034); p.add(SHAPE.ball(1, 12, 9), '#FFF1D2', 'matte', 0, .012, .028, { sx: .022, sy: .022, sz: .026 });
      p.add(SHAPE.cyl(.0005, .010, .030, 10), '#F6A723', 'gloss', 0, .048, .068, flat); for (const s of [-1, 1]) { p.add(SHAPE.ball(.0055, 8, 6), '#22222C', 'gloss', s * .013, .058, .053); p.add(SHAPE.ball(1, 10, 8), '#2F7FA8', 'gloss', s * .029, .020, .004, { sx: .008, sy: .018, sz: .028 }); }
    }, { cast: false })); g.add(bird);
    const hand = (w, l, z) => { const o = new THREE.Group(); o.position.set(0, -.085, 0); o.add(part(h => h.add(SHAPE.box(w, l, .006, .002), '#3B2114', 'gloss', 0, l / 2 - .012, z), { cast: false })); g.add(o); return o; }, hour = hand(.017, .072, .110), minute = hand(.011, .102, .116);
    g.add(part(h => h.add(SHAPE.ball(.011, 10, 8), PAL.brass, 'chrome', 0, -.085, .119), { cast: false }));
    let show = 0, was = 0, lastHour = new Date().getHours();
    g.userData.move = (dt, t, w) => {
      const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + m / 60; minute.rotation.z = -m / 60 * TAU; hour.rotation.z = -h / 12 * TAU;
      if (w > was + .3 || d.getHours() !== lastHour) { show = 2.6; lastHour = d.getHours(); } was = w; show = Math.max(0, show - dt);
      const out = clamp(Math.min(show, 2.6 - show) / .22, 0, 1), peck = show ? Math.abs(Math.sin((2.6 - show) / 2.6 * Math.PI * 3)) : 0;
      doors.forEach((o, i) => { o.rotation.y = (i ? 1 : -1) * out * 2.0; }); bird.visible = out > .02; bird.position.z = .02 + out * (.085 + peck * .035); bird.rotation.x = peck * .30; if (!calm) swing.rotation.z = Math.sin(t * 3.1) * .30;
    };
    g.userData.move(0, 0, 0);
    return g;
  }

  /* ---- The gumball machine --------------------------------------------------------- */

  const GUM = ['#F2554B', '#F8B62D', '#4FB6A8', '#FFF6E3', '#8CCB5E', '#F28CB1', '#5AA6E0', '#F58A3C'];
  function gumballs() {
    const g = new THREE.Group(), k = new Kit(), r = seeded(12), RED = '#CF2F22', y = .92, R = .235;
    k.add(SHAPE.spin([[0, 0], [.235, 0], [.245, .02], [.20, .055], [.10, .085], [.055, .13], [.050, .40], [.070, .44], [.11, .48], [0, .48]].reverse(), 40), RED, 'gloss'); k.add(SHAPE.ring(.100, .014, 34, 8), PAL.brass, 'chrome', 0, .485, 0);
    k.add(SHAPE.spin([[0, .48], [.165, .48], [.175, .50], [.150, .66], [.155, .71], [.185, .74], [0, .74]].reverse(), 40), RED, 'gloss'); k.add(SHAPE.ring(.188, .013, 40, 8), PAL.brass, 'chrome', 0, .742, 0);
    k.add(SHAPE.box(.135, .150, .030, .012), PAL.chrome, 'chrome', 0, .605, .158, { rx: -.08 }); k.add(SHAPE.cyl(.032, .032, .020, 22), PAL.brass, 'chrome', 0, .630, .180, { rx: Math.PI / 2 - .08 }); k.add(SHAPE.box(.012, .062, .016, .004), PAL.brass, 'chrome', 0, .630, .195, { rz: .5, rx: -.08 });
    k.add(SHAPE.box(.080, .046, .034, .010), '#4A1A14', 'matte', 0, .553, .162); k.add(SHAPE.box(.105, .016, .070, .006), PAL.chrome, 'chrome', 0, .524, .186);
    k.add(SHAPE.spin([[0, 1.215], [.060, 1.210], [.128, 1.180], [.160, 1.140], [.165, 1.115], [0, 1.115]].reverse(), 40), RED, 'gloss'); k.add(SHAPE.ball(.030, 14, 10), PAL.brass, 'chrome', 0, 1.232, 0); k.add(SHAPE.ring(.162, .011, 38, 8), PAL.brass, 'chrome', 0, 1.120, 0);
    const glass = new Kit(), curve = []; for (let i = 0; i <= 18; i++) { const a = -.92 + i / 18 * 1.92; curve.push([Math.cos(a) * R, y + Math.sin(a) * R]); } glass.add(SHAPE.spin(curve, 44), '#EAF6F4', 'glass');
    // the balls sit in layers against the glass, with the middle filled in
    const balls = new Kit(), s = .034; balls.add(SHAPE.ball(1, 18, 12), '#D97B5C', 'matte', 0, y - .035, 0, { sx: .170, sy: .150, sz: .170 });
    for (let layer = 0; layer < 6; layer++) { const h = -.150 + layer * .056, q = Math.sqrt(Math.max(0, (R - s - .006) ** 2 - h * h)), n = Math.floor(TAU * q / (s * 2.02)); for (let i = 0; i < n; i++) { const a = (i + layer * .5) / n * TAU; balls.add(SHAPE.ball(s, 12, 9), GUM[Math.floor(r() * 8)], 'gloss', Math.cos(a) * q, y + h + (r() - .5) * .010, Math.sin(a) * q); } }
    for (let i = 0; i < 26; i++) { const a = i * 2.39996, q = Math.sqrt(i / 26) * .165; balls.add(SHAPE.ball(s, 12, 9), GUM[Math.floor(r() * 8)], 'gloss', Math.cos(a) * q, y + .158 + (r() - .5) * .018, Math.sin(a) * q); }
    const pile = balls.build(), prize = part(p => p.add(SHAPE.ball(.034, 16, 12), GUM[0], 'gloss')); prize.visible = false; g.add(k.build(), pile, glass.build({ cast: false }), prize);
    g.userData.move = (dt, t, w) => {
      pile.rotation.y = Math.sin(w * 26) * w * .10; pile.position.y = Math.abs(Math.sin(w * 20)) * w * .012; prize.visible = w > .02;
      if (w > .02) { const q = 1 - w, a = Math.min(1, q / .55), b = clamp((q - .55) / .45, 0, 1); prize.position.set(.02 * a, a < 1 ? .56 - .018 * a : .542 + Math.sin(b * Math.PI) * .03, .165 + .050 * a + b * .004); }
    };
    return g;
  }

  /* ---- The record player, with its big brass horn ------------------------------------- */

  function recordPlayer(table = true) {
    const g = new THREE.Group(), k = new Kit(), T = .74;
    // a little round table with a lace doily
    if (table) {
      k.add(SHAPE.cyl(.31, .29, .045, 40), OAK, 'gloss', 0, T - .025, 0); k.add(SHAPE.spin([[0, 0], [.055, 0], [.040, .10], [.060, .20], [.034, .34], [.052, .46], [.036, .56], [.09, .62], [0, .62]].reverse(), 22), DARK, 'gloss', 0, .10, 0);
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; k.add(SHAPE.pipe([[0, .22, 0], [Math.cos(a) * .10, .20, Math.sin(a) * .10], [Math.cos(a) * .19, .07, Math.sin(a) * .19], [Math.cos(a) * .26, .02, Math.sin(a) * .26]], .024, 16, 8), DARK, 'gloss'); }
      k.add(SHAPE.cyl(.27, .27, .008, 40), '#FFFDF6', 'matte', 0, T + .003, 0); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.add(SHAPE.ball(1, 8, 6), '#FFFDF6', 'matte', Math.cos(a) * .275, T + .003, Math.sin(a) * .275, { sx: .034, sy: .006, sz: .034 }); }
    }
    const B = k.at(0, T + .01, 0); B.add(SHAPE.box(.44, .15, .40, .02), '#8E5430', 'gloss', 0, .085, 0); B.add(SHAPE.box(.48, .030, .44, .012), DARK, 'gloss', 0, .015, 0); B.add(SHAPE.box(.47, .024, .43, .010), OAK, 'gloss', 0, .165, 0);
    B.add(SHAPE.slab(c => { c.moveTo(-.12, 0); c.quadraticCurveTo(-.05, .045, 0, .02); c.quadraticCurveTo(.05, .045, .12, 0); c.quadraticCurveTo(.05, -.045, 0, -.02); c.quadraticCurveTo(-.05, -.045, -.12, 0); }, .006, .003), PAL.brass, 'chrome', 0, .085, .204);
    B.add(SHAPE.pipe([[.225, .08, .02], [.275, .08, .02], [.285, .05, .02], [.285, 0, .02]], .010, 14, 7), PAL.chrome, 'chrome'); B.add(SHAPE.pill(.018, .035, 10), DARK, 'gloss', .310, 0, .02, { rz: Math.PI / 2 });
    g.add(k.build());
    const disc = new THREE.Group(); disc.position.set(-.01, T + .195, .015); disc.add(part(d => { d.add(SHAPE.cyl(.180, .180, .010, 46), (x, y, z) => Math.sin(Math.hypot(x, z) * 300) > .4 ? '#3C3A40' : '#232127', 'gloss'); for (const q of [.095, .125, .155]) d.add(SHAPE.ring(q, .0022, 46, 5), '#55525C', 'gloss', 0, .006, 0); d.add(SHAPE.cyl(.066, .066, .012, 30), PAL.red, 'gloss', 0, .001, 0); d.add(SHAPE.box(.055, .003, .014, .001), '#FFF6E3', 'matte', 0, .008, .032); d.add(SHAPE.ball(.010, 10, 8), PAL.chrome, 'chrome', 0, .010, 0); })); g.add(disc);
    // the horn opens like a morning glory
    const horn = new THREE.Group(); horn.position.set(.10, T + .20, -.17); horn.add(part(h => {
      h.add(SHAPE.pipe([[0, -.02, 0], [.01, .14, -.02], [.0, .24, .0], [-.03, .30, .05]], .020, 24, 9), PAL.brass, 'chrome'); const M = h.at(-.03, .295, .045, { rx: .98, rz: 0, ry: -.10 }), P = 8, N = 96;
      const bell = [[0, .024], [.08, .034], [.16, .052], [.24, .084], [.31, .132], [.365, .200], [.395, .262]].map(([y, r], j) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU, w = 1 + (.012 + j * .013) * Math.abs(Math.cos(a * P / 2)); return [Math.cos(a) * r * w, y + (j > 4 ? (j - 4) * .012 * Math.abs(Math.cos(a * P / 2)) : 0), Math.sin(a) * r * w]; }));
      const inside = bell.slice().reverse().map((ring, j) => ring.map(([x, y, z]) => [x * .955, y + .006, z * .955])); M.add(SHAPE.loft([...bell, ...inside], false, false), (x, y, z) => Math.cos(Math.atan2(z, x) * P) > .86 ? '#B9812C' : '#EDB84F', 'chrome');
      h.add(SHAPE.pipe([[0, .0, 0], [-.07, .035, .07], [-.085, .015, .15]], .009, 16, 7), PAL.chrome, 'chrome'); h.add(SHAPE.cyl(.026, .026, .022, 20), PAL.chrome, 'chrome', -.085, .010, .160, { rx: Math.PI / 2 });
    })); g.add(horn);
    const notes = [0, 1, 2].map(i => { const n = part(p => { p.add(SHAPE.ball(1, 14, 10), i === 1 ? PAL.teal : PAL.red, 'gloss', 0, 0, 0, { sx: .034, sy: .025, sz: .014, rz: .4 }); p.add(SHAPE.box(.009, .115, .009, .003), i === 1 ? PAL.teal : PAL.red, 'gloss', .029, .060, 0); p.add(SHAPE.box(.046, .020, .009, .003), i === 1 ? PAL.teal : PAL.red, 'gloss', .050, .105, 0, { rz: -.55 }); }, { cast: false }); n.visible = false; g.add(n); return n; });
    let play = 0;
    g.userData.move = (dt, t, w) => {
      if (w > .95) play = 4; play = Math.max(0, play - dt); if (!calm || play) disc.rotation.y -= dt * (2.2 + (play ? 5 : 0)); horn.rotation.z = Math.sin(t * 9) * (play ? .035 : 0); horn.scale.setScalar(1 + (play ? Math.abs(Math.sin(t * 9)) * .03 : 0));
      notes.forEach((n, i) => { const q = (t * .55 + i / 3) % 1; n.visible = play > .3; n.position.set(.05 + Math.sin(q * 7 + i * 2) * .10, T + .72 + q * .55, .16); n.scale.setScalar(1.35 * Math.sin(q * Math.PI)); n.rotation.z = Math.sin(q * 9 + i) * .3; });
    };
    return g;
  }

  /* ---- The rocking chair, with a checked cushion and a knitted blanket ------------------- */

  function rocker() {
    const g = new THREE.Group(), chair = new THREE.Group(), k = new Kit(), W = .25, WOOD = '#9B5C30', POST = '#B06E3B', BED = .43;
    // the runners are part of one big circle, so it really rolls
    const R = 1.35, run = []; for (let i = 0; i <= 10; i++) { const a = lerp(-.34, .30, i / 10); run.push([Math.sin(a) * R, R - Math.cos(a) * R + .025]); }
    for (const s of [-1, 1]) {
      k.add(SHAPE.pipe(run.map(([z, y]) => [s * W, y, z]), .023, 30, 8), WOOD, 'gloss', 0, 0, 0);
      k.add(SHAPE.spin([[.016, 0], [.026, .06], [.018, .13], [.028, .22], [.020, .30], [.022, .40]], 12), POST, 'gloss', s * W, .045, .20); k.add(SHAPE.spin([[.016, 0], [.026, .06], [.018, .13], [.028, .22], [.020, .30], [.022, .40]], 12), POST, 'gloss', s * W, .045, -.18);
      k.add(SHAPE.pipe([[s * (W + .01), BED - .02, -.19], [s * (W + .02), .80, -.27], [s * (W + .01), 1.16, -.37]], .023, 24, 8), WOOD, 'gloss'); k.add(SHAPE.ball(.033, 12, 10), WOOD, 'gloss', s * (W + .01), 1.18, -.375);
      k.add(SHAPE.box(.060, .028, .46, .013), WOOD, 'gloss', s * (W + .035), .665, .005, { rx: .05 }); k.add(SHAPE.cyl(.017, .017, .23, 10), POST, 'gloss', s * (W + .02), .55, .18);
    }
    k.add(SHAPE.box(.58, .040, .50, .018), WOOD, 'gloss', 0, BED, .01); k.add(SHAPE.box(.50, .15, .035, .016), WOOD, 'gloss', 0, 1.09, -.352, { rx: -.26 }); k.add(SHAPE.box(.50, .045, .032, .014), WOOD, 'gloss', 0, .72, -.258, { rx: -.24 });
    for (let i = -2; i <= 2; i++) k.add(SHAPE.pipe([[i * .088, .72, -.258], [i * .090, 1.04, -.340]], .013, 8, 7), POST, 'gloss'); k.add(SHAPE.cyl(.014, .014, W * 2, 10), POST, 'gloss', 0, .20, .20, { rz: Math.PI / 2 }); k.add(SHAPE.slab(SHAPE.heart(.10), .010, .006), PAL.red, 'gloss', 0, 1.10, -.328, { rx: -.26 });
    chair.add(k.build());
    const pillow = SHAPE.box(.50, .10, .44, .05, 3), uv = pillow.attributes.uv, p = pillow.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / .13, (p.getZ(i) + p.getY(i)) / .13);
    const seat = new THREE.Mesh(pillow, cloth('#D8402F', .56)); seat.position.set(0, BED + .062, .015); seat.castShadow = seat.receiveShadow = true; chair.add(seat);
    // stripes of yarn over one arm
    const yarn = ['#F2B134', '#5FAFA3', '#FFF6E3', '#D9624F', '#5FAFA3', '#FFF6E3', '#F2B134'], path = [[.10, .36], [.07, .52], [.055, .675], [.0, .700], [-.055, .675], [-.07, .50], [-.085, .32]], b = new Kit();
    yarn.forEach((c, i) => b.add(SHAPE.pipe(path.map(([x, y]) => [W + .035 + x, y + .012, .15 - i * .046]), .026, 26, 7), (x, y, z, n) => c, 'matte', 0, 0, 0)); yarn.forEach((c, i) => { for (const e of [path[0], path[6]]) b.add(SHAPE.pill(.008, .040, 6), c, 'matte', W + .035 + e[0], e[1] - .025, .15 - i * .046); }); chair.add(b.build());
    chair.position.y = 0; g.add(chair);
    let push = 0;
    g.userData.move = (dt, t, w) => { push = Math.max(w, push - dt * .35); const a = Math.sin(t * 1.9) * (calm ? 0 : .055) + Math.sin(t * 3.4) * push * .20; chair.rotation.x = a; chair.position.z = a * R * .5; };
    return g;
  }

  /* ---- The toy train, on a track along the high shelf -------------------------------------- */

  function train(half, start) {
    const g = new THREE.Group(), track = new Kit(), z = WALL + .345, y = SHELF + .004, cars = new THREE.Group(), r = seeded(6), RED = PAL.red, wheels = [];
    if (half) { for (const s of [-1, 1]) track.add(SHAPE.box(half * 2 + 6, .010, .008, .003), PAL.steel, 'chrome', 0, y + .014, z + s * .045); for (let i = 0; i <= (half * 2 + 6) / .16; i++) track.add(SHAPE.box(.040, .008, .135, .003), DARK, 'matte', -half - 3 + i * .16, y + .004, z); g.add(track.build({ cast: false })); }
    const wheel = (x, q, side) => { const w = part(p => { p.add(SHAPE.cyl(q, q, .016, 20), '#3A3234', 'gloss', 0, 0, 0, { rx: Math.PI / 2 }); p.add(SHAPE.cyl(q * .62, q * .62, .019, 16), RED, 'gloss', 0, 0, 0, { rx: Math.PI / 2 }); p.add(SHAPE.box(q * 1.5, .010, .022, .003), PAL.brass, 'chrome'); }); w.position.set(x, q + .018, side * .052); w.userData.q = q; cars.add(w); wheels.push(w); };
    const k = new Kit(), car = (x, l) => { for (const s of [-1, 1]) for (const e of [-1, 1]) wheel(x + e * l * .30, .027, s); k.add(SHAPE.box(l, .026, .110, .008), DARK, 'gloss', x, .062, 0); k.add(SHAPE.cyl(.006, .006, .06, 8), PAL.steel, 'chrome', x + l / 2 + .02, .060, 0, { rz: Math.PI / 2 }); };
    // the engine
    k.add(SHAPE.box(.36, .030, .115, .010), DARK, 'gloss', 0, .064, 0); k.add(SHAPE.cyl(.058, .058, .20, 28), '#2F6F68', 'gloss', .055, .140, 0, { rz: Math.PI / 2 }); for (const x of [-.02, .06, .13]) k.add(SHAPE.ring(.059, .005, 28, 6), PAL.brass, 'chrome', x, .140, 0, { rz: Math.PI / 2 }); k.add(SHAPE.cyl(.048, .048, .012, 26), IRON, 'gloss', .160, .140, 0, { rz: Math.PI / 2 }); k.add(SHAPE.ball(.013, 12, 10), '#FFE9A8', 'glow', .172, .165, 0);
    k.add(SHAPE.spin([[0, 0], [.020, 0], [.022, .055], [.036, .085], [.036, .098], [0, .098]].reverse(), 20), IRON, 'gloss', .115, .190, 0); k.add(SHAPE.ball(1, 16, 12), PAL.brass, 'chrome', .035, .197, 0, { sx: .024, sy: .028, sz: .024 }); k.add(SHAPE.box(.125, .150, .118, .012), RED, 'gloss', -.110, .150, 0); k.add(SHAPE.box(.160, .018, .140, .008), '#F2C14E', 'gloss', -.110, .234, 0); for (const s of [-1, 1]) k.add(SHAPE.box(.060, .055, .006, .003), '#FFF1CC', 'gloss', -.110, .180, s * .059);
    k.add(SHAPE.slab(c => { c.moveTo(0, 0); c.lineTo(.060, 0); c.lineTo(0, .050); c.closePath(); }, .100, .004), RED, 'gloss', .180, .030, 0); for (const s of [-1, 1]) { wheel(.105, .036, s); wheel(.020, .036, s); wheel(-.105, .046, s); }
    // two cars full of donuts, and the caboose
    const load = (x, colors) => { car(x, .27); k.add(SHAPE.box(.26, .055, .112, .010), '#5FAFA3', 'gloss', x, .098, 0); k.add(SHAPE.box(.27, .012, .120, .005), '#FFF1CC', 'gloss', x, .127, 0); colors.forEach((c, i) => { const D = k.at(x - .080 + i * .080, .158 + (i % 2) * .008, 0, { rx: 1.25 + r() * .3, ry: r() }); D.add(new THREE.TorusGeometry(.030, .019, 9, 20), '#E3A85C', 'matte'); D.add(new THREE.TorusGeometry(.030, .0185, 9, 20), c, 'gloss', 0, 0, -.004); }); };
    load(-.39, ['#F78FA7', '#FFF6E3', '#6B351D']); load(-.74, ['#F6C65A', '#8E86EA', '#F78FA7']);
    car(-1.07, .25); k.add(SHAPE.box(.20, .105, .108, .012), RED, 'gloss', -1.07, .125, 0); k.add(SHAPE.box(.25, .014, .135, .006), '#F2C14E', 'gloss', -1.07, .184, 0); k.add(SHAPE.box(.080, .045, .085, .008), RED, 'gloss', -1.07, .210, 0); k.add(SHAPE.box(.105, .012, .105, .005), '#F2C14E', 'gloss', -1.07, .237, 0); for (const s of [-1, 1]) for (const e of [-1, 1]) k.add(SHAPE.box(.040, .040, .006, .003), '#FFF1CC', 'gloss', -1.07 + e * .048, .135, s * .054);
    cars.add(k.build()); const puffs = [0, 1, 2, 3].map(() => { const p = part(q => { q.add(SHAPE.ball(.040, 14, 10), '#FFFFFF', 'matte'); q.add(SHAPE.ball(.030, 12, 9), '#FFFFFF', 'matte', .030, .008, .008); q.add(SHAPE.ball(.027, 12, 9), '#FFFFFF', 'matte', -.028, .004, 0); }, { cast: false }); cars.add(p); return p; });
    cars.position.set(half ? start : 0, half ? y : 0, half ? z : 0); g.add(cars); let boost = 0;
    g.userData.at = cars.position;
    g.userData.move = (dt, t, w) => {
      boost = Math.max(w, boost - dt * .30); const v = half ? (calm ? 0 : .42) + boost * 1.5 : 0; cars.position.x += v * dt; if (half && cars.position.x > half + 1.6) cars.position.x = -half - .6; wheels.forEach(o => { o.rotation.z -= v * dt / o.userData.q; }); cars.position.y = (half ? y : 0) + (v ? Math.abs(Math.sin(t * 22)) * .003 : 0);
      puffs.forEach((p, i) => { const q = (t * (.5 + boost * .4) + i / 4) % 1; p.visible = !calm || boost > 0; p.position.set(.115 - q * (.10 + v * .25), .305 + q * .22, 0); p.scale.setScalar(.35 + Math.sin(q * Math.PI) * .75); });
    };
    return g;
  }

  /* ---- The shop cat ------------------------------------------------------------------------- */

  function cat() {
    const g = new THREE.Group(), k = new Kit(), FUR = '#F0A04B', STRIPE = '#D27A2B', WHITE = '#FFF8EC', PINK = '#F2938F';
    const tabby = (x, y, z) => { const q = Math.abs(Math.sin(y * 7.5 + Math.abs(x) * 2.4)); return z > .52 && Math.abs(x) < .56 ? WHITE : q > .86 ? STRIPE : FUR; };
    k.add(SHAPE.box(.56, .10, .46, .05, 3), '#2F8F83', 'matte', 0, .050, .01); k.add(SHAPE.ring(1, .016, 60, 6), '#FFF1CC', 'matte', 0, .052, .01, { sx: .285, sz: .235 }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.add(SHAPE.ball(.030, 10, 8), '#FFF1CC', 'matte', s * .262, .052, .01 + e * .212);
    // sitting up, with her tail around her feet
    k.add(SHAPE.loft([[.150, .150, .10, .02], [.185, .180, .16, .01], [.172, .168, .26, 0], [.135, .135, .38, -.005], [.105, .108, .47, .005], [.085, .088, .52, .01]].map(([a, b, y, oz]) => SHAPE.oval(a, b, y, 48, 0, oz))), (x, y, z) => z > .085 && Math.abs(x) < .085 ? WHITE : Math.sin(y * 62 + Math.abs(x) * 14) > .72 ? STRIPE : FUR, 'matte');
    for (const s of [-1, 1]) { k.add(SHAPE.ball(1, 22, 16), (x, y, z) => Math.sin(y * 7 + z * 3) > .80 ? STRIPE : FUR, 'matte', s * .130, .185, -.005, { sx: .082, sy: .096, sz: .130 }); k.add(SHAPE.pill(.036, .20, 14), (x, y) => y < -.08 ? WHITE : FUR, 'matte', s * .058, .225, .150, { rx: -.10 }); k.add(SHAPE.ball(1, 16, 12), WHITE, 'matte', s * .060, .122, .182, { sx: .044, sy: .030, sz: .056 }); k.add(SHAPE.ball(1, 14, 10), WHITE, 'matte', s * .145, .115, .118, { sx: .042, sy: .026, sz: .060 }); }
    k.add(SHAPE.ring(.092, .016, 34, 8), PAL.red, 'gloss', 0, .508, .012, { rx: .20 }); k.add(SHAPE.ball(.024, 14, 10), PAL.brass, 'chrome', 0, .478, .108); g.add(k.build());
    const head = new THREE.Group(); head.position.set(0, .535, .015); head.add(part(h => {
      h.add(SHAPE.ball(1, 36, 26), (x, y, z) => { if (z > .60 && y < .10 && Math.abs(x) < .50) return WHITE; const top = y > .30 && Math.abs(x) < .60 && Math.sin(x * 15) > .55, side = Math.abs(x) > .66 && Math.sin(y * 16) > .55; return top || side ? STRIPE : FUR; }, 'matte', 0, .095, 0, { sx: .162, sy: .136, sz: .138 });
      for (const s of [-1, 1]) {
        const ear = SHAPE.loft([SHAPE.oval(.052, .026, 0, 20), SHAPE.oval(.036, .020, .048, 20), SHAPE.oval(.010, .008, .098, 20)]); h.add(ear, FUR, 'matte', s * .098, .185, -.005, { rz: -.34 * s, ry: -.25 * s }); h.add(ear, PINK, 'matte', s * .0965, .190, .010, { rz: -.34 * s, ry: -.25 * s, s: .70 });
        h.add(SHAPE.ball(1, 18, 14), WHITE, 'matte', s * .027, .062, .122, { sx: .036, sy: .028, sz: .028 }); h.add(SHAPE.ball(1, 12, 8), '#F7A9A0', 'matte', s * .100, .070, .098, { sx: .022, sy: .013, sz: .008, ry: s * .8 });
        for (const q of [-1, 0, 1]) h.add(SHAPE.pipe([[s * .050, .062 + q * .006, .135], [s * .110, .064 + q * .016, .138], [s * .175, .058 + q * .032, .118]], .0022, 8, 4), '#FFFFFF', 'matte');
      }
      h.add(SHAPE.ball(1, 12, 9), PINK, 'gloss', 0, .084, .148, { sx: .014, sy: .010, sz: .009 }); h.add(SHAPE.pipe([[0, .076, .150], [0, .066, .151]], .0022, 3, 4), '#8A4A3A', 'matte'); for (const s of [-1, 1]) h.add(SHAPE.pipe([[0, .066, .151], [s * .014, .056, .149], [s * .030, .060, .144]], .0024, 10, 4), '#8A4A3A', 'matte');
    }));
    // eyes that blink, and squeeze shut when she's petted
    const eyes = part(e => { for (const s of [-1, 1]) { e.add(SHAPE.ball(1, 18, 14), '#5FA052', 'gloss', s * .062, 0, 0, { sx: .025, sy: .028, sz: .014 }); e.add(SHAPE.ball(1, 14, 10), '#241C1A', 'gloss', s * .061, 0, .007, { sx: .014, sy: .023, sz: .010 }); e.add(SHAPE.ball(.0065, 8, 6), '#FFFFFF', 'glow', s * .061 - .007, .011, .016); } }, { cast: false }), smile = part(e => { for (const s of [-1, 1]) e.add(SHAPE.pipe([[s * .040, -.004, .004], [s * .062, .012, .008], [s * .084, -.004, 0]], .0042, 12, 6), '#4A2A1B', 'matte'); }, { cast: false });
    eyes.position.set(0, .118, .122); smile.position.set(0, .116, .130); head.add(eyes, smile); g.add(head);
    const tail = new THREE.Group(); tail.position.set(.155, .135, -.085); tail.add(part(q => { q.add(SHAPE.pipe([[0, 0, 0], [.10, -.012, .03], [.145, -.012, .13], [.115, -.010, .235], [.030, -.006, .285]], .030, 40, 10), (x, y, z, i) => { const n = Math.floor(i / 11); return n > 33 ? WHITE : n % 7 < 2 ? STRIPE : FUR; }, 'matte'); q.add(SHAPE.ball(.031, 14, 10), WHITE, 'matte', .026, -.006, .286); })); g.add(tail);
    let purr = 0, blink = 2;
    g.userData.move = (dt, t, w) => {
      purr = Math.max(w > .9 ? 1.9 : 0, purr - dt); blink -= dt; if (blink < -.12) blink = 1.8 + (Math.sin(t * 77) + 1) * 1.6; const shut = purr > 0 || blink < 0; smile.visible = shut; eyes.visible = !shut;
      head.rotation.x = -.20 - (purr > 0 ? .10 : 0); head.rotation.y = calm ? 0 : Math.sin(t * .43) * .36 * (purr > 0 ? .2 : 1); head.rotation.z = (calm ? 0 : Math.sin(t * .7) * .06) + (purr > 0 ? Math.sin(t * 5) * .10 : 0); tail.rotation.y = calm ? 0 : Math.max(0, Math.sin(t * 1.6)) * .24; g.scale.y = (g.userData.size || 1) * (1 + (calm ? 0 : Math.sin(t * (purr > 0 ? 26 : 2.2)) * (purr > 0 ? .006 : .008)));
    };
    return g;
  }

  /* ---- Putting them in the shop --------------------------------------------------------- */

  // Each entry gives back its pieces, already standing where they belong, plus where to tap it and where the hearts float up.
  const turned = (o, ry) => { o.rotation.y = ry; return o; };
  const PUT = {
    sunflowers: P => P.sunflowers.map(([x, y, z, s], i) => at(sunflowers(s < 1 ? 5 : 7), x, y, z, s)),
    lights: (P, set) => {          // (where the sign isn't hanging under the shelf, there's one more string)
      const all = [at(lights(...P.lights), 0, 0, 0)]; if (set.name === 'wide') return all;
      const mid = strings([onWall(P.lights.slice(2))]), move = mid.userData.move; mid.userData.move = (...a) => { mid.visible = set.framed; move(...a); }; return [...all, at(mid, 0, 0, 0)];
    },
    rug: P => [at(rug(), P.rug[0], .004, P.rug[1], P.rug[2])],
    stools: (P, set) => set.seats.map((x, i) => at(donutTop(i), x, .925, -1.02)),
    clock: P => { const c = at(clock(), ...P.clock); c.rotation.x = -.16; return [c]; },
    gumballs: P => [at(gumballs(), P.gumballs[0], 0, P.gumballs[1], P.gumballs[2])],
    record: P => [at(recordPlayer(), P.record[0], 0, P.record[1], P.record[2])],
    rocker: P => [turned(at(rocker(), P.rocker[0], 0, P.rocker[1]), P.rocker[2])],
    train: P => [at(train(...P.train), 0, 0, 0)],
    cat: P => [at(cat(), ...P.cat)],
  };
  const TOUCH = { sunflowers: [.34, .42], rug: [0, .8], stools: [0, .34], clock: [0, .48], gumballs: [.85, .42], record: [1.05, .48], rocker: [.72, .55], train: [.12, .55], cat: [.38, .42] };

  function put(id, set) {
    const pieces = PUT[id](SPOTS[set.name], set), group = new THREE.Group(), [up, r] = TOUCH[id] || [0, 0];
    pieces.forEach(p => { group.add(p); p.userData.foot = p.position.y; });
    const spots = TOUCH[id] ? pieces.map(p => { const o = p.userData.at || p.position; return [o.x, o.y + up, o.z, r]; }) : [[0, 2.3, WALL + .3, 0]];
    let grown = 1, wild = 0;
    const d = {
      id, group, spots,
      grow() { grown = 0; },
      tickle() { wild = 1; }, get wild() { return wild; },
      move(dt, t) {
        if (grown < 1) { grown = Math.min(1, grown + dt / .55); const e = grown - 1, big = calm || id === 'train' ? 1 : 1 + 2.7 * e * e * e + 1.7 * e * e; for (const p of pieces) p.scale.setScalar(Math.max(.001, big * p.userData.size)); }
        for (const p of pieces) if (p.userData.move) p.userData.move(dt, t, wild); else p.position.y = p.userData.foot + Math.abs(Math.sin(wild * Math.PI * 2)) * .10 * wild;
        wild = Math.max(0, wild - dt / .9); if (pieces[0].userData.at) spots[0][0] = clamp(pieces[0].userData.at.x - .45, -SPOTS[set.name].train[0], SPOTS[set.name].train[0]);
      },
    };
    d.move(0, 0);
    return d;
  }

  // what each one wears for its picture: [the thing, how far down we look on it]
  const posed = o => { if (o.userData.move) o.userData.move(0, 0, 0); return o; };
  const POSE = {
    sunflowers: () => [sunflowers(), .16], rug: () => [rug(), 1.0], stools: () => [donutTop(0), .82], clock: () => [posed(clock()), .0], gumballs: () => [posed(gumballs()), .10], record: () => [posed(recordPlayer(false)), .22],
    lights: () => [strings([{ x0: -.62, x1: .62, wide: 1.24, y: .3, z: 0, sag: .20, bits: 6, size: .30, lean: 0 }]), .0],
    rocker: () => { const g = new THREE.Group(); g.add(turned(posed(rocker()), -.55)); return [g, .16]; }, train: () => { const g = new THREE.Group(), t = posed(train(0)); g.add(turned(t, -.42)); return [g, .22]; }, cat: () => [posed(cat()), .12],
  };
  const picture = (id, w, h) => Donuts.portrait(...POSE[id](), w, h);

  return { put, picture, known: id => !!PUT[id] };
})();
