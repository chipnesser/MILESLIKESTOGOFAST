// An original alt rock loop, "Kettle Bottoms", written as notes and played by made-up instruments.
// The game plays the finished recording in audio/. Change the notes here, then run: node tools/record.js
(function () {
  const BPM = 150, B = 60 / BPM, BAR = B * 4, BARS = 32, LEN = BARS * BAR, SR = 44100;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), E = 40, G = 43, A = 45, C = 48, D = 50; // guitar roots
  const VERSE = [E, E, G, D, E, E, G, A], CHORUS = [C, G, D, E, C, G, D, D], BRIDGE = [A, A, C, C, E, E, D, D], ROOTS = [...VERSE, ...CHORUS, ...BRIDGE, ...CHORUS];
  // chorus tune: [bar, beat, length in beats, note]
  const TUNE = [[0,0,1.5,76],[0,1.5,.5,74],[0,2,2,71],[1,0,1,74],[1,1,.5,71],[1,1.5,2.5,67],[2,0,1.5,69],[2,1.5,.5,71],[2,2,1,74],[2,3,1,69],[3,0,3,71],[3,3,.5,67],[3,3.5,.5,69],[4,0,1.5,76],[4,1.5,.5,79],[4,2,2,76],[5,0,1,74],[5,1,.5,76],[5,1.5,2.5,74],[6,0,1.5,69],[6,1.5,.5,71],[6,2,2,74],[7,0,2,78],[7,2,2,81]];
  let buffer = null, pending = null, src = null, gain = null;
  function render() {
    if (pending) return pending; const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return Promise.reject();
    const x = new O(2, Math.ceil(LEN * SR), SR), at = (bar, beat) => bar * BAR + beat * B;
    const N = (t, o = {}) => Object.assign(x[t](), o), bq = (type, f, q = .7) => { const b = x.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, vol = v => { const g = x.createGain(); g.gain.value = v; return g; };
    const pan = p => { if (x.createStereoPanner) { const n = x.createStereoPanner(); n.pan.value = p; return n; } return vol(1); }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[0]; };
    const fuzz = k => { const w = x.createWaveShaper(), c = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const v = i / 1023.5 - 1; c[i] = Math.tanh(v * k); } w.curve = c; w.oversample = '2x'; return w; };
    const comp = x.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16; const master = vol(.55); comp.connect(master); master.connect(x.destination);
    const amp = (p, drive, v) => chain(bq('highpass', 110), fuzz(drive), bq('peaking', 750, .8), bq('lowpass', 4300, .6), bq('lowpass', 6000, .6), vol(v), pan(p), comp);
    const L = amp(-.75, 9, .5), R = amp(.75, 8, .5), lead = chain(bq('highpass', 250), fuzz(4), bq('lowpass', 3000, .7), vol(.3), pan(.1), comp), clean = chain(bq('lowpass', 2600, .5), vol(.32), pan(-.2), comp);
    { const d = x.createDelay(1), f = vol(.32), w = vol(.3); d.delayTime.value = B * .75; lead.connect(d); d.connect(f); f.connect(d); chain(d, bq('lowpass', 1800), w); w.connect(comp); w.gain.value = .02; const cd = x.createDelay(1), cw = vol(.09); cd.delayTime.value = B * .75; clean.connect(cd); cd.connect(cw); cw.connect(comp); }
    const bass = chain(fuzz(2.2), bq('highpass', 45), bq('lowpass', 1100, .8), vol(.17), comp);
    const osc = (type, f, t, len, v, out, cents = 0, tail = .03) => { const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.value = f; o.detune.value = cents; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setValueAtTime(v, Math.max(t + .005, t + len - tail)); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .01); return [o, g]; };
    const power = (root, t, len, mute, v = 1) => { for (const [out, c] of [[L, -5], [R, 6]]) { let to = out; if (mute) { const f = bq('lowpass', 900, 1); f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(260, t + len); f.connect(out); to = f; } for (const [n, a] of [[0, .3], [7, .22], [12, .16]]) osc('sawtooth', hz(root + n), t + (c > 0 ? .007 : 0), len, a * v, to, c + (Math.sin(t * 37 + n) * 3), mute ? len * .6 : .03); } };
    const nb = x.createBuffer(1, SR * 2, SR), nd = nb.getChannelData(0); let s = 11; for (let i = 0; i < nd.length; i++) { s = (s * 16807) % 2147483647; nd[i] = s / 1073741823 - 1; }
    const hiss = (t, len, v, type, f, p = 0) => { const n = x.createBufferSource(), g = x.createGain(); n.buffer = nb; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); chain(n, bq(type, f, .6), g, pan(p), comp); n.start(t, (t * 7) % 1); n.stop(t + len); };
    const kick = (t, v = 1) => { const o = x.createOscillator(), g = x.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + .09); g.gain.setValueAtTime(.5 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); chain(o, g, comp); o.start(t); o.stop(t + .25); hiss(t, .012, .25 * v, 'highpass', 2500); };
    const snare = (t, v = 1) => { hiss(t, .19, .42 * v, 'highpass', 1300); const o = x.createOscillator(), g = x.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(235, t); o.frequency.exponentialRampToValueAtTime(165, t + .08); g.gain.setValueAtTime(.4 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .13); chain(o, g, comp); o.start(t); o.stop(t + .14); };
    const hat = (t, v, open) => hiss(t, open ? .22 : .045, v, 'highpass', 7500, .3), crash = t => hiss(t, 1.5, .24, 'highpass', 4200, -.3), tom = (t, f) => { const o = x.createOscillator(), g = x.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .2); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); chain(o, g, comp); o.start(t); o.stop(t + .25); };
    for (let b = 0; b < BARS; b++) {
      const part = b >> 3, i = b & 7, r = ROOTS[b], chorus = part === 1 || part === 3, bridge = part === 2, next = ROOTS[(b + 1) % BARS], fill = i === 7;
      // guitars
      if (chorus) { power(r, at(b, 0), B * 1.45); power(r, at(b, 1.5), B * .95); for (const q of [2.5, 3, 3.5]) power(r, at(b, q), B * .46); }
      else if (bridge) { const v = [0, 7, 12, 15, 19, 15, 12, 7]; for (let q = 0; q < 8; q++) { const n = r + 12 + (v[q] === 15 && (r === C || r === D) ? 16 : v[q]); const [, g] = osc('triangle', hz(n), at(b, q / 2), B * 1.1, .5, clean); g.gain.setTargetAtTime(.02, at(b, q / 2) + .02, .2); } if (i >= 4) power(r, at(b, 0), BAR * .98, false, .7); }
      else { for (let q = 0; q < 8; q++) { const hit = q === 0 || q === 3 || (q === 6 && i % 2); power(hit && q === 6 ? r + 3 : r, at(b, q / 2), hit ? B * .47 : B * .3, !hit, hit ? 1 : 1.15); } }
      // bass
      for (let q = 0; q < 8; q++) { if (bridge && i < 4 && q % 4) continue; const n = q === 7 && !bridge ? (next + r) >> 1 : r; osc('sawtooth', hz(n - 12), at(b, q / 2), bridge && i < 4 ? B * 1.9 : B * .46, .5, bass); osc('sine', hz(n - 12), at(b, q / 2), bridge && i < 4 ? B * 1.9 : B * .46, .25, bass); }
      // drums
      if (i === 0) crash(at(b, 0)); if (chorus && i === 4) crash(at(b, 0));
      if (bridge && i < 4) { kick(at(b, 0)); snare(at(b, 2), .7); for (let q = 0; q < 4; q++) hat(at(b, q), .07); }
      else if (fill) { kick(at(b, 0)); snare(at(b, 1)); kick(at(b, 1.5)); for (let q = 0; q < 8; q++) q < 4 ? snare(at(b, 2 + q / 4), .45 + q * .12) : tom(at(b, 2 + q / 4), 210 - (q - 4) * 32); }
      else { for (const q of chorus ? [0, .5, 2, 2.5] : [0, 1.5, 2.5]) kick(at(b, q)); if (i % 2 && !chorus) kick(at(b, 3.5), .8); snare(at(b, 1)); snare(at(b, 3)); for (let q = 0; q < 8; q++) hat(at(b, q / 2), q % 2 ? .07 : .12, chorus && q % 2 === 0); }
    }
    for (const p of [8, 24]) for (const [b, q, l, n] of TUNE) for (const [c, a, up] of [[-6, .3, 0], [6, .3, 0], [0, .1, 12]]) { const t = at(p + b, q), [o] = osc('sawtooth', hz(n + up), t, l * B * .96, a, lead, c, .05); if (l >= 1.5) { const lf = x.createOscillator(), lg = vol(0); lf.frequency.value = 5.6; lg.gain.setValueAtTime(0, t + .2); lg.gain.linearRampToValueAtTime(16, t + .5); lf.connect(lg); lg.connect(o.detune); lf.start(t); lf.stop(t + l * B); } }
    pending = new Promise((ok, no) => { x.oncomplete = e => { buffer = e.renderedBuffer; ok(buffer); }; const p = x.startRendering(); if (p && p.catch) p.catch(no); }); return pending;
  }
  window.Song = { render, LEN };
})();
