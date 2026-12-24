// The race weekend: menus, laps, cameras, timing. Pole position mode.
(function () {
  const $ = id => document.getElementById(id), NAMES = ['roadAmerica', 'lagunaSeca', 'nurburgring', 'monaco', 'tokyo', 'jetSkiBay', 'glenwood', 'riviera'];
  let LAPS = 3, T, P, scene, world, guide;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('mlgf-' + k); localStorage.setItem('mlgf-' + k, v); } catch (e) { return null; } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 1; // true for an iPad with a keyboard attached too
  let gl; try { gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('nogl').hidden = false; $('title').hidden = true; return; }
  gl.setPixelRatio(Quality.ratio);
  const cam = new THREE.PerspectiveCamera(64, 1, .1, 3000);
  const PAINTS = CARS.map(c => [c.name, c.color]);
  let paint = Math.min(CARS.length - 1, Math.max(0, parseInt(store('paint') || '0', 10) || 0));
  // vehicles: the outside, the pole ghost, and what you see when driving
  const col = PAINTS[paint][1], RIGS = { car: { car: CarModel.exterior(CARS[paint]), ghost: CarModel.exterior(CARS[0], true), pit: CarModel.cockpit(col) }, jetski: { car: CarModel.skiBody(col), ghost: CarModel.skiBody(0, true), pit: CarModel.skiSeat(col) } };
  let car, ghost, pit; for (const r of Object.values(RIGS)) { cam.add(r.pit); r.pit.visible = r.ghost.visible = false; r.car.userData.keep = r.ghost.userData.keep = true; } cam.userData.keep = true;
  // dirt bikes: the car rig swaps to a saddle and handlebars, and a big hit throws the rider off
  const PITS = { car: RIGS.car.pit, bike: Bike.seat(col) }; cam.add(PITS.bike); PITS.bike.visible = false; let fall = null, safe = 0; // fall: { t, side } while you're off the bike; safe: seconds you can't be thrown again
  const onBike = () => !!CARS[paint].bike && !wet();
  // spray behind the jet ski
  const SPRAY = 46, sprayM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.3, 0), new THREE.MeshBasicMaterial({ color: 0xf2ffff }), SPRAY), drops = Array.from({ length: SPRAY }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })); let nextDrop = 0; sprayM.frustumCulled = false; sprayM.userData.keep = true;
  const wet = () => !!T.def.water, waterAt = (x, z) => wet() ? Bay.wave(x, z, clock) : 0;
  function spray(x, y, z, h, v, dt, burst = 0) {
    sprayM.visible = wet(); if (!wet()) return; let n = burst || (v > 6 ? 2 : 0);
    while (n--) { const d = drops[nextDrop = (nextDrop + 1) % SPRAY], s = Math.random() < .5 ? -1 : 1, w = 1.5 + Math.random() * 2.5; d.life = .75; d.p.set(x - Math.sin(h) * 1.3 + Math.cos(h) * s * .4, y + .2, z + Math.cos(h) * 1.3 + Math.sin(h) * s * .4); d.v.set(Math.cos(h) * s * w + Math.sin(h) * v * .25, 2 + Math.random() * (burst ? 6 : 3.4), Math.sin(h) * s * w - Math.cos(h) * v * .25); }
    drops.forEach((d, i) => { if (d.life > 0) { d.life -= dt; d.v.y -= 12 * dt; d.p.addScaledVector(d.v, dt); } const k = Math.max(0, d.life) * 1.5; GM.makeScale(k, k, k); GM.setPosition(d.p); sprayM.setMatrixAt(i, GM); }); sprayM.instanceMatrix.needsUpdate = true;
  }
  const RIVALS = ['Turbo Tina', 'Gus Gasket', 'Bratwurst Bob', 'Lady Lugnut', 'Curds McWhey', 'Prof. Piston', 'Skids Malone', 'Clutch Cargill', 'Slow Joe'], GAPS = [1, 1.007, 1.015, 1.026, 1.04, 1.058, 1.08, 1.11, 1.15];
  let mode = 'title', me = null, pole = 0, best = null, lap = 0, lapT = 0, crashes = 0, offs = 0, wasGrass = false, laps = [], clock = 0, count = 0, view = store('view') || 'cockpit', shake = 0, demo = 0, stuck = 0, shown = '', soundOff = false, times = [];
  const fmt = t => t == null ? '-:--.--' : Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (Math.floor(t % 60 * 100) / 100).toFixed(2);
  const mph = v => Math.round(Math.abs(v) * 2.237);

  // --- race mode
  let kind = ['race', 'spy'].includes(store('kind')) ? store('kind') : 'pole', S = null, field = [], gridX = 140, raceT = 0, factor = 1, lastHit = 0; const packs = {}, spare = {};
  // Cannonball run: friends only, no computer cars, one flat-out blast with a bit more engine
  const DASH = 1.12, dash = () => !!net && net.dash;
  let net = null; // set while racing friends: { at, boost, grid, sent, sentN, final }
  const spy = () => net ? net.spy : kind === 'spy', race = () => kind !== 'pole' || !!net, myName = () => (store('name') || 'MILES').toUpperCase(), myProg = () => me.travelled - gridX, orderNow = () => 1 + field.filter(a => a.done != null || a.prog > myProg()).length;
  function rivalCars() { const r = T.def.ride || 'car'; if (!packs[r]) packs[r] = Rivals.COLORS.map((c, i) => { const m = r === 'jetski' ? CarModel.skiBody(c) : CarModel.exterior(CARS[(i * 5 + 3) % 6], false, c); m.userData.keep = true; m.userData.last = 0; return m; }); return packs[r]; }
  function clearField() { if (S) spyEnd(); for (const a of field) if (a.model.parent) a.model.parent.remove(a.model); field = []; $('dots').replaceChildren(); }
  function setField() {
    clearField(); const start = Math.min(8, parseInt(store('grid-' + NAMES[chosen]) || '6', 10)) - 1, g = Rivals.slot(start); gridX = g.back; me = Physics.spawn(T, -g.back); me.x += Math.cos(me.h) * g.d; me.z += Math.sin(me.h) * g.d; me.d = g.d; factor = Coach.poleFactor();
    field = Rivals.create(T, start, rivalCars()); field.forEach((a, i) => { scene.add(a.model); addDot(a, Rivals.COLORS[i]); }); drawField(0); return start + 1;
  }
  function addDot(a, color) { const u = $('dme').getAttribute('r') * (a.human ? .95 : .72), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', u); c.setAttribute('fill', '#' + color.toString(16).padStart(6, '0')); c.setAttribute('stroke', a.human ? '#fff' : '#14171b'); c.setAttribute('stroke-width', u * .3); $('dots').append(c); a.dot = c; }
  function nameTag(text) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.font = 'italic 900 84px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; const w = Math.min(490, g.measureText(text).width + 50); g.fillStyle = '#ffffff'; g.fillRect(256 - w / 2, 12, w, 104); g.fillStyle = '#14171b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68, 460); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, fog: false })); s.scale.set(3.6, .9, 1); s.position.y = 2.5; return s; }
  // --- spy mode: drawing and feedback (the rules are in spy.js)
  const MAXB = 40, boltM = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .16, 2.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXB), crateM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshBasicMaterial({ color: 0x25e0ff, transparent: true, opacity: .55 }), 80), coreM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.6, 0), new THREE.MeshLambertMaterial({ color: 0xffd21f, emissive: 0x664400 }), 80), oilM = new THREE.InstancedMesh(new THREE.CircleGeometry(2.4, 14), new THREE.MeshBasicMaterial({ color: 0x0b0d12, transparent: true, opacity: .85, depthWrite: false }), 12), SP = 70, sparkM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.28, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), SP), sparksL = Array.from({ length: SP }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), spyThings = new THREE.Group(), bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(2.7, 1), new THREE.MeshBasicMaterial({ color: 0x35f0ff, transparent: true, opacity: .22, depthWrite: false, wireframe: true })), lock = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 4), new THREE.MeshBasicMaterial({ color: 0xff3b2f, side: THREE.DoubleSide, depthTest: false, transparent: true })); let nextSpark = 0, kits = new Map();
  const pals = [0, 1, 2].map(() => { const b = bubble.clone(); spyThings.add(b); return b; });
  spyThings.userData.keep = true; for (const m of [boltM, crateM, coreM, oilM, sparkM]) { m.frustumCulled = false; spyThings.add(m); } spyThings.add(bubble, lock); const BC = { mine: new THREE.Color(0x35f0ff), rocket: new THREE.Color(0xffd21f), foe: new THREE.Color(0xff3b2f) }; for (let i = 0; i < MAXB; i++) boltM.setColorAt(i, BC.mine); for (let i = 0; i < SP; i++) sparkM.setColorAt(i, BC.rocket);
  const point3 = (prog, d, up) => { const p = T.at(prog), x = p.x + Math.cos(p.h) * d, z = p.z + Math.sin(p.h) * d; return { x, y: p.y + up + waterAt(x, z), z, h: p.h, slope: p.slope }; };
  function burst(prog, d, n, color) { const q = point3(prog, d, .8); while (n--) { const i = nextSpark = (nextSpark + 1) % SP, k = sparksL[i]; k.life = .5 + Math.random() * .5; k.p.set(q.x, q.y, q.z); k.v.set((Math.random() - .5) * 13, 3 + Math.random() * 8, (Math.random() - .5) * 13).add(new THREE.Vector3(Math.sin(q.h), 0, -Math.cos(q.h)).multiplyScalar(me.v * .7)); sparkM.setColorAt(i, color); } if (sparkM.instanceColor) sparkM.instanceColor.needsUpdate = true; }
  function kitUp(on) { if (T.def.ride === 'jetski') on = false; const put = (G, inside) => { if (!kits.has(G)) { if (!on) return; kits.set(G, CarModel.armor(G, inside)); } kits.get(G).visible = on; }; put(RIGS.car.car); put(RIGS.car.pit, true); for (const m of [...(packs.car || []), ...(packs['friends-car'] || [])]) put(m); }
  const link = () => net && { id: Net.id, host: Net.host, send: (k, a) => Net.send({ t: 'x', k, a, at: Net.now() }) };
  function spyStart() { S = net ? Spy.create(T, field, Coach.level, () => 0) : Spy.create(T, field, Coach.level); kitUp(true); scene.add(spyThings); $('spy').hidden = false; $('pads').classList.add('spy'); usedKey = 1; }
  function spyEnd() { S = null; if (spyThings.parent) spyThings.parent.remove(spyThings); $('spy').hidden = true; $('pads').classList.remove('spy'); if (T) kitUp(false); }
  let usedKey = 0, flash = 0;
  function spyTick(dt, inp) {
    const press = inp.use && !usedKey; usedKey = inp.use; spyFx(Spy.step(S, T, field, me, myProg(), dt, inp.fire, press, link()));
  }
  function spyFx(events) {
    for (const [t, a, mine] of events) {
      if (t === 'shot') Sound.zap(true); else if (t === 'incoming') Sound.zap(false); else if (t === 'use') Sound.power(); else if (t === 'crate') { Sound.power(); toast(Spy.GADGETS[a] + '!', coarse ? 'Tap the yellow button' : 'Press Shift to use it', 1300); }
      else if (t === 'hit' || t === 'spark') burst(a.prog, a.d, 7, BC.rocket); else if (t === 'warn') { Sound.beep(true); toast('Rocket behind you!', 'Swerve!', 1300); } else if (t === 'wreck') { burst(a.prog, a.d, 24, BC.foe); Sound.thump(mine ? .9 : .3); if (mine) toast('Got ' + a.name + '!', '', 1400, 'gold'); }
      else if (t === 'blocked') { Sound.zap(true); burst(myProg() + 2, me.d, 6, BC.mine); } else if (t === 'ouch') { shake = .5; flash = 1; Sound.thump(.5); } else if (t === 'down') { shake = 1; flash = 1; Sound.thump(1); toast(a && a.human ? a.name + ' got you!' : 'Systems down!', 'Rebooting…', 1600); }
    }
  }
  const SM = new THREE.Matrix4(), SQ = new THREE.Quaternion(), SE = new THREE.Euler(0, 0, 0, 'YXZ'), SV = new THREE.Vector3(), SS = new THREE.Vector3();
  function drawSpy(dt) {
    const put = (m, i, q, sx, sy, sz, rx = 0, ry = 0) => { SE.set(rx, -q.h + ry, 0); SM.compose(SV.set(q.x, q.y, q.z), SQ.setFromEuler(SE), SS.set(sx, sy, sz)); m.setMatrixAt(i, SM); };
    S.bolts.slice(0, MAXB).forEach((b, i) => { put(boltM, i, point3(b.p, b.d + (b.side || 0) * .4, .85), b.rocket ? 2.6 : 1, b.rocket ? 2.6 : 1, 1, 0); boltM.setColorAt(i, b.rocket ? BC.rocket : b.mine ? BC.mine : BC.foe); }); boltM.count = Math.min(MAXB, S.bolts.length); boltM.instanceMatrix.needsUpdate = true; boltM.instanceColor.needsUpdate = true;
    S.crates.slice(0, 80).forEach((c, i) => { const k = c.off ? 0 : 1, q = point3(c.s, c.d, 1.3 + Math.sin(clock * 2 + i) * .15); put(crateM, i, q, k, k, k, 0, clock); put(coreM, i, q, k, k, k, 0, -clock * 1.6); }); for (const m of [crateM, coreM]) { m.count = Math.min(80, S.crates.length); m.instanceMatrix.needsUpdate = true; }
    S.oils.slice(0, 12).forEach((o, i) => put(oilM, i, point3(o.p, o.d, .1), 1, 1, 1, -Math.PI / 2)); oilM.count = Math.min(12, S.oils.length); oilM.instanceMatrix.needsUpdate = true;
    sparksL.forEach((k, i) => { if (k.life > 0) { k.life -= dt; k.v.y -= 16 * dt; k.p.addScaledVector(k.v, dt); } const z = Math.max(0, k.life) * 1.7; SM.makeScale(z, z, z); SM.setPosition(k.p); sparkM.setMatrixAt(i, SM); }); sparkM.instanceMatrix.needsUpdate = true;
    for (const a of field) if (a.stun) a.model.rotation.y += (2.1 - a.stun) * 7;
    pals.forEach((b, i) => { const a = field.filter(a => a.human && a.shield)[i]; b.visible = !!a; if (a) { b.position.copy(a.model.position); b.position.y += .7; b.rotation.y = clock; } });
    bubble.visible = S.shield > 0 && view === 'chase'; if (bubble.visible) { bubble.position.set(me.x, me.y + .7, me.z); bubble.rotation.y = clock; }
    lock.visible = !!S.target; if (S.target) { const q = point3(S.target.prog, S.target.d, .8); lock.position.set(q.x, q.y, q.z); lock.quaternion.copy(cam.quaternion); lock.rotateZ(clock * 1.5); }
    flash = Math.max(0, flash - dt * 2.5); $('hurt').style.opacity = Math.max(flash * .8, S.stun ? .5 : 0); $('hurt').className = S.shield > 0 ? 'safe' : ''; if (S.shield > 0) $('hurt').style.opacity = S.shield < 1.5 ? .25 + Math.sin(clock * 16) * .2 : .55;
    $('armorb').style.width = Math.max(0, S.armor / S.max * 100) + '%'; $('energyb').style.width = S.energy * 100 + '%'; const g = S.gadget ? Spy.GADGETS[S.gadget] : 'Find a crate'; if ($('gadget').textContent !== g) { $('gadget').textContent = g; $('gadget').className = S.gadget ? 'on' : ''; $('puse').textContent = S.gadget ? g : 'Gadget'; $('puse').classList.toggle('on', !!S.gadget); }
  }
  // --- the garage
  function drawGarage() {
    const G = Spy.Garage; $('intel').textContent = G.intel; $('parts').replaceChildren(...G.PARTS.map(p => { const li = document.createElement('li'), a = document.createElement('div'), n = document.createElement('b'), w = document.createElement('small'), pips = document.createElement('span'), b = document.createElement('button'), lv = G.level(p.id), c = G.price(p.id); n.textContent = p.name; w.textContent = p.does; a.append(n, w); pips.className = 'pips'; pips.setAttribute('aria-label', 'Level ' + lv + ' of 3'); for (let i = 0; i < 3; i++) { const e = document.createElement('i'); if (i < lv) e.className = 'on'; pips.append(e); } b.type = 'button'; b.id = 'buy-' + p.id; b.textContent = c == null ? 'Maxed out' : c + ' intel'; b.disabled = c == null || G.intel < c; b.onclick = () => { if (G.buy(p.id)) { Sound.start(); Sound.power(); drawGarage(); } }; li.append(a, pips, b); return li; }));
  }
  const openGarage = from => { drawGarage(); $('garage').hidden = false; $('gback').onclick = () => { $('garage').hidden = true; }; $('gback').focus(); };
  // --- racing friends: the same grid on every screen; the host's device drives the computer cars
  function setNetField(go) {
    clearField(); const ids = go.grid, bots = go.mode === 'dash' ? 0 : 8 - ids.length, r = T.def.ride || 'car', key = 'friends-' + r; let mine = bots; packs[key] = []; const model = (k, i) => { const id = key + k + '-' + (r === 'jetski' ? '' : i); if (!spare[id]) { spare[id] = r === 'jetski' ? CarModel.skiBody(0xffffff) : CarModel.exterior(CARS[i]); spare[id].userData.keep = true; } packs[key].push(spare[id]); return spare[id]; };
    field = Rivals.create(T, 99, rivalCars()).slice(0, bots); for (const a of field) a.first = true; let k = 0;
    ids.forEach((id, i) => { const s = bots + i, g = Rivals.slot(s); if (id === Net.id) { mine = s; return; } const p = Net.room.players.find(p => p.id === id); if (!p) return; const m = model(k++, p.paint); m.userData.paint.color.set(PAINTS[p.paint][1]); if (m.userData.tag) m.remove(m.userData.tag); m.add(m.userData.tag = nameTag(p.name.toUpperCase())); field.push({ name: p.name.toUpperCase(), model: m, prog: -g.back, d: g.d, v: 0, done: null, human: true, remote: true, pid: id, first: true, color: PAINTS[p.paint][1] }); });
    const g = Rivals.slot(mine); gridX = g.back; me = Physics.spawn(T, -g.back); me.x += Math.cos(me.h) * g.d; me.z += Math.sin(me.h) * g.d; me.d = g.d; factor = go.factor; field.forEach((a, i) => { scene.add(a.model); addDot(a, a.human ? a.color : Rivals.COLORS[i]); }); drawField(0); return mine + 1;
  }
  function startNet(go) {
    if (NAMES[go.track] && go.track !== chosen) loadTrack(go.track);
    net = { at: go.at, boost: go.boost, spy: go.mode === 'spy', dash: go.mode === 'dash', sent: 0, sentN: 0, final: null, tick: 0 }; LAPS = net.dash ? 1 : T.def.laps || 3; best = null; lap = 1; lapT = 0; laps = []; crashes = offs = 0; raceT = 0; shown = ''; $('corner').classList.remove('on'); ghost.visible = false; $('confetti').hidden = true; const from = setNetField(go); if (net.spy) spyStart(); count = (net.at - Net.now()) / 1000; world.lamps(0); show('count'); hud(true); dress(); if (net.dash) toast('Cannonball run!', 'Flat out. First one there wins.', 4200); else toast('You start P' + from, lapWords() + (net.spy ? '. Grab the crates!' : '. Watch the lights!'), 4200);
  }
  function netTick(dt) { // runs every frame of a friends race, even after you finish or while the menu is open
    const now = Net.now(); if (now < net.at) return; const t = (now - net.at) / 1000, bots = field.filter(a => !a.human), pals = field.filter(a => a.human), host = Net.host, racing = net.final == null;
    for (const a of bots) a.remote = !host; for (const a of host ? pals : field) Net.glide(a, now, dt);
    if (host) { const people = pals.filter(a => a.done == null).map(a => ({ prog: a.prog, d: a.d, v: a.v })); if (racing) people.push({ prog: myProg(), d: me.d, v: me.v }); const n = Math.max(1, Math.ceil(dt * 60)); for (let i = 0; i < n; i++) Rivals.drive(bots, T, P, people, factor, dt / n, t, LAPS * T.L); if (bots.length && now - net.sentN > 100) { net.sentN = now; Net.send({ t: 'n', at: now, a: bots.map(a => [a.prog, a.d, a.v, a.done, a.stun || 0]) }); } }
    if (!racing && S) for (const a of bots) a.stun = Math.max(0, (a.stun || 0) - dt);
    if (racing) { const ahead = Math.max(-1e9, ...pals.filter(a => a.done == null).map(a => a.prog)) - myProg(); me.boost = (net.boost ? 1 + Math.max(0, Math.min(1, (ahead - 40) / 260)) * .09 : 1) * (net.dash ? DASH : 1); if (now - net.sent > 75) { net.sent = now; Net.send({ t: 'p', s: myProg(), d: me.d, v: me.v, y: Track.wrap(me.h - T.at(me.s).h), u: me.up, f: S ? (S.stun ? 1 : 0) + (S.shield ? 2 : 0) : fall ? 1 : 0, at: now }); } }
    else if (clock - net.tick > .5) { net.tick = clock; netBoard(); }
  }
  function netBoard() {
    const est = a => raceT + (LAPS * T.L - a.prog) / Math.max(18, T.L / (P.lap * factor)), rows = field.map(a => ({ n: a.name, t: a.done != null ? a.done : a.human ? 1e7 - a.prog : Math.max(est(a), net.final + .1), out: a.human && a.done == null })); rows.push({ n: myName(), t: net.final, me: true }); rows.sort((a, b) => a.t - b.t); const place = rows.findIndex(r => r.me) + 1;
    fillBoard($('db'), rows.map((r, i) => [r.me, r.n, r.out ? 'still racing' : i ? '+' + (r.t - rows[0].t).toFixed(1) + 's' : fmt(r.t)])); $('dh').textContent = place === 1 ? 'You win!' : dash() ? ['', '', 'Second!', 'Third!', 'Fourth!'][place] : place <= 3 ? 'P' + place + '. Podium!' : 'You finished P' + place; $('dp').textContent = place === 1 ? 'First across the line at ' + T.def.name + '.' : rows[0].n + ' won.'; $('done').classList.toggle('won', place === 1); return place;
  }
  function finishNet() { net.final = raceT; Net.send({ t: 'fin', time: raceT }); const p = netBoard(); $('dl').textContent = best ? (net.dash ? 'Your run: ' : 'Your fastest lap: ') + fmt(best) : ''; $('gopen').hidden = !S; if (S) { S.out = true; S.bolts = []; const n = Spy.pay(p, S); Spy.Garage.earn(n); $('dl').textContent = `You knocked out ${S.wrecks} and earned ${n} intel for the garage.`; $('spy').hidden = true; $('hurt').style.opacity = 0; } if (!net.dash || p === 1) Coach.result(p, field.length + 1); Sound.tune(net.dash ? p === 1 : p <= 3); Sound.drive(me, 0, false); $('confetti').hidden = p !== 1 || calm; demo = me.s; $('again').textContent = 'Back to the lobby'; show('done'); $('again').focus(); }
  function endNet() { net = null; LAPS = T.def.laps || 3; clearField(); $('again').textContent = 'Go again'; }
  function drawField(dt) { for (const a of field) { const p = T.at(a.prog), x = p.x + Math.cos(p.h) * a.d, z = p.z + Math.sin(p.h) * a.d; a.model.visible = Math.abs(Track.wrap((a.prog - myProg()) / T.L * 6.283)) / 6.283 * T.L < 650; pose(a.model, x, p.y, z, p.h + (a.yaw || 0), a.prog, a.up || 0); if (a.model.userData.bike && a.human && !S) { a.off = a.stun ? (a.off || 0) + dt : 0; a.stun = Math.max(0, (a.stun || 0) - dt); a.model.userData.fall(a.off || -1, a.d > 0 ? -1 : 1); } a.model.userData.roll(a.v * dt, (a.yaw || 0) * 3 + p.k * 8); a.dot.setAttribute('cx', x); a.dot.setAttribute('cy', z * tall(T)); } }
  function finishRace() {
    const place = orderNow(), rows = field.map(a => ({ n: a.name, t: a.done != null ? a.done : raceT + (LAPS * T.L - a.prog) / Math.max(18, T.L / (P.lap * factor)) })); rows.push({ n: myName(), t: raceT, me: true }); rows.sort((a, b) => a.t - b.t); const win = place === 1;
    let extra = ''; if (S) { const n = Spy.pay(place, S); Spy.Garage.earn(n); extra = `You knocked out ${S.wrecks} and earned ${n} intel. You have ${Spy.Garage.intel}.`; } $('gopen').hidden = !S;
    Coach.result(place, field.length + 1); $('dh').textContent = win ? 'You win!' : place <= 3 ? 'P' + place + '. Podium!' : 'You finished P' + place; $('done').classList.toggle('won', win); $('dp').textContent = win ? 'First across the line at ' + T.def.name + '.' : rows[0].n + ' won by ' + (raceT - rows[0].t).toFixed(1) + ' seconds.'; $('dl').textContent = extra || (best ? 'Your fastest lap: ' + fmt(best) : '');
    fillBoard($('db'), rows.map((r, i) => [r.me, r.n, i ? '+' + (r.t - rows[0].t).toFixed(1) + 's' : fmt(r.t)])); Sound.tune(place <= 3); Sound.drive(me, 0, false); $('confetti').hidden = !win || calm; demo = me.s; clearField(); show('done'); $('again').focus();
  }
  // --- timing board
  const board = () => { const r = RIVALS.map((n, i) => ({ n, t: times[i] })); r.push({ n: myName(), t: best, me: true }); return r.sort((a, b) => (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t)); };
  const place = () => board().findIndex(r => r.me) + 1;
  const fillBoard = (el, rows) => el.replaceChildren(...rows.map(([mine, name, time], i) => { const li = document.createElement('li'); if (mine) li.className = 'me'; for (const x of [i + 1, name, time]) { const s = document.createElement('span'); s.textContent = x; li.append(s); } return li; }));
  const drawBoard = el => fillBoard(el, board().map(r => [r.me, r.n, r.t == null ? 'no time' : fmt(r.t)]));
  let toastT; const toast = (a, b = '', ms = 2600, cls = '') => { $('toast').className = cls; $('ta').textContent = a; $('tb').textContent = b; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); };

  // --- mini map
  const tall = T => T.def.mapTall || 1;
  function drawMap(m, T) { // long thin roads are drawn taller than life so you can read them
    const xs = [...T.x], zs = [...T.z].map(z => z * tall(T)), bx = [Math.min(...xs) - 30, Math.min(...zs) - 30, Math.max(...xs) + 30, Math.max(...zs) + 30];
    m.setAttribute('viewBox', `${bx[0]} ${bx[1]} ${bx[2] - bx[0]} ${bx[3] - bx[1]}`);
    const d = 'M' + xs.map((x, i) => i % 5 ? '' : x.toFixed(0) + ' ' + zs[i].toFixed(0)).filter(Boolean).join('L') + 'Z'; m.querySelectorAll('path').forEach(p => p.setAttribute('d', d));
  }
  // --- choosing a track
  const built = NAMES.map(n => Track.build(TRACKS[n]));
  let chosen = Math.max(0, NAMES.indexOf(store('track')));
  const howText = () => lapWords() + (spy() ? ', seven enemy agents.' : race() ? ', seven rivals.' : ' to take pole.') + (wet() ? ' Hit the ramps!' : '');
  const lapWords = () => ['', 'One big lap', 'Two laps', 'Three laps'][LAPS];
  const bestKey = () => chosen === 0 ? 'best' : 'best-' + NAMES[chosen];
  function loadTrack(i) {
    clearField();
    if (scene) scene.traverse(o => { let p = o; while (p) { if (p.userData.keep) return; p = p.parent; } if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } });
    chosen = i; store('track', NAMES[i]); T = built[i]; P = Physics.pace(T); LAPS = T.def.laps || 3; for (const r of Object.values(RIGS)) r.pit.visible = false; ({ car, ghost, pit } = RIGS[T.def.ride || 'car']); scene = new THREE.Scene(); world = World.build(T, scene); scene.add(cam, car, ghost, sprayM); ghost.visible = false; guide = makeGuide(); scene.add(guide);
    me = Physics.spawn(T, -140); demo = T.L - 120; cut = 0; shot = -1; drawMap($('map'), T); { const w = $('map').viewBox.baseVal, u = Math.max(w.width / 118, w.height / 154); $('dme').setAttribute('r', u * 5.5); $('dme').setAttribute('stroke-width', u * 1.5); $('dgh').setAttribute('r', u * 4.2); } [...$('tracks').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('how').textContent = howText(); showBest(); setTune(tune); dress();
  }
  // --- graphics level: see quality.js and looks.js
  function dress() { const pits = Object.values(RIGS).map(r => r.pit).concat(Object.values(PITS)), all = Object.values(RIGS).map(r => r.car).concat(pits, ...Object.values(packs), Object.values(spare), typeof bodies === 'undefined' ? [] : Object.values(bodies)); Looks.apply(gl, scene, world, pits); Looks.reflect(gl, scene, T, [car, ghost, guide].concat(field.map(a => a.model)), all); Quality.settle(.9); }
  Quality.on(what => { gl.setPixelRatio(Quality.ratio); resize(); if (what === 'level' && scene) dress(); gfxText(); });
  const gfxText = () => { for (const id of ['gfx', 'gfx2']) $(id).textContent = Quality.label(); $('gfxd').textContent = Quality.detail(); };
  // --- arrows on the road: green go, yellow ease off, red brake
  const GN = 15, GM = new THREE.Matrix4(), GC = [0x2ee66b, 0xffd21f, 0xff3524].map(c => new THREE.Color(c));
  let guideOn = store('guide') !== 'off';
  function makeGuide() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1.5, 0, 1, 0, 0, -1, 0, 0, .1, -1.5, 0, 1, 0, 0, .1, -1.5, 0, 2.1, 1.5, 0, 1, 0, 0, .1, 0, 0, -1, 1.5, 0, 1, 1.5, 0, 2.1, 0, 0, .1], 3));
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: .85, depthWrite: false }), GN); m.frustumCulled = false; for (let i = 0; i < GN; i++) m.setColorAt(i, GC[0]); return m;
  }
  const GQ = new THREE.Quaternion(), GE = new THREE.Euler(0, 0, 0, 'YXZ'), GV = new THREE.Vector3(), G1 = new THREE.Vector3(1, 1, 1);
  function drawGuide() {
    guide.visible = guideOn; if (!guideOn) return; const first = Math.ceil((me.s + 9) / 10) * 10;
    for (let i = 0; i < GN; i++) { const s = first + i * 10, p = T.at(s), want = P.v[Math.floor((s % T.L) / T.ds) % T.n], can = Math.sqrt(want * want + 2 * 11 * Math.max(0, s - me.s)); GE.set(Math.atan(p.slope), -p.h, 0); GM.compose(GV.set(p.x, p.y + (wet() ? waterAt(p.x, p.z) + .3 : .09), p.z), GQ.setFromEuler(GE), G1); guide.setMatrixAt(i, GM); guide.setColorAt(i, GC[me.v > can * 1.12 ? 2 : me.v > can * .98 ? 1 : 0]); }
    guide.instanceMatrix.needsUpdate = true; guide.instanceColor.needsUpdate = true;
  }
  const dot = (id, x, z) => { $(id).setAttribute('cx', x); $(id).setAttribute('cy', z * tall(T)); };

  function show(m) { mode = m; $('title').hidden = m !== 'title'; $('hud').hidden = !(m === 'count' || m === 'drive' || m === 'pause'); $('pause').hidden = m !== 'pause'; $('done').hidden = m !== 'done'; $('lobby').hidden = m !== 'lobby'; $('restart').hidden = !!net; $('pads').hidden = !coarse || !(m === 'count' || m === 'drive'); $('pads').classList.toggle('tilt', Input.tilt.on); document.body.dataset.mode = m; Sound.band(m === 'drive' || m === 'count' ? .5 : m === 'pause' ? .14 : .3); strip(); }
  function setTimes() { const p = P.lap * Coach.poleFactor(); if (!pole || p < pole) { pole = p; times = GAPS.map(g => p * g); } }
  function start() {
    Sound.start(); pole = 0; setTimes(); best = null; lap = 0; lapT = 0; laps = []; crashes = offs = 0; me = Physics.spawn(T, -140); gridX = 140; raceT = 0; let from = 0; if (race()) { from = setField(); lap = 1; if (spy()) spyStart(); } else clearField(); $('gopen').hidden = true; count = 4.2; shown = ''; $('corner').classList.remove('on'); ghost.visible = false; world.lamps(0); show('count'); hud(true); if (race()) dress();
    $('polek').textContent = race() ? 'Car ahead' : 'Pole'; if (race()) toast('You start P' + from, lapWords() + (spy() ? '. Grab the crates!' : '. Go get them!'), 3200); else toast(lapWords() + ' to take pole', 'Beat ' + RIVALS[0] + ': ' + fmt(pole), 3200);
  }
  function endLap() {
    laps.push({ t: lapT, crashes }); const old = best, was = place(); if (race()) { if (best == null || lapT < best) best = lapT; Coach.lapNote(crashes); if (lap >= LAPS) { if (net) finishNet(); else finishRace(); return; } lap++; lapT = 0; crashes = offs = 0; toast(lap === LAPS ? 'Last lap!' : 'Lap ' + lap + ' of ' + LAPS, 'You are P' + orderNow(), 2200); Sound.beep(true); return; } if (best == null || lapT < best) best = lapT; Coach.lap(crashes, offs); const p = place();
    const rec = parseFloat(store(bestKey())) || 1e9; if (lapT < rec) store(bestKey(), lapT);
    if (lap >= LAPS) { finish(); return; }
    const before = pole; setTimes();
    toast(fmt(lapT), p === 1 && was !== 1 ? "You're on pole!" : best === lapT && old != null ? 'Faster! You are P' + p : 'You are P' + place(), 3400, p === 1 ? 'gold' : '');
    if (pole < before - .05 && place() > 1) setTimeout(() => mode === 'drive' && toast(RIVALS[0] + ' goes quicker', 'Pole is now ' + fmt(pole), 2600), 3600);
    Sound.tune(p === 1); lap++; lapT = 0; crashes = offs = 0;
  }
  function finish() {
    const p = place(); store('grid-' + NAMES[chosen], p); $('dh').textContent = p === 1 ? 'Pole position!' : p <= 3 ? 'P' + p + '. So close!' : 'You start P' + p; $('done').classList.toggle('won', p === 1);
    $('dp').textContent = p === 1 ? 'Nobody was faster. You start at the front.' : 'You were ' + (best - pole).toFixed(2) + ' seconds off pole.';
    $('dl').textContent = 'Your laps: ' + laps.map(l => fmt(l.t)).join('   '); drawBoard($('db')); Sound.tune(p === 1); Sound.drive(me, 0, false); $('confetti').hidden = p !== 1 || calm; demo = me.s; show('done'); $('again').focus();
  }
  function throwOff(sec = 0) { if (!onBike() || fall || safe > 0) return; fall = { t: sec, side: me.d > 0 ? -1 : 1 }; toast(['Wipeout!', 'Flying lesson!', 'Yard sale!', 'Whoa!'][Math.floor(Math.random() * 4)], '', 1300); }
  function tumble(dt) { // off the bike: it slides to a stop and drifts back onto the road while the rider runs for it
    fall.t += dt; me.v = Math.max(0, Math.min(me.v, 14) - dt * 16); me.steer = me.turn = me.slip = me.hit = me.skid = me.jumped = me.landed = 0; me.helping = me.grass = false; me.hitCool = 1;
    const ds = me.v * dt, room = T.hw - 1.5; me.travelled += ds; me.s = (me.s + ds) % T.L; if (Math.abs(me.d) > room) me.d -= Math.sign(me.d) * Math.min(dt * 3.5, Math.abs(me.d) - room);
    const p = T.at(me.s); me.x = p.x + Math.cos(p.h) * me.d; me.z = p.z + Math.sin(p.h) * me.d; me.y = p.y; me.i = Math.floor(me.s / T.ds) % T.n; me.h += Track.wrap(p.h - me.h) * Math.min(1, dt * 6); me.dir = me.h;
    if (fall.t >= Bike.FALL) { fall = null; safe = 2.5; me.v = 5; }
  }
  function reset() { fall = null; const s = me.s, tr = me.travelled; me = Physics.spawn(T, s); me.travelled = tr; me.v = 6; stuck = 0; }

  // --- one tick of driving
  function drive(dt) {
    const inp = mode === 'pause' || fall || (S && S.stun) ? { steer: 0, gas: 0, brake: 0 } : hold > 0 ? { steer: 0, gas: me.v < 22 ? 1 : 0, brake: 0, auto: true } : Input.read(), help = hold > 0 ? 1 : Coach.help; Coach.tick(dt);
    safe = Math.max(0, safe - dt); if (fall) tumble(dt); else Physics.step(me, T, inp, help, P, dt); if (lap > 0) lapT += dt;
    if (race()) { raceT = net ? (Net.now() - net.at) / 1000 : raceT + dt; const bump = net ? Rivals.contact(field, T, me, myProg()) : Rivals.step(field, T, P, me, myProg(), factor, dt, raceT, LAPS * T.L); lastHit = Math.max(0, lastHit - dt); if (bump >= .6) throwOff(); if (bump && !lastHit) { lastHit = .5; shake = Math.max(shake, bump * .6); Sound.thump(.25 + bump * .5); } }
    if (S) { if (S.stun) me.v *= 1 - dt * 1.5; spyTick(dt, S.stun ? { fire: 0, use: 0 } : inp); }
    if (net && S) me.boost = Math.min(me.boost, 1.37);
    if (!S && !net) me.boost = 1;
    if (me.hit) { crashes++; Coach.crash(); throwOff(); shake = Math.min(1, me.hit / 16); Sound.thump(Math.min(1, me.hit / 14)); }
    if (me.jumped) toast('Big air!', '', 1100); if (me.landed) { shake = .35; Sound.splash(); spray(me.x, waterAt(me.x, me.z), me.z, me.h, me.v, 0, 22); }
    if (me.grass && !wasGrass) offs++; wasGrass = me.grass;
    const line = gridX + (lap) * T.L; if (me.travelled >= line) { if (lap === 0) { lap = 1; lapT = 0; crashes = offs = 0; toast(LAPS > 1 ? 'Lap 1 of ' + LAPS : 'One lap. Go!', 'The clock is running'); Sound.beep(true); } else endLap(); }
    const facing = Math.abs(Track.wrap(T.at(me.s).h - me.h)); stuck = facing > 1.9 || (Math.abs(me.v) < 1.2 && inp.gas && !inp.brake) ? stuck + dt : 0; if (stuck > 1.6) { toast(facing > 1.9 ? 'Wrong way!' : 'Back on track', '', 1200); reset(); }
  }
  let hudT = 0, helpT = 0, hold = 0; // hold: seconds left while the phone is being turned
  function hud(force) {
    if (!force && clock - hudT < .06) return; hudT = clock;
    const q = Sound.rpm(me.v); pit.userData.dial(mph(me.v), q.r, me.v < -.5 ? 'R' : q.gear); $('spd').textContent = mph(me.v);
    $('lapk').textContent = dash() ? 'To go' : 'Lap'; $('lap').textContent = dash() ? (Math.max(0, T.L - myProg()) / 1609).toFixed(1) + ' mi' : lap ? lap + '/' + LAPS : 'Out lap'; $('time').textContent = lap ? fmt(lapT) : '0:00.00'; $('best').textContent = fmt(best); if (race()) { const o = orderNow(); let near = null; for (const a of field) { const g = a.prog - myProg(); if (o === 1 ? (near == null || g > near) : g > 0 && (near == null || g < near)) near = g; } $('polek').textContent = o === 1 ? 'Car behind' : 'Car ahead'; $('polet').textContent = near == null ? '–' : (Math.abs(near) / Math.max(12, me.v)).toFixed(1) + 's'; $('pos').textContent = o + '/' + (field.length + 1); } else { $('polet').textContent = fmt(pole); $('pos').textContent = best == null ? '–' : 'P' + place(); }
    dot('dme', me.x, me.z);
    if (lap && lapT > 2 && !race()) { const d = lapT - P.when(me.s) * pole / P.lap; if (Math.abs(d) < 60) { $('gap').hidden = false; $('gap').className = d <= 0 ? 'up' : 'dn'; $('gap').textContent = (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(2); } } else $('gap').hidden = true;
    if (me.helping && mode === 'drive') helpT = clock + .9; $('helper').hidden = clock > helpT; // stays up long enough to read
    let nm = ''; for (const s of T.segs) if (s.name && me.s > s.a - 45 - me.v * 1.1 && me.s < s.b && (!nm || me.s > s.a - 45)) nm = s.kind === 'L' ? '◀ ' + s.name : s.kind === 'R' ? s.name + ' ▶' : s.name; if (nm !== shown) { shown = nm; $('corner').textContent = nm; $('corner').classList.toggle('on', !!nm); }
  }
  function pose(o, x, y, z, h, s, up = 0, lean = 0) {
    if (wet()) { const w = waterAt(x, z), f = waterAt(x + Math.sin(h) * 2, z - Math.cos(h) * 2) - w, r = waterAt(x + Math.cos(h) * 2, z + Math.sin(h) * 2) - w; o.position.set(x, w + up + .12, z); o.rotation.set(f * .5 + .05 + (up && o === car ? me.vy * .03 : 0), -h, r * .5 - lean, 'YXZ'); return; }
    const t = T.at(s); o.position.set(x, y, z); o.rotation.set(Math.atan(t.slope), -h, 0, 'YXZ');
  }
  let bank = 0, dive = 0, look = 0, lastV = 0;
  function driverView(dt, t) {
    const sl = T.at(me.s).slope, acc = (me.v - lastV) / Math.max(dt, .001); lastV = me.v; const e = Math.min(1, dt * 6);
    bank += ((me.turn || 0) * me.v * .0016 - bank) * e; dive += (Math.max(-20, Math.min(10, acc)) * .0011 - dive) * e; look += (me.steer * .05 - look) * Math.min(1, dt * 3); shake = Math.max(0, shake - dt * 2.4);
    const j = calm ? 0 : shake * .07 + (me.grass ? Math.min(1, me.v / 20) * .018 : 0) + me.v / 69 * .0022, jx = Math.sin(t * 71) * j, jy = Math.sin(t * 93 + 1) * j;
    const bike = onBike(), chase = view === 'chase' || !!fall; if (car.userData.fall) car.userData.fall(fall ? fall.t : -1, fall ? fall.side : 1); car.visible = chase; pit.visible = !chase; $('spdbox').hidden = !chase; const ski = wet(), lift = ski ? waterAt(me.x, me.z) + me.up : 0; pose(car, me.x, me.y, me.z, me.h, me.s, me.up, me.steer * Math.min(1, me.v / 20) * .35); car.userData.roll(me.v * dt, me.steer); spray(me.x, lift, me.z, me.h, me.up > .1 ? 0 : me.v, dt);
    if (chase) { const a = me.h - me.slip * .5, bk = fall ? 7.5 : bike ? 5 : 6.4; cam.position.set(me.x - Math.sin(a) * bk, me.y + (bike && !fall ? 2.2 : 2.5) + lift * .7 - sl * bk + jy, me.z + Math.cos(a) * bk); cam.rotation.set(-.13 + Math.atan(sl), -a, bank, 'YXZ'); }
    else { const off = ski || bike ? 0 : .36, nod = ski ? (waterAt(me.x + Math.sin(me.h) * 3, me.z - Math.cos(me.h) * 3) - waterAt(me.x, me.z)) * .12 + me.vy * .012 : 0; cam.position.set(me.x - Math.cos(me.h) * off + jx * .5, me.y + (ski ? 1.75 : bike ? 1.6 : 1.22) + lift + jy, me.z - Math.sin(me.h) * off); cam.rotation.set(Math.atan(sl) + dive + nod - .035 + jy * .3, -(me.h + look), -bank * (ski ? 2.2 : bike ? 2.8 : 1), 'YXZ'); pit.rotation.set(-dive * .6 + .035, look, 0); pit.position.set(0, -bank * .1, 0); if (pit.userData.bars) pit.userData.W.rotation.y = -me.steer * .4; else pit.userData.W.rotation.z = -me.steer * .75; }
    const f = innerWidth / innerHeight; cam.fov = (f < 1 ? 84 : f > 1.9 ? 56 : 64) + me.v / 69 * 7; cam.updateProjectionMatrix();
  }
  // --- the title screen: a demo lap filmed by three cameras
  let cut = 0, shot = -1, spot = null;
  function film(dt, t) {
    demo = (demo + P.v[Math.floor(demo / T.ds) % T.n] * dt) % T.L; const p = T.at(demo), line = -Math.max(-4, Math.min(4, T.k[Math.floor((demo + 20) / T.ds) % T.n] * -190)); const x = p.x + Math.cos(p.h) * line * .6, z = p.z + Math.sin(p.h) * line * .6;
    car.visible = true; pit.visible = false; ghost.visible = false; guide.visible = false; if (car.userData.fall) car.userData.fall(-1); const fl = waterAt(x, z); pose(car, x, p.y, z, p.h, demo); spray(x, fl, z, p.h, P.v[Math.floor(demo / T.ds) % T.n], dt); car.userData.roll(dt * 45, T.k[Math.floor(demo / T.ds) % T.n] * 14);
    if (t > cut) { shot = (shot + 1) % 3; cut = t + (shot === 1 ? 4.6 : 6); if (shot === 1) { const q = T.at(demo + 95), d = Math.min(12.5, T.wall - 1.2); spot = new THREE.Vector3(q.x + Math.cos(q.h) * d, q.y + (wet() ? 3 : 1.5), q.z + Math.sin(q.h) * d); } }
    const tgt = new THREE.Vector3(x, p.y + .8, z); let fov = 46;
    if (shot === 1) { cam.position.copy(spot); fov = Math.max(9, Math.min(50, 620 / spot.distanceTo(tgt))); }
    else if (shot === 2) { const a = p.h - .5; cam.position.set(x - Math.sin(a) * 26, p.y + 15, z + Math.cos(a) * 26); }
    else { const a = p.h + Math.PI - .55 + Math.sin(t * .4) * .25; cam.position.set(x - Math.sin(a) * 7.4, p.y + 1.7, z + Math.cos(a) * 7.4); }
    cam.fov = innerWidth < innerHeight ? Math.min(cam.view && cam.view.enabled ? 110 : 75, fov * (cam.view && cam.view.enabled ? 2.3 : 1.4)) : fov; cam.updateProjectionMatrix();
    cam.lookAt(tgt); if (innerWidth > 900 && mode === 'title') cam.rotateY(shot === 1 ? .012 * fov / 10 : .17);
  }
  function strip() { const t = $('title'), up = mode === 'title' && innerWidth <= 700 && innerWidth < innerHeight ? t.offsetTop + 16 : 0; if (up > 40) cam.setViewOffset(innerWidth, innerHeight, 0, (innerHeight - up) / 2, innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset(); } // on a phone held upright, aim the demo at the strip above the menu
  function resize() { strip(); const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
    if (mode === 'pause' && !net) { gl.render(scene, cam); return; }
    if (net) netTick(dt);
    if ($('load').hidden) Quality.feed(dt, mode === 'drive', clock); // turn the graphics up or down to suit the device
    if (mode === 'title' || mode === 'done' || mode === 'lobby') { film(calm ? dt * .4 : dt, clock); if (net) drawField(dt); }
    else {
      if (mode === 'count') { const b = Math.ceil(count); count = net ? (net.at - Net.now()) / 1000 : count - dt; const n = Math.max(0, Math.min(5, Math.floor((4.2 - count) / .75))); if (Math.ceil(count) !== b && count > 0 && count < 4) Sound.beep(false); $('lights').hidden = false; [...$('lights').children].forEach((l, i) => l.className = i < n ? 'r' : ''); world.lamps(n); if (count <= 0) { Input.level(); [...$('lights').children].forEach(l => l.className = 'g'); world.lamps(5, true); Sound.beep(true); setTimeout(() => $('lights').hidden = true, 900); fall = null; safe = 0; show('drive'); if (Input.tilt.on && !tiltTold) { tiltTold = true; toast('Tilt to steer', 'Turn it like a steering wheel', 2400); } } }
      else { if (hold > 0) { hold -= dt; if (hold <= 0) { Input.level(); if (!net) toast('Go!', '', 700); } } if (hold > 0 && !net) acc = 0; else acc += dt; while (acc >= 1 / 120 && (mode === 'drive' || (mode === 'pause' && net))) { drive(1 / 120); acc -= 1 / 120; } }
      if (mode === 'done') { gl.render(scene, cam); return; }
      ghost.visible = lap > 0 && !race(); $('dgh').style.display = race() ? 'none' : ''; if (race()) drawField(dt); if (lap && !race()) { const s = P.where(lapT * P.lap / pole), g = T.at(s); pose(ghost, g.x, g.y, g.z, g.h, s); dot('dgh', g.x, g.z); const near = Math.hypot(g.x - me.x, g.z - me.z); ghost.userData.paint.opacity = Math.max(.04, Math.min(.5, (near - 4) / 22)); }
      driverView(dt, clock); drawGuide(); if (S) { if (S.stun) cam.rotation.y += Math.sin((1.7 - S.stun) / 1.7 * Math.PI) * 1.1; drawSpy(dt); } hud(); me.tone = onBike() ? 1.8 : 1; Buzz.wheel(dt, mode === 'drive' ? me : null); Sound.drive(me, mode === 'drive' ? Input.read().gas : 0, true);
    }
    { const t = mode === 'title' || mode === 'done' || mode === 'lobby', p = t ? T.at(demo) : me; Looks.follow(world, p.x, p.y, p.z, p.h); } world.tick(cam, clock); gl.render(scene, cam);
  }
  // --- buttons
  const bodies = { [paint]: RIGS.car.car };
  function repaint(i) {
    paint = i; store('paint', i); Physics.setCar(CARS[i].drive); let fresh = false; if (!bodies[i]) { bodies[i] = CarModel.exterior(CARS[i]); bodies[i].userData.keep = true; fresh = !!scene; } const old = RIGS.car.car; RIGS.car.car = bodies[i]; if (old !== bodies[i] && scene) { scene.remove(old); if (car === old) { car = bodies[i]; scene.add(car); } } { const was = RIGS.car.pit, now = PITS[CARS[i].bike ? 'bike' : 'car']; if (was !== now) { RIGS.car.pit = now; if (pit === was) pit = now; now.visible = was.visible; was.visible = false; } } for (const l of PITS.car.userData.lid) l.visible = !CARS[i].open; $('carname').textContent = CARS[i].name + ': ' + CARS[i].tag.toLowerCase();
    for (const r of Object.values(RIGS)) { r.car.userData.paint.color.set(PAINTS[i][1]); r.pit.userData.paint.color.set(PAINTS[i][1]); } [...$('paints').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); if (fresh) dress(); }
  const carIcon = i => `<svg viewBox="0 0 96 36" aria-hidden="true"><path fill="currentColor" d="${CarModel.outline(CARS[i])}"/></svg>`;
  PAINTS.forEach(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'paint-' + i; b.setAttribute('aria-label', n + ', ' + CARS[i].tag); b.innerHTML = carIcon(i); b.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); b.onclick = () => repaint(i); $('paints').append(b); }); repaint(paint);
  const flipView = () => { view = view === 'chase' ? 'cockpit' : 'chase'; store('view', view); }, pause = () => { if (mode === 'drive') { Sound.drive(me, 0, false); $('lvl').textContent = 'Challenge level ' + (1 + Math.round(Coach.level * 9)) + ' of 10. It moves with your driving.' + (net ? ' The race is still going!' : ''); gfxText(); show('pause'); $('resume').focus(); } else if (mode === 'pause') show('drive'); };
  const mute = () => { soundOff = !soundOff; store('sfx', soundOff ? 'off' : 'on'); Sound.mute(soundOff); $('mute').textContent = soundOff ? 'Car sounds on' : 'Car sounds off'; };
  // music: "Match the track", one song, or off
  const HOME = { jetSkiBay: 'boat-drinks', tokyo: 'neon-rain' }, TUNES = [['match', 'Match track'], ...Music.SONGS.map(s => [s.id, s.name]), ['off', 'Off']]; let tune = store('tune') || (store('music') === 'off' ? 'off' : 'match'), lastTune = 'match'; if (!TUNES.some(t => t[0] === tune)) tune = 'match';
  function setTune(t) { if (t !== 'off') lastTune = t; tune = t; store('tune', t); Sound.music(t !== 'off'); if (t !== 'off') Music.choose(t === 'match' ? (spy() ? 'neon-rain' : HOME[NAMES[chosen]]) || Music.SONGS[0].id : t); for (const b of document.querySelectorAll('.tunes button')) b.setAttribute('aria-pressed', b.dataset.t === t); }
  for (const box of document.querySelectorAll('.tunes')) for (const [id, name] of TUNES) { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = id; b.textContent = name; b.onclick = () => { Sound.start(); setTune(id); }; box.append(b); }
  const band = () => setTune(tune === 'off' ? lastTune : 'off'); if (store('sfx') === 'off') mute();
  built.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'track-' + i; b.innerHTML = '<svg aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="34" stroke-linejoin="round"/></svg><span></span>'; b.lastChild.textContent = t.def.name; drawMap(b.firstChild, t); b.onclick = () => { if (i === chosen) return; $('load').hidden = false; setTimeout(() => { loadTrack(i); $('load').hidden = true; }, 60); }; $('tracks').append(b); });
  const setKind = k => { kind = k; store('kind', k); $('kpole').setAttribute('aria-pressed', k === 'pole'); $('krace').setAttribute('aria-pressed', k === 'race'); if (T) $('how').textContent = howText(); $('kspy').setAttribute('aria-pressed', k === 'spy'); $('gtitle').hidden = k !== 'spy'; if (T) setTune(tune); }; $('kspy').onclick = () => setKind('spy'); $('gopen').onclick = $('gtitle').onclick = openGarage; $('kpole').onclick = () => setKind('pole'); $('krace').onclick = () => setKind('race'); setKind(kind);
  const guideText = () => $('guide').textContent = guideOn ? 'Hide road arrows' : 'Show road arrows'; $('guide').onclick = () => { guideOn = !guideOn; store('guide', guideOn ? 'on' : 'off'); guideText(); }; guideText();
  $('go').onclick = () => launch(); $('again').onclick = () => { if (net) { endNet(); show('lobby'); drawLobby(); } else launch(); }; $('restart').onclick = () => launch(); $('resume').onclick = pause; $('pbtn').onclick = pause; $('vbtn').onclick = flipView; $('mute').onclick = mute; const home = () => { if (net) endNet(); if (Net.live) Net.leave(); $('again').textContent = 'Go again'; Sound.drive(me, 0, false); demo = me.s; clearField(); show('title'); showBest(); }; $('quit').onclick = home; $('home').onclick = home; $('backon').onclick = () => { reset(); show('drive'); };
  const buzzText = () => $('buzz').textContent = Buzz.on ? 'Wheel buzz off' : 'Wheel buzz on'; $('buzz').hidden = !Buzz.can; if (store('buzz') === 'off') Buzz.on = false; buzzText(); $('buzz').onclick = () => { Buzz.on = !Buzz.on; store('buzz', Buzz.on ? 'on' : 'off'); buzzText(); };
  $('gfx').onclick = $('gfx2').onclick = () => { Quality.next(); }; gfxText();
  $('flip').onclick = () => { Input.tilt.flip *= -1; $('flip').textContent = Input.tilt.flip < 0 ? 'Tilt is reversed' : 'Reverse tilt'; };
  // tilt: 'steer' unless the player picked something else. Phones and tablets switch it on by themselves at the first tap of Drive,
  // because Apple only lets a page ask for the motion sensor from a tap.
  let want = Input.handheld && !window.claude ? store('tilt') || 'steer' : 'off', tiltBusy = null, tiltTold = false;
  const tiltText = () => { const t = Input.tilt, s = { off: 'Tilt: off', steer: 'Tilt: steer', gas: 'Tilt: steer + gas' }[want]; for (const id of ['tilt', 'tilt2']) { $(id).textContent = s; $(id).setAttribute('aria-pressed', want !== 'off'); } $('flip').hidden = !t.on; $('level').hidden = !t.gas; $('pads').classList.toggle('tilt', t.on); $('pads').classList.toggle('lean', t.gas); };
  const tiltWhy = why => why === 'denied' ? (window.claude ? "Tilt doesn't work inside Claude. Open the web version in Safari." : /Android/.test(navigator.userAgent) ? "Motion is blocked for this site. Allow motion sensors in your browser's site settings, then reload." : 'Motion is blocked for this site. Close this tab, fully quit Safari, open the game again and tap Allow.') : why === 'silent' ? "This device isn't sending any tilt. Try reloading, or use the arrows on screen." : "This browser can't do tilt. Try Safari, or use the arrows on screen.";
  const tiltNote = s => { $('tiltmsg').textContent = s; $('tiltmsg').hidden = !s; };
  function applyTilt() { // makes the sensor match what the player wants
    const t = Input.tilt; if (tiltBusy) return tiltBusy; if (want === 'off') { Input.disableTilt(); tiltText(); return Promise.resolve(); }
    const ready = () => { t.gas = want === 'gas'; if (t.gas) Input.level(); tiltText(); }; if (t.on) { ready(); return Promise.resolve(); }
    return tiltBusy = Input.enableTilt().then(why => { tiltBusy = null; if (why) { want = 'off'; tiltNote(tiltWhy(why)); if (mode === 'pause') toast('No tilt', tiltWhy(why), 5000); tiltText(); } else ready(); });
  }
  const tiltBtn = async () => {
    if (tiltBusy) return; want = { off: 'steer', steer: 'gas', gas: 'off' }[want]; const pick = want; tiltNote(''); $('tilt').textContent = $('tilt2').textContent = 'Checking…'; await applyTilt(); if (want !== pick) return; store('tilt', want);
    if (want === 'gas') tiltNote('Tip the top away from you for gas, back toward you to brake. However you hold it at the start is steady speed.');
  };
  let launching = false;
  async function launch() { if (launching) return; Sound.start(); if (want !== 'off' && !Input.tilt.on) { const p = applyTilt(); if (Input.asks()) { launching = true; await p; launching = false; } } start(); } // wait for the Allow box, then go
  tiltText();
  // full screen: the browser's own where it exists (iPad, Android, computers), otherwise the Home Screen steps (iPhone)
  { const root = document.documentElement, ask = root.requestFullscreen || root.webkitRequestFullscreen, installed = navigator.standalone || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches, isFull = () => document.fullscreenElement || document.webkitFullscreenElement, can = ask && (document.fullscreenEnabled || document.webkitFullscreenEnabled), phone = /iPhone|iPod/.test(navigator.userAgent) && !window.claude;
    const marks = () => { for (const b of document.querySelectorAll('.fs')) b.hidden = installed || !(can || phone); $('full').textContent = isFull() ? 'Leave full screen' : 'Full screen'; };
    const flip = async () => { if (can) { try { if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { await ask.call(root); if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } return; } catch (e) {} } if (phone) { if (mode === 'drive') pause(); $('homescreen').hidden = false; } };
    $('fbtn').onclick = $('full').onclick = flip; $('hsok').onclick = () => { $('homescreen').hidden = true; }; for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { marks(); resize(); }); marks(); }
  $('tilt').onclick = $('tilt2').onclick = tiltBtn; $('tilt').hidden = $('tilt2').hidden = !coarse; $('level').onclick = () => { Input.level(); if (mode === 'pause') show('drive'); };
  // turning the phone: hold everything for a moment instead of throwing the car off the road
  let sideways = innerWidth > innerHeight; const turned = () => { const s = innerWidth > innerHeight; if (s === sideways || !coarse) return; sideways = s; if (mode === 'drive' || mode === 'count') { hold = 1.8; Input.level(true); toast('Turning…', net ? 'Driving for you' : 'Hold on', 1500); } };
  addEventListener('resize', turned); addEventListener('orientationchange', () => { for (const ms of [60, 250, 600, 1000]) setTimeout(() => { scrollTo(0, 0); resize(); turned(); }, ms); }); if (window.visualViewport) visualViewport.addEventListener('resize', () => { resize(); turned(); });
  $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); if (mode === 'drive' && !net) pause(); }); $('view').addEventListener('webglcontextrestored', () => { const keep = mode; if (keep === 'title') loadTrack(chosen); }); $('keys').hidden = coarse;
  try { if (sessionStorage.getItem('mlgf-tilt')) { $('tiltmsg').textContent = 'Tilt is allowed. Tap the button once more to switch it on.'; $('tiltmsg').hidden = !coarse; sessionStorage.removeItem('mlgf-tilt'); } } catch (e) {}
  for (const n of ['left', 'right', 'gas', 'brake', 'fire', 'use']) Input.pedal($('p' + n), n);
  addEventListener('keydown', e => { if (e.repeat || (e.target.closest && e.target.closest('input'))) return; if (e.code === 'Escape' || e.code === 'KeyP') pause(); else if (e.code === 'KeyC') flipView(); else if (e.code === 'KeyM') band(); else if (e.code === 'KeyN') mute(); else if (e.code === 'KeyR' && mode === 'drive') reset(); else if (e.code === 'Enter' && mode === 'title' && e.target === document.body) launch(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'drive' && !net) pause(); });
  const showBest = () => { const b = parseFloat(store(bestKey())); $('rec').textContent = b ? 'Best lap here: ' + fmt(b) : ''; };
  for (let i = 0; i < 46; i++) { const s = document.createElement('i'); s.style.cssText = `left:${(i * 37) % 100}%;background:${['#e0301e', '#ffd21f', '#fff', '#2a56c6'][i % 4]};animation-delay:${(i % 13) * -.31}s;animation-duration:${2.6 + i % 5 * .4}s`; $('confetti').append(s); }
  // --- the lobby
  const say = s => { $('lmsg').textContent = s || ''; }, WHY = { taken: 'Try again, that code was busy.', empty: "Nobody is in that race. Check the code, or start one.", full: 'That race already has four drivers.', code: 'Codes look like TURBO123.', offline: "Couldn't reach the race server. Check the Wi-Fi and try again." };
  const invite = () => location.origin + location.pathname + '#race-' + Net.code;
  function drawLobby() {
    const R = Net.room, on = Net.live && !!R; $('lin').hidden = on; $('lroom').hidden = !on; $('lback').textContent = on ? 'Leave this race' : 'Main menu'; if (!on) return; const host = Net.host, busy = R.players.some(p => p.racing);
    $('lcodeshow').textContent = Net.code; $('lplayers').replaceChildren(...R.players.map(p => { const li = document.createElement('li'), i = document.createElement('i'), s = document.createElement('span'), t = document.createElement('small'); i.style.background = '#' + PAINTS[p.paint][1].toString(16).padStart(6, '0'); s.textContent = p.name + (p.id === Net.id ? ' (you)' : ''); if (CARS[p.paint]) { const c = document.createElement('em'); c.textContent = CARS[p.paint].name; s.append(c); } t.textContent = p.racing ? 'racing' : p.host ? 'picks the track' : 'ready'; li.append(i, s, t); return li; }));
    const mine = R.players.find(p => p.id === Net.id); if (mine && mine.paint !== paint) repaint(mine.paint); [...$('lpaints').children].forEach((b, i) => b.setAttribute('aria-pressed', mine && i === mine.paint));
    [...$('ltracks').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === R.track); b.disabled = !host || busy; b.hidden = !host && i !== R.track; }); $('lmode').hidden = !R.mode; [...$('lmode').children].forEach(b => { const on = b.dataset.m === R.mode; b.setAttribute('aria-pressed', on); b.disabled = !host || busy; b.hidden = !host && !on; }); $('lboost').hidden = !host; $('lboost').textContent = 'Catch-up boost: ' + (R.boost ? 'on' : 'off'); $('lstart').hidden = !host; $('lstart').disabled = busy; $('lstart').textContent = busy ? 'Still racing…' : 'Start the race'; $('lwait').hidden = host; $('lwait').textContent = busy ? "They're racing now. You're in the next one." : 'Waiting for ' + (R.players.find(p => p.host) || { name: 'the host' }).name + ' to start.';
    if (!net && mode === 'lobby' && R.track !== chosen && $('load').hidden) { $('load').hidden = false; setTimeout(() => { if (Net.room && Net.room.track !== chosen) loadTrack(Net.room.track); $('load').hidden = true; }, 60); }
  }
  const info = () => { const n = $('lname').value.trim().slice(0, 12) || 'Driver'; store('name', n); return { name: n, paint, track: chosen }; };
  const enter = async f => { Sound.start(); if (want !== 'off' && !Input.tilt.on) applyTilt(); say('Connecting…'); $('lmake').disabled = $('ljoin').disabled = true; try { await f(); say(''); } catch (e) { say(WHY[e] || WHY.offline); } $('lmake').disabled = $('ljoin').disabled = false; drawLobby(); };
  $('lmake').onclick = () => enter(() => Net.make(info())); $('ljoin').onclick = () => enter(() => Net.join($('lcode').value, info())); $('lcode').addEventListener('keydown', e => { if (e.key === 'Enter') $('ljoin').click(); });
  built.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'ltrack-' + i; b.textContent = t.def.name; b.onclick = () => Net.send({ t: 'set', track: i }); $('ltracks').append(b); });
  PAINTS.forEach(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', n); b.innerHTML = carIcon(i); b.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); b.onclick = () => Net.send({ t: 'me', name: store('name') || 'Driver', paint: i }); b.hidden = !!CARS[i].bike; $('lpaints').append(b); }); // bikes are for solo driving
  for (const b of $('lmode').children) b.onclick = () => Net.send(b.dataset.m === 'dash' ? { t: 'set', mode: 'dash', track: NAMES.indexOf('glenwood') } : { t: 'set', mode: b.dataset.m });
  $('lboost').onclick = () => Net.send({ t: 'set', boost: !Net.room.boost }); $('lstart').onclick = () => { $('lstart').disabled = true; Net.send({ t: 'start', factor: Coach.poleFactor() }); }; $('lback').onclick = () => { if (Net.live) { Net.leave(); say(''); drawLobby(); } else show('title'); };
  $('lcopy').onclick = async () => { try { await navigator.clipboard.writeText(invite()); $('lcopy').textContent = 'Copied!'; } catch (e) { say('Text them this: ' + invite()); } setTimeout(() => $('lcopy').textContent = 'Copy link', 2000); };
  Net.on('room', R => {
    if (net) { for (const p of R.players) { const a = field.find(a => a.pid === p.id); if (a && a.done == null && p.fin != null) { a.done = p.fin; if (net.final == null) toast(a.name + ' finished!', '', 1800); } } for (const a of field.filter(a => a.human && !R.players.some(p => p.id === a.pid))) { if (a.model.parent) a.model.parent.remove(a.model); a.dot.remove(); field.splice(field.indexOf(a), 1); if (net.final == null) toast(a.name + ' left', '', 1800); } if (net.final != null) netBoard(); }
    if (mode === 'lobby') drawLobby();
  });
  Net.on('go', startNet); Net.on('wait', () => { say('Someone is still racing.'); drawLobby(); });
  Net.on('p', m => { const a = net && field.find(a => a.pid === m.id); if (a) { Net.hear(a, m.s, m.d, m.v, m.at, m.y, m.u); a.stun = m.f & 1 ? Math.max(a.stun || 0, .3) : 0; a.shield = !!(m.f & 2); } });
  Net.on('x', m => { if (net && S && !S.out) spyFx(Spy.hear(S, field, link(), m.id, m.k, m.a, Math.max(0, Math.min(.5, (Net.now() - m.at) / 1000)))); });
  Net.on('n', m => { if (!net) return; field.filter(a => !a.human).forEach((a, i) => { const q = m.a[i]; if (q) { Net.hear(a, q[0], q[1], q[2], m.at); a.done = q[3]; a.stun = q[4] || 0; } }); });
  Net.on('lost', () => { const mid = net && net.final == null; if (net) endNet(); Sound.drive(me, 0, false); say(mid ? 'Lost the connection. Join again with the same code.' : 'Lost the connection.'); show('lobby'); drawLobby(); });
  $('kfriends').hidden = !Net.ready; $('web').hidden = !window.claude; $('kfriends').onclick = () => { Sound.start(); $('lname').value = store('name') || ''; say(''); show('lobby'); drawLobby(); };
  loadTrack(chosen); show('title'); $('load').hidden = true; requestAnimationFrame(frame);
  { const m = location.hash.match(/^#race-([A-Za-z]{3,6}\d{3})$/); if (m && Net.ready) { $('kfriends').click(); $('lcode').value = m[1].toUpperCase(); say('Type your name, then tap Join.'); } }
  window.Game = { get T() { return T; }, get P() { return P; }, get scene() { return scene; }, get me() { return me; }, get mode() { return mode; }, get lap() { return lap; }, get lapT() { return lapT; }, get laps() { return laps; }, get field() { return field; }, get place() { return orderNow(); }, get net() { return net; }, get prog() { return myProg(); }, get S() { return S; }, get fall() { return fall; }, gl, warp: s => { const tr = me.travelled; let d = s - me.s; me = Physics.spawn(T, s); me.travelled = tr + d; }, skipCount: () => { count = .01; } }; // handy for testing
})();
