// Every sound is made on the fly. No audio files. The rock track is in music.js.
(function () {
  let ac, out, eng, squeal, wind, muted = false, music = true, loud = 0;
  const gears = [0, 14, 25, 37, 49, 60, 72];
  function noise() { const b = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s; }
  function start() {
    try {
      if (ac) { ac.resume(); return; }
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
      const lp = ac.createBiquadFilter(), g = ac.createGain(); lp.type = 'lowpass'; g.gain.value = 0; lp.connect(g); g.connect(out);
      const os = [[1, 'triangle', .42], [.5, 'sawtooth', .16], [1.5, 'triangle', .12], [.25, 'sine', .3]].map(([m, t, v]) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = t; a.gain.value = v; o.connect(a); a.connect(lp); o.start(); return [o, m]; });
      eng = { lp, g, os };
      const mk = (type, f, q) => { const s = noise(), b = ac.createBiquadFilter(), a = ac.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = 0; s.connect(b); b.connect(a); a.connect(out); s.start(); return { b, a }; };
      Music.play(ac, ac.destination, () => music ? loud : 0);
      squeal = mk('bandpass', 780, 3); wind = mk('lowpass', 500, .5);
    } catch (e) { ac = null; }
  }
  function rpm(v) { v = Math.abs(v); let g = 1; while (g < 6 && v > gears[g]) g++; const f = (v - gears[g - 1] * .62) / (gears[g] - gears[g - 1] * .62); return { gear: g, r: Math.max(.16, Math.min(1, .2 + f * .8)) }; }
  function drive(c, gas, on) {
    if (!ac) return; const t = ac.currentTime, q = rpm(c.v), f = (42 + q.r * 120) * (c.tone || 1);
    for (const [o, m] of eng.os) o.frequency.setTargetAtTime(f * m, t, .035);
    eng.lp.frequency.setTargetAtTime(220 + q.r * 480 + gas * 260, t, .05);
    eng.g.gain.setTargetAtTime(on ? .10 + gas * .09 : 0, t, .06);
    squeal.a.gain.setTargetAtTime(on && !c.grass && c.v > 10 ? Math.min(.09, Math.max(0, Math.abs(c.slip) - .06) * 2) : 0, t, .05);
    wind.a.gain.setTargetAtTime(on ? Math.min(.35, Math.abs(c.v) / 69 * .16 + (c.grass ? .22 * Math.min(1, c.v / 12) : 0)) : 0, t, .08);
    wind.b.frequency.setTargetAtTime(c.grass ? 260 : 500 + c.v * 14, t, .1);
  }
  function tone(f, len, type = 'square', vol = .16, to) { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(a); a.connect(out); o.start(); o.stop(t + len); }
  function thump(p) { if (!ac) return; tone(130, .3, 'sine', .6 * p, 40); const s = noise(), a = ac.createGain(), t = ac.currentTime; a.gain.setValueAtTime(.4 * p, t); a.gain.exponentialRampToValueAtTime(.001, t + .25); s.connect(a); a.connect(out); s.start(); s.stop(t + .26); }
  function splash() { if (!ac) return; const s = noise(), b = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime; b.type = 'lowpass'; b.frequency.setValueAtTime(2600, t); b.frequency.exponentialRampToValueAtTime(300, t + .5); a.gain.setValueAtTime(.35, t); a.gain.exponentialRampToValueAtTime(.001, t + .55); s.connect(b); b.connect(a); a.connect(out); s.start(); s.stop(t + .56); }
  const zap = mine => { tone(mine ? 1300 : 700, .11, 'sawtooth', mine ? .06 : .035, mine ? 240 : 160); }, power = () => [523, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .14), i * 55));
  window.Sound = { zap, power, splash, start, band(v) { loud = v; if (ac) Music.fade(ac, music ? v : 0); }, music(m) { music = m; if (ac) Music.fade(ac, m ? loud : 0); }, drive, rpm, thump, beep: hi => tone(hi ? 880 : 440, hi ? .5 : .18), tune(win) { (win ? [523, 659, 784, 1047, 784, 1047] : [392, 494, 587]).forEach((f, i) => setTimeout(() => tone(f, .28, 'square', .12), i * 130)); }, mute(m) { muted = m; if (out) out.gain.value = m ? 0 : .5; } };
})();
