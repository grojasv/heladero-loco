/* Heladero Loco sounds. Moments only, never ordinary taps:
 * - the kit's sound identity (kit/sound.js): his jingle, an ice-cream van's chime with a mad squeak on top (app.json "sound"), and
 *   the shared palette (success, error, win, notice, pop) in the same chime timbre, with a short vibration on Android;
 * - his own lab effects, synthesised here (Web Audio, no files): the frost when a tub goes into the freezer, the Ninja's whirr, and
 *   a sad slide for a tub rated below 3;
 * - his voice (kit/speech.js: recorded lines, and the phone's voice for the rest). A line waits for a sound that is still playing,
 *   so the jingle never talks over him.
 * One AudioContext for both (the kit joins this file's master gain), one mute switch (heladero.mute, remembered) for sounds, voice
 * and vibration. Nothing sounds before the first tap: the kit waits for it and creates the context there, as browsers require. */
(function () {
  'use strict';
  const KEY = 'heladero.mute';
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }
  let ctx = null, master = null, tapped = false, appUntil = 0;
  for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => { tapped = true; }, { capture: true, once: true, passive: true });

  // The shared context: made on the first tap the kit sees while sound is on (it calls this), or by an effect after a tap.
  function context() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A();
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
    }
    return ctx;
  }
  function ac() {
    if (muted || !tapped) return null;
    const c = context();
    if (c && c.state === 'suspended') c.resume();
    return c;
  }
  const mark = (end) => { appUntil = Math.max(appUntil, end); };
  // One soft note: f → f2 over d seconds, starting t seconds from now.
  function tone({ f = 440, f2, type = 'sine', t = 0, d = 0.15, g = 0.12 }) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), a = c.createGain(), s = c.currentTime + t;
    o.type = type;
    o.frequency.setValueAtTime(f, s);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
    a.gain.setValueAtTime(0.0001, s);
    a.gain.exponentialRampToValueAtTime(g, s + 0.015);
    a.gain.exponentialRampToValueAtTime(0.0001, s + d);
    o.connect(a); a.connect(master);
    o.start(s); o.stop(s + d + 0.03);
    mark(s + d);
  }
  // Filtered noise: a swish (frost) or a motor (spin).
  function noise({ t = 0, d = 0.4, g = 0.05, f = 1500, f2, q = 1.2 }) {
    const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), a = c.createGain(), s = c.currentTime + t;
    src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f, s);
    if (f2) bp.frequency.exponentialRampToValueAtTime(f2, s + d);
    a.gain.setValueAtTime(0.0001, s);
    a.gain.exponentialRampToValueAtTime(g, s + d * 0.25);
    a.gain.exponentialRampToValueAtTime(0.0001, s + d);
    src.connect(bp); bp.connect(a); a.connect(master);
    src.start(s); src.stop(s + d + 0.03);
    mark(s + d);
  }
  const bells = (notes, gap, d = 0.5, g = 0.09) => notes.forEach((f, i) => {
    tone({ f, t: i * gap, d, g });
    tone({ f: f * 2, t: i * gap, d: d * 0.6, g: g * 0.3 });
  });

  // His own effects: the lab's character. The moments every app shares (jingle, win, success, error, notice, pop) are the kit's.
  const Sfx = {
    frost() { noise({ d: 0.7, f: 2500, f2: 6000, g: 0.05 }); bells([1318.5, 1568, 2093], 0.12, 0.6, 0.05); },
    whirr() {
      noise({ d: 1.4, f: 300, f2: 1400, g: 0.07, q: 3 });
      tone({ f: 70, f2: 190, type: 'sawtooth', d: 1.4, g: 0.035 });
    },
    sad() { tone({ f: 392, f2: 311, d: 0.3, g: 0.07, type: 'triangle' }); tone({ f: 311, f2: 233, t: 0.28, d: 0.4, g: 0.07, type: 'triangle' }); },
  };
  // Names older code and the kit modules still ask for: the secret's tada is his jingle, the party's chime the kit's win,
  // a refused backup file the kit's error.
  const ALIAS = { tada: 'jingle', chime: 'win', oops: 'error' };

  const Kit = window.Kit;
  Kit?.sound?.start({ muted: () => muted, context, destination: () => master });

  // The voice is the kit's (kit/speech.js): his recorded Spanish clips when the line has them (speech/, made by
  // `npm run speech`), else the phone's best voice, a little high and quick like him. Nothing is said before the player's
  // first tap (browsers block sound until then, and a voice out of nowhere is rude); reduced motion does not silence him.
  const Speech = Kit?.speech;
  const talk = (on) => document.body.classList.toggle('talking', on);
  Speech?.start({ id: 'heladero-loco', prefix: 'heladero', rate: 1.05, pitch: 1.25, more: false, onStart: () => talk(true), onEnd: () => talk(false) });
  let pending = 0;
  // ms until every sound now playing (the kit's and his own) is over.
  function left() {
    const own = ctx && appUntil > ctx.currentTime ? Math.round((appUntil - ctx.currentTime) * 1000) : 0;
    return Math.max(own, Kit?.sound?.left?.() || 0);
  }
  // A line waits for the sound of its moment: jingle first, then the line, never both at once.
  function speak(text, lang) {
    if (muted || !tapped || !text || !Speech) return;
    clearTimeout(pending);
    const go = () => Speech.say(text, { lang }).catch(() => talk(false));
    const wait = left();
    if (wait) pending = setTimeout(go, wait + 60); else go();
  }

  window.Sound = {
    Sfx,
    speak,
    left,
    get muted() { return muted; },
    setMuted(v) {
      muted = !!v;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* private mode */ }
      if (muted) {
        clearTimeout(pending); Speech?.stop();
        // Cut what is playing: a fresh master gain (the kit's output joins it again in stop()).
        if (master && ctx) { master.disconnect(); master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination); appUntil = 0; }
        Kit?.sound?.stop();
      }
    },
    // → how long it lasts in ms (0 when nothing plays). Never throws: sound is optional.
    play(name, opts) {
      try {
        const n = ALIAS[name] || name;
        if (Sfx[n]) { Sfx[n](); return left(); }
        return Kit?.sound?.play(n, opts) || 0;
      } catch { return 0; }
    },
  };
})();
