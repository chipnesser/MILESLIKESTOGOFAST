// The rules: rolling, popping, flipping, tricks, landing, scoring. No graphics in here.
(function () {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // secs: how long a trick takes. pts: what it's worth
  const TRICKS = { whip: { name: 'Tailwhip', secs: .72, pts: 350 }, bars: { name: 'Barspin', secs: .48, pts: 200 }, superman: { name: 'Superman', secs: .78, pts: 300 }, spin: { name: '360', secs: .82, pts: 400 } };
  const FEEL = { flip: 7.4, perfect: .24, good: .6, sketchy: 1.0, finish: .8 }; // flip: turning speed. The rest are landing angles, in radians
  function create(C) { return { C, x: 4, y: C.h(4), v: 7, vx: 7, vy: 0, air: false, airT: 0, pitch: C.slope(4), w: 0, crouch: 0, held: false, pop: 0, trick: null, did: [], next: 0, mult: 1, score: 0, over: null, seen: {}, best: '', t: 0, wasHeld: 0, bike: 0, swap: null, tapped: 9 }; }
  // in: { hold, flip (-1 front .. 1 back), trick }. Returns a list of things that happened, for sound and pictures
  function step(R, inp, dt) {
    const C = R.C, ev = []; if (R.over) return ev; R.t += dt; const J = C.jumps[R.next];
    if (!R.air) {
      R.tapped = inp.hold && !R.held ? 0 : R.tapped + dt; const X = C.swap; if (!R.bike && !R.swap && R.x >= X.from) { const ok = R.tapped < .5; R.swap = { p: 0, ok }; ev.push(['leap', ok]); }
      if (R.swap) { R.x += 13 * dt; R.v = 13; R.y = C.h(R.x); R.pitch = C.slope(R.x); R.held = !!inp.hold; R.swap.p = (R.x - X.from) / (X.x - X.from); if (R.swap.p >= 1) { const pts = R.swap.ok ? 1000 * R.mult : 0; R.score += pts; if (pts) R.mult = Math.min(12, R.mult + 1); R.bike = 1; ev.push(['swapped', R.swap.ok, pts]); R.swap = null; R.crouch = .8; } return ev; }
      const want = J ? J.v : 9, down = !!inp.hold; R.v += (want - R.v) * Math.min(1, dt * 1.9); R.crouch += ((down ? 1 : 0) - R.crouch) * Math.min(1, dt * 12);
      if (down) { R.wasHeld += dt; R.rel = 0; } else if (R.held) { R.rel = 1e-6; R.charge = Math.min(1, R.wasHeld / .22); R.wasHeld = 0; } else if (R.rel) R.rel += dt; R.held = down;
      const a = C.slope(R.x); R.x += Math.cos(a) * R.v * dt; R.y = C.h(R.x); R.pitch += wrap(a - R.pitch) * Math.min(1, dt * 22); R.w = 0;
      if (J && R.x >= J.x) { // off the lip: let go just before it for the biggest pop
        const q = R.held ? 1 : R.rel ? (R.rel < .15 ? 3 : R.rel < .4 ? 2 : 1) : 0, pop = [0, .5, 1.0, 1.7][q] * (R.rel ? R.charge : 1); R.air = true; R.airT = 0; R.vx = J.v * Math.cos(J.a); R.vy = J.v * Math.sin(J.a) + pop; R.y = J.y; R.x = J.x; R.pitch = J.a; R.did = []; R.trick = null; R.popped = q; R.held = false; R.rel = 0; R.wasHeld = 0; ev.push(['pop', q, J]);
      }
      if (R.x >= C.end) { R.over = 'wrap'; ev.push(['wrap']); }
      return ev;
    }
    R.airT += dt; R.crouch *= 1 - Math.min(1, dt * 6); R.vy -= C.G * dt; R.x += R.vx * dt; R.y += R.vy * dt; const goal = Math.atan2(R.vy, R.vx), err = wrap(goal * .9 - R.pitch);
    if (inp.flip) R.w += (inp.flip * FEEL.flip * (R.bike ? 1.12 : 1) - R.w) * Math.min(1, dt * 10); else if (Math.abs(err) < 1.15) R.w += (err * 5.5 - R.w) * Math.min(1, dt * 11); else R.w *= 1 - Math.min(1, dt * .9); // hands off: the bike settles toward the landing once it's close
    R.pitch += R.w * dt;
    if (R.trick) { R.trick.p += dt / TRICKS[R.trick.id].secs; if (R.trick.p >= 1) { R.did.push(R.trick.id); ev.push(['did', R.trick.id]); R.trick = null; } } else if (inp.trick) { R.trick = { id: inp.trick, p: 0 }; ev.push(['start', inp.trick]); }
    if (R.y <= C.h(R.x) && R.x > J.x + .3) land(R, J, ev);
    return ev;
  }
  function land(R, J, ev) {
    const C = R.C, a = C.slope(R.x), off = Math.abs(wrap(R.pitch - a)); if (R.trick && R.trick.p >= FEEL.finish) { R.did.push(R.trick.id); R.trick = null; }
    R.y = C.h(R.x); const cased = R.x < J.kx - .4; if (R.trick || off > FEEL.sketchy) { R.over = 'cut'; ev.push(['crash', R.trick ? 'Ran out of air' : wrap(R.pitch - a) > 0 ? 'Too far back' : 'Over the front']); return; }
    const turns = Math.round((R.pitch - a) / (Math.PI * 2)), n = Math.abs(turns), words = [], size = ['', '', 'Double ', 'Triple ', 'Quad '][n] || ''; let pts = 0; if (n) { words.push(size + (turns > 0 ? 'Backflip' : 'Frontflip')); pts += [0, 600, 2000, 4500, 8000][Math.min(4, n)] * (turns < 0 ? 1.2 : 1); }
    const c = {}; for (const id of R.did) c[id] = (c[id] || 0) + 1; for (const id in c) { words.push(['', '', 'Double ', 'Triple ', 'Quad '][Math.min(4, c[id])] + TRICKS[id].name); pts += TRICKS[id].pts * c[id] * (1 + (c[id] - 1) * .5); }
    const q = cased || off > FEEL.good ? 0 : off > FEEL.perfect ? 1 : 2, name = words.join(' + '), kinds = Object.keys(c).length + (n ? 1 : 0), again = R.seen[name]; pts *= 1 + (kinds - 1) * .5; if (R.popped === 3) pts += 100; if (again) pts *= .5; if (name) R.seen[name] = 1; pts = Math.round(pts * [.6, 1, 1.5][q] / 10) * 10 * R.mult;
    R.score += pts; if (pts > (R.top || 0) && name) { R.top = pts; R.best = name; } if (name) R.mult = q ? Math.min(12, R.mult + (q === 2 ? 1 : .5)) : Math.max(1, Math.floor(R.mult / 2)); else if (!q) R.mult = Math.max(1, R.mult - 1);
    R.pitch = wrap(R.pitch); R.air = false; R.v = Math.min(18, Math.hypot(R.vx, R.vy) * Math.cos(Math.atan2(R.vy, R.vx) - a)); R.next++; R.did = []; R.w = 0; ev.push(['land', q, name, pts, again]);
  }
  // the computer rider: runs the title screen, and doubles as a test
  const PLANS = [['bars'], ['F'], ['whip'], ['spin'], ['F', 'bars'], ['superman'], ['whip', 'bars'], ['F', 'whip'], ['spin'], ['f'], ['whip', 'superman'], ['F', 'F', 'superman']];
  function auto(R) {
    const J = R.C.jumps[R.next], o = { hold: false, flip: 0, trick: null }; if (!J) return o; if (!R.air) { const d = R.C.swap.from - R.x; if (!R.bike && d < 14 && d > -8) { o.hold = d < 3; return o; } const s = (J.x - R.x) / Math.max(6, R.v); o.hold = s < .6 && s > .07; return o; }
    const plan = PLANS[R.next % PLANS.length], turns = plan.filter(p => p === 'F' || p === 'f').length, dir = plan.includes('f') ? -1 : 1, tricks = plan.filter(p => TRICKS[p]); if (turns) { const turned = (R.pitch - J.a) * dir, need = turns * Math.PI * 2 - (dir > 0 ? J.a - J.phi : J.phi - J.a) - .75; if (turned < need) o.flip = dir; }
    if (!R.trick && R.did.length < tricks.length && R.airT > .08) o.trick = tricks[R.did.length]; return o;
  }
  window.Ride = { create, step, auto, TRICKS, FEEL, wrap };
})();
