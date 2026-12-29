/* =====================================================================
   KIT: small building helpers. Every object in the shop is assembled
   from these shapes, then welded together so it draws fast.
   ===================================================================== */

// the shop's colors: warm wood, cream, barn red, and the pale blue-green of a robin's egg
const PAL = {
  white: '#FFFFFF', cream: '#FFF6E3', butter: '#F9E2A6', straw: '#EDC574',
  honey: '#D99A55', oak: '#BE7E42', walnut: '#85502C', bark: '#4F2E1A',
  red: '#C02C1E', brick: '#8E2015', rose: '#F6A3B6', egg: '#A3D6CA', teal: '#2F8F83',
  brass: '#E0AC48', chrome: '#F4F5F9', steel: '#C3C8D3', ink: '#4A2A1B',
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const pick = a => a[Math.floor(Math.random() * a.length)];
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Same "random" numbers every time, so textures look the same on every visit.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Soft lumpy noise, for dough and sugar.
function noise3(x, y, z) {
  const h = (i, j, k) => {
    let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 ^ 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
    w) * 2 - 1;
}

/* ---- Drawn textures -------------------------------------------------- */

function canvasTex(w, h, draw, { repeat, smooth = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  if (!smooth) t.magFilter = THREE.NearestFilter;
  return t;
}

// red-and-white checked cloth, or any other color
const check = (color, base = '#FFFDF6', deep = .5) => canvasTex(128, 128, (c, w) => {
  c.fillStyle = base; c.fillRect(0, 0, w, w); c.fillStyle = color; c.globalAlpha = deep; c.fillRect(0, 0, w / 2, w); c.fillRect(0, 0, w, w / 2);
  c.globalAlpha = .07; c.fillStyle = '#FFFFFF'; for (let i = 0; i < 32; i++) c.fillRect(0, i * 4, w, 1.5);
}, { repeat: [1, 1] });

/* ---- Finishes --------------------------------------------------------- */

const std = o => new THREE.MeshStandardMaterial({ envMapIntensity: .54, ...o });
const FINISH = {
  matte:  std({ vertexColors: true, roughness: .78 }),
  gloss:  std({ vertexColors: true, roughness: .24, envMapIntensity: .7 }),
  chrome: std({ vertexColors: true, roughness: .13, metalness: 1, envMapIntensity: 1.12 }),
  glow:   new THREE.MeshBasicMaterial({ vertexColors: true }),
  glass:  std({ vertexColors: true, roughness: .06, transparent: true, opacity: .34, depthWrite: false, envMapIntensity: 1.3 }),
};

/* ---- Shapes ------------------------------------------------------------ */

const SHAPE = {
  // a box with rounded corners
  box(w, h, d, r = .05, s = 2) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
    const p = g.attributes.position, q = g.attributes.normal;
    const at = (t, half) => { const i = Math.round((t + .5) * n); return i <= s ? -half + r * i / s : half - r * (n - i) / s; };
    const v = new THREE.Vector3(), c = new THREE.Vector3(), H = [w / 2, h / 2, d / 2];
    for (let i = 0; i < p.count; i++) {
      v.set(at(p.getX(i), H[0]), at(p.getY(i), H[1]), at(p.getZ(i), H[2]));
      c.set(clamp(v.x, r - H[0], H[0] - r), clamp(v.y, r - H[1], H[1] - r), clamp(v.z, r - H[2], H[2] - r));
      v.sub(c).normalize();
      q.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(r).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  },
  ball: (r = 1, a = 22, b = 16) => new THREE.SphereGeometry(r, a, b),
  cyl: (top, bottom, h, seg = 28, open = false) => new THREE.CylinderGeometry(top, bottom, h, seg, 1, open),
  pill: (r, len, seg = 14) => new THREE.CapsuleGeometry(r, len, 6, seg),
  ring: (R, r, seg = 40, tube = 10) => new THREE.TorusGeometry(R, r, tube, seg).rotateX(Math.PI / 2),
  // spin a profile [[radius, height], ...] around the middle, like a potter's wheel
  spin: (pts, seg = 36) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], .0001), p[1])), seg),
  // a bent pipe through points
  pipe: (pts, r, seg = 24, sides = 8, closed = false) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, r, sides, closed),
  // stretch a skin over a stack of closed rings
  loft(rings, capA = true, capB = true) {
    const n = rings[0].length, P = [], I = [];
    rings.forEach(r => r.forEach(p => P.push(p[0], p[1], p[2])));
    for (let a = 0; a < rings.length - 1; a++) for (let b = 0; b < n; b++) {
      const c = (b + 1) % n, i = a * n + b, j = a * n + c, k = i + n, l = j + n;
      I.push(i, k, j, j, k, l);
    }
    const cap = (ring, flip) => {
      const r = rings[ring], base = P.length / 3, m = [0, 0, 0];
      r.forEach(p => { m[0] += p[0] / n; m[1] += p[1] / n; m[2] += p[2] / n; });
      r.forEach(p => P.push(p[0], p[1], p[2]));
      P.push(...m);
      for (let b = 0; b < n; b++) flip ? I.push(base + n, base + (b + 1) % n, base + b) : I.push(base + n, base + b, base + (b + 1) % n);
    };
    if (capA) cap(0, false);
    if (capB) cap(rings.length - 1, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  },
  oval: (rx, rz, y, n = 28, ox = 0, oz = 0) =>
    Array.from({ length: n }, (_, i) => [ox + rx * Math.cos(i / n * TAU), y, oz + rz * Math.sin(i / n * TAU)]),
  // a flat outline given some thickness
  slab(points, depth, bevel = .02) {
    const s = new THREE.Shape();
    points(s);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 18 });
    return g.translate(0, 0, -depth / 2);
  },
  heart(s = 1) {
    return c => {
      c.moveTo(0, -.46 * s);
      c.bezierCurveTo(-.12 * s, -.30 * s, -.52 * s, -.10 * s, -.52 * s, .17 * s);
      c.bezierCurveTo(-.52 * s, .46 * s, -.14 * s, .52 * s, 0, .24 * s);
      c.bezierCurveTo(.14 * s, .52 * s, .52 * s, .46 * s, .52 * s, .17 * s);
      c.bezierCurveTo(.52 * s, -.10 * s, .12 * s, -.30 * s, 0, -.46 * s);
    };
  },
};

/* ---- The kit itself ------------------------------------------------------
   k.add(shape, color, finish, x, y, z, {turns and stretches})
   k.at(x, y, z) gives a kit whose zero point is somewhere else
   k.build() welds it all into one object
   -------------------------------------------------------------------------- */

function placeMatrix(x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    new THREE.Vector3(s * sx, s * sy, s * sz));
}

class Kit {
  constructor() { this.bins = new Map(); this.base = new THREE.Matrix4(); }

  at(x = 0, y = 0, z = 0, o) {
    const k = Object.create(Kit.prototype);
    k.bins = this.bins;
    k.base = this.base.clone().multiply(placeMatrix(x, y, z, o));
    return k;
  }

  // color can be one color, or a function (x, y, z) => color for stripes and dots
  add(geo, color, finish = 'matte', x = 0, y = 0, z = 0, o) {
    if (!this.bins.has(finish)) this.bins.set(finish, []);
    this.bins.get(finish).push({ geo, color, m: this.base.clone().multiply(placeMatrix(x, y, z, o)) });
    return this;
  }

  // the same, for when the exact placement is already worked out
  put(geo, color, finish, matrix) {
    if (!this.bins.has(finish)) this.bins.set(finish, []);
    this.bins.get(finish).push({ geo, color, m: this.base.clone().multiply(matrix) });
    return this;
  }

  build({ cast = true, receive = true } = {}) {
    const out = new THREE.Group();
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color(), known = new Map();
    const colorOf = c => { if (!known.has(c)) known.set(c, new THREE.Color(c)); return known.get(c); };
    for (const [finish, list] of this.bins) {
      let nv = 0, ni = 0;
      for (const e of list) { nv += e.geo.attributes.position.count; ni += e.geo.index ? e.geo.index.count : e.geo.attributes.position.count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3);
      const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0;
      for (let { geo, color, m } of list) {
        if (!color) color = (x, y, z, i) => geo.tones[i];   // this shape brought its own colors
        const p = geo.attributes.position, n = geo.attributes.normal, fn = typeof color === 'function';
        if (!fn) col.copy(colorOf(color));
        nm.getNormalMatrix(m);
        for (let i = 0; i < p.count; i++) {
          if (fn) col.copy(colorOf(color(p.getX(i), p.getY(i), p.getZ(i), i)));
          v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (vo + i) * 3);
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (vo + i) * 3);
          col.toArray(C, (vo + i) * 3);
        }
        if (geo.index) for (let i = 0; i < geo.index.count; i++) I[io++] = vo + geo.index.getX(i);
        else for (let i = 0; i < p.count; i++) I[io++] = vo + i;
        vo += p.count;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.setIndex(new THREE.BufferAttribute(I, 1));
      const mesh = new THREE.Mesh(g, FINISH[finish]);
      mesh.castShadow = cast && !/glass|glow/.test(finish);
      mesh.receiveShadow = receive && finish !== 'glow';
      if (/glass/.test(finish)) mesh.renderOrder = 3;
      out.add(mesh);
    }
    return out;
  }
}

// What shiny things reflect: a warm, sunny bakery with cream walls and a wood floor.
function roomReflection(renderer) {
  const tex = canvasTex(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(.40, '#FFFCF5'); g.addColorStop(.485, '#FFEFD2');
    g.addColorStop(.50, '#B08A62'); g.addColorStop(.535, '#7E5A3C'); g.addColorStop(.60, '#E3BE8E'); g.addColorStop(1, '#F6DDB6');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(140,110,80,.50)';
    for (const x of [40, 190, 330, 455]) c.fillRect(x, 58, 12, 66);
    c.fillStyle = '#fff';
    for (const x of [70, 230, 380]) c.fillRect(x, 26, 84, 62);
  });
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const maker = new THREE.PMREMGenerator(renderer);
  const env = maker.fromEquirectangular(tex).texture;
  tex.dispose();
  return env;
}
