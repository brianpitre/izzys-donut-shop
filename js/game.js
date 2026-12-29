/* =====================================================================
   GAME: the shop, the people in it, the days and the piggy bank.

   What a customer asks for, the stacking and the counting are all in
   towers.js. This file opens the shop, walks people in and out, moves
   the camera, remembers how far she's come, and sells the decorations.
   ===================================================================== */

const Game = (() => {
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const dollars = n => `$${(n / 100).toFixed(2)}`, cents = n => n < 100 ? `${n}¢` : dollars(n);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randInt(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const GOODS = SETTINGS.decorations.filter(d => Decor.known(d.id));
  const AISLE = 1.2, STREET = -5.5;          // where Izzy works, and where customers come from

  /* ---- What gets remembered between visits ---------------------------- */

  const KEY = 'izzys-donut-shop', save = { day: 1, step: 0, bank: 0, sound: true, music: true, decor: {} };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
  const whole = (n, least) => Number.isFinite(n) && n >= least ? Math.floor(n) : least;          // (anything odd in there goes back to how it starts)
  save.day = whole(save.day, 1); save.step = whole(save.step, 0); save.bank = whole(save.bank, 0); if (!save.decor || typeof save.decor !== 'object') save.decor = {};
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

  /* ---- The state of play ------------------------------------------------ */

  let mode = 'loading';            // loading, title, card, open, closing, paused, decor
  let clock = 0;
  let people = [];                 // everyone in the shop
  let flights = [], timers = [];   // donuts in the air, and things that happen a little later
  const after = (t, fn) => timers.push({ t, fn });

  /* =====================================================================
     THE STAGE: the camera, and the sizes of things
     ===================================================================== */

  const EYE = 26;                  // how wide the lens is
  let W = 1, H = 1, renderer, scene, camera, sun, set, izzy, held, ring;
  const sets = {}, view = {};
  let swoop = 0, swoopTo = 0;      // 0 is the start screen, 1 is inside the shop
  let lean = 1;                    // 1 is the view for playing, 0 looks down on the whole shop for decorating

  const tmp = new THREE.Vector3();
  const onScreen = (x, y, z, cam = camera) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };

  // for decorating: the closest camera that shows the whole shop, from the high shelf (or the top of the sign) down to where the case
  // begins, with enough left over at the bottom for the decorations
  function fitShop(name) {
    const P = PLANS[name], tilt = 57 * Math.PI / 180, cam = new THREE.PerspectiveCamera(EYE, W / H, .1, 160), foot = H - (name === 'wide' ? clamp(H * .335, 132, 330) : Math.max(H * .40, Math.min(250, H * .47)));
    const look = (d, z) => { cam.position.set(0, Math.sin(tilt) * d, z + Math.cos(tilt) * d); cam.lookAt(0, 0, z); cam.updateMatrixWorld(); };
    const roof = () => name === 'wide' ? onScreen(P.sign.over[0], 3.42, Shop.WALL + .46, cam)[1] : onScreen(0, Shop.SHELF + .40, Shop.WALL + .15, cam)[1];
    const sit = d => { let a = -16, b = 20; for (let i = 0; i < 28; i++) { const m = (a + b) / 2; look(d, m); if (roof() > 6) a = m; else b = m; } look(d, a); return a; };
    let near = 6, away = 90;
    for (let i = 0; i < 26; i++) { const d = (near + away) / 2; sit(d); if (onScreen(-P.halfWidth, Shop.COUNTER, .4, cam)[0] >= 2 && onScreen(0, Shop.BENCH, P.back - .10, cam)[1] <= foot) away = d; else near = d; }
    const z = sit(away);
    return { pos: cam.position.clone(), aim: V(0, 0, z), tilt };
  }

  // the start screen: low and close, Izzy front and center
  function fitTitle() {
    const wide = W > H * 1.05, tilt = 26 * Math.PI / 180;
    const scale = wide ? Math.min(H * .80 / 2.35, W * .46 / 2.2) : Math.min(W * .82 / 2.2, H * .46 / 2.35);
    const d = H / (2 * Math.tan(EYE * Math.PI / 360) * scale);
    const aim = V((wide ? -W * .20 : 0) / scale + (wide ? .15 : .24), PLANS[wide ? 'wide' : 'tall'].step + (wide ? 1.22 : 1.30 - H * .02 / scale), 1.3);
    return { pos: V(aim.x, aim.y + Math.sin(tilt) * d, aim.z + Math.cos(tilt) * d), aim };
  }

  // On a tall screen the sign hangs over the high shelf if there's enough wall up there, as big as it can be. An upright tablet has
  // room under the shelf, beside whoever is ordering, and a small phone has no room at all until it's time to decorate.
  let sign = 'over', hung = '';
  function fitSign(name) {
    if (name === 'wide') return 'over';
    const cam = through(view.math), top = 66, foot = onScreen(0, Shop.SHELF + .42, Shop.WALL + .2, cam)[1], [x, , , tilt] = PLANS[name].sign.over, off = s => .71 * s * Math.sin(-tilt) + .06;
    const edge = (y, s, e) => onScreen(x, y + e * .71 * s * Math.cos(tilt), Shop.WALL + off(s) + e * .71 * s * Math.sin(tilt), cam)[1], wide = s => onScreen(x + 1.78 * s, 4, Shop.WALL + .4, cam)[0] - onScreen(x - 1.78 * s, 4, Shop.WALL + .4, cam)[0];
    for (let s = 1.36; s > .62; s -= .02) {
      if (wide(s) > W - 28) continue;
      let a = 2, b = 9; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (edge(m, s, 1) + edge(m, s, -1) > top + foot) a = m; else b = m; }
      if (edge(a, s, 1) >= top && edge(a, s, -1) <= foot) return [x, a, off(s), tilt, s];
    }
    return W < 500 ? null : 'beside';
  }

  const signSpot = () => set.name === 'tall' && lean <= .5 ? 'under' : sign, hangSign = () => { hung = signSpot(); set.hang(hung || 'over'); };

  function layout() {
    W = $('game').clientWidth || 1; H = $('game').clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, grade[0]));
    renderer.setSize(W, H, false);
    const name = W > H * 1.05 ? 'wide' : 'tall';
    view.shop = fitShop(name); view.title = fitTitle(); view.math = Towers.fit(name);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    if (!set || set.name !== name) {
      if (set) scene.remove(set.group);
      set = sets[name] ||= Shop.build(name);
      scene.add(set.group); dress();
      for (const c of people) if (c.state !== 'leave') standWhereYouShould(c);
    }
    izzy.pos.y = set.plan.step; document.body.classList.toggle('tall', name === 'tall');
    placeCamera(ease(swoop)); sign = fitSign(name); hangSign();
    arrangeShelf(); Towers.layout();
    if (mode === 'open' || mode === 'paused') izzy.pos.x = Towers.standAt();
  }

  const eye = new THREE.Vector3();
  function placeCamera(t, near = ease(lean)) {
    const a = view.title, b = view.shop, m = view.math, sway = calm ? 0 : (1 - t) * Math.sin(clock * .5) * .12;
    camera.position.lerpVectors(a.pos, eye.lerpVectors(b.pos, m.pos, near), t); camera.position.x += sway;
    tmp.lerpVectors(a.aim, eye.lerpVectors(b.aim, m.aim, near), t); camera.lookAt(tmp.x, tmp.y, tmp.z); camera.updateMatrixWorld();
  }
  const through = v => { const c = camera.clone(); c.position.copy(v.pos); c.lookAt(v.aim); c.updateMatrixWorld(); return c; };          // a second camera, standing where the view v would be

  /* ---- Keeping it smooth: if a device struggles, draw a little less ---- */

  const GRADES = [[2, true], [1.5, true], [1.2, true], [1, false]];
  let grade = GRADES[0], pace = { n: -40, sum: 0, first: 0, stop: false };
  function watchPace(ms) {
    if (pace.stop || document.hidden || ms > 250) return;
    if (++pace.n <= 0) return;
    pace.sum += ms;
    if (pace.n < 50) return;
    const avg = pace.sum / pace.n, i = GRADES.indexOf(grade);
    if (i === 0) pace.first = avg;
    if (avg < 24 || i === GRADES.length - 1) pace.stop = true;
    else if (i === 2 && avg > pace.first * .9) { setGrade(0); pace.stop = true; }   // drawing less didn't help, so go back to pretty
    else setGrade(i + 1);
    pace.n = -20; pace.sum = 0;
  }
  function setGrade(i) { grade = GRADES[i]; sun.castShadow = grade[1]; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, grade[0])); renderer.setSize(W, H, false); }

  /* =====================================================================
     CUSTOMERS
     ===================================================================== */

  const folks = [], deck = [];
  function someone() {
    if (!deck.length) deck.push(...shuffle(People.CAST.map((_, i) => i)));
    let k = deck.findIndex(i => !folks[i] || !folks[i].inside); if (k < 0) k = 0;
    const i = deck.splice(k, 1)[0], who = folks[i] ||= new People.Person(People.CAST[i]);
    who.inside = true; who.hop = 0; who.pace = 0; who.aim(0, null); who.aim(1, null); who.setMood('happy');
    if (!who.height) { who.pos.set(0, 0, 0); who.root.updateMatrixWorld(true); who.height = new THREE.Box3().setFromObject(who.skull).max.y; }
    return who;
  }

  function walk(c, points, speed, then) { c.path = points.map(p => [...p]); c.speed = speed; c.then = then; }
  function takeSteps(c, dt) {
    const p = c.who.pos;
    if (!c.path.length) { c.who.pace = 0; return; }
    let go = c.speed * dt;
    while (go > 0 && c.path.length) {
      const [x, z] = c.path[0], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d <= go) { p.x = x; p.z = z; go -= d; c.path.shift(); }
      else { p.x += dx / d * go; p.z += dz / d * go; c.who.turnTo = Math.atan2(dx, dz); go = 0; }
    }
    c.who.pace = c.path.length ? c.speed : 0;
    if (!c.path.length) { const f = c.then; c.then = null; if (f) f(); }
  }
  function standWhereYouShould(c) {     // after the screen turns and the shop changes shape
    const [x, z] = c.spot(), f = c.then;
    c.path = []; c.then = null; c.who.pos.set(x, 0, z); c.who.turnTo = 0; if (f) f();
  }
  function headOut(c, path, speed) {
    const door = set.plan.door;
    c.state = 'leave';
    walk(c, [...path, [door, -3.4], [door, STREET - .6]], speed, () => {
      scene.remove(c.who.root); c.who.inside = false; dropTreats(c);
      if (c.word) c.word.remove();
      people = people.filter(o => o !== c);
    });
  }
  const dropTreats = c => { c.carry.forEach(m => scene.remove(m)); c.carry = []; };

  function speak(c, text) {
    if (c.word) c.word.remove();
    c.word = el('div', 'word'); c.word.textContent = text; $('tags').append(c.word);
    const w = c.word; after(1.9, () => { w.remove(); if (c.word === w) c.word = null; });
  }

  // where somebody holds their plate: up on one hand while they stand there, and in front of them with both hands when they walk
  const plateSide = () => set.name === 'tall' ? -1 : 1;
  function inHand(c) {
    const s = c.who.size, a = c.who.yaw, f = c.front || 0, x = .78 * (1 - f) * s * plateSide(), z = lerp(.26, .56, f) * s;
    return V(c.who.pos.x + Math.cos(a) * x + Math.sin(a) * z, lerp(Math.max(1.0, 1.05 * s), .74 * s, f) + c.who.body.position.y, c.who.pos.z - Math.sin(a) * x + Math.cos(a) * z);
  }
  function stepCustomer(c, dt) {
    c.who.look.lookUp = view.math.lookUp;
    takeSteps(c, dt); c.who.animate(dt); c.front = clamp((c.front || 0) + (c.who.pace ? 5 : -5) * dt, 0, 1);
    for (const m of c.carry) {
      const at = inHand(c), s = c.who.size, a = c.who.yaw, rim = side => V(at.x + Math.cos(a) * .31 * s * side, at.y - .01, at.z - Math.sin(a) * .31 * s * side);
      m.position.copy(at); m.rotation.set(0, 0, 0);
      if (c.front > .5) { c.who.aim(0, rim(-1)); c.who.aim(1, rim(1)); } else { const hand = plateSide() > 0 ? 1 : 0; c.who.aim(1 - hand, null); at.y -= .10 * s; c.who.aim(hand, at); }
    }
  }

  /* =====================================================================
     IZZY
     ===================================================================== */

  let sayFor = 0;
  function izzySays(text) { $('say').textContent = text; $('say').hidden = false; sayFor = 1.4 + text.length * .035; }

  function stepIzzy(dt) {
    izzy.vx = 0;
    if (mode !== 'title') { const dx = (mode === 'decor' ? 0 : Towers.standAt()) - izzy.pos.x; izzy.vx = clamp(dx * 7, -7, 7); izzy.pos.x += izzy.vx * dt; }
    izzy.feel = Math.max(0, (izzy.feel || 0) - dt);
    if (!izzy.feel && mode !== 'title') izzy.setMood('happy');
    izzy.reachFor = Math.max(0, (izzy.reachFor || 0) - dt); if (!izzy.reachFor && mode !== 'title') izzy.aim(0, null);
    izzy.animate(dt); izzy.tool.visible = mode !== 'title';          // (she puts her tongs down to wave)
    // at the front door she holds up a plate of donuts
    held.position.set(izzy.pos.x + .86, izzy.pos.y + 1.12 + izzy.body.position.y, izzy.pos.z + .34); held.rotation.set(-.10, 0, calm ? 0 : Math.sin(clock * 1.7) * .035); held.scale.setScalar(.60);
    izzy.aim(1, held.children.length ? V(held.position.x, held.position.y - .05, held.position.z) : izzy.point || null);
  }
  function show(thing) { held.clear(); if (thing) held.add(thing); }

  function showCash([x, y], html) {
    const cash = el('div', 'cash', html); cash.style.left = `${clamp(x, 70, W - 70)}px`; cash.style.top = `${y}px`; $('tags').append(cash); after(1.5, () => cash.remove());
  }

  /* ---- Things in the air: size and tip are how big and how tilted it starts out, land is how tilted it ends up ---- */

  function fly(m, from, to, time, { size = 1, from: size0 = size, high = .6, tip = 0, land = 0, stay, done } = {}) {
    m.position.copy(from); m.scale.setScalar(size0); m.rotation.set(tip, 0, 0); scene.add(m);
    flights.push({ m, from: from.clone(), to, t: 0, time, size, size0, high, tip, land, stay, done });
  }
  function stepFlights(dt) {
    for (const f of [...flights]) {
      f.t = Math.min(1, f.t + dt / f.time);
      const t = f.t, at = typeof f.to === 'function' ? f.to() : f.to;
      f.m.position.lerpVectors(f.from, at, t); f.m.position.y += Math.sin(t * Math.PI) * f.high;
      f.m.scale.setScalar(lerp(f.size0, f.size, t)); f.m.rotation.x = lerp(f.tip, f.land, t); f.m.rotation.z = Math.sin(t * Math.PI) * (f.stay ? .10 : .30);
      if (t >= 1) { flights = flights.filter(o => o !== f); if (!f.stay) scene.remove(f.m); if (f.done) f.done(); }
    }
  }

  // little hearts that float up from happy people
  const bits = [];
  let heartShape, heartInks;
  function floatHearts(x, y, z, n) {
    for (let i = 0; i < (calm ? 3 : n); i++) {
      const b = bits.find(b => b.t >= 1) || bits[bits.push({ m: new THREE.Mesh(heartShape, heartInks[bits.length % 3]), t: 1 }) - 1];
      Object.assign(b, { t: 0, x: x + (Math.random() - .5) * .9, y, z: z + .3, drift: (Math.random() - .5) * .9, up: 1.1 + Math.random() * .8, late: i * .05, size: .10 + Math.random() * .10 }); scene.add(b.m);
    }
  }
  function stepHearts(dt) {
    for (const b of bits) if (b.t < 1) {
      if ((b.late -= dt) > 0) { b.m.scale.setScalar(.001); continue; }
      b.t = Math.min(1, b.t + dt / 1.2);
      b.m.position.set(b.x + b.drift * b.t, b.y + b.up * ease(b.t), b.z); b.m.rotation.set(-.6, 0, Math.sin(b.t * 9) * .3); b.m.scale.setScalar(b.size * Math.sin(Math.PI * Math.min(1, b.t * 1.02 + .02)) * 2);
      if (b.t >= 1) scene.remove(b.m);
    }
  }

  /* ---- Words over people's heads ---- */

  function placeWords(dt) {
    const put = (e, [x, y], roof) => { const half = e.offsetWidth / 2 + 6; e.style.transform = `translate(${clamp(x, half, W - half).toFixed(1)}px,${Math.max(roof, y).toFixed(1)}px) translate(-50%,-100%)`; };
    for (const c of people) if (c.word) put(c.word, onScreen(c.who.pos.x, c.who.height + .40, c.who.pos.z), 96);
    if (sayFor > 0) { sayFor -= dt; put($('say'), onScreen(izzy.pos.x, izzy.pos.y + 2.52, izzy.pos.z), 0); if (sayFor <= 0) $('say').hidden = true; }
  }

  // The pointer that shows new players what comes next. It keeps quiet until nobody has tapped anything for a good while, so there's always time to work it out first.
  let pointing = '', puzzle = '', waited = 0;
  function pointTheWay(dt) {
    const todo = mode === 'open' ? Towers.advice() : null, key0 = todo ? [todo.text, todo.at, todo.c && todo.c.n].join() : '';
    if (key0 !== puzzle) { puzzle = key0; waited = 0; } else waited += dt;
    const rookie = Towers.day === 1 && people.some(c => c.n < 2 && c.state !== 'leave');
    const a = todo && waited >= SETTINGS.hintAfter[rookie ? 'first' : 'later'] ? todo : null, h = $('hint');
    ring.visible = !!(a && a.ring);
    if (!a) { if (pointing) { h.hidden = true; pointing = ''; } return; }
    if (a.ring) { const s = a.ring, big = 1 + .03 * Math.sin(clock * 6); ring.position.set(s.x, s.y + .03, s.z); ring.rotation.x = Shop.slopeOf(set.plan); ring.scale.set((s.w + .07) * big, 1, (s.d + .07) * big); }
    const [x, y] = a.spot, up = !!a.up, key = a.text + up;
    if (key !== pointing) { pointing = key; h.className = up ? 'up' : ''; h.querySelector('span').textContent = a.text; h.hidden = false; Sound.say(a.text); }
    const half = h.querySelector('span').offsetWidth / 2 + 8, at = clamp(x, half, W - half); h.style.transform = `translate(${at.toFixed(1)}px,${y.toFixed(1)}px)`; h.style.setProperty('--lean', `${clamp(x - at, 34 - half, half - 34).toFixed(1)}px`);
  }

  /* =====================================================================
     THE DAY: the numbers on top, and starting over
     ===================================================================== */

  function showHud() {
    $('dayname').textContent = `Day ${Towers.day}`; $('togo').textContent = Towers.left ? `${Towers.left} to go` : 'All served';
    $('till').textContent = dollars(Towers.money);
  }

  function clearShop() {
    for (const c of people) { if (c.word) c.word.remove(); dropTreats(c); scene.remove(c.who.root); c.who.inside = false; }
    flights.forEach(f => scene.remove(f.m));
    people = []; flights = []; timers = []; show(null);
    izzy.cheer = false; izzy.setMood('happy'); izzy.feel = 0; $('hint').hidden = $('say').hidden = true; sayFor = 0; pointing = ''; ring.visible = false;
    document.querySelectorAll('.cash, .word').forEach(e => e.remove());
    Towers.clear();
  }

  function startOver() {
    const back = () => { closeCard(); mode = 'title'; };
    openCard({ band: 'Start over', name: 'Go back to day 1?', body: '<p>Izzy can keep her money and her decorations, or you can erase it all.</p>', buttons: [
      ['Never mind', back],
      ['Day 1, and keep everything', () => { back(); Object.assign(save, { day: 1, step: 0 }); keep(); toTitle(); }, 'quiet'],
      ['Erase everything', () => { back(); Object.assign(save, { day: 1, step: 0, bank: 0, decor: {} }); keep(); dress(); toTitle(); }, 'quiet'],
    ] });
  }

  /* =====================================================================
     DECORATING: what the money is for
     ===================================================================== */

  const shown = id => save.decor[id] === 1, owned = id => save.decor[id] !== undefined;
  const wanted = () => GOODS.filter(d => !owned(d.id));
  let leaveShelf = null;                   // where to go when she's done

  // put out everything she owns and hasn't put away
  function dress() {
    set.decor ||= {};
    for (const { id } of GOODS) {
      if (shown(id) && !set.decor[id]) set.decor[id] = Decor.put(id, set);
      const d = set.decor[id]; if (!d) continue;
      d.on = shown(id); if (d.on) set.group.add(d.group); else set.group.remove(d.group);
    }
  }

  // the end-of-day buttons: decorating comes first when there's enough money for something
  function withDecorating(go, other, then) {
    const rich = wanted().some(d => d.price <= save.bank), shop = ['Decorate the shop', () => { closeCard(); decorate(then); }, rich ? 'big' : 'quiet'];
    return rich ? [shop, [go[0], go[1], 'soft'], other] : [go, shop, other];
  }

  function decorate(then) {
    clearShop(); mode = 'decor'; leaveShelf = then; swoopTo = 1; izzy.pos.x = 0; izzy.turnTo = 0;
    $('title').hidden = $('hud').hidden = true; $('shopping').hidden = false; stockShelf(); arrangeShelf(); Sound.music(save.music, 84);
    $('done').focus({ preventScroll: true });
  }
  function doneDecorating() { if (mode !== 'decor') return; Sound.start(); Sound.tap(); Sound.music(false); $('shopping').hidden = true; mode = 'card'; leaveShelf(); }

  const pictures = {}, pictureOf = id => pictures[id] ||= Decor.picture(id, 150, 150);
  function stockShelf() {
    $('shelf').replaceChildren(...GOODS.map(d => {
      const b = el('button', 'good', `<span class="shot"></span><span class="name">${d.name}</span><span class="price"><i></i><b></b></span>`), art = pictureOf(d.id), cv = el('canvas');
      cv.width = art.width; cv.height = art.height; cv.getContext('2d').drawImage(art, 0, 0); b.querySelector('.shot').append(cv);
      b.type = 'button'; b.dataset.id = d.id; b.addEventListener('click', () => choose(d, b));
      return b;
    }));
    priceShelf();
  }
  function priceShelf() {
    $('bank').querySelector('b').textContent = dollars(save.bank); $('bank').setAttribute('aria-label', `${dollars(save.bank)} in the piggy bank`);
    for (const b of $('shelf').children) {
      const d = GOODS.find(d => d.id === b.dataset.id), has = owned(d.id), out = shown(d.id), can = !has && d.price <= save.bank;
      b.className = `good ${out ? 'out' : has ? 'away' : can ? 'can' : 'soon'}`;
      b.querySelector('b').textContent = out ? 'Got it!' : has ? 'Put back' : cents(d.price);
      b.querySelector('i').style.width = `${has ? 0 : Math.min(100, save.bank / d.price * 100)}%`;
      b.setAttribute('aria-label', out ? `${d.name}, in the shop. Tap to put away.` : has ? `${d.name}, put away. Tap to put it out.` : `${d.name}, ${cents(d.price)}. ${can ? 'Tap to buy.' : `You need ${cents(d.price - save.bank)} more.`}`);
    }
  }
  function choose(d, b) {
    if (mode !== 'decor') return;
    if (owned(d.id)) { save.decor[d.id] = shown(d.id) ? 0 : 1; keep(); dress(); Sound.put(); if (shown(d.id)) set.decor[d.id].grow(); return priceShelf(); }
    if (d.price > save.bank) { izzySays(`${cents(d.price - save.bank)} more to go!`); Sound.no(); b.animate?.([{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: calm ? 0 : 220, iterations: 2 }); return; }
    save.bank -= d.price; save.decor[d.id] = 1; keep(); dress(); set.decor[d.id].grow(); priceShelf();
    Sound.buy(); izzySays(pick(SETTINGS.decorWords)); izzy.setMood('joy'); izzy.feel = 1.6; izzy.hop = .75;
    for (const [x, y, z] of set.decor[d.id].spots.slice(0, 5)) floatHearts(x, y + .3, z, set.decor[d.id].spots.length > 1 ? 4 : 12);
  }

  // the shelf covers the donut case, and shows everything at once as big as it can
  const pen = document.createElement('canvas').getContext('2d');
  function arrangeShelf() {
    const back = set.plan.back, tray = Math.round(H - onScreen(0, Shop.BENCH, back - .10, through(view.shop))[1]), slim = tray < 200, n = GOODS.length, wide = W - (slim ? 138 : 20), high = tray - (slim ? 16 : 74);
    pen.font = '800 100px "Nunito", sans-serif'; const em = t => pen.measureText(t).width / 100, type = cols => clamp((wide / cols - 8) * .125, 11.5, 18), room = cols => wide / cols - 14;
    const print = (name, cols) => Math.min(type(cols), room(cols) / Math.max(...name.split(' ').map(em)));          // (a long word gets smaller letters, so it's never cut off)
    const lines = cols => Math.max(...GOODS.map(d => { const p = print(d.name, cols); let n = 1, run = ''; for (const w of d.name.split(' ')) { const t = run ? run + ' ' + w : w; if (run && em(t) * p > room(cols)) { n++; run = w; } else run = t; } return n; }));
    let best = 1, size = 0;          // (as big as they go, but never too narrow for a finger)
    for (let cols = 1; cols <= n && (cols < 3 || wide / cols > 51); cols++) { const s = Math.min(wide / cols - 8, high / Math.ceil(n / cols) - 40 - type(cols) * 1.2 * lines(cols)); if (s > size + 1) { size = s; best = cols; } }
    const s = $('shopping'); s.style.setProperty('--tray', `${tray}px`); s.style.setProperty('--cols', best); s.style.setProperty('--rows', Math.ceil(n / best)); s.style.setProperty('--name', `${type(best).toFixed(1)}px`); s.classList.toggle('slim', slim);
    for (const b of $('shelf').children) b.querySelector('.name').style.fontSize = `${print(b.querySelector('.name').textContent, best).toFixed(2)}px`;
  }

  // decorations like to be tapped, too
  function pet(x, y) {
    let best = null, near = 1;
    for (const id in set.decor) if (set.decor[id].on) for (const [a, b, c, r] of set.decor[id].spots) {
      if (!r) continue;
      const [px, py] = onScreen(a, b, c), d = Math.hypot(x - px, y - py) / (onScreen(a + r, b, c)[0] - px);
      if (d < near) { near = d; best = { d: set.decor[id], at: [a, b, c] }; }
    }
    if (!best) return;
    best.d.tickle(); Sound.pet(best.d.id); if (best.d.id === 'cat') floatHearts(best.at[0], best.at[1] + .5, best.at[2], 4);
  }

  /* ---- Cards ---- */

  function openCard({ band, name, body, buttons }) {
    if (mode !== 'paused') mode = 'card';
    const c = $('card'); c.innerHTML = `<p class="band">${band}</p><div class="paper"><h2 id="cardname">${name}</h2>${body}<div class="buttons"></div></div>`;
    for (const [text, go, kind] of buttons) { const b = el('button', kind || 'big', text); b.type = 'button'; b.addEventListener('click', () => { Sound.start(); Sound.tap(); go(); }); c.querySelector('.buttons').append(b); }
    $('veil').hidden = false; $('hud').inert = $('towers').inert = true; c.querySelector('button').focus({ preventScroll: true });
  }
  function closeCard() { $('veil').hidden = true; $('hud').inert = $('towers').inert = false; }

  function pause() {
    if (mode !== 'open') return;
    mode = 'paused'; Sound.music(false); Sound.shush();
    openCard({ band: 'On a break', name: 'Paused', body: '<p>The donuts will stay warm. Take your time.</p>', buttons: [
      ['Keep going', () => { closeCard(); mode = 'open'; Sound.music(save.music); }],
      [save.sound ? 'Turn sound off' : 'Turn sound on', () => { setSound(!save.sound, true); mode = 'open'; pause(); }, 'quiet'],
      [`Start day ${Towers.day} over`, () => { closeCard(); mode = 'card'; Towers.dayCard(Towers.day); }, 'quiet'], ['Back to the front door', () => { closeCard(); toTitle(); }, 'quiet'],
    ] });
  }

  /* ---- The front door ---- */

  const flavor = (id, i) => SETTINGS.flavors.some(f => f.id === id) ? id : SETTINGS.flavors[i % SETTINGS.flavors.length].id;          // (in case somebody takes one off the menu)
  function toTitle() {
    clearShop(); mode = 'title'; swoopTo = 0; $('hud').hidden = true; $('title').hidden = false; Sound.music(false);
    izzy.pos.x = 0; izzy.turnTo = 0; show(Donuts.stack([flavor('chocolate', 1), flavor('strawberry', 2), flavor('blueberry', 6), flavor('sprinkles', 5)]));
    const again = save.day > 1 || save.bank > 0;
    $('play').querySelector('.go').textContent = again ? `Play day ${save.day}` : 'Play';
    $('where').textContent = dollars(save.bank); $('decorate').setAttribute('aria-label', `Decorate the shop. ${dollars(save.bank)} in the piggy bank.`);
    $('extras').hidden = !again;
  }
  function dressTitle() {          // two and three donuts, to match the numbers beside them
    const a = flavor('strawberry', 2), b = flavor('glaze', 0), ink = id => SETTINGS.flavors.find(f => f.id === id).ink, sum = $('play').querySelectorAll('.sum b');
    $('play').querySelector('.art').append(Donuts.portrait(Donuts.stack([a, a, b, b, b]), .22, 108, 164)); sum[0].style.color = ink(a); sum[1].style.color = ink(b);
    $('decorate').prepend($('bank').querySelector('svg').cloneNode(true));
  }

  /* =====================================================================
     RUNNING
     ===================================================================== */

  function step(dt) {
    clock += dt;
    for (const t of [...timers]) if ((t.t -= dt) <= 0) { timers = timers.filter(o => o !== t); t.fn(); }
    for (const c of [...people]) stepCustomer(c, dt);
    if (mode === 'title') { izzy.setMood('happy'); izzy.aim(0, V(izzy.pos.x - 1.55, izzy.pos.y + 2.12 + (calm ? 0 : Math.sin(clock * 5.2) * .30), izzy.pos.z + .30)); }
    stepIzzy(dt); stepFlights(dt); stepHearts(dt); Towers.step(dt);
    set.door.want = people.some(c => Math.abs(c.who.pos.z - Shop.WALL) < 1.35) ? 1 : 0;
    for (const s of set.stations) {
      s.pop = Math.max(0, s.pop - dt * 5); s.glow = lerp(s.glow, s === over ? 1 : 0, Math.min(1, dt * 14));
      s.group.scale.setScalar(1 + .06 * Math.sin(s.pop * Math.PI) + .03 * s.glow);
    }
    set.animate(dt, clock);
    for (const id in set.decor) if (set.decor[id].on) set.decor[id].move(dt, clock);
  }

  function render() { renderer.render(scene, camera); }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const ms = now - last, dt = Math.min(.05, ms / 1000 || 0); last = now;
    watchPace(ms);
    if (mode !== 'paused') step(dt);
    swoop = calm ? swoopTo : swoopTo > swoop ? Math.min(swoopTo, swoop + dt / 1.25) : Math.max(swoopTo, swoop - dt / 1.0);
    const low = mode === 'decor' ? 0 : 1; lean = calm || swoop < .02 ? low : clamp(lean + Math.sign(low - lean) * dt / .9, Math.min(lean, low), Math.max(lean, low));
    izzy.look.lookUp = lerp(0, lerp(.58, view.math.lookUp, ease(lean)), ease(swoop));          // (face level with the camera at the front door, tipped up when it looks down from above)
    // the sign on the wall and the names on the trays wait until the camera is inside the shop, so they never sit behind the title
    const up = clamp((swoop - .45) / .4, 0, 1), grow = up * (2 - up), pop = (m, g) => { m.visible = g > .001; m.scale.setScalar(Math.max(.001, g * (m.userData.size || 1))); };
    if (signSpot() !== hung) hangSign();
    for (const m of set.signs) pop(m, !hung ? 0 : set.name === 'tall' ? grow * Math.abs(2 * ease(lean) - 1) : grow);
    for (const m of set.labels) pop(m, grow * ease(lean));
    placeCamera(ease(swoop)); render();
    if (mode !== 'paused') { placeWords(dt); Towers.place(); pointTheWay(dt); }
    Sound.band();
  }

  let over = null;                 // the tray under the mouse

  const ICON = {
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4z"/><path class="line" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>',
    quiet: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4z"/><path class="line" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>',
  };
  function setSound(on, tapped) {
    save.sound = save.music = on; keep(); Sound.set(on, on);
    if (on && tapped) { Sound.start(true); Sound.tap(); if (mode !== 'title') Sound.say('Sound on!'); }        // switching it back on starts the speakers over from scratch
    for (const b of document.querySelectorAll('.mute')) { b.innerHTML = on ? ICON.sound : ICON.quiet; b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); }
    if (mode === 'open') Sound.music(on);
  }

  // everything the stacking game borrows from the shop
  const lend = () => Towers.join({
    EYE, STREET, calm, save, keep, cents, dollars, shuffle, after, onScreen, someone, walk, headOut, inHand, speak, fly, floatHearts, showCash, izzySays, showHud, clearShop, openCard, closeCard, withDecorating, lens: through,
    get W() { return W; }, get H() { return H; }, get set() { return set; }, get scene() { return scene; }, get izzy() { return izzy; }, get view() { return view; }, get people() { return people; },
    get mode() { return mode; }, set mode(m) { mode = m; },
    begin() { $('title').hidden = true; $('hud').hidden = false; swoopTo = 1; }, touched() { waited = 0; },
  });

  function listen() {
    const area = $('game'), spotOf = e => { const r = area.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    $('stage').addEventListener('pointerdown', e => { e.preventDefault(); const at = spotOf(e); if (mode === 'open' && Towers.press(...at)) return; if (/open|title|decor/.test(mode)) pet(...at); });
    $('stage').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const hit = mode === 'open' ? Towers.under(...spotOf(e)) : null; over = hit?.s || null; $('stage').style.cursor = hit ? 'pointer' : ''; });
    $('stage').addEventListener('pointerleave', () => { over = null; });
    // every finished tap also wakes the speakers; on a touch screen, just putting a finger down doesn't count
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, e => { if (type !== 'pointerdown' || e.pointerType === 'mouse') Sound.start(); }, { capture: true, passive: true });
    addEventListener('keydown', e => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && mode === 'open') pause(); else if (e.key === 'Escape') doneDecorating();
      if (e.key === 'm' || e.key === 'M') setSound(!save.sound, true);
      if (/^\d$/.test(e.key) && mode === 'open') Towers.answer(+e.key || 10);       // 0 is for 10
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); Sound.hush(document.hidden); });
    document.addEventListener('contextmenu', e => { if (e.target.closest('#stage, #tags')) e.preventDefault(); });
    $('pause').innerHTML = ICON.pause; $('pause').addEventListener('click', pause);
    for (const b of document.querySelectorAll('.mute')) b.addEventListener('click', () => setSound(!save.sound, true));
    $('play').addEventListener('click', () => { Sound.tap(); Towers.dayCard(save.day); });
    $('decorate').addEventListener('click', () => { Sound.tap(); decorate(toTitle); }); $('done').addEventListener('click', doneDecorating);
    $('fresh').addEventListener('click', startOver);
    new ResizeObserver(() => { const w = $('game').clientWidth, h = $('game').clientHeight; if (w && h && (w !== W || h !== H)) { layout(); showHud(); } }).observe($('game'));
  }

  const breathe = () => new Promise(r => setTimeout(r, 0));
  async function open(progress = () => {}) {
    const fonts = Promise.all(['40px Lobster', '700 30px Corben', '800 20px Nunito'].map(f => document.fonts.load(f, 'Izzy’s'))).catch(() => {});          // the signs and the tray names are painted with these
    await Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]);
    renderer = new THREE.WebGLRenderer({ canvas: $('stage'), antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const env = roomReflection(renderer);
    scene = new THREE.Scene(); scene.environment = env; scene.background = new THREE.Color('#FBE6AA');
    camera = new THREE.PerspectiveCamera(EYE, 1, .1, 160);
    sun = Shop.light(scene); Donuts.init(renderer, env, render);
    progress(.35); await breathe();
    izzy = new People.Izzy(); izzy.pos.set(0, 0, AISLE); scene.add(izzy.root);
    held = new THREE.Group(); scene.add(held);
    heartShape = SHAPE.slab(SHAPE.heart(1), .16, .05); heartInks = [PAL.red, PAL.rose, '#FFF6E3'].map(color => std({ color, roughness: .3 }));
    const c = .40, r = .10, frame0 = [[c, -1], [c, 1], [-c, 1], [-c, -1]].flatMap(([x, s], i) => Array.from({ length: 7 }, (_, k) => { const z = s * c, a = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][i] + k / 6 * Math.PI / 2; return [x + Math.cos(a) * r, 0, z + Math.sin(a) * r]; }));
    ring = new THREE.Mesh(SHAPE.pipe(frame0, .036, 96, 8, true), new THREE.MeshBasicMaterial({ color: '#0FA08E' })); ring.visible = false; scene.add(ring);          // the frame that lights up around a tray
    progress(.5); await breathe();
    lend(); layout(); dressTitle(); progress(.8); await breathe();
    listen(); setSound(save.sound);
    toTitle(); step(.016); placeCamera(0); renderer.compile(scene, camera); render(); progress(1);
    requestAnimationFrame(t => { last = t; frame(t); });
    // meet the regulars one at a time while the title is up
    for (let i = 0; i < People.CAST.length; i++) { await new Promise(r => setTimeout(r, 60)); folks[i] ||= new People.Person(People.CAST[i]); }
    for (const d of GOODS) { await new Promise(r => setTimeout(r, 90)); pictureOf(d.id); }        // and photograph the decorations
  }

  return {
    open, step, pause, save,
    // for testing
    get state() { return { mode, izzy: izzy.pos.x, people: people.map(c => ({ state: c.state, n: c.n, x: c.who.pos.x, z: c.who.pos.z })) }; },
    view, face: () => { const v = V(); izzy.skull.getWorldPosition(v); return onScreen(v.x, v.y, v.z); }, start: n => { closeCard(); Towers.dayCard(n); $('card').querySelector('button').click(); },
    up: () => Object.values(set.decor).filter(d => d.on && d.group.parent).map(d => d.id), wild: id => set.decor[id].wild, spot: id => { const [x, y, z] = set.decor[id].spots[0]; return onScreen(x, y, z); },
    get plan() { return set.name; }, get memory() { return renderer.info.memory; }, get stats() { return { ...renderer.info.render, ratio: renderer.getPixelRatio(), grade: GRADES.indexOf(grade) }; },
  };
})();
