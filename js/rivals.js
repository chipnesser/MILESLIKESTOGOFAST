// The other drivers in race mode. Each one follows the road, brakes for corners, and steers round anyone in the way.
(function () {
  const NAMES = ['Turbo Tina', 'Gus Gasket', 'Bratwurst Bob', 'Lady Lugnut', 'Curds McWhey', 'Prof. Piston', 'Skids Malone'], COLORS = [0xff8a1e, 0x9a4bff, 0xf4f4ef, 0xff4fa0, 0x22262c, 0x20c8c0, 0x7ed321];
  const LONG = 4.7, WIDE = 2.15;
  // slot 0 is the front of the grid
  const slot = i => ({ back: 9 + i * 7.5, d: i % 2 ? 2.9 : -2.9 });
  function create(T, mySlot, models) { const L = []; for (let i = 0, s = 0; i < NAMES.length; i++, s++) { if (s === mySlot) s++; const g = slot(s); L.push({ name: NAMES[i], model: models[i], prog: -g.back, d: g.d, lane: g.d * .75, v: 0, skill: i, bump: 0, done: null, wob: i * 1.7 }); } return L; }
  // people: everyone who isn't a computer driver, as {prog, d, v}
  function drive(L, T, pace, people, factor, dt, time, finish) {
    const mid = people.length ? people.reduce((t, p) => t + p.prog, 0) / people.length : null;
    const R = Physics.rideOf(T), lim = T.hw - 1.3;
    for (const a of L) {
      const s = ((a.prog % T.L) + T.L) % T.L, i = Math.floor(s / T.ds) % T.n;
      // stay in touch with the player: hold back a little if far ahead, push if far behind
      const lead = mid == null ? 0 : a.prog - mid, close = Math.max(-.10, Math.min(.17, -lead / 420));
      let want = pace.v[i] / (factor * (.955 + a.skill * .017)) * (1 + close) * (1 + Math.sin(time * .35 + a.wob) * .015), lane = a.lane - Math.sign(T.k[i]) * Math.min(1, Math.abs(T.k[i]) * -60) * 1.6;
      // look at everyone just ahead
      const others = L.filter(b => b !== a).map(b => [b.prog - a.prog, b.d, b.v]); for (const p of people) others.push([p.prog - a.prog, p.d, p.v]);
      for (const [gap, d, v] of others) if (gap > 0 && gap < 9 + a.v * .55 && Math.abs(d - a.d) < WIDE + .7) { const room = side => lim - side * d; const side = room(1) > room(-1) ? 1 : -1; lane = d + side * (WIDE + 1.1); if (gap < 7 + a.v * .16 && Math.abs(d - a.d) < WIDE) want = Math.min(want, v * .97); }
      if (a.stun > 0) { want = 3; lane = a.d; } // knocked out in spy mode
      lane = Math.max(-lim, Math.min(lim, lane));
      const acc = want > a.v ? Math.min(want - a.v, Physics.accelAt(a.v, R) * .98 * dt) : Math.max(want - a.v, -R.brake * dt); a.v = Math.max(0, a.v + acc + a.bump); a.bump = 0;
      const slide = Math.max(-2.6, Math.min(2.6, (lane - a.d) * 1.5)) * Math.min(1, a.v / 10); a.d += slide * dt; a.yaw = slide / Math.max(8, a.v);
      a.prog += a.v * dt / Math.max(.6, 1 - a.d * T.k[i]); if (a.done == null && a.prog >= finish) a.done = time;
    }
    // rivals don't drive through each other
    for (const a of L) for (const b of L) if (a !== b && Math.abs(a.prog - b.prog) < LONG && Math.abs(a.d - b.d) < WIDE) { const p = (WIDE - Math.abs(a.d - b.d)) * .5 * Math.min(1, dt * 8), s = a.d >= b.d ? 1 : -1; a.d += s * p; b.d -= s * p; }
  }
  // contact with the player: a shove, not a crash. Cars run by another device are only read, never moved.
  function contact(L, T, me, myProg) {
    let hit = 0; const h = T.at(me.s).h, reach = me.up > 1 ? 0 : 1;
    if (reach) for (const a of L) { const gap = a.prog - myProg, side = me.d - a.d; if (Math.abs(gap) > LONG || Math.abs(side) > WIDE) continue;
      const overlapSide = WIDE - Math.abs(side), overlapLong = LONG - Math.abs(gap);
      if (overlapSide * 1.6 < overlapLong) { const s = side >= 0 ? 1 : -1, p = overlapSide * .55; me.x += Math.cos(h) * s * p; me.z += Math.sin(h) * s * p; me.d += s * p; if (!a.remote) a.d -= s * p; hit = Math.max(hit, .25); }
      else if (gap > 0 && me.v > a.v) { const dv = me.v - a.v; hit = Math.max(hit, Math.min(1, dv / 12)); me.v = Math.max(0, a.v - 1); if (!a.remote) a.bump = Math.min(6, dv * .5); }
      else if (gap < 0 && a.v > me.v) { const dv = a.v - me.v; hit = Math.max(hit, Math.min(.6, dv / 16)); me.v += dv * .35; if (!a.remote) a.v = Math.max(0, me.v - 2); } }
    return hit;
  }
  function step(L, T, pace, me, myProg, factor, dt, time, finish) { drive(L, T, pace, [{ prog: myProg, d: me.d, v: me.v }], factor, dt, time, finish); return contact(L, T, me, myProg); }
  window.Rivals = { NAMES, COLORS, slot, create, step, drive, contact };
})();
