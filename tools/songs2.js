// Two more original loops, written as notes. "Boat Drinks" is reggae; "Neon Rain" is synthwave. Record with: node tools/record2.js
(function () {
  const SR = 44100, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function studio(len) {
    const x = new OfflineAudioContext(2, Math.ceil(len * SR), SR), vol = v => { const g = x.createGain(); g.gain.value = v; return g; }, bq = (t, f, q = .7) => { const b = x.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, pan = p => { const n = x.createStereoPanner(); n.pan.value = p; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[0]; };
    const comp = x.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; const master = vol(.6); comp.connect(master); master.connect(x.destination);
    const nb = x.createBuffer(1, SR * 2, SR), nd = nb.getChannelData(0); let s = 17; for (let i = 0; i < nd.length; i++) { s = (s * 16807) % 2147483647; nd[i] = s / 1073741823 - 1; }
    const echo = (time, fb, wet, cut) => { const inp = vol(1), d = x.createDelay(2), f = vol(fb), w = vol(wet); d.delayTime.value = time; inp.connect(d); chain(d, bq('lowpass', cut), f, d); d.connect(w); w.connect(comp); return inp; };
    const note = (type, m, t, len, v, out, { a = .005, r = .05, cents = 0, decay = 0 } = {}) => { const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.value = hz(m); o.detune.value = cents; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); if (decay) g.gain.setTargetAtTime(v * .12, t + a, decay); const e = t + Math.max(a + .01, len); g.gain.setTargetAtTime(0, e, r / 3); o.connect(g); g.connect(out); o.start(t); o.stop(e + r * 2); return o; };
    const hiss = (t, len, v, type, f, p = 0, out = comp) => { const n = x.createBufferSource(), g = x.createGain(); n.buffer = nb; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); chain(n, bq(type, f, .7), g, pan(p), out); n.start(t, (t * 7) % 1); n.stop(t + len); };
    const drum = (t, f0, f1, len, v, type = 'sine', out = comp) => { const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .45); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); chain(o, g, out); o.start(t); o.stop(t + len); };
    return { x, vol, bq, pan, chain, comp, echo, note, hiss, drum, done: () => x.startRendering() };
  }
  // a sunny one-drop in G, with guitar skanks on the offbeat
  const reggae = { LEN: 24 * 4 * 60 / 152, render() {
    const B = 60 / 152, BAR = B * 4, BARS = 24, S = studio(BARS * BAR), { note, hiss, drum, chain, bq, vol, pan, comp, x } = S, at = (b, q) => b * BAR + q * B + (q % 1 ? B * .06 : 0);
    const maj = [0, 4, 7], min = [0, 3, 7], CH = { G: [55, maj], C: [60, maj], D: [62, maj], Em: [52, min], Am: [57, min], Bm: [59, min] }, SEQ = ['G', 'G', 'C', 'D', 'G', 'G', 'C', 'D', 'Em', 'Em', 'C', 'G', 'Am', 'Am', 'D', 'D', 'G', 'Bm', 'C', 'D', 'G', 'Em', 'C', 'D'];
    const skank = chain(bq('highpass', 420), bq('lowpass', 4200), vol(1.0), pan(-.35), comp), dub = S.echo(B * 1.5, .45, .16, 1700), organ = chain(bq('lowpass', 2200), vol(.34), pan(.4), comp), bass = chain(bq('lowpass', 520, .9), vol(.2), comp), lead = chain(bq('lowpass', 3000), vol(.6), pan(.12), comp); { const send = vol(.5); lead.connect(send); send.connect(dub); }
    // melody: [bar, beat, beats, note]
    const M = [[0,1,1,74],[0,2,.5,71],[0,2.5,1.5,67],[1,1,.5,69],[1,1.5,.5,71],[1,2,2,74],[2,1,1,76],[2,2,.5,74],[2,2.5,1.5,72],[3,1,.5,74],[3,1.5,.5,72],[3,2,2,69],[4,1,1,74],[4,2,.5,71],[4,2.5,1.5,67],[5,1,.5,69],[5,1.5,.5,71],[5,2,2,74],[6,1,1,79],[6,2,.5,76],[6,2.5,1.5,72],[7,1,1,69],[7,2,2,66],
      [16,0,1.5,79],[16,1.5,.5,78],[16,2,2,74],[17,1,1,71],[17,2,2,74],[18,0,1.5,76],[18,1.5,.5,74],[18,2,2,72],[19,1,.5,69],[19,1.5,.5,71],[19,2,2,74],[20,0,1.5,79],[20,1.5,.5,78],[20,2,2,74],[21,1,1,71],[21,2,2,67],[22,1,1,72],[22,2,.5,71],[22,2.5,1.5,69],[23,0,3,67]];
    for (let b = 0; b < BARS; b++) {
      const [r, q3] = CH[SEQ[b]], next = CH[SEQ[(b + 1) % BARS]][0], mid = b >= 8 && b < 16, root = (r > 57 ? r - 24 : r - 12);
      for (const q of [1, 3]) for (const [n, i] of q3.map((n, i) => [n, i])) { note('sawtooth', r + n + (r < 57 ? 12 : 0), at(b, q), B * .16, .3, skank, { cents: i * 4 - 4, r: .03 }); note('square', r + n + (r < 57 ? 12 : 0), at(b, q), B * .14, .12, skank, { r: .03 }); }
      if (b % 8 === 7) note('sawtooth', r + 12 + q3[2], at(b, 3), B * .15, .4, dub, { r: .03 });
      for (const q of [.5, 1, 2.5, 3]) for (const n of q3) { note('sine', r + n, at(b, q), B * .3, .5, organ, { r: .04 }); note('sine', r + n + 12, at(b, q), B * .3, .22, organ, { r: .04 }); } // bubbling organ
      const L = b % 2 ? [[0, 1.2, 0], [1.5, .45, 7], [2, .9, 4], [3, .45, 2], [3.5, .4, next > 57 ? next - 24 - root - 1 : next - 12 - root - 1]] : [[0, 1.4, 0], [2, .45, 0], [2.5, .45, 4], [3, .8, 7]]; for (const [q, l, n] of L) { let m = root + (n === 4 ? q3[1] : n); if (Math.abs(n) > 9) m = root; note('triangle', m, at(b, q), l * B, .85, bass, { a: .012, r: .06 }); note('sine', m, at(b, q), l * B, .5, bass, { a: .012, r: .06 }); }
      drum(at(b, 2), 125, 50, .26, .5); if (mid || b >= 16) drum(at(b, 0), 115, 50, .2, .25); hiss(at(b, 2), .05, .5, 'highpass', 1800); drum(at(b, 2), 900, 640, .04, .32, 'triangle'); // one drop with rim click
      for (let q = 0; q < 8; q++) hiss(at(b, q / 2), q % 2 ? .07 : .035, q % 2 ? .2 : .12, 'highpass', 7000, .3); if (b % 4 === 3) { for (const [q, f] of [[3, 330], [3.33, 280], [3.66, 220]]) drum(at(b, q), f, f * .7, .16, .3, 'sine', b % 8 === 7 ? dub : comp); }
      if (mid && b % 2 === 0) { const c = [...q3, 12]; c.forEach((n, i) => note('triangle', r + 12 + n, at(b, 2 + i * .5), B * .5, .4, lead, { decay: .15 })); }
    }
    for (const [b, q, l, n] of M) { const o = note('square', n, at(b, q), l * B * .85, .13, lead, { a: .02, r: .1 }), p = note('sine', n + 12, at(b, q), l * B * .85, .32, lead, { a: .02, r: .1 }); if (l >= 1.5) for (const k of [o, p]) { const v = x.createOscillator(), g = vol(0); v.frequency.value = 5; g.gain.setValueAtTime(0, at(b, q) + .15); g.gain.linearRampToValueAtTime(13, at(b, q) + .4); v.connect(g); g.connect(k.detune); v.start(at(b, q)); v.stop(at(b, q) + l * B); } }
    return S.done();
  } };
  const synth = { LEN: 32 * 4 * 60 / 118, render() {
    const B = 60 / 118, BAR = B * 4, BARS = 32, S = studio(BARS * BAR), { note, hiss, drum, chain, bq, vol, pan, comp, x } = S, at = (b, q) => b * BAR + q * B, min = [0, 3, 7, 10], maj = [0, 4, 7, 11];
    const SEQ = [[57, min], [53, maj], [60, maj], [55, [0, 4, 7, 12]]], duck = vol(1); duck.connect(comp); for (let b = 0; b < BARS; b++) for (let q = 0; q < 4; q++) { duck.gain.setValueAtTime(.35, at(b, q)); duck.gain.linearRampToValueAtTime(1, at(b, q) + B * .7); }
    const padF = bq('lowpass', 900, 1), pad = chain(padF, vol(.13), duck), bassF = bq('lowpass', 700, 3), bass = chain(bassF, vol(.34), duck), arp = chain(bq('lowpass', 3200), vol(.13), pan(.35), duck), ec = S.echo(B * .75, .42, .22, 2600), lead = chain(bq('lowpass', 3000), vol(.17), comp); { const a = vol(.5), l = vol(.7); arp.connect(a); a.connect(ec); lead.connect(l); l.connect(ec); }
    for (let b = 0; b < BARS; b += 8) { padF.frequency.setValueAtTime(700, at(b, 0)); padF.frequency.linearRampToValueAtTime(2300, at(b + 7, 3)); }
    const M = [[0,0,1.5,76],[0,1.5,.5,74],[0,2,2,72],[1,0,1,72],[1,1,1,74],[1,2,2,76],[2,0,1.5,79],[2,1.5,.5,76],[2,2,2,74],[3,0,3,71],[3,3,1,72],[4,0,1.5,76],[4,1.5,.5,79],[4,2,2,81],[5,0,1,79],[5,1,1,76],[5,2,2,77],[6,0,1.5,79],[6,1.5,.5,76],[6,2,2,72],[7,0,2,74],[7,2,2,71]];
    for (let b = 0; b < BARS; b++) {
      const [r, c] = SEQ[(b >> (b >= 16 && b < 24 ? 1 : 0)) % 4], part = b >> 3, soft = part === 2, fill = b % 8 === 7, low = r > 56 ? r - 24 : r - 12;
      for (const n of c) for (const d of [-9, 0, 9]) note('sawtooth', r + n, at(b, 0), BAR * .96, .22, pad, { a: .12, r: .3, cents: d });
      for (let q = 0; q < 16; q++) { if (!(soft && b % 8 < 4)) if (q % 4) for (const d of [-6, 6]) note('sawtooth', low + (q % 4 === 3 ? 12 : 0), at(b, q / 4), B * .2, .42, bass, { r: .03, cents: d }); if (part > 0) note('square', r + 12 + c[[0, 2, 1, 3, 2, 1, 3, 2][q % 8]] + (q > 7 ? 12 : 0), at(b, q / 4), B * .16, .4, arp, { decay: .06, r: .06 }); }
      if (!(soft && b % 8 < 4)) { for (let q = 0; q < 4; q++) drum(at(b, q), 160, 45, .3, .72); for (const q of [1, 3]) { hiss(at(b, q), .24, .42, 'bandpass', 1900); hiss(at(b, q), .12, .2, 'highpass', 4500); drum(at(b, q), 220, 160, .12, .28, 'triangle'); } for (let q = 0; q < 4; q++) hiss(at(b, q + .5), .09, .12, 'highpass', 8500, -.25); }
      if (fill) [3, 3.25, 3.5, 3.75].forEach((q, i) => drum(at(b, q), 300 - i * 50, 150 - i * 22, .22, .42)); if (b % 8 === 0) hiss(at(b, 0), 1.6, .2, 'highpass', 5000);
    }
    for (const p of [8, 24]) for (const [b, q, l, n] of M) for (const d of [-7, 7]) note('sawtooth', n, at(p + b, q), l * B * .92, .4, lead, { a: .02, r: .12, cents: d });
    return S.done();
  } };
  window.Songs = { 'boat-drinks': reggae, 'neon-rain': synth };
})();
