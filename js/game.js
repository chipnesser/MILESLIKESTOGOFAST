// The race weekend: menus, laps, cameras, timing. Pole position mode.
(function () {
  const $ = id => document.getElementById(id), LAPS = 3, NAMES = ['roadAmerica', 'lagunaSeca'];
  let T, P, scene, world, guide;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('mlgf-' + k); localStorage.setItem('mlgf-' + k, v); } catch (e) { return null; } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  let gl; try { gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('nogl').hidden = false; $('title').hidden = true; return; }
  let ratio = Math.min(devicePixelRatio || 1, 1.75); gl.setPixelRatio(ratio);
  const cam = new THREE.PerspectiveCamera(64, 1, .1, 3000);
  const PAINTS = [['Silver', 0x98a4ae], ['Red', 0xe3261b], ['Blue', 0x1f5fe0], ['Yellow', 0xffc414], ['Green', 0x17a35a]];
  let paint = Math.min(4, Math.max(0, parseInt(store('paint') || '0', 10) || 0));
  const car = CarModel.exterior(PAINTS[paint][1]), ghost = CarModel.exterior(0, true), pit = CarModel.cockpit(PAINTS[paint][1]);
  cam.add(pit); ghost.visible = false; pit.visible = false;
  const RIVALS = ['Turbo Tina', 'Gus Gasket', 'Bratwurst Bob', 'Lady Lugnut', 'Curds McWhey', 'Prof. Piston', 'Skids Malone', 'Clutch Cargill', 'Slow Joe'], GAPS = [1, 1.007, 1.015, 1.026, 1.04, 1.058, 1.08, 1.11, 1.15];
  let mode = 'title', me = null, pole = 0, best = null, lap = 0, lapT = 0, crashes = 0, offs = 0, wasGrass = false, laps = [], clock = 0, count = 0, view = store('view') || 'cockpit', shake = 0, demo = 0, stuck = 0, shown = '', soundOff = false, times = [];
  const fmt = t => t == null ? '-:--.--' : Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (Math.floor(t % 60 * 100) / 100).toFixed(2);
  const mph = v => Math.round(Math.abs(v) * 2.237);

  // --- timing board
  const board = () => { const r = RIVALS.map((n, i) => ({ n, t: times[i] })); r.push({ n: 'MILES', t: best, me: true }); return r.sort((a, b) => (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t)); };
  const place = () => board().findIndex(r => r.me) + 1;
  const drawBoard = el => { el.replaceChildren(...board().map((r, i) => { const li = document.createElement('li'); if (r.me) li.className = 'me'; for (const x of [i + 1, r.n, r.t == null ? 'no time' : fmt(r.t)]) { const s = document.createElement('span'); s.textContent = x; li.append(s); } return li; })); };
  let toastT; const toast = (a, b = '', ms = 2600, cls = '') => { $('toast').className = cls; $('ta').textContent = a; $('tb').textContent = b; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); };

  // --- mini map
  function drawMap(m, T) {
    const xs = [...T.x], zs = [...T.z], bx = [Math.min(...xs) - 30, Math.min(...zs) - 30, Math.max(...xs) + 30, Math.max(...zs) + 30];
    m.setAttribute('viewBox', `${bx[0]} ${bx[1]} ${bx[2] - bx[0]} ${bx[3] - bx[1]}`);
    const d = 'M' + xs.map((x, i) => i % 5 ? '' : x.toFixed(0) + ' ' + zs[i].toFixed(0)).filter(Boolean).join('L') + 'Z'; m.querySelectorAll('path').forEach(p => p.setAttribute('d', d));
  }
  // --- choosing a track
  const built = NAMES.map(n => Track.build(TRACKS[n]));
  let chosen = Math.max(0, NAMES.indexOf(store('track')));
  const bestKey = () => chosen === 0 ? 'best' : 'best-' + NAMES[chosen];
  function loadTrack(i) {
    if (scene) scene.traverse(o => { if (o === cam || o === car || o === ghost) return; let p = o; while (p) { if (p === cam || p === car || p === ghost) return; p = p.parent; } if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } });
    chosen = i; store('track', NAMES[i]); T = built[i]; P = Physics.pace(T); scene = new THREE.Scene(); world = World.build(T, scene); scene.add(cam, car, ghost); guide = makeGuide(); scene.add(guide);
    me = Physics.spawn(T, -140); demo = T.L - 120; cut = 0; shot = -1; drawMap($('map'), T); [...$('tracks').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); showBest();
  }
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
    for (let i = 0; i < GN; i++) { const s = first + i * 10, p = T.at(s), want = P.v[Math.floor((s % T.L) / T.ds) % T.n], can = Math.sqrt(want * want + 2 * 11 * Math.max(0, s - me.s)); GE.set(Math.atan(p.slope), -p.h, 0); GM.compose(GV.set(p.x, p.y + .09, p.z), GQ.setFromEuler(GE), G1); guide.setMatrixAt(i, GM); guide.setColorAt(i, GC[me.v > can * 1.12 ? 2 : me.v > can * .98 ? 1 : 0]); }
    guide.instanceMatrix.needsUpdate = true; guide.instanceColor.needsUpdate = true;
  }
  const dot = (id, x, z) => { $(id).setAttribute('cx', x); $(id).setAttribute('cy', z); };

  function show(m) { mode = m; $('title').hidden = m !== 'title'; $('hud').hidden = !(m === 'count' || m === 'drive' || m === 'pause'); $('pause').hidden = m !== 'pause'; $('done').hidden = m !== 'done'; $('pads').hidden = !coarse || !(m === 'count' || m === 'drive'); $('pads').classList.toggle('tilt', Input.tilt.on); document.body.dataset.mode = m; Sound.band(m === 'drive' || m === 'count' ? .5 : m === 'pause' ? .14 : .3); }
  function setTimes() { const p = P.lap * Coach.poleFactor(); if (!pole || p < pole) { pole = p; times = GAPS.map(g => p * g); } }
  function start() {
    Sound.start(); pole = 0; setTimes(); best = null; lap = 0; lapT = 0; laps = []; crashes = offs = 0; me = Physics.spawn(T, -140); count = 4.2; shown = ''; $('corner').classList.remove('on'); ghost.visible = false; world.lamps(0); show('count'); hud(true);
    toast('Three laps to take pole', 'Beat ' + RIVALS[0] + ': ' + fmt(pole), 3200);
  }
  function endLap() {
    laps.push({ t: lapT, crashes }); const old = best, was = place(); if (best == null || lapT < best) best = lapT; Coach.lap(crashes, offs); const p = place();
    const rec = parseFloat(store(bestKey())) || 1e9; if (lapT < rec) store(bestKey(), lapT);
    if (lap >= LAPS) { finish(); return; }
    const before = pole; setTimes();
    toast(fmt(lapT), p === 1 && was !== 1 ? "You're on pole!" : best === lapT && old != null ? 'Faster! You are P' + p : 'You are P' + place(), 3400, p === 1 ? 'gold' : '');
    if (pole < before - .05 && place() > 1) setTimeout(() => mode === 'drive' && toast(RIVALS[0] + ' goes quicker', 'Pole is now ' + fmt(pole), 2600), 3600);
    Sound.tune(p === 1); lap++; lapT = 0; crashes = offs = 0;
  }
  function finish() {
    const p = place(); $('dh').textContent = p === 1 ? 'Pole position!' : p <= 3 ? 'P' + p + '. So close!' : 'You start P' + p; $('done').classList.toggle('won', p === 1);
    $('dp').textContent = p === 1 ? 'Nobody was faster. You start at the front.' : 'You were ' + (best - pole).toFixed(2) + ' seconds off pole.';
    $('dl').textContent = 'Your laps: ' + laps.map(l => fmt(l.t)).join('   '); drawBoard($('db')); Sound.tune(p === 1); Sound.drive(me, 0, false); $('confetti').hidden = p !== 1 || calm; demo = me.s; show('done'); $('again').focus();
  }
  function reset() { const s = me.s, tr = me.travelled; me = Physics.spawn(T, s); me.travelled = tr; me.v = 6; stuck = 0; }

  // --- one tick of driving
  function drive(dt) {
    const inp = Input.read(), help = Coach.help; Coach.tick(dt);
    Physics.step(me, T, inp, help, P, dt); if (lap > 0) lapT += dt;
    if (me.hit) { crashes++; Coach.crash(); shake = Math.min(1, me.hit / 16); Sound.thump(Math.min(1, me.hit / 14)); }
    if (me.grass && !wasGrass) offs++; wasGrass = me.grass;
    const line = 140 + (lap) * T.L; if (me.travelled >= line) { if (lap === 0) { lap = 1; lapT = 0; crashes = offs = 0; toast('Lap 1 of 3', 'The clock is running'); Sound.beep(true); } else endLap(); }
    const facing = Math.abs(Track.wrap(T.at(me.s).h - me.h)); stuck = facing > 1.9 || (Math.abs(me.v) < 1.2 && inp.gas) ? stuck + dt : 0; if (stuck > 1.6) { toast(facing > 1.9 ? 'Wrong way!' : 'Back on track', '', 1200); reset(); }
  }
  let hudT = 0;
  function hud(force) {
    if (!force && clock - hudT < .06) return; hudT = clock;
    const q = Sound.rpm(me.v); pit.userData.dial(mph(me.v), q.r, me.v < -.5 ? 'R' : q.gear); $('spd').textContent = mph(me.v);
    $('lap').textContent = lap ? lap + '/' + LAPS : 'Out lap'; $('time').textContent = lap ? fmt(lapT) : '0:00.00'; $('best').textContent = fmt(best); $('polet').textContent = fmt(pole); $('pos').textContent = best == null ? '–' : 'P' + place();
    dot('dme', me.x, me.z);
    if (lap && lapT > 2) { const d = lapT - P.when(me.s) * pole / P.lap; if (Math.abs(d) < 60) { $('gap').hidden = false; $('gap').className = d <= 0 ? 'up' : 'dn'; $('gap').textContent = (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(2); } } else $('gap').hidden = true;
    $('helper').hidden = !me.helping;
    let nm = ''; for (const s of T.segs) if (s.name && me.s > s.a - 45 - me.v * 1.1 && me.s < s.b && (!nm || me.s > s.a - 45)) nm = s.kind === 'L' ? '◀ ' + s.name : s.kind === 'R' ? s.name + ' ▶' : s.name; if (nm !== shown) { shown = nm; $('corner').textContent = nm; $('corner').classList.toggle('on', !!nm); }
  }
  function pose(o, x, y, z, h, s) { const t = T.at(s); o.position.set(x, y, z); o.rotation.set(Math.atan(t.slope), -h, 0, 'YXZ'); }
  let bank = 0, dive = 0, look = 0, lastV = 0;
  function driverView(dt, t) {
    const sl = T.at(me.s).slope, acc = (me.v - lastV) / Math.max(dt, .001); lastV = me.v; const e = Math.min(1, dt * 6);
    bank += ((me.turn || 0) * me.v * .0016 - bank) * e; dive += (Math.max(-20, Math.min(10, acc)) * .0011 - dive) * e; look += (me.steer * .05 - look) * Math.min(1, dt * 3); shake = Math.max(0, shake - dt * 2.4);
    const j = calm ? 0 : shake * .07 + (me.grass ? Math.min(1, me.v / 20) * .018 : 0) + me.v / 69 * .0022, jx = Math.sin(t * 71) * j, jy = Math.sin(t * 93 + 1) * j;
    const chase = view === 'chase'; car.visible = chase; pit.visible = !chase; $('spdbox').hidden = !chase; pose(car, me.x, me.y, me.z, me.h, me.s); car.userData.roll(me.v * dt, me.steer);
    if (chase) { const a = me.h - me.slip * .5, bk = 6.4; cam.position.set(me.x - Math.sin(a) * bk, me.y + 2.5 - sl * bk + jy, me.z + Math.cos(a) * bk); cam.rotation.set(-.13 + Math.atan(sl), -a, bank, 'YXZ'); }
    else { cam.position.set(me.x - Math.cos(me.h) * .36 + jx * .5, me.y + 1.22 + jy, me.z - Math.sin(me.h) * .36); cam.rotation.set(Math.atan(sl) + dive - .035 + jy * .3, -(me.h + look), -bank, 'YXZ'); pit.rotation.set(-dive * .6 + .035, look, 0); pit.position.set(0, -bank * .1, 0); pit.userData.W.rotation.z = -me.steer * .75; }
    const f = innerWidth / innerHeight; cam.fov = (f < 1 ? 84 : f > 1.9 ? 56 : 64) + me.v / 69 * 7; cam.updateProjectionMatrix();
  }
  // --- the title screen: a demo lap filmed by three cameras
  let cut = 0, shot = -1, spot = null;
  function film(dt, t) {
    demo = (demo + P.v[Math.floor(demo / T.ds) % T.n] * dt) % T.L; const p = T.at(demo), line = -Math.max(-4, Math.min(4, T.k[Math.floor((demo + 20) / T.ds) % T.n] * -190)); const x = p.x + Math.cos(p.h) * line * .6, z = p.z + Math.sin(p.h) * line * .6;
    car.visible = true; pit.visible = false; ghost.visible = false; guide.visible = false; pose(car, x, p.y, z, p.h, demo); car.userData.roll(dt * 45, T.k[Math.floor(demo / T.ds) % T.n] * 14);
    if (t > cut) { shot = (shot + 1) % 3; cut = t + (shot === 1 ? 4.6 : 6); if (shot === 1) { const q = T.at(demo + 95), d = 12.5; spot = new THREE.Vector3(q.x + Math.cos(q.h) * d, q.y + 1.5, q.z + Math.sin(q.h) * d); } }
    const tgt = new THREE.Vector3(x, p.y + .8, z); let fov = 46;
    if (shot === 1) { cam.position.copy(spot); fov = Math.max(9, Math.min(50, 620 / spot.distanceTo(tgt))); }
    else if (shot === 2) { const a = p.h - .5; cam.position.set(x - Math.sin(a) * 26, p.y + 15, z + Math.cos(a) * 26); }
    else { const a = p.h + Math.PI - .55 + Math.sin(t * .4) * .25; cam.position.set(x - Math.sin(a) * 7.4, p.y + 1.7, z + Math.cos(a) * 7.4); }
    cam.fov = innerWidth < innerHeight ? Math.min(75, fov * 1.4) : fov; cam.updateProjectionMatrix();
    cam.lookAt(tgt); if (innerWidth > 900 && mode === 'title') cam.rotateY(shot === 1 ? .012 * fov / 10 : .17);
  }
  function resize() { const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  let last = performance.now(), acc = 0, slow = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
    if (mode === 'pause') { gl.render(scene, cam); return; }
    if (++frames > 90 && dt > .026) { if (++slow > 70 && ratio > .8) { ratio *= .8; gl.setPixelRatio(ratio); resize(); slow = 0; } } else slow = Math.max(0, slow - .5); // soften the picture on slower tablets
    if (mode === 'title' || mode === 'done') film(calm ? dt * .4 : dt, clock);
    else {
      if (mode === 'count') { const b = Math.ceil(count); count -= dt; const n = Math.max(0, Math.min(5, Math.floor((4.2 - count) / .75))); if (Math.ceil(count) !== b && count > 0) Sound.beep(false); $('lights').hidden = false; [...$('lights').children].forEach((l, i) => l.className = i < n ? 'r' : ''); world.lamps(n); if (count <= 0) { [...$('lights').children].forEach(l => l.className = 'g'); world.lamps(5, true); Sound.beep(true); setTimeout(() => $('lights').hidden = true, 900); show('drive'); } }
      else { acc += dt; while (acc >= 1 / 120 && mode === 'drive') { drive(1 / 120); acc -= 1 / 120; } }
      if (mode === 'done') { gl.render(scene, cam); return; }
      ghost.visible = lap > 0; if (lap) { const s = P.where(lapT * P.lap / pole), g = T.at(s); pose(ghost, g.x, g.y, g.z, g.h, s); dot('dgh', g.x, g.z); const near = Math.hypot(g.x - me.x, g.z - me.z); ghost.userData.paint.opacity = Math.max(.04, Math.min(.5, (near - 4) / 22)); }
      driverView(dt, clock); drawGuide(); hud(); Sound.drive(me, mode === 'drive' ? Input.read().gas : 0, true);
    }
    world.tick(cam, clock); gl.render(scene, cam);
  }
  // --- buttons
  function repaint(i) { paint = i; store('paint', i); car.userData.paint.color.set(PAINTS[i][1]); pit.userData.paint.color.set(PAINTS[i][1]); [...$('paints').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); }
  PAINTS.forEach(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'paint-' + n.toLowerCase(); b.setAttribute('aria-label', n + ' paint'); b.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); b.onclick = () => repaint(i); $('paints').append(b); }); repaint(paint);
  const flipView = () => { view = view === 'chase' ? 'cockpit' : 'chase'; store('view', view); }, pause = () => { if (mode === 'drive') { Sound.drive(me, 0, false); $('lvl').textContent = 'Challenge level ' + (1 + Math.round(Coach.level * 9)) + ' of 10. It moves with your driving.'; show('pause'); $('resume').focus(); } else if (mode === 'pause') show('drive'); };
  const mute = () => { soundOff = !soundOff; store('sfx', soundOff ? 'off' : 'on'); Sound.mute(soundOff); $('mute').textContent = soundOff ? 'Car sounds on' : 'Car sounds off'; };
  let musicOff = false; const band = () => { musicOff = !musicOff; store('music', musicOff ? 'off' : 'on'); Sound.music(!musicOff); $('band').textContent = musicOff ? 'Music on' : 'Music off'; }; $('band').onclick = band; if (store('sfx') === 'off') mute(); if (store('music') === 'off') band();
  built.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'track-' + i; b.innerHTML = '<svg aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="34" stroke-linejoin="round"/></svg><span></span>'; b.lastChild.textContent = t.def.name; drawMap(b.firstChild, t); b.onclick = () => { if (i === chosen) return; $('load').hidden = false; setTimeout(() => { loadTrack(i); $('load').hidden = true; }, 60); }; $('tracks').append(b); });
  const guideText = () => $('guide').textContent = guideOn ? 'Hide road arrows' : 'Show road arrows'; $('guide').onclick = () => { guideOn = !guideOn; store('guide', guideOn ? 'on' : 'off'); guideText(); }; guideText();
  $('go').onclick = start; $('again').onclick = start; $('restart').onclick = start; $('resume').onclick = pause; $('pbtn').onclick = pause; $('vbtn').onclick = flipView; $('mute').onclick = mute; const home = () => { Sound.drive(me, 0, false); demo = me.s; show('title'); showBest(); }; $('quit').onclick = home; $('home').onclick = home; $('backon').onclick = () => { reset(); show('drive'); };
  $('flip').onclick = () => { Input.tilt.flip *= -1; $('flip').textContent = Input.tilt.flip < 0 ? 'Tilt is reversed' : 'Reverse tilt'; };
  const tiltBtn = async () => { if (Input.tilt.on) { Input.disableTilt(); } else { $('tilt').textContent = 'Checking…'; if (!(await Input.enableTilt())) { $('tiltmsg').textContent = "Tilt isn't available here. Use the on-screen arrows, or open the game in Safari."; $('tiltmsg').hidden = false; } else $('tiltmsg').hidden = true; } $('tilt').textContent = Input.tilt.on ? 'Tilt steering is on' : 'Steer by tilting'; $('tilt').setAttribute('aria-pressed', Input.tilt.on); $('flip').hidden = !Input.tilt.on; };
  $('tilt').onclick = tiltBtn; $('tilt').hidden = !coarse; $('keys').hidden = coarse;
  try { if (sessionStorage.getItem('mlgf-tilt')) { $('tiltmsg').textContent = 'Tilt is allowed. Tap the button once more to switch it on.'; $('tiltmsg').hidden = !coarse; sessionStorage.removeItem('mlgf-tilt'); } } catch (e) {}
  for (const n of ['left', 'right', 'gas', 'brake']) Input.pedal($('p' + n), n);
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') pause(); else if (e.code === 'KeyC') flipView(); else if (e.code === 'KeyM') band(); else if (e.code === 'KeyN') mute(); else if (e.code === 'KeyR' && mode === 'drive') reset(); else if (e.code === 'Enter' && mode === 'title' && e.target === document.body) start(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'drive') pause(); });
  const showBest = () => { const b = parseFloat(store(bestKey())); $('rec').textContent = b ? 'Best lap here: ' + fmt(b) : ''; };
  for (let i = 0; i < 46; i++) { const s = document.createElement('i'); s.style.cssText = `left:${(i * 37) % 100}%;background:${['#e0301e', '#ffd21f', '#fff', '#2a56c6'][i % 4]};animation-delay:${(i % 13) * -.31}s;animation-duration:${2.6 + i % 5 * .4}s`; $('confetti').append(s); }
  loadTrack(chosen); show('title'); $('load').hidden = true; requestAnimationFrame(frame);
  window.Game = { get T() { return T; }, get P() { return P; }, get scene() { return scene; }, get me() { return me; }, get mode() { return mode; }, get lap() { return lap; }, get lapT() { return lapT; }, get laps() { return laps; }, gl, warp: s => { const tr = me.travelled; let d = s - me.s; me = Physics.spawn(T, s); me.travelled = tr + d; }, skipCount: () => { count = .01; } }; // handy for testing
})();
