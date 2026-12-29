/* =====================================================================
   DONUTS: the ten flavors, the plate they stack on, and the photo booth
   that takes their pictures for the order bubble.

   Donuts.piece('maple') is one donut, ready to fly through the air.
   Donuts.tray('maple') is the tray of them in the case. Both are made
   from the same dough, icing and toppings, so what a customer asks for
   is exactly what Izzy stacks.
   ===================================================================== */

const Donuts = (() => {
  const R = .5;                                      // half the width of a donut
  const STEP = .352;                                 // how far apart they sit in a stack
  const RING = .305, TUBE = .195, FLAT = .86;        // how far out the dough runs, how thick it is, how much it's squashed
  const SEAT = .56;                                  // how high the bottom donut's middle sits above the counter, on its plate and stand
  const LIFT = SEAT - TUBE * FLAT - .032;            // how high the plate sits: the top of the cake stand

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hexOf = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const soft = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hill = (v, at, wide) => Math.exp(-(((v - at) / wide) ** 2));

  /* ---- Shapes ----------------------------------------------------------
     Every donut is a sheet of points, u around the ring and s across it,
     bent into place by at(u, s). tone(u, s) colors it, if it has colors.  */

  function sheet(nu, ns, at, tone) {
    const P = [], N = [], T = [], C = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color(), e = .004;
    const put = (v, p, q) => v.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= ns; j++) {
      const u = i / nu * TAU, s = j / ns, s0 = Math.max(0, s - e), s1 = Math.min(1, s + e);
      P.push(...at(u, s)); T.push(u / TAU, s);
      put(a, at(u, s1), at(u, s0)).cross(put(b, at(u + e * 3, s), at(u - e * 3, s))).normalize(); N.push(a.x, a.y, a.z);
      if (tone) { c.set(tone(u, s)); C.push(c.r, c.g, c.b); }
      if (i < nu && j < ns) { const k = i * (ns + 1) + j, n = k + ns + 1; I.push(k, k + 1, n, n, k + 1, n + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    if (tone) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I);
    return g;
  }

  // a spot on the plain ring: u is how far around, v is how far around the dough (0 faces out, a quarter turn is the top), out is how far above the skin
  function skin(u, v, out = 0) {
    const c = Math.cos(v), s = Math.sin(v), r = TUBE * (1 + .045 * noise3(Math.cos(u) * 2.1 + 3, s * 1.3, Math.sin(u) * 2.1)), n = Math.hypot(c, s / FLAT), e = RING + c * r + c / n * out;
    return [Math.cos(u) * e, s * r * FLAT + s / FLAT / n * out, Math.sin(u) * e];
  }
  const facing = (u, v) => new THREE.Vector3(Math.cos(u) * Math.cos(v), Math.sin(v) / FLAT, Math.sin(u) * Math.cos(v)).normalize();
  const plain = fine => sheet(fine ? 72 : 36, fine ? 26 : 14, (u, s) => skin(u, s * TAU));

  // icing: thick, round at the edges, and running down the sides
  function icing(fine, { seed, low = .20, run = .52, drops = 9, high = 2.95, thick = .027, tone }) {
    const q = seeded(seed), D = Array.from({ length: drops }, (_, i) => ({ u: (i + .15 + q() * .7) / drops * TAU, w: .13 + q() * .12, l: run * (.22 + .78 * q()) })), b = .032;
    const edge = u => { let v = low + .05 * Math.sin(u * 3 + seed) + .03 * Math.sin(u * 7 + seed * 2); for (const d of D) { const a = Math.abs(Math.atan2(Math.sin(u - d.u), Math.cos(u - d.u))) / d.w; if (a < 3) v -= d.l * Math.exp(-(a ** 2.6)); } return v; };
    const rim = u => high + .07 * Math.sin(u * 4 + seed), round = d => d >= b ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / b) ** 2));
    const g = sheet(fine ? 150 : 60, fine ? 16 : 9, (u, s) => {
      const e = edge(u), h = rim(u), v = lerp(e, h, .5 - .5 * Math.cos(Math.PI * s)), d0 = (v - e) * TUBE, d1 = (h - v) * TUBE;
      return skin(u, v, -.004 + thick * round(d0) * round(d1) * (1 + .35 * hill(d0, b, b * .9)));
    }, tone && ((u, s) => { const e = edge(u), h = rim(u), v = lerp(e, h, .5 - .5 * Math.cos(Math.PI * s)); return tone(u, v, (v - e) * TUBE, (h - v) * TUBE); }));
    return { g, edge, top: thick };
  }

  // things stuck to the icing: put(spot, facing, turn, random) is called n times, on the icing and off its edge
  function scatter(n, seed, ice, [v0, v1], put) {
    const q = seeded(seed), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const u = i * 2.39996 + q() * .5, v = Math.max(lerp(v0, v1, q()), ice.edge(u) + .20), n3 = facing(u, v), along = new THREE.Vector3(q() - .5, q() - .5, q() - .5).cross(n3).normalize();
      put(new THREE.Vector3(...skin(u, v, ice.top * .84)), n3, new THREE.Quaternion().setFromUnitVectors(up, along), q, u, v);
    }
  }
  const stick = (k, shape, color, at, turn, sx = 1, sy = sx, sz = sx, finish = 'gloss') => k.put(shape, color, finish, new THREE.Matrix4().compose(at, turn, new THREE.Vector3(sx, sy, sz)));

  /* ---- Dough, fresh from the fryer: golden on both sides with a pale line where it floated ---- */

  const crumb = canvasTex(256, 256, (c, w, h) => {
    const r = seeded(5);
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = r() > .5 ? 255 : 0, x = r() * w, y = r() * h, a = 1 + r() * 4, b = 1 + r() * 2.4, t = r() * 3; c.fillStyle = `rgba(${v},${v},${v},${.05 + r() * .12})`;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.beginPath(); c.ellipse(x + dx, y + dy, a, b, t, 0, TAU); c.fill(); }
    }
  }, { repeat: [3, 1.5] });
  crumb.colorSpace = THREE.NoColorSpace;

  function bake({ pale, gold, dark, line = .36, spot, spots = 0, seed = 1 }) {
    const [a, b, d] = [pale, gold, dark].map(rgb), f = spot && rgb(spot);
    return canvasTex(384, 192, (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = (x + .5) / w * TAU, v = (1 - (y + .5) / h) * TAU, e = RING + TUBE * Math.cos(v), X = Math.cos(u) * e, Y = TUBE * Math.sin(v), Z = Math.sin(u) * e;
        const up = Math.abs(Math.sin(v)) + .13 * noise3(X * 7 + seed, Y * 5, Z * 7), cloud = noise3(X * 15, Y * 15 + seed, Z * 15);
        let col = up < line ? mix(a, b, soft(line * .25, line, up)) : mix(b, d, soft(line, 1.05, up) * .9); col = mix(col, cloud > 0 ? d : a, Math.abs(cloud) * .16);
        if (f && spots) { const n = noise3(X * 21 + seed * 3, Y * 21, Z * 21); if (n > 1 - spots) col = mix(col, f, soft(1 - spots, 1.08 - spots, n)); }
        img.data.set([col[0], col[1], col[2], 255], (y * w + x) * 4);
      }
      c.putImageData(img, 0, 0);
    }, { repeat: [1, 1] });
  }
  const dough = (o, more) => std({ map: bake(o), bumpMap: crumb, bumpScale: .5, roughness: .74, ...more });
  const sugar = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: .34, clearcoat: .75, clearcoatRoughness: .14, envMapIntensity: .55, ...more });

  const GOLDEN = { pale: '#FBE6B4', gold: '#E9AC5D', dark: '#C67A35' };
  let old, baked;                                    // the doughs, mixed the first time somebody needs them
  const DOUGH = () => baked ||= {
    ring: dough(GOLDEN), cake: dough({ pale: '#F6D184', gold: '#E9B45F', dark: '#D3933F', line: .20, spot: '#B87B36', spots: .30, seed: 4 }, { roughness: .92, bumpScale: 1.6 }),
    berry: dough({ pale: '#E9CBA2', gold: '#D3A06B', dark: '#A8723F', spot: '#5A4A9C', spots: .46, seed: 7 }), cocoa: dough({ pale: '#6B4232', gold: '#55301F', dark: '#3E2115', seed: 9 }),
  };

  /* ---- The ten flavors ---------------------------------------------------
     Each one gives back its layers: [shape, finish], from the inside out.   */

  const RAINBOW = ['#FF4F6D', '#FF9A2E', '#FFD233', '#3DBE6C', '#2FA4E7', '#8B5CE0', '#FF7BC0'];
  const sprinkle = SHAPE.pill(.0125, .044, 7), berry = SHAPE.ball(1, 14, 11), flake = new THREE.DodecahedronGeometry(1), wedge = SHAPE.slab(c => { c.absarc(0, 0, .118, 0, Math.PI, false); c.closePath(); }, .016, .008), cream = SHAPE.slab(c => { c.absarc(0, 0, .108, 0, Math.PI, false); c.closePath(); }, .022, .002);
  const loose = k => k.build().children.map(m => [m.geometry, m.material]);          // bits from the kit, as layers

  const MAKE = {
    glaze(fine) {          // golden dough under a wet coat of sugar, white where it runs thick
      const [white, thin, warm] = ['#FFF9EE', '#F3BE77', '#DE9545'].map(rgb), ice = icing(fine, { seed: 3, low: .06, run: .66, drops: 11, high: 3.05, thick: .021, tone: (u, v, d0, d1) => {
        const [x, y, z] = skin(u, v), n = noise3(x * 6 + 2, y * 9, z * 6), streak = noise3(x * 13, y * 20, z * 13 + 6); let col = mix(thin, warm, soft(-.35, .55, n) * soft(.3, 1.3, v)); col = mix(col, white, .34 * soft(.05, .42, streak));
        return hexOf(mix(col, white, clamp(.88 * (1 - soft(.014, .066, d0)) + .80 * (1 - soft(.010, .070, d1)), 0, .92)));
      } });
      return [[plain(fine), DOUGH().ring], [ice.g, sugar('#FFFFFF', { vertexColors: true, roughness: .16, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .8 })]];
    },
    chocolate: fine => [[plain(fine), DOUGH().ring], [icing(fine, { seed: 8 }).g, sugar('#5B2207', { envMapIntensity: .34, roughness: .26 })]],
    strawberry(fine) {
      const ice = icing(fine, { seed: 14 }), k = new Kit();
      scatter(fine ? 34 : 18, 5, ice, [.25, 2.7], (at, n, turn, q) => { const s = .012 + q() * .012; stick(k, flake, q() > .35 ? '#E0305F' : '#F2607F', at, turn, s * 1.3, s, s * 1.3); });
      return [[plain(fine), DOUGH().ring], [ice.g, sugar('#FF8FB0')], ...loose(k)];
    },
    cake: fine => [[sheet(fine ? 72 : 36, fine ? 26 : 14, (u, s) => { const v = s * TAU; return skin(u, v, .012 - .030 * hill(v, 1.62 + .10 * Math.sin(u * 3), .13) * (.6 + .4 * Math.sin(u * 5 + 1))); }), DOUGH().cake]],
    old(fine) {            // craggy petals around a deep crack, with sugar on the ridges
      const petal = (u, n, off) => Math.abs(Math.sin(u * n / 2 + off + .34 * Math.sin(u * 2 + off) + .20 * Math.sin(u * 5))) ** .42, lift = (u, v) => {
        const p = petal(u, 7, .4), q = petal(u, 6, 1.3), rough = noise3(Math.cos(u) * 6, v * 2.2, Math.sin(u) * 6);
        return hill(v, .62, .40) * (.010 + .062 * p) - (1 - p) ** 2 * .050 * hill(v, .70, .60) - .070 * hill(v, 1.36 + .06 * Math.sin(u * 5), .15) + hill(v, 2.10, .40) * (.008 + .040 * q) - (1 - q) ** 2 * .030 * hill(v, 2.1, .4) + .012 * rough;
      }, turn = v => v > Math.PI ? v - TAU : v;
      const [light, mid, dark, ice] = ['#F4CB8C', '#C27C38', '#8E4B1C', '#FFF6E6'].map(rgb), g = sheet(fine ? 132 : 60, fine ? 44 : 20, (u, s) => { const v = turn(s * TAU); return skin(u, v, lift(u, v)); });
      const paint = (old ||= canvasTex(640, 320, (c, w, h) => {
        const img = c.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const u = (x + .5) / w * TAU, v = turn((1 - (y + .5) / h) * TAU), d = lift(u, v), [X, Y, Z] = skin(u, v), n = noise3(X * 11 + 2, Y * 11, Z * 11) + .45 * noise3(X * 27, Y * 27 + 4, Z * 27); let col = d < 0 ? mix(mid, light, soft(0, .045, -d)) : mix(mid, dark, soft(.005, .060, d));
          if (v > -.5) col = mix(col, ice, (.14 + .66 * soft(-.02, .30, n)) * soft(-.5, .15, v) * (1 - .5 * soft(2.4, 2.9, v)));
          img.data.set([col[0], col[1], col[2], 255], (y * w + x) * 4);
        }
        c.putImageData(img, 0, 0);
      }, { repeat: [1, 1] }));
      return [[g, sugar('#FFFFFF', { map: paint, roughness: .46, clearcoat: .6, clearcoatRoughness: .28 })]];
    },
    sprinkles(fine) {
      const ice = icing(fine, { seed: 21 }), k = new Kit(); let i = 0;
      scatter(fine ? 92 : 38, 11, ice, [.18, 2.7], (at, n, turn) => stick(k, sprinkle, RAINBOW[i++ % 7], at, turn, fine ? 1 : 1.3));
      return [[plain(fine), DOUGH().ring], [ice.g, sugar('#FFFAF0')], ...loose(k)];
    },
    blueberry(fine) {
      const ice = icing(fine, { seed: 27 }), k = new Kit(), q = seeded(3);
      for (let i = 0; i < 9; i++) {
        const u = i / 9 * TAU + q() * .35, v = i % 3 === 1 ? 2.05 + q() * .3 : .52 + q() * .42, n = facing(u, v), s = .040 + q() * .012, at = new THREE.Vector3(...skin(u, v, ice.top + s * .30)), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        stick(k, berry, '#3B4A97', at, turn, s, s * .92, s); if (fine) stick(k, SHAPE.ring(.34, .13, 9, 5), '#26306B', at.clone().addScaledVector(n, s * .86), turn, s, s, s, 'matte');
      }
      scatter(fine ? 26 : 12, 17, ice, [.2, 2.8], (at, n, turn, q) => { const s = .009 + q() * .012; stick(k, flake, '#4E4AA6', at, turn, s * 1.4, s * .8, s * 1.4); });
      return [[plain(fine), DOUGH().berry], [ice.g, sugar('#8E86EA')], ...loose(k)];
    },
    maple(fine) {          // the color of coffee with cream, and a zigzag of dark maple syrup
      const ice = icing(fine, { seed: 33 }), k = new Kit(), n = 11, zig = []; for (let i = 0; i < n * 2; i++) zig.push(skin((i + .5) / (n * 2) * TAU, i % 2 ? .46 : 2.45, ice.top + .004));
      const line = []; for (let i = 0; i < zig.length; i++) { const u0 = (i + .5) / (n * 2) * TAU, u1 = (i + 1.5) / (n * 2) * TAU, [a, b] = i % 2 ? [.46, 2.45] : [2.45, .46]; for (let j = 0; j < 6; j++) line.push(skin(lerp(u0, u1, j / 6), lerp(a, b, j / 6), ice.top + .004)); }
      k.add(SHAPE.pipe(line, .0125, fine ? 330 : 130, fine ? 6 : 4, true), '#7A3D17', 'gloss');
      return [[plain(fine), DOUGH().ring], [ice.g, sugar('#C98A4C')], ...loose(k)];
    },
    fritter(fine) {        // no hole: a lumpy cake of dough, cinnamon and apple, with sugar in the cracks
      const lump = (x, y, z) => .60 * (1 - 2 * Math.abs(noise3(x * 4.2 + 8, y * 4.2, z * 4.2))) + .30 * (1 - 2 * Math.abs(noise3(x * 9, y * 9 + 5, z * 9))), at = (u, s) => {
        const v = (s - .5) * Math.PI, c = Math.cos(v) ** .62, y = Math.sign(v) * Math.abs(Math.sin(v)) ** .80, x = Math.cos(u) * c, z = Math.sin(u) * c, r = 1 + .045 * Math.sin(u * 3 + 1) + .035 * Math.sin(u * 5), d = lump(x * .5, y * .19, z * .5);
        return [x * r * (.440 + .052 * d), y * (.150 + .036 * d), z * r * (.440 + .052 * d)];
      };
      const [crust, warm, icy, spice] = ['#A35A25', '#D5924A', '#FFF4DE', '#74391A'].map(rgb), g = sheet(fine ? 120 : 56, fine ? 48 : 24, at, (u, s) => {
        const [x, y, z] = at(u, s), d = lump(x, y, z), n = noise3(x * 13 + 4, y * 13, z * 13); let col = d > .1 ? mix(warm, crust, soft(.1, .75, d)) : mix(warm, icy, soft(.1, -.22, d) * .92); if (n > .30) col = mix(col, spice, soft(.30, .52, n) * .55); return hexOf(col);
      });
      const k = new Kit(), q = seeded(12), fruit = SHAPE.box(1, .70, .78, .20, 2), peel = SHAPE.box(1.03, .20, .81, .09, 2);
      for (let i = 0; i < 9; i++) {          // pieces of apple with the red peel still on, cooked right in
        const u = i / 9 * TAU + q() * .4, s = i % 3 === 2 ? .84 : .64 + q() * .08, p = new THREE.Vector3(...at(u, s)).multiplyScalar(.945), n = p.clone().multiply(new THREE.Vector3(1, 5, 1)).normalize(), t = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((q() - .5) * .9, q() * TAU, (q() - .5) * .9))), w = .098 + q() * .026;
        stick(k, fruit, '#FFF0B8', p, t, w); stick(k, peel, '#D8392F', p.clone().add(new THREE.Vector3(0, w * .36, 0).applyQuaternion(t)), t, w);
      }
      return [[g, sugar('#FFFFFF', { vertexColors: true, roughness: .42, clearcoat: .8, clearcoatRoughness: .2 })], ...loose(k)];
    },
    oreo(fine) {
      const ice = icing(fine, { seed: 41 }), k = new Kit(), q = seeded(6);
      scatter(fine ? 60 : 30, 23, ice, [.18, 2.8], (at, n, turn, q) => { const s = (.010 + q() ** 2 * .024) * (fine ? 1 : 1.2); stick(k, flake, q() > .2 ? '#2B2022' : '#43302F', at, turn, s * 1.2, s * .8, s * 1.2, 'matte'); });
      for (let i = 0; i < 4; i++) {          // half cookies, tucked into the icing
        const u = i / 4 * TAU + .5, v = .80 + q() * .15, at = new THREE.Vector3(...skin(u, v, .004)), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.30 + q() * .5, Math.PI / 2 - u + (q() - .5) * .9, (q() - .5) * .5, 'YXZ'));
        const lay = (z, shape, c, f) => stick(k, shape, c, at.clone().add(new THREE.Vector3(0, 0, z).applyQuaternion(turn)), turn, 1, 1, 1, f);
        lay(-.024, wedge, '#33262A', 'matte'); lay(0, cream, '#FFFDF6', 'matte'); lay(.024, wedge, '#33262A', 'matte');
      }
      return [[plain(fine), DOUGH().cocoa], [ice.g, sugar('#FCF8F2')], ...loose(k)];
    },
  };

  const made = {}, layers = (id, fine) => made[id + fine] ||= MAKE[id](fine);

  // one donut. Every one in a stack is turned a little, so no two look copied.
  function piece(id, i = 0) {
    const g = new THREE.Group(), d = new THREE.Group(); d.rotation.y = i * 2.4 + 1.2;
    layers(id, true).forEach(([shape, finish], n) => { const m = new THREE.Mesh(shape, finish); m.castShadow = n < 2 && !finish.transparent; m.receiveShadow = true; d.add(m); });
    g.add(d);
    return g;
  }

  // the donuts on a tray: [x, z, size, lean], leaning back on each other so their tops face the front
  function pile(id, spots) {
    const g = new THREE.Group(), q = seeded(id.length * 7 + id.charCodeAt(0));
    const at = spots.map(([x, y, z, size, lean]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, 0, (q() - .5) * .10)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q() * TAU, 0))), new THREE.Vector3(size, size, size)));
    layers(id, false).forEach(([shape, finish], n) => { const m = new THREE.InstancedMesh(shape, finish, at.length); at.forEach((a, i) => m.setMatrixAt(i, a)); m.castShadow = n === 0; m.receiveShadow = true; m.computeBoundingSphere?.(); g.add(m); });
    return g;
  }

  /* ---- What the stack stands on: a plate that goes home with the customer, and a cake stand that stays ---- */

  function plate() {
    const k = new Kit();
    k.add(SHAPE.spin([[0, -.012], [.36, -.012], [.40, 0], [.60, .034], [.612, .046], [.60, .052], [.40, .020], [0, .014]], 56), '#FFFFFF', 'gloss'); k.add(SHAPE.ring(.578, .011, 56, 6), PAL.red, 'gloss', 0, .047, 0);
    const g = k.build(); g.position.y = SEAT - TUBE * FLAT - .020; const out = new THREE.Group(); out.add(g);
    return out;
  }
  function stand() {
    const k = new Kit(), top = SEAT - TUBE * FLAT - .035;
    k.add(SHAPE.spin([[0, 0], [.30, 0], [.315, .012], [.30, .030], [.20, .055], [.085, .095], [.062, .15], [.075, .19], [.062, .23], [.10, top - .055], [.30, top - .030], [.47, top - .016], [.485, top], [0, top]], 56), PAL.egg, 'gloss');
    k.add(SHAPE.ring(.083, .017, 32, 8), '#FFFFFF', 'gloss', 0, .19, 0);
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; k.add(SHAPE.ball(.028, 9, 7), '#FFFFFF', 'gloss', Math.cos(a) * .475, top - .030, Math.sin(a) * .475); }          // a beaded edge, like Grandma's
    return k.build();
  }

  /* ---- The photo booth ---------------------------------------------------- */

  let renderer, booth, lens, after;
  function init(r, env, redraw) {
    renderer = r; after = redraw;
    booth = new THREE.Scene(); booth.environment = env;
    const sun = new THREE.DirectionalLight('#FFFFFF', 1.60); sun.position.set(-3, 5, 6); booth.add(sun);
    const fill = new THREE.DirectionalLight('#FFE7C4', .40); fill.position.set(4, 1, 3); booth.add(fill);
    lens = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
  }
  // it stands back just far enough to fit the whole thing. tilt is how far down we look on it.
  function portrait(thing, tilt, w, h) {
    const turn = new THREE.Group(); turn.rotation.x = tilt; turn.add(thing);
    const box = new THREE.Box3().setFromObject(turn, true), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), far = box.max.z + 3, half = Math.max(size.y / 2, size.x / 2 * h / w) * 1.05;
    booth.add(thing);
    lens.left = -half * w / h; lens.right = -lens.left; lens.top = half; lens.bottom = -half;
    lens.position.set(mid.x, mid.y * Math.cos(tilt) + far * Math.sin(tilt), far * Math.cos(tilt) - mid.y * Math.sin(tilt)); lens.rotation.set(-tilt, 0, 0); lens.updateProjectionMatrix();
    const px = renderer.getPixelRatio(), all = renderer.getSize(new THREE.Vector2()), cw = Math.min(w, all.x), ch = Math.min(h, all.y);
    renderer.setViewport(0, 0, cw, ch); renderer.setScissor(0, 0, cw, ch); renderer.setScissorTest(true);
    renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(booth, lens);
    const out = document.createElement('canvas'); out.width = Math.round(cw * px); out.height = Math.round(ch * px);
    out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - out.height, out.width, out.height, 0, 0, out.width, out.height);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, all.x, all.y); booth.remove(thing); after();
    return out;
  }

  // a stack on its plate, for pictures and for Izzy to hold up at the front door
  function stack(ids) {
    const g = new THREE.Group(), p = plate(); p.position.y = -LIFT; g.add(p);          // (measured from the bottom of the plate)
    ids.forEach((id, i) => { const d = piece(id, i); d.position.y = SEAT - LIFT + i * STEP; g.add(d); });
    return g;
  }

  return { init, piece, pile, plate, stand, stack, portrait, sprinkle, RAINBOW, STEP, SEAT, LIFT, R, known: id => !!MAKE[id] };
})();
