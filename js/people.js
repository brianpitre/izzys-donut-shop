/* =====================================================================
   PEOPLE: Izzy and her customers.

   Everyone shares one body plan (big head, small body) and differs by a
   "look": skin, hair, hat, clothes. Add a line to CAST and that person
   starts coming into the shop.
   ===================================================================== */

const People = (() => {
  const HEAD = .43;       // head size
  const NECK = 1.08;      // where the head joins
  const BOW = '#D2382A';   // Izzy's hair bows
  const LOOK_UP = .46;    // everyone tips their face up a little so the overhead camera can see it

  const tint = (hex, amount) => {
    const c = new THREE.Color(hex), to = new THREE.Color(amount < 0 ? '#3A1C10' : '#FFFFFF');
    return '#' + c.lerp(to, Math.abs(amount)).getHexString();
  };

  /* ---- Faces: drawn flat, then wrapped around the front of the head ------ */

  const FACE = { wide: 132, tall: 100, up: 54 };   // degrees of the head the drawing covers
  const facePatch = (r => {
    const rad = d => d * Math.PI / 180;
    return new THREE.SphereGeometry(r, 30, 22, Math.PI / 2 - rad(FACE.wide / 2), rad(FACE.wide), rad(90 - FACE.up), rad(FACE.tall)).scale(1, .97, 1);
  })(HEAD * 1.012);

  // Izzy's face is a slim oval that narrows toward the chin
  const SLIM = .87;
  function oval(g, size = 1, wide = 1) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = clamp(-y / size, 0, 1), jaw = 1 - .20 * t ** 1.5;
      p.setXYZ(i, p.getX(i) * wide * jaw, y * (y < 0 ? 1.06 : 1), p.getZ(i) * (1 - .07 * t * t));
    }
    g.computeVertexNormals();
    return g;
  }

  function drawFace(c, look, mood) {
    const eye = look.eyes || '#3B2430', brow = look.brow || tint(look.hairColor || '#6B4A3A', -.35), lip = look.lips || '#8E3148';
    const stroke = (w, color) => { c.lineWidth = w; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; };
    const both = fn => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); fn(s); c.restore(); } };
    const EX = 19, EY = -8;

    both(() => {
      const x = look.izzy ? 30 : 32, y = look.izzy ? 9 : 5, r = look.izzy ? 9 : 10, g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,84,124,${look.blush ?? .42})`); g.addColorStop(1, 'rgba(255,84,124,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    });
    if (look.freckles) both(() => { c.fillStyle = 'rgba(196,112,72,.62)'; for (const [x, y] of [[25, 1], [29.5, 3], [33, .5]]) { c.beginPath(); c.arc(x, y, .85, 0, TAU); c.fill(); } });

    const open = (rx = 5.6, ry = 8, dy = 0) => both(s => {
      c.fillStyle = eye; c.beginPath(); c.ellipse(EX, EY, rx, ry, 0, 0, TAU); c.fill();
      if (look.iris) {
        const g = c.createLinearGradient(0, EY - ry, 0, EY + ry);
        g.addColorStop(.25, eye); g.addColorStop(1, look.iris);
        c.fillStyle = g; c.beginPath(); c.ellipse(EX, EY + dy + .8, rx * .84, ry * .84, 0, 0, TAU); c.fill();
        c.fillStyle = eye; c.beginPath(); c.ellipse(EX, EY + dy + .4, rx * .45, ry * .45, 0, 0, TAU); c.fill();
      }
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(EX - s * 1.9, EY - 3 + dy, 2.1, 0, TAU); c.fill();
      c.beginPath(); c.arc(EX + s * 1.9, EY + 3.2 + dy, 1.05, 0, TAU); c.fill();
      if (look.lashes) { stroke(1.5, eye); for (const [a, b, x, y] of [[4, -6, 8.4, -9.6], [5.4, -3.6, 9.8, -5.6]]) { c.beginPath(); c.moveTo(EX + a, EY + b); c.lineTo(EX + x, EY + y); c.stroke(); } }
    });
    // Izzy's eyes: big, blue-gray and smiling, so the cheeks push up the lower edge
    const smiling = (dy = 0, big = 1, lift = 1) => both(s => {
      const W = 6.9 * big, T = 10.4 * big, B = (7.8 - 2.4 * lift) * big;
      const top = () => c.bezierCurveTo(EX - W * .98, EY - T, EX + W * .98, EY - T, EX + W, EY + 1.0);
      c.save();
      c.beginPath(); c.moveTo(EX - W, EY + 1.2); top(); c.bezierCurveTo(EX + W * .72, EY + B * 1.12, EX - W * .72, EY + B * 1.24, EX - W, EY + 1.2); c.closePath();
      c.fillStyle = '#33424F'; c.fill(); c.clip();
      const g = c.createLinearGradient(0, EY - 6, 0, EY + 5.5); g.addColorStop(.22, '#33424F'); g.addColorStop(.62, look.iris); g.addColorStop(1, '#C4DCE8');
      c.fillStyle = g; c.beginPath(); c.ellipse(EX, EY - .2 + dy, 5.9 * big, 7.0 * big, 0, 0, TAU); c.fill();
      c.fillStyle = '#222934'; c.beginPath(); c.ellipse(EX, EY - .8 + dy, 2.9 * big, 3.5 * big, 0, 0, TAU); c.fill();
      c.restore();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(EX - s * 1.9, EY - 3.0 + dy, 2.1, 0, TAU); c.fill(); c.beginPath(); c.arc(EX + s * 2.2, EY + 1.7 + dy, 1.0, 0, TAU); c.fill();
      stroke(2.0, '#6A4636'); c.beginPath(); c.moveTo(EX - W, EY + 1.2); top(); c.lineTo(EX + W + 2.0, EY - .8); c.stroke();
      stroke(1.4, '#6A4636'); c.beginPath(); c.moveTo(EX + W * .84, EY - 3.4 * big); c.lineTo(EX + W + 1.8, EY - 5.4 * big); c.stroke();
    });
    const curve = (up) => both(() => {
      stroke(2.5, eye); c.beginPath();
      up ? c.arc(EX, EY + 3, 6, Math.PI * 1.12, Math.PI * 1.88) : c.arc(EX, EY - 3, 6, Math.PI * .14, Math.PI * .86);
      c.stroke();
    });
    const brows = (inner, outer) => both(() => { stroke(2.3, brow); c.beginPath(); c.moveTo(12, inner); c.quadraticCurveTo(18, Math.min(inner, outer) - 2.4, 26, outer); c.stroke(); });
    const mouth = {
      smile: () => { stroke(2.2, lip); c.beginPath(); c.moveTo(-7.5, 8.5); c.quadraticCurveTo(0, 16.5, 7.5, 8.5); c.stroke(); },
      grin: () => {
        c.fillStyle = '#8E2A40'; c.beginPath(); c.moveTo(-9.5, 7); c.quadraticCurveTo(0, 9.5, 9.5, 7); c.quadraticCurveTo(8, 19.5, 0, 19.5); c.quadraticCurveTo(-8, 19.5, -9.5, 7); c.fill();
        c.save(); c.clip(); c.fillStyle = '#FF8FA3'; c.beginPath(); c.ellipse(0, 19.5, 6.4, 4.6, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(-7, 5, 14, 4.6); c.restore();
      },
      flat: () => { stroke(2.2, lip); c.beginPath(); c.moveTo(-5, 11.5); c.lineTo(5, 11.5); c.stroke(); },
      pout: () => { stroke(2.2, lip); c.beginPath(); c.moveTo(-6, 13.5); c.quadraticCurveTo(0, 8, 6, 13.5); c.stroke(); },
      frown: () => { stroke(2.4, lip); c.beginPath(); c.moveTo(-8, 16); c.quadraticCurveTo(0, 5.5, 8, 16); c.stroke(); },
      oh: () => { c.fillStyle = '#8E2A40'; c.beginPath(); c.ellipse(0, 12.5, 3.8, 4.8, 0, 0, TAU); c.fill(); },
      // Izzy's grin: wide open, with little teeth peeking up at the bottom
      bigSmile: () => {
        const shape = () => { c.beginPath(); c.moveTo(-13.6, 8.6); c.bezierCurveTo(-7, 11.8, 7, 11.8, 13.6, 8.6); c.bezierCurveTo(12.4, 18.4, 7, 23.4, 0, 23.4); c.bezierCurveTo(-7, 23.4, -12.4, 18.4, -13.6, 8.6); c.closePath(); };
        shape(); c.fillStyle = '#7A2438'; c.fill();
        c.save(); shape(); c.clip();
        c.fillStyle = '#F2879A'; c.beginPath(); c.ellipse(0, 22.6, 8.2, 6.6, 0, 0, TAU); c.fill();
        c.fillStyle = '#FFFBF4'; for (const [x, y, w] of [[-6.5, 18.9, 2.9], [-3.2, 19.5, 3.0], [.2, 19.5, 3.0], [3.6, 18.9, 2.9]]) { c.beginPath(); c.roundRect(x, y, w, 6, 1.1); c.fill(); }
        c.restore();
        stroke(2.7, '#EE7D93'); c.beginPath(); c.moveTo(-12.2, 14.4); c.bezierCurveTo(-9.8, 21, -5.6, 24, 0, 24); c.bezierCurveTo(5.6, 24, 9.8, 21, 12.2, 14.4); c.stroke();
        stroke(1.8, '#DE6B83'); c.beginPath(); c.moveTo(-13.9, 8.2); c.bezierCurveTo(-7, 11.6, 7, 11.6, 13.9, 8.2); c.stroke();
      },
      tongue: () => { mouth.smile(); c.fillStyle = '#FF7E98'; c.beginPath(); c.ellipse(4.6, 12.6, 3, 3.6, -.5, 0, TAU); c.fill(); stroke(.8, '#D9506F'); c.stroke(); },
    };

    const blinking = mood.endsWith('~'), base = mood.replace('~', '');
    const moods = {
      happy:  ['open', 'smile', [-20, -20]],
      joy:    ['joy', 'grin', [-23, -22]],
      yum:    ['joy', 'tongue', [-22, -21]],
      wait:   ['open', 'flat', [-20, -20]],
      huff:   ['open', 'pout', [-16.5, -21]],
      worry:  ['wide', 'pout', [-24, -19]],
      sad:    ['sad', 'frown', [-24.5, -17.5]],
      focus:  ['down', 'tongue', [-19, -20]],
      oops:   ['wide', 'oh', [-25, -21]],
      ...look.moods,
    };
    let [eyes, lips, b] = moods[base];
    if (blinking) eyes = 'shut';
    if (eyes === 'smiling') smiling(); if (eyes === 'smilingDown') smiling(1.4, 1, .6); if (eyes === 'smilingWide') smiling(0, 1.14, 0);
    if (eyes === 'open') open(); if (eyes === 'down') open(5.6, 7.6, 1.6); if (eyes === 'wide') open(6.2, 9);
    if (eyes === 'joy') curve(true); if (eyes === 'shut') curve(false);
    if (eyes === 'sad') {
      open(5.6, 7.2, 1);
      both(() => { c.fillStyle = look.skin; c.beginPath(); c.moveTo(11, -20); c.lineTo(28, -20); c.lineTo(28, -7.5); c.lineTo(11, -14.5); c.fill(); stroke(1.8, eye); c.beginPath(); c.moveTo(12.6, -14); c.lineTo(26, -8.4); c.stroke(); });
      c.fillStyle = '#7FCBF5'; c.beginPath(); c.moveTo(22, 1); c.quadraticCurveTo(27.5, 9, 22, 11.5); c.quadraticCurveTo(16.5, 9, 22, 1); c.fill();
    }
    brows(b[0], b[1]);
    if (look.moustache) both(() => { c.fillStyle = look.moustache; c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(9, 1, 16, 8.5); c.quadraticCurveTo(8, 10.5, 0, 7.5); c.fill(); });
    mouth[lips]();
    if (look.glasses) {
      stroke(1.9, look.glasses);
      if (look.shades) both(() => { c.fillStyle = look.glasses; c.beginPath(); c.moveTo(7, -13); c.lineTo(31, -19); c.quadraticCurveTo(30, -1, 18, 0); c.quadraticCurveTo(8, 0, 7, -13); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(16, -9, 4, 1.8, -.4, 0, TAU); c.fill(); });
      else both(() => { c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(EX, EY, 11, 0, TAU); c.fill(); c.stroke(); });
      c.beginPath(); c.moveTo(-8, EY - 2); c.quadraticCurveTo(0, EY - 5, 8, EY - 2); c.stroke();
      both(() => { c.beginPath(); c.moveTo(EX + 11, EY - 1); c.lineTo(62, EY - 4); c.stroke(); });
    }
  }

  function faceFinish(look, mood, res) {
    look.faces = look.faces || {};
    return look.faces[mood] ||= std({
      map: canvasTex(FACE.wide * res, FACE.tall * res, c => { c.scale(res, res); c.translate(FACE.wide / 2, FACE.up); drawFace(c, look, mood); }),
      transparent: true, depthWrite: false, roughness: .7,
    });
  }

  /* ---- Hair and hats. Sizes are in "heads": 1 is the head's own radius --- */

  // hair fitted to the skull: "cover" is how far down it comes, "back" how far it leans to the back
  function skullcap(H, color, cover = 98, back = 40, r = 1.07, edge = .06, fine = 1) {
    const a = cover * Math.PI / 180, K = H.at(0, 0, 0, { rx: -back * Math.PI / 180 });
    K.add(new THREE.SphereGeometry(r, 30 * fine, 18 * fine, 0, TAU, 0, a), color);
    K.add(SHAPE.ring(r * Math.sin(a) - .02, edge, 44, 8), typeof color === 'function' ? color(0, 1, 0) : color, 'matte', 0, r * Math.cos(a), 0);
  }
  const lock = (H, c, x, y, z, w, h, d, o) => H.add(SHAPE.ball(1, 16, 12), c, 'matte', x, y, z, { sx: w, sy: h, sz: d, ...o });
  // put a shape on the head's surface at so many degrees round and up
  const onHead = (az, el, r = 1) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r]; };

  /* Combed hair: every strand starts at the center part and is drawn down to the pigtail.
     a = how far back along the part (0 at the forehead, 1 at the nape), b = how far along the strand. */
  const byPoint = null;   // "use the colors this shape already carries"
  const TIE = [.875, .45, -.09];
  const unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
  function combPath(a, b, s) {
    const at = lerp(42, 214, a) * Math.PI / 180, P = [0, Math.sin(at), Math.cos(at)], mid = unit([P[0] + TIE[0], P[1] + TIE[1], P[2] + TIE[2]]);
    const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    const f = soft(1 - a / .34), n = soft((a - .66) / .34), low = onHead(50, 3), nape = onHead(132, -30);
    const C = mid.map((v, i) => v * (1 - f - n) + low[i] * f + nape[i] * n);
    const v = unit(P.map((p, i) => (1 - b) ** 2 * p + 2 * b * (1 - b) * C[i] + b * b * TIE[i]));
    return [v[0] * s, v[1], v[2]];
  }
  function combed(H, look, tones, s) {
    const ALONG = [0, .009, .017, .045, .09, .15, .22, .31, .41, .51, .61, .71, .80, .88, .95, 1], STRANDS = 15, FINE = 6, A = STRANDS * FINE;
    const P = [], I = [], C = [], w = ALONG.length;
    for (let i = 0; i <= A; i++) {
      const a = i / A, wave = a * STRANDS + .22 * Math.sin(a * 31), lobe = Math.abs(Math.sin(wave * Math.PI)), tone = tones[(Math.floor(wave) + 40) % tones.length];
      ALONG.forEach((b, j) => {
        const v = combPath(a, b, s), puff = 1 - Math.exp(-b / .035);
        const r = 1.004 + .100 * puff - .035 * b * b - .026 * (1 - Math.sqrt(lobe)) * puff;
        P.push(v[0] * r, v[1] * r, v[2] * r);
        C.push(j < 3 ? look.scalp : j === 3 || lobe < .3 ? look.hairDark : tone);
        if (i < A && j < w - 1) { const k = i * w + j; s > 0 ? I.push(k, k + 1, k + w, k + 1, k + w + 1, k + w) : I.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.tones = C;
    H.add(g, byPoint);
  }
  // a thick lock of hair swept along a path; "lobes" are the strands you can see in it
  function tress(points, radius, { lobes = 6, depth = .20, twist = 0, sides = lobes * 6, rings = 22, tones, flat = 1 } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), F = curve.computeFrenetFrames(rings, false), P = [], I = [], C = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, o = curve.getPointAt(t), R = radius(t);
      for (let j = 0; j < sides; j++) {
        const q = j / sides * lobes, a = j / sides * TAU + twist * t * TAU, r = R * (1 - depth * (1 - Math.sqrt(Math.abs(Math.sin(q * Math.PI)))));
        const n = Math.cos(a) * r, m = Math.sin(a) * r * flat;
        P.push(o.x + F.normals[i].x * n + F.binormals[i].x * m, o.y + F.normals[i].y * n + F.binormals[i].y * m, o.z + F.normals[i].z * n + F.binormals[i].z * m);
        C.push(tones[Math.floor(q) % tones.length]);
      }
      if (i < rings) for (let j = 0; j < sides; j++) { const k = i * sides + j, l = i * sides + (j + 1) % sides; I.push(k, l, k + sides, l, l + sides, k + sides); }
    }
    for (const [i, flip] of [[0, true], [rings, false]]) {   // close the ends
      const o = curve.getPointAt(i / rings), c = P.length / 3; P.push(o.x, o.y, o.z); C.push(tones[0]);
      for (let j = 0; j < sides; j++) { const k = i * sides + j, l = i * sides + (j + 1) % sides; flip ? I.push(c, l, k) : I.push(c, k, l); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.tones = C;
    return g;
  }

  const HAIR = {
    // Izzy: blonde, parted down the center, combed out to two pigtails
    izzy(H, look) {
      const tones = [look.hairColor, look.hairLight, look.hairColor, look.hairDark];
      for (const s of [-1, 1]) {
        combed(H, look, tones, s);
        // the front edge has some thickness, and a few loose wisps by the ears
        const edge = Array.from({ length: 9 }, (_, i) => combPath(0, i / 8 * .94 + .02, s).map((v, k) => v * (1.045 + (k === 2 ? .01 : 0))));
        H.add(tress(edge, t => .020 + .052 * Math.sin(Math.min(1, t * 1.25 + .12) * Math.PI * .62), { lobes: 3, twist: .5 * s, tones: [look.hairLight, look.hairColor, look.hairColor] }), byPoint);
        const nape = Array.from({ length: 7 }, (_, i) => combPath(1, i / 6 * .94 + .02, s).map(v => v * 1.03));
        H.add(tress(nape, () => .05, { lobes: 3, twist: .4, tones: [look.hairColor, look.hairDark, look.hairColor] }), byPoint);
        H.add(tress([[.90, .22, .34], [1.0, .06, .36], [1.02, -.14, .33], [.98, -.32, .33]].map(([x, y, z]) => [x * s, y, z]), t => .058 * (1 - t * .85), { lobes: 2, sides: 10, tones: [look.hairColor, look.hairLight] }), byPoint);
        // hair ties and bows
        H.at(1.02 * s, .52, -.10, { rz: -.85 * s }).add(SHAPE.ring(.17, .075, 24, 8), PAL.brick, 'gloss');
        const bow = H.at(1.02 * s, .74, .06, { rz: -.42 * s, rx: -.5 });
        for (const q of [-1, 1]) {
          bow.add(SHAPE.ball(1, 16, 12), BOW, 'gloss', .24 * q, .03, 0, { sx: .25, sy: .17, sz: .10, rz: .28 * q });
          bow.add(SHAPE.ball(1, 12, 10), PAL.brick, 'gloss', .20 * q, .02, .05, { sx: .11, sy: .06, sz: .07, rz: .28 * q });
          bow.add(SHAPE.box(.11, .30, .05, .02), BOW, 'gloss', .10 * q, -.19, .0, { rz: .38 * q });
        }
        bow.add(SHAPE.ball(.09), PAL.brick, 'gloss', 0, .02, .06);
      }
      // her red snap clip
      const p = onHead(-31, 45, 1.13), clip = H.at(p[0], p[1], p[2], { ry: -.56, rx: -.74, rz: .46 }), loop = [];
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, fat = .058 + .036 * Math.cos(a); loop.push([Math.cos(a) * .245, Math.sin(a) * fat * 1.35, 0]); }
      clip.add(SHAPE.pipe(loop, .026, 60, 8, true), '#E3262E', 'gloss');
      clip.add(SHAPE.pipe([[-.22, 0, .012], [0, .004, .03], [.18, 0, .02]], .017, 14, 7), '#C81C26', 'gloss');
      clip.add(SHAPE.ball(1, 14, 10), '#E3262E', 'gloss', .205, 0, 0, { sx: .080, sy: .078, sz: .03 });
    },
    short(H, { hairColor: c }) {
      skullcap(H, c, 90, 26);
      for (const [x, y, z, w, h, d, t] of [[-.50, .60, .70, .30, .20, .20, .55], [-.18, .68, .80, .34, .20, .20, .30], [.18, .68, .80, .34, .19, .20, .12], [.52, .58, .70, .30, .19, .20, -.30], [-.10, .95, .46, .50, .20, .34, .16], [.34, .90, .40, .36, .18, .30, -.2]]) lock(H, c, x, y, z, w, h, d, { rz: t, rx: -.45 });
      for (const s of [-1, 1]) lock(H, c, .95 * s, .02, .20, .10, .26, .15);
    },
    pompadour(H, { hairColor: c }) {
      skullcap(H, c, 92, 30);
      lock(H, c, 0, .92, .50, .64, .34, .42, { rx: -.35 }); lock(H, tint(c, .16), .08, 1.12, .52, .42, .14, .26, { rx: -.35 });
      for (const s of [-1, 1]) lock(H, c, .88 * s, .10, .28, .16, .48, .26);
      lock(H, c, 0, .30, -.95, .62, .55, .28);
    },
    bob(H, { hairColor: c, band }) {
      skullcap(H, c, 104, 40, 1.10);
      for (const s of [-1, 1]) { lock(H, c, .94 * s, -.22, .02, .25, .58, .50); lock(H, c, 1.10 * s, -.62, .10, .20, .17, .34, { rz: .5 * s }); lock(H, c, .42 * s, .72, .74, .44, .20, .22, { rz: -.5 * s, rx: -.5 }); }
      lock(H, c, 0, -.20, -.70, .88, .62, .46); lock(H, c, 0, -.66, -.80, .72, .20, .36);
      if (band) headband(H, band, 1.13);
    },
    beehive(H, { hairColor: c, band }) {
      skullcap(H, c, 100, 36, 1.09);
      const swirl = tint(c, -.18);
      lock(H, c, 0, .82, -.22, .84, .54, .80); H.add(SHAPE.ring(.76, .06, 36, 8), swirl, 'matte', 0, 1.06, -.24, { rz: .10 });
      lock(H, c, 0, 1.24, -.26, .66, .44, .62); H.add(SHAPE.ring(.55, .055, 32, 8), swirl, 'matte', 0, 1.42, -.27, { rz: -.10 });
      lock(H, c, 0, 1.58, -.28, .42, .30, .40);
      for (const s of [-1, 1]) { lock(H, c, .92 * s, -.02, .16, .17, .42, .28); lock(H, c, .40 * s, .74, .72, .46, .20, .22, { rz: -.45 * s, rx: -.5 }); }
      headband(H, band, 1.10);
    },
    ponytail(H, { hairColor: c, band }) {
      skullcap(H, c, 98, 38);
      for (const s of [-1, 1]) lock(H, c, .36 * s, .76, .70, .42, .16, .20, { rz: -.4 * s, rx: -.5 });
      H.add(SHAPE.ring(.17, .08, 22, 8), band, 'gloss', 0, .74, -.86, { rx: -.8 });
      for (const [y, z, w] of [[.86, -1.10, .28], [.62, -1.34, .33], [.24, -1.44, .32], [-.14, -1.40, .26], [-.42, -1.28, .15]]) lock(H, c, 0, y, z, w, w * 1.1, w);
      for (const s of [-1, 1]) H.add(SHAPE.ball(1, 14, 10), band, 'gloss', .24 * s, .88, -.92, { sx: .22, sy: .14, sz: .10, rz: .3 * s });
    },
    curly(H, { hairColor: c, band }) {
      skullcap(H, c, 96, 36, 1.06);
      const r = seeded(21);
      for (let i = 0; i < 74; i++) {
        const y = 1 - i / 74 * 1.46, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * q, z = Math.sin(a) * q;
        if (z > .34 && y < .62) continue;
        const s = .25 + r() * .09;
        H.add(SHAPE.ball(1, 9, 7), r() > .7 ? '#54332A' : c, 'matte', x * 1.16, y * 1.16, z * 1.14 - .03, { s });
      }
      if (band) headband(H, band, 1.27);
    },
    puffs(H, { hairColor: c, band }) {
      skullcap(H, c, 98, 38, 1.05);
      const r = seeded(9);
      for (const s of [-1, 1]) {
        H.add(SHAPE.ring(.18, .07, 22, 8), band, 'gloss', .70 * s, .84, -.08, { rz: -.7 * s });
        for (let i = 0; i < 30; i++) {
          const y = 1 - (i + .5) / 15, a = i * 2.39996, q = Math.sqrt(1 - y * y);
          H.add(SHAPE.ball(1, 9, 7), r() > .7 ? '#453028' : c, 'matte', .98 * s + Math.cos(a) * q * .30, 1.12 + y * .30, -.10 + Math.sin(a) * q * .30, { s: .17 });
        }
      }
    },
    bun(H, { hairColor: c }) {
      skullcap(H, c, 98, 38, 1.08);
      for (const s of [-1, 1]) { lock(H, c, .38 * s, .76, .70, .44, .19, .22, { rz: -.45 * s, rx: -.5 }); lock(H, c, .92 * s, .02, .20, .15, .32, .24); }
      lock(H, c, 0, .98, -.52, .44, .38, .44); H.add(SHAPE.ring(.36, .06, 28, 8), tint(c, -.14), 'matte', 0, 1.02, -.54, { rx: -.4 });
    },
    bald(H, { hairColor: c }) {
      for (const s of [-1, 1]) { lock(H, c, .92 * s, .04, -.14, .16, .28, .38); lock(H, c, .70 * s, -.02, -.66, .34, .28, .28); }
      lock(H, c, 0, -.06, -.92, .46, .26, .18);
    },
    long(H, look) {
      const c = look.hairColor;
      HAIR.bob(H, look);
      lock(H, c, 0, -.80, -.66, .82, .72, .36); for (const s of [-1, 1]) lock(H, c, .74 * s, -.84, -.30, .28, .62, .36);
    },
    ballcap(H, look) {
      const c = look.hatColor;
      lock(H, look.hairColor, 0, -.02, -.60, .96, .46, .56); for (const s of [-1, 1]) lock(H, look.hairColor, .92 * s, .02, .06, .14, .30, .34);
      skullcap(H, c, 86, 34, 1.13, .05);
      H.add(SHAPE.ball(1, 28, 12), tint(c, -.14), 'matte', 0, .74, 1.02, { sx: .70, sy: .08, sz: .54, rx: -.42 });
      lock(H, look.hairColor, .10, .56, .86, .46, .13, .16, { rx: -.5, rz: .12 });
      H.add(SHAPE.ball(.11), look.hatTrim || '#FFFFFF', 'matte', 0, .95, -.62, { sy: .6 });
      H.add(SHAPE.ball(1, 18, 10), look.hatTrim || '#FFFFFF', 'matte', 0, .99, .56, { sx: .25, sy: .08, sz: .23, rx: .52 });
    },
    sailor(H, look) {
      skullcap(H, look.hairColor, 92, 32);
      const S = H.at(.10, .76, -.10, { rx: -.22, rz: -.14 });
      S.add(SHAPE.spin([[0, .52], [.36, .50], [.66, .38], [.74, .16], [.76, .10], [.86, .08], [.98, .34], [1.03, .34], [1.04, .30], [.92, 0], [.80, -.06], [0, -.06]].reverse(), 40), '#FFFFFF');
      S.add(SHAPE.ring(.955, .018, 44, 6), '#2F5D9B', 'matte', 0, .16, 0);
    },
    fedora(H, look) {
      HAIR.short(H, look);
      const c = look.hatColor, S = H.at(0, .70, -.08, { rx: -.12 });
      S.add(SHAPE.spin([[0, -.03], [1.10, -.03], [1.46, .07], [1.50, .12], [1.46, .13], [1.08, .04], [0, .04]], 44), c, 'matte', 0, 0, 0, { sz: 1.06 });
      S.add(SHAPE.loft([SHAPE.oval(.92, 1.0, 0), SHAPE.oval(.90, .98, .24), SHAPE.oval(.82, .92, .56), SHAPE.oval(.70, .84, .68), SHAPE.oval(.34, .66, .70), SHAPE.oval(.08, .56, .54)], false), c);
      S.add(SHAPE.loft([SHAPE.oval(.94, 1.02, .03), SHAPE.oval(.93, 1.01, .22)], false, false), look.hatTrim);
    },
    straw(H, look) {
      HAIR.short(H, look);
      const S = H.at(0, .66, -.08, { rx: -.14 }), c = '#EBC777', weave = (x, y, z) => Math.sin(Math.hypot(x, z) * 42 + y * 30) > .1 ? c : '#DDB25C';
      S.add(SHAPE.spin([[0, -.03], [1.02, -.03], [1.30, .02], [1.52, .00], [1.72, .10], [1.74, .13], [1.50, .05], [1.28, .07], [1.0, .05], [0, .05]], 48), weave);
      S.add(SHAPE.spin([[.96, .02], [.93, .30], [.86, .52], [.60, .64], [0, .66]], 40), weave); S.add(SHAPE.loft([SHAPE.oval(.975, .975, .05), SHAPE.oval(.955, .955, .24)], false, false), look.hatTrim);
    },
    mail(H, look) {
      HAIR.short(H, look);
      const S = H.at(0, .70, -.06, { rx: -.16 }), c = look.hatColor;
      S.add(SHAPE.spin([[.96, 0], [.98, .22], [1.18, .42], [1.16, .52], [.70, .60], [0, .60]], 44), c); S.add(SHAPE.loft([SHAPE.oval(.99, .99, .02), SHAPE.oval(1.0, 1.0, .20)], false, false), tint(c, -.30), 'gloss');
      S.add(SHAPE.ball(1, 28, 12), '#26262E', 'gloss', 0, .02, .92, { sx: .66, sy: .07, sz: .42, rx: .10 }); S.add(SHAPE.ball(1, 16, 10), PAL.brass, 'chrome', 0, .33, 1.09, { sx: .13, sy: .14, sz: .05, rx: -.5 });
    },
    fire(H, look) {
      HAIR.short(H, look);
      const S = H.at(0, .60, -.10, { rx: -.10 }), c = '#D8331F';
      S.add(SHAPE.loft([SHAPE.oval(1.14, 1.14, 0), SHAPE.oval(1.50, 1.52, -.06, 28, 0, -.16), SHAPE.oval(1.50, 1.56, -.02, 28, 0, -.18), SHAPE.oval(1.12, 1.12, .08)], false, false), c, 'gloss'); S.add(SHAPE.spin([[1.10, .02], [1.08, .30], [.84, .62], [.42, .78], [0, .80]], 40), c, 'gloss');
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; S.add(new THREE.TorusGeometry(.94, .045, 8, 26, Math.PI), '#B32616', 'gloss', 0, .02, 0, { ry: a, sy: .85, sx: 1.08 }); }
      S.add(SHAPE.slab(c => { c.moveTo(-.24, -.10); c.lineTo(.24, -.10); c.lineTo(.30, .34); c.quadraticCurveTo(0, .58, -.30, .34); c.closePath(); }, .05, .02), '#F6C648', 'gloss', 0, .30, 1.06, { rx: -.32 }); S.add(SHAPE.ring(.11, .035, 20, 6), '#D8331F', 'gloss', 0, .40, 1.075, { rx: 1.25 });
    },
    scarf(H, look) {
      const dots = (x, y, z) => ((Math.sin(x * 11) * Math.sin(y * 11 + 1) * Math.sin(z * 11 + 2)) > .30 ? '#FFFFFF' : look.hatColor);
      for (const s of [-1, 1]) lock(H, look.hairColor, .34 * s, .72, .74, .42, .20, .22, { rz: -.45 * s, rx: -.5 });
      skullcap(H, dots, 116, 46, 1.12, .06, 2);
      for (const s of [-1, 1]) H.add(SHAPE.ball(1, 12, 10), look.hatColor, 'matte', .16 * s, -.98, .40, { sx: .20, sy: .10, sz: .10, rz: .5 * s });
    },
  };
  function headband(H, color, r) {
    H.add(new THREE.TorusGeometry(r, .075, 8, 40, Math.PI * .98), color, 'gloss', 0, 0, .05, { rx: -.22, rz: .03 });
  }

  /* ---- Bodies ------------------------------------------------------------- */

  // the body's outline: how wide it is at each height
  const TORSO = [[.44, .235, .195], [.56, .24, .20], [.74, .215, .175], [.90, .245, .185], [1.01, .215, .165], [1.09, .10, .09]];
  const SKIRT = [[.35, .46, .43], [.38, .465, .435], [.52, .37, .34], [.66, .27, .24], [.77, .205, .175]];
  const wideAt = (shape, y) => {
    for (let i = 0; i < shape.length - 1; i++) {
      const [a, b] = [shape[i], shape[i + 1]];
      if (y <= b[0] || i === shape.length - 2) { const t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
    }
  };
  const skin3d = (shape, y0, y1, n = 14) => SHAPE.loft(Array.from({ length: n + 1 }, (_, i) => { const y = lerp(y0, y1, i / n), [a, b] = wideAt(shape, y); return SHAPE.oval(a, b, y, 32); }));
  // a panel that follows the body's front, for aprons and bibs
  function panel(shape, y0, y1, half, out = 1.05, mid = 0) {          // (half is how far around it goes: a number, or a function from its bottom, 0, to its top, 1; mid is which way it faces)
    const P = [], I = [], A = 16, B = 8;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const y = lerp(y0, y1, j / B), [rx, rz] = wideAt(shape, y), h = typeof half === 'function' ? half(j / B) : half, a = mid + lerp(-h, h, i / A);
      P.push(Math.sin(a) * rx * out, y, Math.cos(a) * rz * out);
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  const onFront = (shape, y, a, out = 1.04) => { const [rx, rz] = wideAt(shape, y); return [Math.sin(a) * rx * out, y, Math.cos(a) * rz * out]; };

  // a dress sewn from checked cloth, wrapped around the body with the checks lined up
  function sewn(shape, y0, y1, cloth, around, unit = .115) {
    const P = [], T = [], I = [], A = 64, B = 16;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const y = lerp(y0, y1, j / B), [rx, rz] = wideAt(shape, y), a = i / A * TAU; P.push(Math.sin(a) * rx, y, Math.cos(a) * rz); T.push(i / A * around, y / unit); }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, cloth); m.castShadow = m.receiveShadow = true; return m;
  }

  function dressBody(k, look) {
    const top = look.top, skirt = look.skirt || top;
    const stripes = look.stripes && ((x, y) => Math.floor(y * 13) % 2 ? look.stripes : top);
    k.add(skin3d(TORSO, .70, 1.09), stripes || top);
    const r = seeded(4);
    if (look.skirt || look.dress) {
      if (!look.checks) k.add(skin3d(SKIRT, .35, .77), skirt);
      // a ruffled petticoat peeking out below
      k.add(SHAPE.loft([.30, .37].map((y, q) => Array.from({ length: 96 }, (_, i) => { const a = i / 96 * TAU, w = 1 + (.045 - q * .03) * Math.cos(a * 16); return [Math.cos(a) * .45 * w, y, Math.sin(a) * .42 * w]; }))), '#FFFFFF');
      if (look.dots) for (let row = 0; row < 3; row++) for (let i = 0; i < 11 - row * 2; i++) {
        const y = .42 + row * .105, a = (i + (row % 2) * .5) / (11 - row * 2) * TAU, p = onFront(SKIRT, y, a, 1.0);
        k.add(SHAPE.ball(.034, 10, 8), look.dots, 'matte', ...p);
      }
      if (look.hem) k.add(SHAPE.loft([SHAPE.oval(.462, .432, .40), SHAPE.oval(.435, .405, .445)], false, false), look.hem);
      k.add(SHAPE.loft([SHAPE.oval(.218, .188, .735), SHAPE.oval(.218, .188, .79)], false, false), look.belt || '#FFFFFF');
    } else {
      k.add(skin3d(TORSO, .43, .68), look.pants);
      if (stripes) k.add(skin3d(TORSO, .62, .74, 4), stripes); else k.add(skin3d(TORSO, .62, .74, 3), top);
      k.add(SHAPE.loft([SHAPE.oval(.247, .207, .60), SHAPE.oval(.244, .204, .645)], false, false), look.belt || '#5B3A2B', 'gloss');
    }
    if (look.jacket) {   // an open jacket over the shirt
      for (const s of [-1, 1]) {
        const g = [];
        for (let j = 0; j <= 8; j++) { const y = lerp(.60, 1.05, j / 8), [a, b] = wideAt(TORSO, y); g.push([y, a, b]); }
        const P = [], I = [], A = 14;
        g.forEach(([y, rx, rz]) => { for (let i = 0; i <= A; i++) { const a = lerp(.34, Math.PI, i / A) * s; P.push(Math.sin(a) * rx * 1.09, y, Math.cos(a) * rz * 1.11); } });
        for (let j = 0; j < 8; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; s > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals();
        k.add(q, look.jacket, look.leather ? 'gloss' : 'matte');
        k.add(SHAPE.box(.10, .17, .03, .012), tint(look.jacket, .10), look.leather ? 'gloss' : 'matte', .10 * s, .98, .17, { rz: .45 * s, rx: -.25 });
      }
      if (look.letter) k.add(SHAPE.box(.085, .10, .02, .008), look.letter, 'matte', .13, .86, .195, { ry: .5 });
    }
    if (look.overalls) { k.add(panel(TORSO, .62, .90, .74, 1.07), look.pants); for (const s of [-1, 1]) { k.add(SHAPE.pipe([[.115 * s, .89, .205], [.135 * s, 1.0, .165], [.13 * s, 1.075, .02], [.10 * s, 1.0, -.165], [.05 * s, .70, -.205]], .024, 24, 8), look.pants); k.add(SHAPE.ball(.022, 10, 8), PAL.brass, 'chrome', .115 * s, .885, .222); } k.add(SHAPE.box(.15, .10, .015, .006), tint(look.pants, .16), 'matte', 0, .80, .212); }
    if (look.bag) { k.add(SHAPE.pipe([[.17, 1.05, .05], [.05, .90, .205], [-.16, .68, .17], [-.27, .58, .03]], .020, 24, 8), look.bag); k.add(SHAPE.box(.12, .22, .26, .03), look.bag, 'gloss', -.315, .50, .02); k.add(SHAPE.box(.13, .10, .27, .025), tint(look.bag, -.18), 'gloss', -.318, .575, .02); }
    if (look.collar) for (const s of [-1, 1]) k.add(SHAPE.ball(1, 14, 10), look.collar, 'matte', .085 * s, 1.035, .115, { sx: .10, sy: .035, sz: .065, rz: -.25 * s, rx: .5 });
    if (look.bowtie) { for (const s of [-1, 1]) k.add(SHAPE.ball(1, 12, 9), look.bowtie, 'gloss', .065 * s, 1.01, .175, { sx: .065, sy: .045, sz: .03 }); k.add(SHAPE.ball(.026), tint(look.bowtie, -.2), 'gloss', 0, 1.01, .19); }
    if (look.tie) k.add(SHAPE.box(.055, .26, .02, .01), look.tie, 'matte', 0, .87, .20, { rx: -.03 });
    if (look.buttons) for (let i = 0; i < 3; i++) k.add(SHAPE.ball(.018, 8, 6), look.buttons, 'gloss', ...onFront(TORSO, .80 + i * .08, 0, 1.03));
    if (look.scarfNeck) { k.add(SHAPE.ring(.12, .04, 24, 8), look.scarfNeck, 'gloss', 0, 1.06, .02); for (const s of [-1, 1]) k.add(SHAPE.ball(1, 10, 8), look.scarfNeck, 'gloss', .13 + .05 * s, 1.03, .13, { sx: .07, sy: .035, sz: .035, rz: .7 * s }); }
  }

  function limb(look, kind, s) {
    const g = new THREE.Group(), k = new Kit();
    if (kind === 'arm') {
      const sleeve = look.sleeves || look.top;
      if (look.puff) { k.add(SHAPE.ball(.125, 24, 18), sleeve, 'matte', 0, -.02, 0, { sy: .85 }); k.add(SHAPE.ring(.080, .024, 24, 8), look.trim || '#FFFFFF', 'matte', 0, -.108, 0); }
      else k.add(SHAPE.pill(.082, .13), sleeve, look.leather ? 'gloss' : 'matte', 0, -.09, 0);
      k.add(SHAPE.pill(.063, .17), look.longSleeves ? sleeve : look.skin, look.longSleeves && look.leather ? 'gloss' : 'matte', 0, -.24, 0);
      if (look.longSleeves) k.add(SHAPE.ring(.062, .022, 20, 8), look.cuffs || '#FFFFFF', 'matte', 0, -.335, 0);
      k.add(SHAPE.ball(.082), look.skin, 'matte', 0, -.40, 0);
      g.position.set(.27 * s, .985, 0);
    } else {
      k.add(SHAPE.pill(.088, .27), look.pants && !look.shorts ? look.pants : look.skin, 'matte', 0, -.17, 0);
      if (look.shorts) k.add(SHAPE.cyl(.115, .125, .17, 18), look.pants, 'matte', 0, -.09, 0);
      if (look.socks) k.add(SHAPE.cyl(.092, .088, .13, 18), look.socks, 'matte', 0, -.315, 0);
      k.add(SHAPE.ball(1, 18, 12), look.shoes || '#4B2E2A', 'gloss', 0, -.445, .05, { sx: .098, sy: .068, sz: .175 });
      if (look.saddle) k.add(SHAPE.ball(1, 16, 10), look.saddle, 'gloss', 0, -.425, .05, { sx: .102, sy: .062, sz: .075 });
      g.position.set(.125 * s, .51, 0);
    }
    g.add(k.build());
    return g;
  }

  // Izzy's a baker: a big red apron over her baker's whites, with lace all around the edge
  function bakersApron(k) {
    const RED = PAL.red, LACE = '#FFFDF7', around = (shape, y0, y1, half, out, gap, size) => {          // little scallops up one side and down the other
      const n = Math.round((y1 - y0) / gap); for (const s of [-1, 1]) for (let i = 0; i <= n; i++) k.add(SHAPE.ball(size, 9, 7), LACE, 'matte', ...onFront(shape, lerp(y0, y1, i / n), half * s, out), { sz: .7 });
    };
    k.add(panel(SKIRT, .385, .775, 1.22, 1.05), RED); around(SKIRT, .42, .74, 1.22, 1.05, .046, .027);
    for (let i = 0; i <= 26; i++) k.add(SHAPE.ball(.036, 10, 8), LACE, 'matte', ...onFront(SKIRT, .385, lerp(-1.22, 1.22, i / 26), 1.06));
    k.add(panel(TORSO, .74, .975, .78, 1.075), RED); around(TORSO, .80, .965, .78, 1.075, .036, .020);
    for (let i = 0; i <= 12; i++) k.add(SHAPE.ball(.020, 9, 7), LACE, 'matte', ...onFront(TORSO, .975, lerp(-.76, .76, i / 12), 1.085));
    for (const s of [-1, 1]) {
      k.add(SHAPE.pipe([[.135 * s, .955, .180], [.140 * s, 1.03, .130], [.125 * s, 1.085, .01], [.10 * s, 1.0, -.175], [-.02 * s, .80, -.205]], .024, 24, 8), RED); k.add(SHAPE.ball(.021, 12, 9), PAL.brass, 'chrome', ...onFront(TORSO, .945, .66 * s, 1.12), { sz: .6 });
      const pocket = w => t => w * (t < .4 ? .62 + .38 * Math.sin(t / .4 * Math.PI / 2) : 1);          // a pocket on each side, edged in white
      k.add(panel(SKIRT, .474, .640, pocket(.268), 1.075, .56 * s), LACE); k.add(panel(SKIRT, .488, .630, pocket(.236), 1.095, .56 * s), RED); k.add(panel(SKIRT, .612, .644, .272, 1.112, .56 * s), LACE);
      k.add(SHAPE.ball(1, 14, 10), RED, 'matte', .15 * s, .80, -.22, { sx: .16, sy: .10, sz: .06, rz: .35 * s });                                            // tied in a big bow at the back
      k.add(SHAPE.box(.075, .30, .02, .01), RED, 'matte', .075 * s, .61, -.29, { rz: .24 * s, rx: .42 });
    }
    k.add(SHAPE.ball(.05), PAL.brick, 'matte', 0, .79, -.235);
    k.add(SHAPE.loft([SHAPE.oval(.230, .202, .742), SHAPE.oval(.226, .196, .792)], false, false), PAL.brick);
    // a wooden spoon in her pocket
    const S = k.at(...onFront(SKIRT, .585, .60, 1.062), { ry: .60, rz: -.10, rx: -.42 }); S.add(SHAPE.pill(.012, .13, 9), '#D9A263', 'matte', 0, .075, 0); S.add(SHAPE.ball(1, 16, 12), '#D9A263', 'matte', 0, .185, 0, { sx: .036, sy: .050, sz: .016 });
  }

  // a tall, puffy baker's hat with a red band
  function bakersHat(H) {
    const S = H.at(0, .76, -.06, { rx: -.13, rz: -.05 }), N = 72, FOLDS = 12;
    const hoop = (r, y, wave = 0, turn = 0) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU, w = 1 + wave * (Math.abs(Math.cos(a * FOLDS / 2 + turn)) - .62); return [Math.cos(a) * r * w * 1.04, y, Math.sin(a) * r * w]; });
    const crease = (x, y, z) => { const a = Math.atan2(z, x / 1.04), deep = 1 - Math.abs(Math.cos(a * FOLDS / 2)); return deep > .82 && y > .31 && y < .90 ? '#EADCC4' : '#FFFFFF'; };
    S.add(SHAPE.loft([hoop(.715, -.02), hoop(.725, .10), hoop(.735, .29), hoop(.70, .33, .05), hoop(.82, .41, .10), hoop(.95, .52, .12), hoop(1.01, .66, .11), hoop(.98, .79, .10), hoop(.86, .90, .09), hoop(.65, .975, .07), hoop(.38, 1.015, .05), hoop(.12, 1.02)], true, true), crease, 'matte');
    S.add(SHAPE.loft([hoop(.742, .03), hoop(.750, .20)], false, false), PAL.red);
  }
  function izzyGlasses(H) {
    const front = '#BC95EA', arm = '#F7ACD6', n = 40, MID = 6.8, up = 10.8;
    for (const s of [-1, 1]) {
      const rim = [];
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, q = 2 / 3.4, cx = Math.cos(a), sy = Math.sin(a);
        const x = Math.sign(cx) * Math.abs(cx) ** q * 14.2, y = Math.sign(sy) * Math.abs(sy) ** q * up;
        rim.push(onHead((19.4 + x * (y < 0 ? .95 : 1)) * s, MID + y - x * .07, 1.075));
      }
      H.add(SHAPE.pipe(rim, .030, 90, 8, true), front, 'gloss');
      H.add(SHAPE.pipe([onHead(33.2 * s, MID + 3, 1.08), onHead(40 * s, MID + 3, 1.115), onHead(64 * s, MID + 1.5, 1.085), onHead(86 * s, 1, 1.05)], .030, 24, 8), arm, 'gloss');
      H.add(SHAPE.ball(.045, 10, 8), front, 'gloss', ...onHead(34.4 * s, MID + 3, 1.095));
    }
    H.add(SHAPE.pipe([onHead(-5.6, MID + 2.4, 1.08), onHead(-2.5, MID + 4.2, 1.115), onHead(2.5, MID + 4.2, 1.115), onHead(5.6, MID + 2.4, 1.08)], .030, 14, 8), arm, 'gloss');
  }

  /* ---- One person ---------------------------------------------------------- */

  class Person {
    constructor(look) {
      this.look = look;
      this.res = look.izzy ? 5 : 2.5;
      this.root = new THREE.Group();
      this.body = new THREE.Group();
      this.root.add(this.body);
      const k = new Kit();
      dressBody(k, look);
      if (look.izzy) bakersApron(k);
      k.add(SHAPE.cyl(.085, .095, .14, 16), look.skin, 'matte', 0, 1.09, 0);
      this.body.add(k.build());
      if (look.checks) this.body.add(sewn(SKIRT, .35, .77, look.checks, 18));
      this.arms = [limb(look, 'arm', -1), limb(look, 'arm', 1)];
      this.legs = [limb(look, 'leg', -1), limb(look, 'leg', 1)];
      this.body.add(...this.arms, ...this.legs);

      this.neck = new THREE.Group();
      this.neck.position.y = NECK;
      const skull = new THREE.Group();
      skull.position.y = HEAD * .93;
      const h = new Kit(), H = h.at(0, 0, 0, { s: HEAD, sx: look.izzy ? SLIM : 1 });
      H.add(look.izzy ? oval(SHAPE.ball(1, 48, 36)) : SHAPE.ball(1, 32, 24), look.skin, 'matte', 0, 0, 0, { sy: .97 });
      for (const s of [-1, 1]) H.add(SHAPE.ball(.17, 14, 10), look.skin, 'matte', .97 * s, -.10, 0, { sx: .65 });
      H.add(SHAPE.ball(.078, 14, 10), look.izzy ? '#FBC9B4' : tint(look.skin, -.10), 'matte', 0, look.izzy ? -.055 : -.045, look.izzy ? .995 : 1.0, look.izzy ? { sx: 1.18, sy: .92, sz: .85 } : { sx: 1.1 });
      HAIR[look.hair](H, look);
      if (look.izzy) { bakersHat(H); izzyGlasses(H); }
      skull.add(h.build());
      this.face = new THREE.Mesh(look.izzy ? oval(facePatch.clone(), HEAD, SLIM) : facePatch, faceFinish(look, 'happy', this.res));
      this.face.renderOrder = 1;
      skull.add(this.face);
      this.neck.add(skull);
      this.skull = skull;
      this.body.add(this.neck);
      this.size = look.size || 1;
      this.root.scale.setScalar(this.size);
      if (look.kid) this.neck.scale.setScalar(1.13);
      this.mood = 'happy'; this.clock = Math.random() * 9; this.blink = 1 + Math.random() * 3;
      this.stride = 0; this.pace = 0; this.hop = 0; this.droop = 0; this.tap = 0;
      this.yaw = 0; this.turnTo = 0;
      this.reach = [null, null];
    }
    setMood(m) { if (m !== this.mood) { this.mood = m; this.face.material = faceFinish(this.look, m, this.res); } }
    say(word) { this.word = word; }
    get pos() { return this.root.position; }

    // point an arm at a spot in the shop (or null to let it hang)
    aim(i, point) { this.reach[i] = point; }

    animate(dt) {
      this.clock += dt;
      this.blink -= dt;
      const eyesOpen = ['happy', 'wait', 'huff', 'focus'].includes(this.mood);
      if (this.blink < 0) this.blink = 2 + Math.random() * 3.5;
      this.face.material = faceFinish(this.look, eyesOpen && this.blink < .13 ? this.mood + '~' : this.mood, this.res);

      // turn the short way round
      const d = Math.atan2(Math.sin(this.turnTo - this.yaw), Math.cos(this.turnTo - this.yaw));
      this.yaw += d * Math.min(1, dt * 12);
      this.root.rotation.y = this.yaw;

      const swing = Math.min(1, this.pace / 2.2);
      this.stride += dt * (3.2 + this.pace * 2.5) * (swing > .02 ? 1 : 0);
      const sw = Math.sin(this.stride) * .62 * swing;
      this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw;
      const breathe = Math.sin(this.clock * 2.4) * .012;
      this.hop = Math.max(0, this.hop - dt);
      const jump = this.hop > 0 ? Math.abs(Math.sin(this.hop * 8.2)) * .34 : 0;
      this.body.position.y = Math.abs(Math.sin(this.stride)) * .05 * swing + jump;
      this.body.scale.y = 1 + breathe + (jump > .02 ? .04 : 0);
      if (this.tap > 0 && swing < .05) this.legs[1].rotation.x = -Math.max(0, Math.sin(this.clock * 9)) * .32 * this.tap;

      const facing = Math.max(0, Math.cos(this.yaw)) ** .6;          // (nobody walks around looking at the ceiling)
      this.neck.rotation.x = -(this.look.lookUp ?? LOOK_UP) * lerp(.18, 1, facing) + this.droop * .85 + Math.sin(this.clock * 1.3) * .025;
      this.neck.rotation.z = Math.sin(this.clock * .9 + 1) * .045;
      const down = new THREE.Vector3(0, -1, 0);
      this.arms.forEach((arm, i) => {
        const s = i ? 1 : -1;
        let q;
        if (this.reach[i]) {
          const p = this.body.worldToLocal(this.reach[i].clone()).sub(arm.position);
          q = new THREE.Quaternion().setFromUnitVectors(down, p.normalize());
        } else if (jump > .02 || this.cheer) q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.3, 0, s * 2.5));
        else q = new THREE.Quaternion().setFromEuler(new THREE.Euler((i ? sw : -sw) * .9 + this.droop * -.12, 0, s * (.24 - this.droop * .14)));
        arm.quaternion.slerp(q, Math.min(1, dt * 16));
      });
    }
  }

  /* ---- Izzy ------------------------------------------------------------------ */

  class Izzy extends Person {
    constructor() {
      super({
        izzy: true, puff: true, dress: true, checks: std({ map: check('#D8402F', '#FFFDF6', .56), roughness: .88 }), belt: PAL.brick, skin: '#FFDCC6', hair: 'izzy', hairColor: '#F5D491', hairDark: '#DDB26A', hairLight: '#FFEAC0', scalp: '#F6CDB2', brow: '#C99A5C', lookUp: .58,
        top: '#FFFFFF', trim: PAL.red, collar: '#FFFFFF', socks: '#FFFFFF', shoes: PAL.brick, eyes: '#4A3A3C', iris: '#6E93AC', lips: '#D9657C', blush: .50, size: 1.10,
        moods: { happy: ['smiling', 'bigSmile', [-22.5, -21.5]], joy: ['joy', 'bigSmile', [-24.5, -23]], focus: ['smilingDown', 'tongue', [-21.5, -21.5]], oops: ['smilingWide', 'oh', [-25.5, -21.5]] },
      });
      this.tails = [-1, 1].map(s => {
        const g = new THREE.Group(), k = new Kit(), H = k.at(0, 0, 0, { s: HEAD });
        const line = [[0, 0, 0], [.20, .04, .01], [.42, -.12, .03], [.55, -.44, .06], [.55, -.80, .09], [.45, -1.10, .12], [.47, -1.30, .17]].map(([x, y, z]) => [x * s, y, z]);
        const fat = t => t < .32 ? lerp(.10, .315, Math.sin(t / .32 * Math.PI / 2)) : lerp(.03, .315, Math.cos((t - .32) / .68 * Math.PI / 2) ** .8);
        const L = this.look;
        H.add(tress(line, fat, { lobes: 10, depth: .22, twist: .42 * s, rings: 34, tones: [L.hairColor, L.hairLight, L.hairColor, L.hairDark, L.hairColor, L.hairColor, L.hairLight, L.hairColor, L.hairDark, L.hairColor] }), byPoint);
        g.add(k.build());
        g.position.set(1.0 * s * HEAD * SLIM, .52 * HEAD, -.09 * HEAD);
        this.skull.add(g);
        return { g, s, a: 0, v: 0 };
      });
      // her donut tongs
      const k = new Kit();
      for (const s of [-1, 1]) {
        k.add(SHAPE.pipe([[0, .10, 0], [.030 * s, .04, 0], [.056 * s, -.10, 0], [.050 * s, -.24, .01]], .013, 16, 7), PAL.chrome, 'chrome', 0, 0, 0, { sz: 1.7 }); k.add(SHAPE.pill(.020, .10, 10), PAL.red, 'gloss', .046 * s, -.04, 0, { rz: .20 * s });
        k.add(SHAPE.ball(1, 14, 10), PAL.chrome, 'chrome', .044 * s, -.275, .015, { sx: .014, sy: .050, sz: .046 });
      }
      k.add(SHAPE.ball(.024, 12, 10), PAL.chrome, 'chrome', 0, .105, 0);
      this.tool = k.build();
      this.tool.position.set(0, -.44, .06);
      this.tool.rotation.x = -.7;
      this.arms[0].add(this.tool);
      this.vx = 0; this.lean = 0;
    }
    animate(dt) {
      this.pace = Math.min(5, Math.abs(this.vx) * .6);
      super.animate(dt);
      const a = clamp(this.vx * .018, -.24, .24);
      this.lean = lerp(this.lean, a, Math.min(1, dt * 10));
      this.root.rotation.z = -this.lean * .5;
      // pigtails swing on their own little springs
      for (const t of this.tails) {
        const want = -this.lean * 2.6 * Math.cos(this.yaw) + Math.sin(this.clock * 2.1 + t.s) * .05 + (this.hop > 0 ? .5 * t.s : 0);
        t.v += (want - t.a) * 160 * dt - t.v * 9 * dt;
        t.a = clamp(t.a + t.v * dt, -1.1, 1.1);
        t.g.rotation.z = t.a;
        t.g.rotation.x = Math.sin(this.clock * 1.7 + t.s) * .06;
      }
    }
  }

  /* ---- The regulars ------------------------------------------------------------ */

  const CAST = [
    { hair: 'ballcap', kid: 1, size: .84, skin: '#FFDCC2', hairColor: '#8A5530', hatColor: '#E8433F', top: '#FFFFFF', stripes: '#5DBFB0', pants: '#3E6FB0', shorts: 1, socks: '#FFFFFF', shoes: '#E8433F' },
    { hair: 'puffs', kid: 1, size: .84, skin: '#8D5A3B', hairColor: '#2A1B1A', band: '#FFD23F', dress: 1, top: '#FFC53D', dots: '#FFFFFF', collar: '#FFFFFF', socks: '#FFFFFF', shoes: '#2E2330', lashes: 1, blush: .3 },
    { hair: 'pompadour', size: 1.05, skin: '#F6CDA9', hairColor: '#2C2024', top: '#FFFFFF', jacket: '#33303C', leather: 1, sleeves: '#33303C', longSleeves: 1, cuffs: '#4A4655', pants: '#3D66A8', belt: '#2B2226', shoes: '#2B2226' },
    { hair: 'beehive', size: 1.02, skin: '#FFDCC2', hairColor: '#C4502B', band: '#FFFFFF', dress: 1, top: '#2FA79B', dots: '#FFFFFF', collar: '#FFFFFF', shoes: '#FFFFFF', lashes: 1, lips: '#D6233F' },
    { hair: 'bun', size: .96, skin: '#FBD3B6', hairColor: '#D9D6E0', dress: 1, top: '#A98BDB', hem: '#FFFFFF', collar: '#FFFFFF', buttons: '#FFFFFF', shoes: '#6B4B8C', glasses: '#7A5AA8', lips: '#C23A5B' },
    { hair: 'bald', size: 1.0, skin: '#F3C7A5', hairColor: '#E7E4EA', brow: '#D9D5DD', moustache: '#EDEAF0', top: '#FFFFFF', jacket: '#C08B4F', sleeves: '#C08B4F', longSleeves: 1, cuffs: '#A97538', bowtie: '#D8343F', pants: '#6C6A78', shoes: '#4A3024', glasses: '#6E5648' },
    { hair: 'short', size: 1.06, skin: '#A66A43', hairColor: '#241819', top: '#FFFFFF', jacket: '#2C4D8F', sleeves: '#FFFFFF', longSleeves: 1, cuffs: '#FFC53D', letter: '#FFC53D', pants: '#D9C29A', shoes: '#FFFFFF', saddle: '#4A3024' },
    { hair: 'ponytail', size: .97, skin: '#F6CDA9', hairColor: '#7A4527', band: '#58C7B5', dress: 1, top: '#FFFFFF', skirt: '#6FD0BE', hem: '#FFFFFF', scarfNeck: '#E8433F', socks: '#FFFFFF', shoes: '#FFFFFF', saddle: '#2E2330', lashes: 1 },
    { hair: 'curly', size: 1.0, skin: '#B97A50', hairColor: '#3A211C', band: '#FFD23F', dress: 1, top: '#F2704E', hem: '#FFD23F', belt: '#FFD23F', shoes: '#FFD23F', lashes: 1, lips: '#B3263C' },
    { hair: 'sailor', size: 1.04, skin: '#FFDCC2', hairColor: '#B06A35', top: '#FFFFFF', longSleeves: 1, cuffs: '#2F5D9B', scarfNeck: '#2F5D9B', pants: '#FFFFFF', belt: '#2F5D9B', shoes: '#22222C' },
    { hair: 'long', kid: 1, size: .86, skin: '#F2C79B', hairColor: '#231A1E', band: '#F0487F', dress: 1, top: '#5EB4EA', dots: '#FFFFFF', collar: '#FFFFFF', socks: '#FFFFFF', shoes: '#22222C', lashes: 1 },
    { hair: 'fedora', size: 1.07, skin: '#7B4D33', hairColor: '#1F1515', hatColor: '#7F8DA6', hatTrim: '#3B455B', top: '#FFFFFF', jacket: '#7F8DA6', sleeves: '#7F8DA6', longSleeves: 1, tie: '#C92C40', pants: '#5E6A82', shoes: '#3A2420', blush: .26 },
    { hair: 'scarf', size: 1.02, skin: '#FFDCC2', hairColor: '#E3B04B', hatColor: '#4BB9E0', dress: 1, top: '#FFD84D', belt: '#FFFFFF', buttons: '#FFFFFF', sleeves: '#FFD84D', longSleeves: 1, shoes: '#FFFFFF', glasses: '#3A2A4A', shades: 1, lips: '#D6233F' },
    { hair: 'ballcap', kid: 1, size: .86, skin: '#6B4230', hairColor: '#1E1514', hatColor: '#2F5D9B', hatTrim: '#FFC53D', top: '#FFFFFF', stripes: '#BFD3EE', pants: '#FFFFFF', belt: '#2F5D9B', shoes: '#22222C', blush: .24 },
    { hair: 'straw', size: 1.05, skin: '#F3C7A5', hairColor: '#A8713E', hatTrim: '#C02C1E', top: '#E9604A', pants: '#4F79A8', overalls: 1, sleeves: '#E9604A', longSleeves: 1, cuffs: '#E9604A', belt: '#4F79A8', shoes: '#5A3A22', freckles: 1 },
    { hair: 'mail', size: 1.02, skin: '#9A6544', hairColor: '#241819', hatColor: '#46699C', top: '#A9C7E4', pants: '#46699C', sleeves: '#A9C7E4', longSleeves: 1, cuffs: '#A9C7E4', tie: '#2E4870', bag: '#A56B38', belt: '#2B2226', shoes: '#22222C', lashes: 1 },
    { hair: 'fire', size: 1.06, skin: '#F6CDA9', hairColor: '#5A3420', top: '#FFFFFF', jacket: '#E2A93B', sleeves: '#E2A93B', longSleeves: 1, cuffs: '#F4F5F9', pants: '#E2A93B', belt: '#F4F5F9', shoes: '#22222C' },
  ];

  return { Izzy, Person, CAST };
})();
