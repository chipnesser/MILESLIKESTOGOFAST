// How the car drives. Change the numbers in CAR to change how it feels.
(function () {
  const CAR = { top: 69, push: 11, brake: 23, grip: 20.5, windOn: 3.4, windOff: 6, reverse: 7, tightest: 9 }; // metres and seconds
  // a jet ski: slower, driftier, floaty, and it has no real brakes
  const SKI = { top: 42, push: 9, brake: 11, grip: 15, windOn: 3, windOff: 4.5, reverse: 4, tightest: 8, drift: 3.2, wide: 5, water: true };
  // braking for you: from = how much help you must need, ahead = seconds it looks ahead, over = how much too fast (1 = perfect), push = how hard
  const HELP = { from: .28, ahead: .2, over: 1.5, push: .35 };
  // gas and brake together while turning = skid. brake = how much braking is left, swing = extra turn, follow = how slowly the car goes where it points, most = biggest angle
  const SKID = { brake: .5, swing: .5, follow: 2.6, most: .42 };
  const RIDES = { car: CAR, jetski: SKI }, rideOf = T => RIDES[T.def.ride] || CAR;
  let tune = {}; // the player's chosen car, from garage-cars.js
  const wrap = Track.wrap;
  const accelAt = (v, R = CAR) => Math.max(0, R.push * (1 - (v / R.top) ** 2)) + .05;
  function spawn(T, s) {
    const p = T.at(s);
    return { x: p.x, y: p.y, z: p.z, h: p.h, dir: p.h, v: 0, steer: 0, i: Math.floor(((s % T.L) + T.L) % T.L / T.ds) % T.n, s: ((s % T.L) + T.L) % T.L, d: 0, slip: 0, grass: false, hit: 0, hitCool: 0, travelled: 0, boost: 1, gripUp: 1, skid: 0, up: 0, vy: 0, jumped: 0, landed: 0 };
  }
  // input: {steer -1..1, gas 0..1, brake 0..1, auto: the game is driving}; help: 0..1 from the adaptive coach
  function step(c, T, input, help, pace, dt) {
    const base = rideOf(T), wet = base.water, CAR = wet ? base : Object.assign({}, base, { top: base.top * (tune.top || 1), push: base.push * (tune.push || 1), grip: base.grip * (tune.grip || 1), brake: base.brake * (tune.brake || 1) }), mud = wet ? 0 : tune.mud || 0, air = c.up > .05;
    // the wheel winds on slowly and springs back quickly, and slower still at speed, so a tap is a nudge
    const winding = input.steer * c.steer >= 0 && Math.abs(input.steer) > Math.abs(c.steer), rate = winding ? CAR.windOn / (1 + Math.max(0, c.v - 15) * .022) : CAR.windOff;
    c.steer += Math.max(-dt * rate, Math.min(dt * rate, input.steer - c.steer));
    const grass = Math.abs(c.d) > T.hw + (CAR.wide || 1.2); c.grass = grass;
    const grip = CAR.grip * c.gripUp * (1 + help * .4) * (grass ? .5 + mud * .3 : 1);
    const here = T.at(c.s);
    let gas = input.gas, brake = input.brake;
    // skid: builds quickly, fades over half a second so the car settles instead of snapping straight
    const both = !wet && !air && gas > .3 && brake > .3, sliding = both && c.v > 9 && Math.abs(c.steer) > .12;
    c.skid = Math.max(0, Math.min(1, (c.skid || 0) + (sliding ? dt * 5 : -dt * 2)));
    // helper: a late grab at the brakes when you are far too fast for the corner you are arriving at.
    // It steps in late and gently on purpose, so running wide and hitting a wall can still happen.
    c.helping = false;
    if (help > HELP.from && c.v > 14 && !sliding) {
      const auto = input.auto, vi = Math.floor(((c.s + c.v * (auto ? .35 : HELP.ahead)) % T.L) / T.ds) % T.n;
      if (c.v > pace.v[vi] * (auto ? 1.02 : HELP.over - help * .3)) { c.helping = !input.brake; gas = 0; brake = Math.max(brake, auto ? .75 : HELP.push + help * .3); }
    }
    let a = 0;
    if (gas) a += Math.max(gas < 1 ? -2 : 0, accelAt(c.v / (c.boost * (.45 + .55 * gas)), CAR)) * c.boost * gas * (grass ? .4 + mud * .45 : 1) * (air ? .2 : 1);
    if (brake) a -= c.v > .5 ? CAR.brake * brake * (both && !c.helping ? SKID.brake : 1) * (grass ? .6 : 1) : (gas ? 0 : 5);
    if (!gas && !brake) a -= Math.sign(c.v) * 2.2;
    a -= c.v * Math.abs(c.v) * .0004 + here.slope * 6;
    a -= Math.abs(c.steer) * Math.min(1, c.v / 30) * 2.5;
    if (grass && c.v > 13) a -= (c.v - 13) * (wet ? .7 : 1.5 * (1 - mud));
    const was = c.v; c.v += a * dt;
    if (!gas && !brake && was * c.v <= 0) c.v = 0;
    c.v = Math.max(-CAR.reverse, Math.min(CAR.top * c.boost, c.v));
    const v = c.v, bend = Math.min(1 / CAR.tightest, grip * 1.12 / Math.max(1, v * v));
    let turn = c.steer * bend * v;
    // helper: a gentle hand on the wheel, only when you are not fighting it
    const off = wrap(here.h - c.h);
    if (v > 6 && Math.abs(off) < 1.2) {
      const w = .24 + help * .45, look = T.at(c.s + v * .15).k * v, aim = Math.max(-.25, Math.min(.25, -c.d * .02));
      let t = look * .8 + (off + aim) * 1.5;
      if (c.steer * t < 0) t *= .25;
      const lim = grip / Math.max(6, v); t = Math.max(-lim, Math.min(lim, t));
      turn += t * w; const cap = grip * 1.2 / Math.max(6, v); turn = Math.max(-Math.max(cap, Math.abs(c.steer * bend * v)), Math.min(Math.max(cap, Math.abs(c.steer * bend * v)), turn));
    }
    if (air) turn *= .25;
    if (sliding) turn *= 1 + c.skid * SKID.swing;
    c.h += turn * dt; c.turn = turn;
    const follow = CAR.drift || (grass ? 3.5 : 9);
    c.dir += wrap(c.h - c.dir) * Math.min(1, dt * (air ? .5 : Math.min(follow, follow + (SKID.follow - follow) * c.skid)));
    if (c.skid) c.h = c.dir + Math.max(-SKID.most, Math.min(SKID.most, wrap(c.h - c.dir)));
    c.slip = wrap(c.h - c.dir);
    c.x += Math.sin(c.dir) * v * dt; c.z -= Math.cos(c.dir) * v * dt;
    const oldS = c.s, q = T.locate(c.x, c.z, c.i); c.i = q.i; c.s = q.s; c.d = q.d;
    let ds = c.s - oldS; if (ds > T.L / 2) ds -= T.L; if (ds < -T.L / 2) ds += T.L; c.travelled += ds;
    // ramps
    c.jumped = c.landed = 0;
    for (const m of T.jumps) { if (!air && oldS < m && c.s >= m && c.s - oldS < 50 && Math.abs(c.d) < 4.2 && v > 9) { c.vy = 3 + v * .13; c.up = .06; c.jumped = 1; } }
    if (c.up > 0) { c.up += c.vy * dt; c.vy -= 11 * dt; if (c.up <= 0) { c.up = 0; c.vy = 0; c.landed = 1; } }
    // walls: bounce off and keep going
    c.hit = 0; c.hitCool = Math.max(0, c.hitCool - dt);
    const lim = T.wall - 1.1;
    if (Math.abs(c.d) > lim) {
      const side = Math.sign(c.d), t = T.at(c.s), rel = wrap(c.dir - t.h), into = Math.sin(rel) * v * side;
      const push = (Math.abs(c.d) - lim) * side; c.x -= Math.cos(t.h) * push; c.z -= Math.sin(t.h) * push; c.d = lim * side;
      if (into > 0) {
        const fwd = Math.cos(rel) >= 0 ? 1 : -1, hard = into > 5;
        const out = Math.min(.16, .03 + into * .006) * -side * fwd * Math.sign(v || 1);
        const face = fwd > 0 ? t.h : t.h + Math.PI;
        c.dir = face + out; c.h = hard ? face + out * .8 : c.h + wrap(face + out - c.h) * .25;
        if (hard) { c.v *= Math.max(.3, .8 - into * .03); if (!c.hitCool) { c.hit = into; c.hitCool = 1.2; } } else c.v *= 1 - dt * 1.2;
      }
    }
    c.y = T.at(c.s).y;
  }
  window.Physics = { HELP, setCar(d) { tune = d || {}; }, CAR, SKI, rideOf, spawn, step, accelAt, pace: T => { const R = rideOf(T); return T.pace(R.grip * .88, R.brake * .72, v => accelAt(v, R), R.top - 1); } };
})();
