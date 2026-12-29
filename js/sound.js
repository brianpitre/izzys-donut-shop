/* =====================================================================
   SOUND: every sound is made by the browser as you play. There are no
   recordings to load. The music is an original piano rag, the kind an old
   radio on the shelf would play. The voice that counts out loud is the
   one built into the iPad, phone or computer.
   ===================================================================== */

const Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const FULL = { sfx: .95, music: .80 };
  let ac, sfx, music, hiss, sounds = true, tunes = true, asked = 0;
  let playing = false, step = 0, due = 0, tempo = 84, level = 1;          // the band

  /* ---- Waking the speakers ------------------------------------------------
     Browsers stay silent until somebody taps. iPads and iPhones are pickier:
     only a finished tap counts, the sound can be put to sleep at any time, and
     Silent Mode mutes a web game completely unless the page is also playing
     "media". So there, a clip of pure silence loops while the sound is on. */
  const apple = /iP(ad|hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  let clip;
  function silence() {                 // one second of nothing, written out as a tiny WAV file
    const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), word = (at, w) => { for (let i = 0; i < w.length; i++) b[at + i] = w.charCodeAt(i); };
    word(0, 'RIFF'); v.setUint32(4, 36 + n, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, n, true); v.setUint32(28, n, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); word(36, 'data'); v.setUint32(40, n, true);
    let s = ''; for (const x of b) s += String.fromCharCode(x);
    return 'data:audio/wav;base64,' + btoa(s);
  }
  function asMedia() {
    if (!apple) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (!clip) { clip = document.createElement('audio'); clip.loop = true; clip.preload = 'auto'; clip.setAttribute('playsinline', ''); clip.setAttribute('x-webkit-airplay', 'deny'); clip.src = silence(); }
    if (sounds || tunes) { if (clip.paused) clip.play().catch(() => {}); } else clip.pause();
  }

  function build() {
    ac = new AC();
    const squeeze = ac.createDynamicsCompressor(), loud = ac.createGain(), top = ac.createDynamicsCompressor();
    squeeze.threshold.value = -16; squeeze.ratio.value = 4;
    loud.gain.value = 2.1;                                                        // small speakers need a strong signal
    top.threshold.value = -3; top.knee.value = 0; top.ratio.value = 20; top.attack.value = .002; top.release.value = .12;      // and this keeps it from ever crackling
    squeeze.connect(loud); loud.connect(top); top.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = sounds ? FULL.sfx : 0; sfx.connect(squeeze);
    music = ac.createGain(); music.gain.value = playing && tunes ? FULL.music * level : 0; music.connect(squeeze);
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    due = 0; asked = 0;
  }

  // Called on every tap. "again" starts over from nothing, for when the speaker button is switched back on.
  function start(again) {
    wakeVoice();
    if (!AC) return;
    asMedia();
    const stuck = ac && ac.state !== 'running' && asked && performance.now() - asked > 900;
    if (ac && (again === true || stuck || ac.state === 'closed')) { const old = ac; ac = null; if (old.state !== 'closed') old.close().catch(() => {}); }
    if (!ac) build();
    if (ac.state === 'running') asked = 0;
    else { asked ||= performance.now(); ac.resume().catch(() => {}); }           // asleep, or cut off by a call or another app
  }

  /* ---- two instruments: a tone and a puff of noise ---- */
  function tone(f, at, long, { type = 'sine', vol = .2, to, attack = .005, out = sfx, soft } = {}) {
    if (!ac) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + long);
    let last = g;
    if (soft) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = soft; g.connect(q); last = q; }
    o.connect(g); last.connect(out); o.start(t); o.stop(t + long + .03);
  }
  function puff(at, long, { vol = .2, freq = 2000, q = 1, type = 'bandpass', to, out = sfx } = {}) {
    if (!ac) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = hiss; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + long);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5, long + .05);
  }

  const play = {
    tap() { tone(900, 0, .05, { vol: .06, type: 'triangle' }); },
    plate() { puff(0, .02, { vol: .16, freq: 5200, q: 1 }); tone(2350, 0, .26, { vol: .07 }); tone(3720, 0, .13, { vol: .035 }); tone(1960, .07, .18, { vol: .035 }); },          // china on the counter
    plop(n = 0) { tone(230 + n * 55, 0, .16, { to: 520 + n * 120, vol: .30 }); puff(0, .09, { vol: .12, freq: 700, q: .7, to: 300 }); },
    no() { tone(210, 0, .11, { vol: .16, type: 'triangle' }); tone(170, .10, .15, { vol: .16, type: 'triangle' }); },
    door() { for (const [f, t] of [[1760, 0], [2093, .09], [1760, .18], [2093, .29]]) { tone(f, t, .6, { vol: .070 }); tone(f * 2.76, t, .22, { vol: .022 }); } puff(.02, .10, { vol: .05, freq: 800, q: .8 }); },          // the brass bell on its spring
    order() { tone(660, 0, .09, { vol: .13, type: 'triangle' }); tone(990, .07, .13, { vol: .13, type: 'triangle' }); },
    served() { [523, 659, 784].forEach((f, i) => tone(f, i * .06, .2, { vol: .16, type: 'triangle' })); },
    register() {
      puff(0, .05, { vol: .30, freq: 1500, q: 1 }); puff(.07, .05, { vol: .26, freq: 1100, q: 1 });
      for (const f of [2093, 2637, 4186]) tone(f, .13, .8, { vol: .10 });
      puff(.14, .14, { vol: .14, freq: 600, q: .6 });
    },
    buy() { play.register(); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .30 + i * .07, .32, { vol: .13, type: 'triangle' })); },
    put() { tone(420, 0, .10, { to: 640, vol: .16, type: 'triangle' }); puff(0, .05, { vol: .14, freq: 1600, q: .8 }); },
    boing() { tone(300, 0, .22, { to: 720, vol: .18, type: 'triangle' }); },
    count(n) { const f = 523.25 * 2 ** ([0, 0, 2, 4, 5, 7, 9, 11, 12, 14, 16][n] / 12); tone(f, 0, .42, { vol: .17, type: 'triangle' }); tone(f * 3, 0, .16, { vol: .035 }); },      // one step up the scale for every donut
    hmm() { [[392, 0], [349, .17]].forEach(([f, t]) => tone(f, t, .26, { vol: .13, type: 'triangle', soft: 1200 })); },                                                             // not quite: soft, never a buzzer
    munch() { for (const t of [0, .10, .19]) puff(t, .06, { vol: .26 - t * .5, freq: 1500 - t * 3000, q: .9, to: 500 }); tone(300, .27, .20, { to: 420, vol: .12, type: 'triangle', soft: 1500 }); },
    dayDone() { [[523, 0], [659, .12], [784, .24], [1047, .38], [784, .56], [1047, .70]].forEach(([f, t]) => { tone(f, t, .34, { vol: .17, type: 'triangle' }); tone(f / 2, t, .30, { vol: .10 }); }); },
  };

  // what the decorations say when somebody taps them
  const pets = {
    cat() { tone(520, 0, .17, { to: 840, vol: .17, type: 'triangle', attack: .04, soft: 2200 }); tone(840, .15, .36, { to: 460, vol: .17, type: 'triangle', attack: .02, soft: 1900 }); for (let i = 0; i < 26; i++) puff(.62 + i * .042, .030, { vol: .12 * Math.sin((i + 1) / 27 * Math.PI), freq: 190, q: 1.2 }); },          // meow, then a purr
    clock() { for (const t of [0, .72]) { tone(784, t, .22, { vol: .20, attack: .02 }); tone(622, t + .24, .34, { vol: .20, attack: .02 }); puff(t, .05, { vol: .04, freq: 1500, q: 1 }); puff(t + .24, .06, { vol: .04, freq: 1200, q: 1 }); } },          // cuck-oo, cuck-oo
    train() { for (const [t, l] of [[0, .16], [.24, .46]]) for (const f of [523, 659, 784]) tone(f, t, l, { vol: .055, type: 'square', attack: .02, soft: 1500 }); for (let i = 0; i < 8; i++) puff(.80 + i * (.13 - i * .006), .08, { vol: i % 2 ? .08 : .13, freq: 820, q: .8, to: 500 }); },          // toot, toooot, chuff chuff
    rocker() { tone(150, 0, .30, { to: 215, vol: .10, type: 'sawtooth', attack: .08, soft: 760 }); tone(205, .42, .34, { to: 140, vol: .09, type: 'sawtooth', attack: .08, soft: 700 }); },          // creak
    gumballs() { puff(0, .06, { vol: .24, freq: 1300, q: 1.4 }); puff(.09, .05, { vol: .22, freq: 1700, q: 1.4 }); for (let i = 0; i < 7; i++) tone(1250 - i * 90 + (i % 2) * 160, .20 + i * .058, .07, { vol: .09, type: 'triangle' }); tone(1568, .68, .24, { vol: .12 }); },          // crank, tumble, plink
    record() { for (let i = 0; i < 20; i++) puff(i * .095 + (i * 7 % 5) * .012, .012, { vol: .07, freq: 3600, q: 2 }); for (const [f, t, l] of [[659, .10, .16], [784, .28, .16], [1047, .46, .30], [988, .82, .16], [880, 1.00, .16], [784, 1.18, .54]]) { tone(f, t, l * 1.25, { vol: .085, type: 'square', attack: .015, soft: 1700 }); tone(f / 2, t, l, { vol: .06, type: 'triangle' }); } },          // a scratchy old tune
    sunflowers() { for (let i = 0; i < 5; i++) puff(i * .06, .08, { vol: .09, freq: 3800 + (i % 2) * 1400, q: .7 }); tone(660, .06, .20, { to: 880, vol: .09, type: 'triangle' }); },
    rug() { puff(0, .09, { vol: .24, freq: 260, q: .8 }); puff(.17, .09, { vol: .20, freq: 230, q: .8 }); tone(130, 0, .10, { to: 80, vol: .20 }); },          // two soft footsteps
  };

  /* ---- the band ----------------------------------------------------------
     A piano rag: two beats to a bar and four little steps to a beat. The left
     hand goes low note, chord, low note, chord, while the tune skips around it.
     The tune sits out every other time through, so there's room to think. */
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const CHORDS = { C: [[60, 64, 67], [36, 43]], A7: [[61, 64, 67], [33, 40]], D7: [[60, 62, 66], [38, 33]], G7: [[59, 62, 65], [31, 38]], F: [[60, 65, 69], [29, 36]], Fo: [[60, 63, 69], [30, 36]], Cg: [[60, 64, 67], [31, 36]] };
  const BARS = ['C', 'A7', 'D7', 'G7', 'C', 'A7', 'D7/G7', 'C/G7', 'F', 'Fo', 'Cg', 'A7', 'D7', 'G7', 'C', 'G7'];          // a slash changes chords halfway through the bar
  const TUNE = [ // [step in the bar, note, how many steps long]
    [[0, 76, 1], [1, 79, 2], [3, 76, 1], [4, 79, 2], [6, 84, 2]], [[0, 81, 1], [1, 79, 2], [3, 76, 1], [4, 73, 4]],
    [[0, 74, 1], [1, 78, 2], [3, 81, 1], [4, 84, 2], [6, 81, 2]], [[0, 83, 1], [1, 81, 2], [3, 77, 1], [4, 74, 3], [7, 75, 1]],
    [[0, 76, 1], [1, 79, 2], [3, 76, 1], [4, 79, 2], [6, 84, 2]], [[0, 85, 1], [1, 81, 2], [3, 79, 1], [4, 76, 2], [6, 73, 2]],
    [[0, 74, 1], [1, 78, 2], [3, 81, 1], [4, 79, 2], [6, 74, 1], [7, 71, 1]], [[0, 72, 3], [4, 74, 1], [5, 76, 1], [6, 77, 1], [7, 79, 1]],
    [[0, 81, 1], [1, 84, 2], [3, 81, 1], [4, 77, 4]], [[0, 81, 1], [1, 84, 2], [3, 81, 1], [4, 78, 4]],
    [[0, 79, 1], [1, 84, 2], [3, 79, 1], [4, 76, 2], [6, 79, 2]], [[0, 79, 1], [1, 76, 2], [3, 73, 1], [4, 81, 4]],
    [[0, 81, 1], [1, 78, 1], [2, 74, 1], [3, 78, 1], [4, 84, 2], [6, 81, 2]], [[0, 83, 1], [1, 79, 2], [3, 77, 1], [4, 74, 2], [6, 71, 2]],
    [[0, 72, 2], [2, 76, 1], [3, 79, 2], [5, 76, 1], [6, 72, 2]], [[0, 67, 2], [4, 67, 1], [5, 71, 1], [6, 74, 1], [7, 75, 1]],
  ];
  // an upright piano that could use a tuning: every key is two strings, a hair apart
  const key = (n, at, long, vol) => { tone(hz(n), at, long, { type: 'triangle', vol, out: music }); tone(hz(n) * 1.0045, at, long * .8, { type: 'triangle', vol: vol * .55, out: music }); tone(hz(n) * 3, at, .09, { vol: vol * .22, out: music }); };

  function band() {
    if (!ac || !playing || ac.state !== 'running') return;
    if (due < ac.currentTime - .3) due = ac.currentTime + .05;
    while (due < ac.currentTime + .18) {
      const at = due - ac.currentTime, tick = 60 / tempo / 4, s = step % 8, bar = Math.floor(step / 8) % 16, round = Math.floor(step / 128), names = BARS[bar].split('/'), [chord, bass] = CHORDS[names[s > 3 ? names.length - 1 : 0]];
      if (s % 4 === 0) { const n = bass[names.length > 1 ? 0 : s / 4]; tone(hz(n), at, tick * 2.2, { type: 'triangle', vol: .32, out: music, soft: 560 }); tone(hz(n) * 2, at, tick * 1.1, { vol: .07, out: music }); }
      if (s % 4 === 2) { for (const n of chord) tone(hz(n), at, tick * 1.1, { type: 'triangle', vol: .052, out: music, soft: 2200 }); puff(at, .03, { vol: .020, freq: 7600, q: .7, type: 'highpass', out: music }); }
      if (round % 2 === 0) for (const [k, n, l] of TUNE[bar]) if (k === s) key(n, at, tick * l * 1.15 + .05, s === 0 || s === 4 ? .092 : .078);
      step++; due += tick;
    }
  }

  /* ---- the voice ----------------------------------------------------------
     Only voices that live on the device, so nothing is ever sent anywhere.
     Without one, the counting notes still climb and nothing else changes. */
  const talker = window.speechSynthesis, NICE = ['Ava', 'Samantha', 'Allison', 'Zoe', 'Jenny', 'Aria', 'Zira'];
  let voice, saying, awake = false;
  function findVoice() {
    const all = talker.getVoices().filter(v => v.localService && /^en/i.test(v.lang)), us = all.filter(v => /us/i.test(v.lang));
    voice = NICE.map(n => us.find(v => v.name.includes(n))).find(Boolean) || us.find(v => v.default) || us[0] || all[0];
  }
  if (talker) { findVoice(); talker.addEventListener?.('voiceschanged', findVoice); }          // some browsers take a moment to list their voices, so ask right away
  // An iPad won't let a page talk on its own until it has said something during a tap. So the first taps say a silent nothing.
  function wakeVoice() {
    if (!talker || awake || !sounds || talker.speaking || talker.pending) return;
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.onstart = u.onend = () => { awake = true; }; talker.speak(u);
  }
  function say(text, { pitch = 1.15, wait } = {}) {                     // wait: finish the last sentence first
    if (!talker || !sounds) return false;
    if (!voice) findVoice();
    if (!voice && !apple) return false;          // (every voice on an iPad or a phone from Apple lives on the device, listed or not)
    const cut = !wait && (talker.speaking || talker.pending), u = saying = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-US'; u.rate = .95; u.pitch = pitch;
    if (cut) { talker.cancel(); setTimeout(() => { if (saying === u && sounds) talker.speak(u); }, 40); } else talker.speak(u);
    if (music && playing && tunes) { const t = ac.currentTime, g = music.gain; g.cancelScheduledValues(t); g.setTargetAtTime(FULL.music * level * .45, t, .05); g.setTargetAtTime(FULL.music * level, t + .5 + text.length * .07, .25); }        // the band plays softer while somebody talks
    return true;
  }
  function shush() { saying = null; if (talker && (talker.speaking || talker.pending)) talker.cancel(); }

  return {
    ...play, start, band, say, shush,
    pet(id) { (pets[id] || play.boing)(); },
    music(go, speed, loud = 1) { playing = go; if (speed) { tempo = speed; level = loud; } if (go && ac) due = Math.max(due, ac.currentTime + .06); if (music) { music.gain.cancelScheduledValues(ac.currentTime); music.gain.setTargetAtTime(go && tunes ? FULL.music * level : 0, ac.currentTime, .12); } },
    set(s, m) { sounds = s; tunes = m; if (!s) shush(); if (sfx) sfx.gain.value = s ? FULL.sfx : 0; if (music) { music.gain.cancelScheduledValues(ac.currentTime); music.gain.setTargetAtTime(playing && m ? FULL.music * level : 0, ac.currentTime, .08); } if (clip && !s && !m) clip.pause(); },
    hush(quiet) { if (quiet) shush(); if (!ac) return; (quiet ? ac.suspend() : ac.resume()).catch(() => {}); if (quiet && clip) clip.pause(); },
    get state() { return { speakers: ac ? ac.state : 'none', media: clip ? !clip.paused : null, apple, voice: voice ? voice.name : null }; },
  };
})();
