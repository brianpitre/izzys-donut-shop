/* =====================================================================
   THE STACKS: what people ask for, stacking it up, and how many that is.

   Adding: a customer asks for 2 Strawberry and 3 Maple. The player taps
   the trays, Izzy stacks the donuts while they count themselves, and
   then the question is how many. Taking away: the stack is already too
   tall, so some come off (Izzy eats the extras), and the question is how
   many are left.

   There's no clock and nobody gets sad. A wrong answer means everybody
   counts the donuts together, and then she tries again.

   The steps, the pay and the flavors are in settings.js.
   ===================================================================== */

const Towers = (() => {
  const M = SETTINGS.math, STEPS = M.steps, { SEAT, STEP, LIFT, R } = Donuts;
  const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const FLAVOR = Object.fromEntries(SETTINGS.flavors.map(f => [f.id, f])), CHOICES = SETTINGS.flavors.map(f => f.id).filter(Donuts.known);
  const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const nameOf = id => FLAVOR[id].name, ink = id => FLAVOR[id].ink, big = w => w[0].toUpperCase() + w.slice(1);          // every number is written in its donut's color

  // Where things go in each floor plan: the customer, the stack, and where Izzy stands (and how far she'll walk from there).
  // tilt is how steeply the camera looks down, big is the size of a stack with room to spare, back is how far it leans away so its side
  // shows from above, and side is the edge of the trays. lookUp is how far everybody tips their face up toward the camera: level when it's low.
  // in and out are how people walk around the stools and the tables. linger is how long somebody with their donuts waits once the
  // next customer is on the way in, so that the two of them pass where there's room.
  const PLACE = {
    wide: { guest: [-2.36, -1.05], tower: [1.92, .12], izzy: [-.02, .34], tilt: 17, big: .92, back: 0, side: 2.95, lookUp: -.06,
      in: [[5.89, -3.4], [5.35, -1.74], [-1.6, -1.74], [-2.1, -1.52]], out: [[-2.36, -1.95], [-1.75, -2.60], [-1.1, -2.90], [-.1, -2.90], [.8, -1.80], [4.5, -1.80], [5.42, -2.7]], linger: 1.25 },
    tall: { guest: [-1.74, -1.05], tower: [1.05, .06], izzy: [-.62, .16], tilt: 40, big: 1.25, back: .20, side: 2.42, lookUp: .42,
      in: [[2.86, -3.4], [2.36, -1.70], [-1.1, -1.70], [-1.5, -1.5]], out: [[-1.36, -1.90], [.60, -1.90], [1.40, -2.80], [1.95, -2.80], [2.44, -3.1]], linger: 0 },
  };

  let G;                                    // the shop: everything game.js lends out
  let spot = PLACE.wide, trays = [], pills = [], unit = 100;      // this screen: the places, the trays, the buttons along the top, and how many pixels one step across is
  let day = 1, step = STEPS[0], deck = [], round = null, left = 0, money = 0, sharp = 0, seen = 0;
  let bub, ask, keys, bubble = [0, 0];
  const tower = { donuts: [], s: .6, bend: 0, v: 0, up: 0 };

  function join(shop) {
    G = shop;
    bub = el('button', 't-bub'); bub.type = 'button'; bub.hidden = true; tapped(bub, () => { if (round && /build|ask/.test(round.phase)) { round.guest.who.hop = .38; Sound.tap(); say(order(round)); } });
    ask = el('p', 't-ask'); ask.setAttribute('role', 'status'); keys = el('div', 't-keys');
    for (let n = 1; n <= 10; n++) { const b = el('button', 't-key', n); b.type = 'button'; tapped(b, () => answer(n)); keys.append(b); }
    const foot = el('div', 't-foot'); foot.append(ask, keys); $('towers').append(bub, foot); showKeys(false);
    tower.root = new THREE.Group(); tower.stand = Donuts.stand();
  }
  // little fingers slide around, so a button counts the moment it's touched (and only once, however long it's held)
  function tapped(b, go) {
    let held = false;
    b.addEventListener('pointerdown', e => { e.preventDefault(); held = true; addEventListener('pointerup', () => setTimeout(() => { held = false; }, 350), { once: true }); go(); });
    b.addEventListener('click', () => { if (!held) go(); });         // keyboard and switch users
  }

  /* =====================================================================
     THE VIEW
     ===================================================================== */

  // back up just far enough to show all ten trays, and a stack of five with room above it
  function fit(name) {
    const P = PLANS[name], at = PLACE[name], tilt = at.tilt * Math.PI / 180, front = P.front + .10, last = P.rows[P.rows.length - 1], lip = last.z + last.d / 2;
    const cam = new THREE.PerspectiveCamera(G.EYE, G.W / G.H, .1, 160), px = (x, y, z) => G.onScreen(x, y, z, cam);
    const look = (d, z) => { cam.position.set(0, Math.sin(tilt) * d, z + Math.cos(tilt) * d); cam.lookAt(0, 0, z); cam.updateMatrixWorld(); };
    const sit = (d, foot) => { let a = front + .4 - Math.cos(tilt) * d, b = 20;           // (never from behind the trays)
      for (let i = 0; i < 28; i++) { const m = (a + b) / 2; look(d, m); if (px(0, Shop.deckAt(P, front), front)[1] > G.H - foot) a = m; else b = m; } look(d, b); return b; };
    const top = Shop.COUNTER + (SEAT + 4 * STEP + .20) * at.big, over = P.sign.over, spare = () => Math.min(px(at.tower[0], top, at.tower[1] - .5 * at.big)[1] - 60, name === 'wide' ? px(over[0], 3.39, Shop.WALL + .46)[1] - 5 : 999);          // (and on a wide screen, all of the sign)
    let near = 6, away = 90;
    for (let i = 0; i < 26; i++) { const d = (near + away) / 2; sit(d, 6); if (px(-at.side, Shop.deckAt(P, lip), lip)[0] >= 2 && spare() >= 0) away = d; else near = d; }
    sit(away, 6);
    const foot = 6 + Math.min(Math.max(0, spare()) * .30, G.H * .06), z = sit(away, foot);
    return { pos: cam.position.clone(), aim: V(0, 0, z), tilt, lookUp: at.lookUp };
  }

  // work out where everything lands on this screen, at the start and whenever it turns
  function layout() {
    if (!G.set) return;
    const cam = G.lens(G.view.math), P = G.set.plan, [tx, tz] = (spot = PLACE[G.set.name]).tower;
    unit = G.onScreen(tx + .5, 2, tz, cam)[0] - G.onScreen(tx - .5, 2, tz, cam)[0];
    trays = G.set.stations.map(s => {
      const at = (dx, up, dz) => { const z = s.z + dz * s.d / 2; return G.onScreen(s.x + dx * s.w / 2, Shop.deckAt(P, z) + up, z, cam); };
      const [l, bottom] = at(-1, 0, 1), [r] = at(1, 0, 1), top = at(0, .32, -1)[1];
      return { id: s.item.id, s, left: l, right: r, top, bottom, x: (l + r) / 2, y: (top + bottom) / 2 };
    });
    nameTrays(cam);
    tower.root.rotation.x = -spot.back; tower.stand.position.set(tx, Shop.COUNTER, tz); tower.root.position.set(tx, Shop.COUNTER, tz + Math.sin(spot.back) * LIFT * spot.big);          // (it leans from the plate, not from the counter)
    if (round) { size(round.total); if (!bub.hidden) drawBubble(); }
  }
  // Each tray's name stands on its front edge and faces the camera, with letters as big as they can be without two names touching. Where
  // one line would get too small to read, the long names go on two, as long as the rows are far enough apart. On a narrow phone the names
  // of the trays at the edges slide in, so nothing is cut off.
  function nameTrays(cam) {
    const lean = Shop.slopeOf(G.set.plan), rows = [...new Set(trays.map(t => t.s.z))].sort((a, b) => a - b).map(z => trays.filter(t => t.s.z === z).sort((a, b) => a.s.x - b.s.x)), feet = rows.map(r => r[0].bottom), apart = Math.min(...feet.slice(1).map((y, i) => y - feet[i]));
    for (const row of rows) {
      const { y, z, lip } = row[0].s, at = x => G.onScreen(x, y + .03 * Math.cos(lean) - lip * Math.sin(lean), z + lip * Math.cos(lean) + .03 * Math.sin(lean), cam), scale = at(.5)[0] - at(-.5)[0], want = clamp(scale * .15, 12.5, 30), tries = [];
      for (let p = want; p >= 12; p -= .25) tries.push([0, p, 1]);
      if (apart > 45) for (let p = want; p >= 9.5; p -= .25) tries.push([1, p, p < 11 ? .9 : 1]);
      for (let p = 12; p >= 8; p -= .25) tries.push([0, p, .9]);
      let boxes; for (const [way, p, thin] of tries) {
        boxes = row.map(({ s }) => { const u = s.label.userData, v = u.ways[way] || u.ways[0], k = p / u.letters, w = v.w * k * thin, [mid, bottom] = at(s.x), x = clamp(mid, 5 + w / 2, G.W - 5 - w / 2); return { v, thin, size: k / scale, letters: p, slide: (x - mid) / scale, left: x - w / 2, right: x + w / 2, top: bottom - v.h * k, bottom }; });
        if (boxes.every((b, i) => !i || b.left - boxes[i - 1].right > 3)) break;
      }
      row.forEach((t, i) => {
        const m = t.s.label, { v, thin, size, slide } = t.tag = boxes[i];
        m.userData.ways.forEach(o => { o.m.visible = o === v; }); v.m.scale.x = thin; m.userData.size = size; m.rotation.x = -G.view.math.tilt - lean; m.position.set(slide, .03, lip);
      });
    }
  }
  // how close to the top of the screen something may go: under the buttons if they're in its way
  const ceiling = (from, to) => pills.reduce((y, b) => to > b.left - 5 && from < b.right + 5 ? Math.max(y, b.bottom + 8) : y, 10);
  // a stack of n donuts is as big as it can be and still show every donut
  function size(n) {
    const cam = G.lens(G.view.math), c = Math.cos(spot.back), s = Math.sin(spot.back), long = SEAT + (n - 1) * STEP + .20, { x, y, z } = tower.root.position; pills = [...document.querySelectorAll('#hud > *')].map(e => e.getBoundingClientRect()).filter(b => b.width);
    const fits = t => { const [tx, ty] = G.onScreen(x, y + (long * c - .5 * s) * t, z - (long * s + .5 * c) * t, cam), half = .56 * t * unit, right = tx + badge(t).right; return ty > ceiling(tx - half, right + 14) && right < G.W - 5; };       // (measured at the far side of the top donut)
    let a = .1, b = spot.big; if (fits(b)) a = b; else for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (fits(m)) a = m; else b = m; }
    tower.s = a;
  }

  /* =====================================================================
     THE DAY
     ===================================================================== */

  const levelNow = () => clamp(G.save.step | 0, 0, STEPS.length - 1);

  // One day's customers, from a small stack up to the biggest. When a step has both kinds, they take turns.
  function deal(step, n) {
    const pool = [], most = Math.max(step.add || 0, step.take || 0), least = most > 5 ? 5 : 2;
    if (step.add) for (let a = 1; a < step.add; a++) for (let b = 1; a + b <= step.add; b++) if (a + b >= least) pool.push({ kind: 'add', a, b, total: a + b, answer: a + b });
    if (step.take) for (let a = least; a <= step.take; a++) for (let b = 1; b < a && b <= 6; b++) pool.push({ kind: 'take', a, b, total: a, answer: a - b });
    const sizes = []; while (sizes.length < n) sizes.push(...G.shuffle(Array.from({ length: most - least + 1 }, (_, i) => least + i)));
    const flip = randInt(0, 1), out = [];
    sizes.slice(0, n).sort((a, b) => a - b).forEach((total, i) => {
      const kind = step.add && step.take ? ['add', 'take'][(i + flip) % 2] : step.add ? 'add' : 'take', fresh = p => p.kind === kind && !out.some(o => o.a === p.a && o.b === p.b && o.kind === p.kind), last = out[out.length - 1], change = p => fresh(p) && p.answer !== last?.answer;
      out.push(pick(pool.filter(p => change(p) && p.total === total)) || pick(pool.filter(change)) || pick(pool.filter(p => p.kind === kind)));
    });
    return out;
  }

  // Two flavors nobody could mix up. All ten get paired off at once, so every flavor has its turn before any comes back.
  let pairs = [];
  const alike = (a, b) => (SETTINGS.mixups || []).some(l => l.includes(a) && l.includes(b));
  function twoFlavors() {
    for (let i = 0; !pairs.length; i++) { const l = G.shuffle(CHOICES), p = []; while (l.length > 1) p.push([l.pop(), l.pop()]); if (i > 400 || !p.some(([a, b]) => alike(a, b))) pairs = p; }
    return pairs.pop();
  }

  function tips(s) {
    const out = [];
    if (s.add && !s.take) out.push('Look at the bubble. Tap the trays to stack the donuts.', 'Then tap how many there are!');
    if (s.take && !s.add) out.push('These stacks are too tall! Tap to take some off.', 'Izzy eats the extras. Then tap how many are left!');
    if (s.add && s.take) out.push(s.help === 'none' ? 'Say how many first. Then the stack shows if you’re right!' : 'Some stacks go up, and some come down.', s.help === 'some' ? 'The numbers hide, so count carefully.' : s.help === 'little' ? 'No pictures today, just the numbers.' : 'Take all the time you need.');
    return out;
  }
  const hello = s => s.help === 'none' ? 'Tell me how many first. Then we’ll see!' : !s.take ? 'Stack the donuts, and tell me how many!' : !s.add ? 'These stacks are too tall! Take some off, and tell me how many are left.' : 'Some go up, and some come down. Ready?';

  function dayCard(n) {
    G.clearShop(); G.begin();
    day = n; step = STEPS[levelNow()]; deck = deal(step, M.customers); left = deck.length; money = sharp = seen = 0;
    G.set.register.show('Izzy’s'); G.showHud();
    G.openCard({ band: `Day ${n}`, name: step.name, body: `<ul>${tips(step).map(t => `<li>${t}</li>`).join('')}</ul>`, buttons: [['Open the shop', openUp], ['Pick a level', pickLevel, 'quiet']] });
  }
  function openUp() {
    G.closeCard(); G.mode = 'open'; $('towers').hidden = false; Sound.music(G.save.music, 84, .6);
    G.scene.add(tower.stand); say(hello(step)); G.after(.5, welcome);
  }

  const sample = s => s.add && s.take ? s.help === 'none' ? '7 + 2 = ?' : s.help === 'little' ? '8 + 2' : '+ and −' : s.add ? (s.add > 5 ? '6 + 3' : '2 + 3') : s.take > 5 ? '9 − 4' : '5 − 2';
  function pickLevel() {
    G.closeCard();
    G.openCard({ band: 'Izzy’s Donut Shop', name: 'Pick a level', body: '', buttons: [
      ...STEPS.map((s, i) => [`<b>${sample(s)}</b><span>${s.name}</span>`, () => { G.save.step = i; G.save.day = Math.max(G.save.day, day); G.keep(); G.closeCard(); dayCard(day); }, `t-level${i === levelNow() ? ' now' : ''}`]),
      ['Never mind', () => { G.closeCard(); dayCard(day); }, 'quiet'],
    ] });
  }

  function finishDay() {
    const { izzy, save } = G, was = levelNow(), up = sharp >= M.moveUp && was < STEPS.length - 1, back = sharp <= M.moveBack && was > 0, all = M.customers;
    G.mode = 'closing'; izzy.turnTo = 0; izzy.point = null; izzy.cheer = true; izzy.setMood('joy'); izzy.feel = 9; izzy.hop = .75; G.floatHearts(izzy.pos.x, izzy.pos.y + 1.6, izzy.pos.z, 12);
    Sound.music(false); Sound.dayDone();
    save.bank += money; save.day = Math.max(save.day, day + 1); save.step = was + up - back; G.keep();
    G.after(1.7, () => {
      const row = (a, b, c = '') => `<div class="${c}"><dt>${a}</dt><dd>${b}</dd></div>`, donut = iced => `<svg viewBox="0 0 40 40" class="${iced ? 'iced' : 'plain'}"><use href="#donut"/></svg>`;
      G.openCard({
        band: `Day ${day} is done`, name: sharp === all ? 'A perfect stack!' : 'Sky high, Izzy!',
        body: `<p class="t-stars" role="img" aria-label="${all} donuts, with pink icing for each one right the first time: ${sharp}">${Array.from({ length: all }, (_, i) => donut(i < sharp)).join('')}</p><dl>${row('Stacks built', all, 't-all')}${row('Right the first time', sharp)}${row('Today', G.dollars(money), 'sum')}${row('In the piggy bank', G.dollars(save.bank))}</dl>${up ? `<p class="t-new">New tomorrow: <b>${STEPS[was + 1].name}</b></p>` : ''}`,
        buttons: G.withDecorating([`On to day ${day + 1}`, () => { G.closeCard(); dayCard(day + 1); }], [`Play day ${day} again`, () => { G.closeCard(); dayCard(day); }, 'quiet'], () => dayCard(day + 1)),
      });
      say(up ? `Great job! New tomorrow: ${STEPS[was + 1].name}` : 'Great job! See you tomorrow!');
    });
  }

  /* =====================================================================
     ONE CUSTOMER: coming, build, ask, count, right
     ===================================================================== */

  function welcome() {
    const p = deck.shift(), two = twoFlavors();
    const c = { who: G.someone(), n: seen++, state: 'guest', path: [], carry: [], spot: () => spot.guest };
    const r = round = { ...p, guest: c, phase: 'coming', help: step.help, first: step.help === 'none', flavors: p.kind === 'add' ? two : [two[0]], stack: [], off: 0, tries: 0 };
    r.want = p.kind === 'add' ? { [two[0]]: p.a, [two[1]]: p.b } : { [two[0]]: p.a };
    c.voice = { pitch: c.who.look.kid ? 1.5 : c.who.look.dress ? 1.1 : .85 };
    c.who.pos.set(spot.in[0][0], 0, G.STREET); c.who.yaw = c.who.turnTo = 0; G.scene.add(c.who.root); G.people.push(c);
    Sound.door(); G.showHud(); freshPlate(p.total); G.izzy.point = null; keys.querySelectorAll('button').forEach(b => { b.className = 't-key'; });
    if (r.kind === 'take') for (let i = 0; i < r.a; i++) G.after(.45 + i * .11, () => { land(Donuts.piece(two[0], i), two[0]); Sound.plop(i + 1); if (pictures(r)) mark(i); });         // this one was already stacked, too tall
    G.walk(c, [...spot.in, spot.guest], SETTINGS.customerSpeed * 1.4, () => {
      c.who.turnTo = 0; c.who.hop = .38; Sound.order(); bub.hidden = false; drawBubble(); say(order(r), { ...c.voice, wait: true });
      if (r.first) { r.phase = 'think'; G.after(2.0, question); } else r.phase = 'build';
    });
  }
  const pictures = r => r.help === 'lots' || r.help === 'some';          // pictures in the bubble, and a number beside every donut
  const order = r => r.kind === 'add' ? `${big(WORD[r.a])} ${nameOf(r.flavors[0])} and ${WORD[r.b]} ${nameOf(r.flavors[1])}, please!` : pictures(r) ? `Too tall! Take ${WORD[r.b]} off, please.` : `${big(WORD[r.a])} take away ${WORD[r.b]}, please!`;
  const say = (text, how) => Sound.say(text, how);
  function tell(text) { G.izzySays(text); say(text); }

  /* ---- Adding: one tap, one donut ---- */

  const have = id => round.stack.filter(f => f === id).length;
  function dip(tray) {
    const r = round, { id, s } = tray, want = r.want[id] || 0, n = have(id);
    s.pop = 1; G.izzy.at = clamp(s.x / 2.4, -1, 1);
    if (!want) { Sound.no(); G.izzy.setMood('oops'); G.izzy.feel = .7; const need = r.flavors.filter(f => have(f) < r.want[f]).map(nameOf); return tell(`That’s ${nameOf(id)}. We need ${need.join(' and ')}!`); }
    if (n >= want) { Sound.no(); return tell(`That’s all the ${nameOf(id)}!`); }
    r.stack.push(id); fetch(id, r.stack.length - 1);
    if (pictures(r)) bub.querySelectorAll(`.t-pic[data-id="${id}"]`)[n]?.classList.add('in');
    if (r.stack.length === r.total) r.phase = 'wait';
  }
  // a donut flies from its tray to the top of the stack
  function fetch(id, i, quick) {
    const { s } = trays.find(t => t.id === id), r = round, m = Donuts.piece(id, i), izzy = G.izzy, from = V(s.x, s.y + .3, s.z);
    Sound.tap(); s.pop = 1; izzy.aim(0, V(s.x, s.y + .35, s.z)); izzy.reachFor = .25; izzy.setMood('focus'); izzy.feel = .45;
    G.fly(m, from, () => spotOf(i), quick ? .24 : .30, { from: s.size, size: tower.s, high: .7, tip: .9, done() {
      land(m, id); Sound.plop(i + 1); izzy.point = spotOf(i);
      if (pictures(r)) { mark(i); count(i + 1, quick); }
      if (tower.donuts.length === r.total && r.phase === 'wait') G.after(pictures(r) ? .85 : .45, question);
    } });
  }
  function count(n, quiet) { Sound.count(n); if (!quiet) say(WORD[n]); }

  /* ---- Taking away: one tap, one donut off the top, straight to Izzy ---- */

  function takeOff(quick) {
    const r = round, izzy = G.izzy, s = tower.donuts.pop(), n = ++r.off, from = V().copy(s.m.getWorldPosition(V()));
    if (r.off === r.b && !quick) r.phase = 'wait';
    s.mark?.remove(); tower.root.remove(s.m); Sound.boing(); izzy.point = from; tower.v += .5;
    G.fly(s.m, from, mouth, .36, { from: tower.s, size: .16, high: .5, land: .8, done() {
      Sound.munch(); izzy.setMood('yum'); izzy.feel = .75; izzy.point = null;
      if (pictures(r)) { const p = bub.querySelectorAll('.t-pic'); p[r.a - n]?.classList.add('x'); count(n, quick); }
      if (n === r.b && r.phase === 'wait') G.after(pictures(r) ? .85 : .6, question);
    } });
  }
  const mouth = () => { const v = V(); G.izzy.skull.getWorldPosition(v); v.y -= .10; v.z += .42; return v; };

  /* ---- The question ---- */

  const asking = r => r.kind === 'add' ? (r.first ? 'How many donuts will that be?' : 'How many donuts?') : r.first ? 'How many will be left?' : 'How many are left?';
  function question() {
    const r = round; if (!r) return;
    r.phase = 'ask'; G.izzy.at = 0; G.izzy.point = null; ask.textContent = asking(r); ask.hidden = false; showKeys(true); say(asking(r), { wait: true });
    bub.querySelectorAll('.in').forEach(p => p.classList.remove('in'));
    if (r.help === 'some' && !r.tries) tower.donuts.forEach(s => s.mark?.classList.add('hide'));
    keys.children[r.answer - 1].classList.toggle('glow', r.tries > 1);
  }

  function answer(n) {
    const r = round, key = keys.children[n - 1], izzy = G.izzy;
    if (!r || r.phase !== 'ask' || G.mode !== 'open') return;
    G.touched();
    if (key.classList.contains('no')) return tell('Try another number!');
    if (n === r.answer) return right(key);
    r.tries++; r.phase = 'count'; key.classList.add('no'); Sound.hmm(); izzy.setMood('oops'); izzy.feel = .8;
    if (!r.first) return void G.after(.45, () => countTogether(question));
    // she answered before building it, so now build it and see
    r.first = false; r.help = 'lots';
    G.after(.45, () => { showKeys(false); ask.hidden = true; r.phase = 'build'; drawBubble(); tower.donuts.forEach((_, i) => mark(i)); tell(r.kind === 'add' ? 'Let’s build it and see!' : `Let’s take ${WORD[r.b]} off and see!`); });
  }

  // the donuts light up one at a time and say their numbers
  function countTogether(then) {
    const r = round, n = tower.donuts.length, gap = n > 6 ? .62 : .78, izzy = G.izzy;
    r.phase = 'count'; showKeys(false); ask.textContent = 'Let’s count together!'; ask.hidden = false; say('Let’s count together!');
    tower.donuts.forEach(s => { s.mark?.remove(); s.mark = null; });
    for (let i = 0; i < n; i++) G.after(1.45 + i * gap, () => { const s = tower.donuts[i]; s.pop = 1; mark(i); tower.donuts.forEach(o => o.mark?.classList.toggle('on', o === s)); izzy.point = spotOf(i); izzy.setMood('joy'); izzy.feel = .5; count(i + 1); });
    G.after(1.45 + n * gap + .5, () => { tower.donuts.forEach(s => s.mark?.classList.remove('on')); then(); });
  }

  /* ---- Right! ---- */

  function right(key) {
    const r = round; r.phase = 'right'; key.className = 't-key on'; Sound.served(); G.izzy.setMood('joy'); G.izzy.feel = 1.2; G.izzy.hop = .38;
    if (!r.tries) sharp++;
    if (!r.first) return G.after(.35, cheer);
    // she knew it without building, so the stack builds itself to prove it
    say('Let’s see!'); G.after(.9, () => {
      showKeys(false); ask.hidden = true; const list = r.kind === 'add' ? [...Array(r.a).fill(r.flavors[0]), ...Array(r.b).fill(r.flavors[1])] : Array(r.b).fill(0), gap = .30;
      list.forEach((id, i) => G.after(i * gap, () => { if (r.kind === 'add') { r.stack.push(id); fetch(id, i, true); } else takeOff(true); }));
      G.after(list.length * gap + .7, cheer);
    });
  }

  function cheer() {
    const r = round, izzy = G.izzy, c = r.guest, top = spotOf(tower.donuts.length - 1), sign = r.kind === 'add' ? 'plus' : 'minus';
    r.phase = 'right'; drawBubble(true); tower.donuts.forEach((s, i) => { if (s.mark) s.mark.classList.remove('hide'); else mark(i); }); say(`${big(WORD[r.a])} ${sign} ${WORD[r.b]} equals ${WORD[r.answer]}!`);
    izzy.setMood('joy'); izzy.feel = 2.4; izzy.hop = .75; izzy.point = null; c.who.setMood('joy'); c.who.hop = .75; tower.v += 1.1; G.floatHearts(top.x, top.y + .2, top.z, 9);
    G.after(1.9, () => { showKeys(false); ask.hidden = true; handOver(); });
  }

  // The plate and its donuts go to the customer. The stand stays on the counter for the next one.
  function handOver() {
    const r = round, c = r.guest, { who } = c, treat = new THREE.Group(), n = tower.donuts.length, from = tower.root.position.clone(), pay = M.pay + (r.tries ? 0 : M.firstTry); from.y += LIFT * tower.s;
    tower.plate.position.y = -LIFT; treat.add(tower.plate); tower.donuts.forEach((s, i) => { s.mark?.remove(); s.m.position.set(0, SEAT - LIFT + i * STEP, 0); s.m.rotation.set(0, 0, 0); s.m.scale.setScalar(1); treat.add(s.m); }); tower.donuts = []; tower.plate = null;
    G.fly(treat, from, () => G.inHand(c), .5, { from: tower.s, size: Math.min(.50, 1.75 / (SEAT + n * STEP)), high: .7, land: 0, stay: true, done() { c.carry.push(treat); who.setMood('yum'); who.hop = .38; } });
    left--; money += pay; Sound.register(); G.set.register.show(G.cents(M.pay)); G.set.register.ring(); G.showHud();
    G.showCash(G.onScreen(from.x, from.y + .5, from.z), `+${G.cents(M.pay)}${pay > M.pay ? `<small>+${G.cents(pay - M.pay)} first try</small>` : ''}`);
    G.after(.7, () => { bub.hidden = true; G.speak(c, pick(SETTINGS.happyWords)); G.floatHearts(who.pos.x, 1.7, who.pos.z, 7); });
    G.after(1.5, () => { const go = () => G.headOut(c, spot.out, SETTINGS.customerSpeed * 1.2); round = null; if (!deck.length) return go(); welcome(); G.after(spot.linger, go); });          // (the next one is already on the way in)
  }

  /* =====================================================================
     THE STACK, and the numbers beside it
     ===================================================================== */

  // the higher the donut, the more it sways, and the more it tips along with the rest
  const swayAt = i => tower.bend * .5 * ((i + 1.5) / 7) ** 2, tipAt = i => -tower.bend * (i + 1.5) * .058;
  const spotOf = i => { tower.root.scale.setScalar(tower.s); tower.root.updateMatrixWorld(true); return tower.root.localToWorld(V(swayAt(i), SEAT + i * STEP, 0)); };

  function freshPlate(n) {
    if (tower.plate) tower.root.remove(tower.plate);
    size(n); tower.plate = Donuts.plate(); tower.root.add(tower.plate); G.scene.add(tower.root); tower.up = 0; tower.bend = tower.v = 0; Sound.plate();
  }
  function land(m, id) {
    const i = tower.donuts.length;
    m.rotation.set(0, 0, 0); m.scale.setScalar(1); tower.root.add(m); tower.donuts.push({ m, id, pop: 1 }); tower.v += (i % 2 ? -1 : 1) * (.25 + i * .10);
  }

  function mark(i) {
    const s = tower.donuts[i]; if (!s) return; s.mark?.remove();
    s.mark = el('span', 't-mark', i + 1); s.mark.style.setProperty('--c', ink(s.id)); $('towers').append(s.mark); place();
  }

  function stepTower(dt) {
    tower.up = Math.min(1, tower.up + dt / .3);
    if (!G.calm) { tower.v -= (tower.bend * 95 + tower.v * 3.6) * dt; tower.bend = clamp(tower.bend + tower.v * dt, -.5, .5); }
    tower.root.scale.setScalar(tower.s * (tower.up < 1 ? ease(tower.up) * (1 + .25 * Math.sin(tower.up * Math.PI)) : 1)); tower.stand.scale.setScalar(tower.s);
    tower.donuts.forEach((s, i) => {
      s.pop = Math.max(0, s.pop - dt * 3.2); const p = Math.sin(s.pop * Math.PI);
      s.m.position.set(swayAt(i), SEAT + i * STEP, 0); s.m.rotation.z = tipAt(i); s.m.scale.set(1 + .10 * p, 1 - .12 * p, 1 + .10 * p);
    });
  }

  function showKeys(on) { keys.classList.toggle('down', !on); keys.inert = !on; }

  /* ---- The customer's bubble: the pictures, and the numbers under them ---- */

  const shots = {}, shot = id => shots[id] ||= Donuts.portrait(Donuts.piece(id), .95, 64, 64).toDataURL();
  function drawBubble(done) {
    const r = round, add = r.kind === 'add', pics = pictures(r), [f, g] = r.flavors;
    const one = (id, cls = '') => `<i class="t-pic${cls}" data-id="${id}" style="background-image:url(${shot(id)})"></i>`;
    const group = (id, n) => pics ? `<span class="t-pics" style="grid-template-columns:repeat(${Math.min(n, 5)},auto)">${Array.from({ length: n }, (_, i) => one(id, !add && i >= r.a - r.off ? ' x' : '')).join('')}</span>` : one(id);        // rows of five
    const num = (v, id, pic = '') => `<b${id ? ` style="color:${ink(id)}"` : ''}>${v}${pic}</b>`, is = done ? `<span>=</span><b class="t-is">${r.answer}</b>` : '', sum = `${num(r.a, f)}<span>${add ? '+' : '−'}</span>${num(r.b, g)}${is}`;
    const ways = !add ? pics ? { less: `${group(f, r.a)}<span class="t-line">${sum}</span>` } : { plain: sum } : {
      ...pics ? { beside: group(f, r.a) + group(g, r.b) + sum } : { plain: `${num(r.a, f, one(f))}<span>+</span>${num(r.b, g, one(g))}${is}` },
      above: `<span></span>${num(r.a, f)}${group(f, r.a)}<span>+</span>${num(r.b, g)}${group(g, r.b)}${is && `<u></u>${is}`}`,            // one number under the other, like on paper
    };
    // Try it across and one above the other, as big as each will go, and keep whichever has the bigger pictures.
    const dress = p => { bub.style.setProperty('--pic', `${p}px`); bub.style.setProperty('--num', `${pics ? clamp(p * 1.12, G.W < 360 ? 20 : 25, 48) : p * 1.25}px`); return bubble = [bub.offsetWidth, bub.offsetHeight]; };
    const fill = way => { bub.innerHTML = `<span class="t-sum ${way}">${ways[way]}</span><span class="tail"></span>`; };
    const fits = ([w, h]) => { const s = seat(w, h); return s.at - w / 2 > 7 && s.at + w / 2 < edge() + 1 && s.top + h < s.y - 13; };
    bub.classList.toggle('done', !!done);
    let way, pic = 0; for (const k in ways) { let p = Math.min(42, Math.round(G.H * .085 + 4)); fill(k); while (p > 11 && !fits(dress(p))) p--; if (!way || p > pic + 3 || pic < 12) { pic = p; way = k; } }
    fill(way); dress(pic); place();
    bub.setAttribute('aria-label', `${r.a} ${add ? 'plus' : 'minus'} ${r.b}${done ? ` equals ${r.answer}` : ''}. Tap to hear it again.`);
  }
  // The numbers beside the donuts: how big, and how far out. When the donuts are too close together for one column they take turns, left and right of the stack, or in two columns when the left side is needed for the bubble.
  function badge(t = tower.s) {
    const gap = STEP * t * unit * Math.cos(G.view.math.tilt - spot.back), turns = gap < 22, d = clamp(gap * (turns ? 1.7 : .90), 22, 44), out = (R + .05) * t * unit + d / 2 + 5, left = turns && !spot.back;
    return { d, out, other: !turns ? out : left ? -out : out + d + 3, left: left ? out + d / 2 + 8 : unit * t * .62 + 18, right: (turns && !left ? out + d + 3 : out) + d / 2 };
  }
  // the left side of the stack and its numbers: the bubble stays clear of it
  const edge = () => G.onScreen(...tower.root.position)[0] - badge().left;
  const headOf = c => G.onScreen(c.who.pos.x, c.who.height * .97, c.who.pos.z);

  // where a bubble this big goes: over the customer's head, clear of the stack and of the buttons on top
  function seat(w, h) {
    const [x, y] = headOf(round.guest), at = Math.max(8 + w / 2, Math.min(x - w * .10, edge() - w / 2));
    return { x, y, at, top: Math.max(ceiling(at - w / 2, at + w / 2), y - h - 22) };
  }

  // keep the bubble over the customer's head and the numbers beside their donuts
  function place() {
    if (!round) return;
    if (!bub.hidden) {
      const [w, h] = bubble, { x, at, top } = seat(w, h);
      bub.style.transform = `translate(${(at - w / 2).toFixed(1)}px,${top.toFixed(1)}px)`; bub.style.setProperty('--tail', `${clamp(x - at + w / 2, 26, w - 26).toFixed(1)}px`);
    }
    const { d, out, other } = badge();
    tower.donuts.forEach((s, i) => { if (!s.mark) return; const [x, y] = G.onScreen(...spotOf(i)); s.mark.style.setProperty('--d', `${d.toFixed(1)}px`); s.mark.style.translate = `${(x + (i % 2 ? other : out) - d / 2).toFixed(1)}px ${(y - d / 2).toFixed(1)}px`; });
  }

  /* =====================================================================
     TAPS AND HINTS
     ===================================================================== */

  // The tray at x, y: by its name first, then by its donuts, front row first because it stands in front. A near miss counts, because fingers are big.
  const inside = (b, x, y, more = 0) => x > b.left - more && x < b.right + more && y > b.top - more && y < b.bottom + more;
  function trayAt(x, y) {
    const front = [...trays].reverse(), miss = t => Math.hypot(Math.max(t.left - x, 0, x - t.right), Math.max(t.top - y, 0, y - t.bottom));
    return trays.find(t => inside(t.tag, x, y, 3)) || front.find(t => inside(t, x, y)) || front.filter(t => miss(t) < 16).sort((a, b) => miss(a) - miss(b))[0] || null;
  }
  // what a tap at x, y would do right now
  function under(x, y) {
    const r = round; if (!r) return null;
    if (r.phase === 'build' && r.kind === 'add') { const t = trayAt(x, y); return t && { s: t.s, tray: t }; }
    if (!tower.donuts.length || !(r.phase === 'ask' || r.phase === 'build')) return null;
    const [tx, foot] = G.onScreen(...tower.root.position), top = G.onScreen(...spotOf(tower.donuts.length - 1))[1], wide = Math.max(44, unit * tower.s * .5 + 34);
    return Math.abs(x - tx) < wide && y < foot + 24 && y > top - unit * tower.s * .5 - 34 ? { tower: true } : null;
  }
  function press(x, y) {
    const hit = under(x, y); if (!hit) return false;
    G.touched();
    if (hit.tray) dip(hit.tray); else if (round.phase === 'build') takeOff(); else countTogether(question);         // while she's deciding, tapping the stack counts it out loud
    return true;
  }

  // the pointer, for when nobody has tapped anything for a good while
  function advice() {
    const r = round, c = r && r.guest; if (!r) return null;
    const base = () => { const [x, y] = G.onScreen(...tower.root.position); return [x, y + 4]; };
    if (r.phase === 'build' && r.kind === 'add') {
      const id = r.flavors.find(f => have(f) < r.want[f]), t = trays.find(t => t.id === id);
      return t ? { at: id, text: `Tap the ${nameOf(id)}`, spot: [t.x, lerp(t.top, t.bottom, .20)], ring: t.s, c } : null;
    }
    if (r.phase === 'build') return { at: 'tower', text: 'Tap the stack', spot: base(), up: true, c };
    if (r.phase === 'ask' && r.first) return { at: 'guess', text: 'Take a guess!', spot: [G.W / 2, ask.getBoundingClientRect().top - 2], c };
    if (r.phase === 'ask' && tower.donuts.length) return { at: 'count', text: 'Tap the stack to count', spot: base(), up: true, c };
    return null;
  }

  function tick(dt) {
    stepTower(dt);
    if (G.mode === 'open' && !round && !deck.length && !G.people.length) finishDay();
  }

  function clear() {
    round = null; deck = [];
    $('towers').hidden = true; bub.hidden = ask.hidden = true; showKeys(false); document.querySelectorAll('.t-mark').forEach(m => m.remove());
    tower.donuts.forEach(s => tower.root.remove(s.m)); tower.donuts = []; if (tower.plate) tower.root.remove(tower.plate); tower.plate = null; G.scene.remove(tower.root, tower.stand);
    G.izzy.at = 0; G.izzy.point = null; Sound.shush();
  }

  return {
    join, fit, layout, dayCard, clear, step: tick, place, press, under, answer, advice, standAt: () => spot.izzy[0] + (G.izzy.at || 0) * spot.izzy[1],
    get day() { return day; }, get left() { return left; }, get money() { return money; },
    // for testing
    get state() { const r = round; return { day, step: STEPS.indexOf(step), left, money, sharp, donuts: tower.donuts.map(s => s.id), marks: tower.donuts.filter(s => s.mark && !s.mark.classList.contains('hide')).length, keys: !keys.classList.contains('down'), deck: deck.map(p => `${p.a}${p.kind === 'add' ? '+' : '-'}${p.b}`), round: r && { kind: r.kind, a: r.a, b: r.b, total: r.total, answer: r.answer, phase: r.phase, help: r.help, first: r.first, tries: r.tries, want: r.want, stack: r.stack, off: r.off, flavors: r.flavors } }; },
    labels: () => trays.map(({ id, s, tag }) => ({ id, text: s.label.userData.text, shown: s.label.visible, left: tag.left, right: tag.right, top: tag.top, bottom: tag.bottom, letters: tag.letters * tag.thin })),
    trays: () => trays.map(({ id, left, right, top, bottom }) => ({ id, left, right, top, bottom })),
    where(id) { if (id === 'tower') { const top = G.onScreen(...spotOf(Math.max(0, tower.donuts.length - 1))), foot = G.onScreen(...tower.root.position); return [top[0], top[1], foot[1], R * tower.s * unit]; } const t = trays.find(t => t.id === id); return t && [t.x, lerp(t.top, t.bottom, .55), (t.right - t.left) / 2, (t.bottom - t.top) / 2]; },
    box() {          // [left, top, right, bottom] of everything on the stand
      const b = [1e9, 1e9, -1e9, -1e9], v = V(), see = m => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 5) { const [x, y] = G.onScreen(...v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } };
      for (const g of [tower.stand, tower.root]) { g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh && !m.isInstancedMesh) see(m); }); } return b;
    },
    stack(list) { deck = list.map(p => ({ ...p, total: p.kind === 'add' ? p.a + p.b : p.a, answer: p.kind === 'add' ? p.a + p.b : p.a - p.b })); left = deck.length; G.showHud(); },
  };
})();
