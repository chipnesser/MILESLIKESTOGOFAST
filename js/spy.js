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
  // Playing friends: every device decides what happens to its own car, and the host decides for the computer cars.
  // link = { id, host, send(kind, numbers) }. A person is known by their id, computer car number i by -(i + 1).
  const who = (field, a) => a.human ? a.pid : -(field.indexOf(a) + 1), find = (field, n) => n > 0 ? field.find(a => a.pid === n) : field[-n - 1];
  const DAMAGE = { me: { bolt: 18, rocket: 60, oil: 60 } };
  function step(S, T, field, me, prog, dt, fire, use, link) {
    const ev = [], power = S.up('blaster'), boss = !link || link.host, tell = (k, a) => link && link.send(k, a);
    for (const k of ['shield', 'turbo', 'stun', 'safe', 'cool']) S[k] = Math.max(0, S[k] - dt);
    S.energy = Math.min(1, S.energy + dt * (.2 + power * .05));
    if (link) me.boost = (me.boost || 1) + (S.turbo > 0 ? .28 : 0); else me.boost = 1 + S.up('engine') * .035 + (S.turbo > 0 ? .28 : 0); me.gripUp = 1 + S.up('tyres') * .06;
    // aim: the nearest car ahead, roughly in front
    S.target = null; let near = 110; for (const a of field) { const g = a.prog - prog; if (g > 4 && g < near && !a.stun && a.done == null && Math.abs(a.d - me.d) < 2.2 + g * .06) { near = g; S.target = a; } }
    const shoot = (b, kind) => { S.bolts.push(b); tell(kind, [b.p, b.d, b.v, b.at ? who(field, b.at) : 0]); };
    if (fire && !S.stun && !S.cool && S.energy >= .14) { S.energy -= .14; S.cool = .2; shoot({ p: prog + 3, d: me.d, v: me.v + 85, mine: true, at: S.target, life: 1.5, side: S.flip = -(S.flip || 1) }, 'bolt'); ev.push(['shot']); }
    if (use && S.gadget && !S.stun) { const g = S.gadget; S.gadget = null; ev.push(['use', g]); if (g === 'rocket') shoot({ p: prog + 3, d: me.d, v: me.v + 48, mine: true, rocket: true, at: S.target || field.filter(a => a.prog > prog && !a.stun && a.done == null).sort((a, b) => a.prog - b.prog)[0], life: 4 }, 'rocket'); if (g === 'oil') { const o = { p: prog - 4, d: me.d, mine: true, life: 25, id: (link ? link.id * 1000 : 0) + (S.made = (S.made || 0) + 1) }; S.oils.push(o); tell('oil', [o.p, o.d, o.id]); } if (g === 'shield') S.shield = 6; if (g === 'turbo') S.turbo = 2.4; }
    // computer agents shoot at whoever is just ahead of them
    for (const a of field) {
      a.stun = Math.max(0, a.stun - dt); if (a.human) continue; a.safe = Math.max(0, a.safe - dt); if (!boss) continue; a.cool -= dt; if (a.stun || a.cool > 0) continue; a.cool = .4;
      const g = prog - a.prog, atMe = g > 7 && g < 75 && Math.abs(me.d - a.d) < 1.9 && !S.stun && !S.safe && !S.out, b = field.find(b => b !== a && b.done == null && b.prog - a.prog > 7 && b.prog - a.prog < (b.human ? 75 : 60) && Math.abs(b.d - a.d) < 1.8 && !b.stun), k = -(field.indexOf(a) + 1);
      if (atMe && Math.random() < .25 + S.level * .4) { a.cool = 3.6 - S.level * 1.6 + Math.random() * 2; const q = { p: a.prog + 3, d: a.d, v: a.v + 70, from: a, life: 1.3 }; S.bolts.push(q); tell('foe', [q.p, q.d, q.v, k]); ev.push(['incoming']); }
      else if (b && Math.random() < (b.human ? .25 + S.level * .4 : .2)) { a.cool = (b.human ? 3 : 4) + Math.random() * 3; const q = { p: a.prog + 3, d: a.d, v: a.v + 70, from: a, at: b.human ? null : b, life: 1.3 }; S.bolts.push(q); tell('foe', [q.p, q.d, q.v, k]); }
    }
    const hurt = (a, n, b) => { if (a.stun || a.safe) return; a.armor -= n; const out = a.armor <= 0; ev.push(['hit', a]); if (out) { a.armor = 100; a.stun = 2.1; a.safe = 5; ev.push(['wreck', a, b.mine]); } if (b.mine) { S.hits++; if (out) S.wrecks++; } else if (b.by) tell('bhit', [-(field.indexOf(a) + 1), b.by, out ? 1 : 0]); };
    const hurtMe = (n, b) => { if (S.stun || S.safe || S.out) return; if (S.shield > 0) { ev.push(['blocked']); return; } S.armor -= n; ev.push(['ouch']); const down = S.armor <= 0; if (down) { S.armor = Math.round(S.max * .7); S.stun = 1.7; S.safe = 5; ev.push(['down', b.by ? find(field, b.by) : b.from]); } tell('mhit', [b.by || 0, down ? 1 : 0]); };
    for (const b of S.bolts) {
      const was = b.p; b.p += b.v * dt; b.life -= dt; const to = b.at === 'me' ? me.d : b.at && !b.at.stun ? b.at.d : b.from ? null : b.d; if (to != null) b.d += Math.max(-1, Math.min(1, to - b.d)) * Math.min(1, dt * (b.rocket ? (link ? 4.5 : 9) : link ? 2.5 : 4)); if (b.rocket && b.at && b.at !== 'me') b.v = Math.max(b.v, b.at.v + 40);
      if (!b.mine && prog > was - LONG && prog < b.p + LONG && Math.abs(me.d - b.d) < WIDE && !(me.up > 1)) { b.life = 0; hurtMe(b.by ? DAMAGE.me[b.rocket ? 'rocket' : 'bolt'] : 9 + S.level * 9, b); continue; }
      for (const a of field) if (a !== b.from && a.prog > was - LONG && a.prog < b.p + LONG && Math.abs(a.d - b.d) < WIDE) { if (b.by && a.pid === b.by) continue; b.life = 0; if (a.human || !boss) ev.push(['spark', a]); else hurt(a, b.rocket ? 100 : b.mine || b.by ? 25 + power * 6 : 14, b); break; }
    }
    S.bolts = S.bolts.filter(b => b.life > 0);
    for (const o of S.oils) { o.life -= dt; if (!o.mine && Math.abs(prog - o.p) < 3 && Math.abs(me.d - o.d) < 2.3 && !S.stun && !S.safe && !(me.up > .5)) { o.life = 0; tell('oilx', [o.id]); hurtMe(DAMAGE.me.oil, o); } if (boss) for (const a of field) if (!a.human && Math.abs(a.prog - o.p) < 3 && Math.abs(a.d - o.d) < 2.3 && !a.stun && !a.safe) { o.life = 0; tell('oilx', [o.id]); hurt(a, 100, o); } } S.oils = S.oils.filter(o => o.life > 0);
    const s = ((prog % T.L) + T.L) % T.L; S.crates.forEach((c, i) => { c.off = Math.max(0, c.off - dt); if (!c.off && Math.abs(c.s - s) < 2.6 && Math.abs(c.d - me.d) < 2) { c.off = 9; tell('crate', [i]); S.found++; S.armor = Math.min(S.max, S.armor + 12); if (!S.gadget) S.gadget = KINDS[Math.floor(Math.random() * KINDS.length)]; ev.push(['crate', S.gadget]); } });
    return ev;
  }
  // something another device told us
  function hear(S, field, link, from, k, a, age) {
    const ev = [], aim = n => n === link.id ? 'me' : n ? find(field, n) : null;
    if (k === 'bolt' || k === 'rocket') { const at = aim(a[3]); S.bolts.push({ p: a[0] + a[2] * age, d: a[1], v: a[2], by: from, at, rocket: k === 'rocket', life: k === 'rocket' ? 4 : 1.5 }); if (at === 'me') ev.push([k === 'rocket' ? 'warn' : 'incoming']); }
    else if (k === 'foe') S.bolts.push({ p: a[0] + a[2] * age, d: a[1], v: a[2], from: find(field, a[3]), life: 1.3 });
    else if (k === 'oil') S.oils.push({ p: a[0], d: a[1], id: a[2], by: from, life: 25 }); else if (k === 'oilx') S.oils = S.oils.filter(o => o.id !== a[0]); else if (k === 'crate') { if (S.crates[a[0]]) S.crates[a[0]].off = 9; }
    else if (k === 'mhit') { const v = find(field, from); if (v) { ev.push(['hit', v]); if (a[1]) { v.stun = 1.7; ev.push(['wreck', v, a[0] === link.id]); } } if (a[0] === link.id) { S.hits++; if (a[1]) S.wrecks++; } }
    else if (k === 'bhit') { const v = find(field, a[0]); if (v) { ev.push(['hit', v]); if (a[2]) ev.push(['wreck', v, a[1] === link.id]); } if (a[1] === link.id) { S.hits++; if (a[2]) S.wrecks++; } }
    return ev;
  }
  const pay = (place, S) => [100, 80, 65, 50, 40, 32, 26, 20][place - 1] + S.hits * 2 + S.wrecks * 6 + S.found * 2;
  window.Spy = { GADGETS, Garage, create, step, hear, pay };
})();
