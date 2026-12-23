// Spy mode: armored cars, blasters, gadget crates, and the garage. Rules only; game.js draws it.
// Nobody gets hurt: a car that runs out of armor spins, reboots and drives on.
(function () {
  const GADGETS = { rocket: 'Rocket', oil: 'Oil slick', shield: 'Shield', turbo: 'Turbo' }, KINDS = Object.keys(GADGETS);
  // --- garage: what intel buys. Upgrades only count in spy mode, so lap times and races with friends stay fair.
  const PARTS = [
    { id: 'engine', name: 'Engine', does: 'Higher top speed', cost: [120, 260, 450] }, { id: 'tyres', name: 'Tires', does: 'More grip in corners', cost: [120, 260, 450] },
    { id: 'armor', name: 'Armor', does: 'Takes more hits', cost: [100, 220, 400] }, { id: 'blaster', name: 'Blaster', does: 'Hits harder, recharges faster', cost: [100, 220, 400] }
  ];
  const load = () => { try { const g = JSON.parse(localStorage.getItem('mlgf-garage')); if (g && typeof g === 'object') return g; } catch (e) {} return {}; };
  const saved = load(), Garage = {
    PARTS, get intel() { return Math.max(0, saved.intel | 0); }, level: id => Math.max(0, Math.min(3, saved[id] | 0)),
    save() { try { localStorage.setItem('mlgf-garage', JSON.stringify(saved)); } catch (e) {} },
    earn(n) { saved.intel = Garage.intel + n; Garage.save(); },
    price(id) { return PARTS.find(p => p.id === id).cost[Garage.level(id)]; },
    buy(id) { const c = Garage.price(id); if (c == null || Garage.intel < c) return false; saved.intel = Garage.intel - c; saved[id] = Garage.level(id) + 1; Garage.save(); return true; }
  };
  const LONG = 3.2, WIDE = 1.7;
  function create(T, field, level, up = Garage.level) {
    const crates = []; const gap = 330, n = Math.max(3, Math.round(T.L / gap)); for (let i = 0; i < n; i++) for (const d of [-.55, 0, .55]) crates.push({ s: (i + .6) * T.L / n, d: d * T.hw, off: 0 });
    for (const a of field) { a.armor = 100; a.stun = 0; a.cool = 4 + Math.random() * 4; a.safe = 0; }
    const max = 100 + up('armor') * 25; return { bolts: [], oils: [], crates, level, up, max, armor: max, energy: 1, gadget: null, shield: 0, turbo: 0, stun: 0, safe: 0, cool: 0, hits: 0, wrecks: 0, found: 0, target: null };
  }
  function step(S, T, field, me, prog, dt, fire, use) {
    const ev = [], power = S.up('blaster');
    for (const k of ['shield', 'turbo', 'stun', 'safe', 'cool']) S[k] = Math.max(0, S[k] - dt);
    S.energy = Math.min(1, S.energy + dt * (.2 + power * .05));
    me.boost = 1 + S.up('engine') * .035 + (S.turbo > 0 ? .28 : 0); me.gripUp = 1 + S.up('tyres') * .06;
    // aim: the nearest rival ahead, roughly in front
    S.target = null; let near = 110; for (const a of field) { const g = a.prog - prog; if (g > 4 && g < near && !a.stun && Math.abs(a.d - me.d) < 2.2 + g * .06) { near = g; S.target = a; } }
    if (fire && !S.stun && !S.cool && S.energy >= .14) { S.energy -= .14; S.cool = .2; S.bolts.push({ p: prog + 3, d: me.d, v: me.v + 85, mine: true, at: S.target, life: 1.5, side: S.flip = -(S.flip || 1) }); ev.push(['shot']); }
    if (use && S.gadget && !S.stun) { const g = S.gadget; S.gadget = null; ev.push(['use', g]); if (g === 'rocket') S.bolts.push({ p: prog + 3, d: me.d, v: me.v + 48, mine: true, rocket: true, at: S.target || field.filter(a => a.prog > prog && !a.stun).sort((a, b) => a.prog - b.prog)[0], life: 4 }); if (g === 'oil') S.oils.push({ p: prog - 4, d: me.d, mine: true, life: 25 }); if (g === 'shield') S.shield = 6; if (g === 'turbo') S.turbo = 2.4; }
    // rivals shoot too: whoever is just ahead of them, you or each other
    for (const a of field) {
      a.stun = Math.max(0, a.stun - dt); a.safe = Math.max(0, a.safe - dt); a.cool -= dt; if (a.stun || a.cool > 0) continue; a.cool = .4;
      const g = prog - a.prog, atMe = g > 7 && g < 75 && Math.abs(me.d - a.d) < 1.9 && !S.stun && !S.safe, b = field.find(b => b !== a && b.prog - a.prog > 7 && b.prog - a.prog < 60 && Math.abs(b.d - a.d) < 1.7 && !b.stun);
      if (atMe && Math.random() < .25 + S.level * .4) { a.cool = 3.6 - S.level * 1.6 + Math.random() * 2; S.bolts.push({ p: a.prog + 3, d: a.d, v: a.v + 70, from: a, atMe: true, life: 1.3 }); ev.push(['incoming']); } else if (b && Math.random() < .2) { a.cool = 4 + Math.random() * 3; S.bolts.push({ p: a.prog + 3, d: a.d, v: a.v + 70, from: a, at: b, life: 1.3 }); }
    }
    const hurt = (a, n, mine) => { if (a.stun || a.safe) return; a.armor -= n; ev.push(['hit', a, mine]); if (mine) S.hits++; if (a.armor <= 0) { a.armor = 100; a.stun = 2.1; a.safe = 5; ev.push(['wreck', a, mine]); if (mine) S.wrecks++; } };
    const hurtMe = n => { if (S.stun || S.safe) return; if (S.shield > 0) { ev.push(['blocked']); return; } S.armor -= n; ev.push(['ouch']); if (S.armor <= 0) { S.armor = Math.round(S.max * .7); S.stun = 1.7; S.safe = 5; ev.push(['down']); } };
    for (const b of S.bolts) {
      const was = b.p; b.p += b.v * dt; b.life -= dt; const to = b.at && !b.at.stun ? b.at.d : b.atMe ? null : b.d; if (to != null && (b.rocket || b.mine || b.at)) b.d += Math.max(-1, Math.min(1, to - b.d)) * Math.min(1, dt * (b.rocket ? 9 : 4)); if (b.rocket && b.at) b.v = Math.max(b.v, b.at.v + 40);
      if (!b.mine && prog > was - LONG && prog < b.p + LONG && Math.abs(me.d - b.d) < WIDE && !(me.up > 1)) { b.life = 0; hurtMe(9 + S.level * 9); continue; }
      for (const a of field) if (a !== b.from && a.prog > was - LONG && a.prog < b.p + LONG && Math.abs(a.d - b.d) < WIDE) { b.life = 0; hurt(a, b.rocket ? 100 : b.mine ? 25 + power * 6 : 14, b.mine); break; }
    }
    S.bolts = S.bolts.filter(b => b.life > 0);
    for (const o of S.oils) { o.life -= dt; for (const a of field) if (Math.abs(a.prog - o.p) < 3 && Math.abs(a.d - o.d) < 2.3 && !a.stun && !a.safe) { o.life = 0; hurt(a, 100, true); } } S.oils = S.oils.filter(o => o.life > 0);
    const s = ((prog % T.L) + T.L) % T.L; for (const c of S.crates) { c.off = Math.max(0, c.off - dt); if (!c.off && Math.abs(c.s - s) < 2.6 && Math.abs(c.d - me.d) < 2) { c.off = 9; S.found++; S.armor = Math.min(S.max, S.armor + 12); if (!S.gadget) S.gadget = KINDS[Math.floor(Math.random() * KINDS.length)]; ev.push(['crate', S.gadget]); } }
    return ev;
  }
  const pay = (place, S) => [100, 80, 65, 50, 40, 32, 26, 20][place - 1] + S.hits * 2 + S.wrecks * 6 + S.found * 2;
  window.Spy = { GADGETS, Garage, create, step, pay };
})();
