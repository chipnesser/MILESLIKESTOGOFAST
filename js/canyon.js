// Canyon scenery: banded cliffs, a river with rafts, tunnels, a waterfall and a train to race.
(function () {
  const { lam, mesh, box } = CarModel, C = h => new THREE.Color(h);
  const RIVER = -2; // height of the water
  // which side of the road is this spot on, and how far? Used for the ground between the two roads.
  function ground(T, x, z) {
    let m = 1e12, i = 0; for (let j = 0; j < T.n; j += 4) { const d = (T.x[j] - x) ** 2 + (T.z[j] - z) ** 2; if (d < m) { m = d; i = j; } }
    const d = Math.sqrt(m), right = (x - T.x[i]) * Math.cos(T.h[i]) + (z - T.z[i]) * Math.sin(T.h[i]) > 0, y = T.y[i] - 1.6;
    if (right) return { y: y - (d > 30 ? 3 : 0), d, sea: false };
    const f = Math.max(0, Math.min(1, (d - 22) / 18)); return { y: y + (RIVER - 6 - y) * f, d, sea: d > 36 };
  }
  // shared with riviera.js: pt gives a point beside the road, skin stretches a faceted surface over rows of points
  function tools(T, scene) {
    const pt = (i, d, y) => { const q = ((i % T.n) + T.n) % T.n; return [T.x[q] + Math.cos(T.h[q]) * d, T.y[q] + y, T.z[q] + Math.sin(T.h[q]) * d]; };
    const solid = (tris, cols, o = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new (o.glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); return m; };
    // a skin over rows of points: rows[r][c] = [x, y, z]
    const skin = (rows, color, o) => { const t = [], k = []; for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + 1 < rows[r].length; c++) { const a = rows[r][c], b = rows[r][c + 1], d = rows[r + 1][c], e = rows[r + 1][c + 1]; for (const [tri, w] of [[[a, b, d], 0], [[b, e, d], 1]]) { const q = color(r, c, w); for (const p of tri) { t.push(...p); k.push(q.r, q.g, q.b); } } } return solid(t, k, o); };
    return { pt, skin };
  }
  // flip: -1 puts the high side of the hill on the left
  function tunnels({ T, W, pt, skin, BAND, ran, place, at, flip = 1, rock = 0xb47a52 }) {
    const tmp = new THREE.Color();
    // tunnels: a lit tube with a mountain on top
    const inTunnel = []; for (const [name, from, len] of T.def.tunnels || []) {
      const a = Math.floor((at(name).a + from) / T.ds), b = a + Math.floor(len / T.ds), R = W + 1.2; inTunnel.push([a * T.ds - 25, b * T.ds + 25]);
      const ARCH = [[-R, -.5], [-R, 5.4], [-R * .72, 8], [0, 9.2], [R * .72, 8], [R, 5.4], [R, -.5]], HILL = [[-R - 32, -14], [-R - 17, 10], [-R - 10, 27], [-4, 38], [R + 12, 52], [R + 26, 70]].map(([d, y]) => [d * flip, y]).sort((p, q) => p[0] - q[0]), tube = [], hill = [];
      for (let i = a; i <= b; i += 2) { tube.push(ARCH.map(([d, y]) => pt(i, d, y))); const e = i === a || i >= b - 1 ? 0 : 1; hill.push(HILL.map(([d, y]) => pt(i, d + ran(-2, 2) * e, y + ran(-2, 3) * e))); }
      const wall = [0xd8cfb8, 0xc9bfa6, 0x77736a, 0x77736a, 0xc9bfa6, 0xd8cfb8].map(C); skin(tube, (r, c) => tmp.copy(wall[c]).multiplyScalar(r % 6 < 3 ? .82 : .74), { glow: true }); skin(hill, (r, c) => tmp.copy(BAND[[0, 1, 3, 2, 5][c]]).multiplyScalar(ran(.85, 1.1)));
      for (const s of [-1, 1]) skin(Array.from({ length: tube.length }, (_, i) => [pt(a + i * 2, s * R * .5, 8.35), pt(a + i * 2, s * R * .5 + 1.1 * s, 8.1)]), r => tmp.set(r % 3 ? 0xfff3c4 : 0x77736a), { glow: true });
      const last = a + (tube.length - 1) * 2; for (const i of [a, last]) { const sh = new THREE.Shape(HILL.map(([x, y]) => new THREE.Vector2(x, y)).concat(flip > 0 ? [new THREE.Vector2(R + 26, -14)] : [new THREE.Vector2(R + 32, -14), new THREE.Vector2(-R - 26, -14)])); sh.holes.push(new THREE.Path(ARCH.map(([x, y]) => new THREE.Vector2(x, y)))); place(new THREE.Mesh(new THREE.ShapeGeometry(sh), lam(rock, { side: THREE.DoubleSide })), i * T.ds, 0);
        const rim = []; ARCH.forEach(([x, y], j) => { if (!j) return; const [u, v] = ARCH[j - 1], l = Math.hypot(x - u, y - v), o = new THREE.Mesh(box(1.1, l + .8, 1.6), lam(0xe9e2d0)); o.position.set((x + u) / 2, (y + v) / 2, 0); o.rotation.z = Math.atan2(y - v, x - u) - Math.PI / 2; rim.push(o); }); const G = new THREE.Group(); G.add(...rim); place(G, i * T.ds, 0); }
    }
    return inTunnel;
  }
  function dress({ T, scene, place, ran, rnd, at, spots }) {
    const W = T.wall, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const { pt, skin } = tools(T, scene);
    // cliffs on the right: steps of [distance from the road, height]
    const STEP = 4, N = Math.floor(T.n / STEP), PROFILE = [[W + 8, -2], [W + 11, 9], [W + 13, 24], [W + 21, 29], [W + 24, 56], [W + 34, 62], [W + 37, 96], [W + 52, 104], [W + 56, 148], [W + 80, 158]], BAND = [0xb98a5c, 0xa5573a, 0x8f9558, 0xc98a58, 0x9a9a5c, 0xa04f38, 0xa8a068, 0xd9b483, 0x7f8f52].map(C), rows = [];
    let big = 0; for (let r = 0; r < N; r++) { big += (ran(-1, 1) - big * .25) * .5; const tall = .82 + .3 * Math.sin(r * .043) * Math.sin(r * .017 + 1) + .08 * Math.sin(r * .31); rows.push(PROFILE.map(([d, h], c) => pt(r * STEP, d + (c ? ran(-1.6, 1.6) + big * Math.min(5, c * 1.2) + 1.6 : 0), c ? h * tall + ran(-1.2, 1.2) * Math.min(2, c * .6) : h))); }
    rows.push(rows[0]); const tmp = new THREE.Color(); skin(rows, (r, c) => tmp.copy(BAND[c]).multiplyScalar(ran(.84, 1.1)));
    // the river, with white water
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    const w = mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshLambertMaterial({ color: 0x3f9c94, emissive: 0x0c3a3a }), (x0 + x1) / 2, RIVER, (z0 + z1) / 2, scene); w.rotation.x = -Math.PI / 2;
    const foam = []; for (let i = 0; i < 420; i++) { const m = ran(0, T.L), p = T.at(m), d = -ran(42, 150), x = p.x + Math.cos(p.h) * d, z = p.z + Math.sin(p.h) * d; if (ground(T, x, z).d > 40) foam.push([x, z, -p.h, ran(4, 15)]); }
    const fm = new THREE.InstancedMesh(new THREE.BoxGeometry(.7, .12, 1), new THREE.MeshBasicMaterial({ color: 0xeafaf6 }), foam.length); foam.forEach(([x, z, a, l], i) => { Q.setFromAxisAngle(up, a); M.compose(V.set(x, RIVER + .08, z), Q, S.set(1 + l * .06, 1, l)); fm.setMatrixAt(i, M); }); fm.frustumCulled = false; scene.add(fm);
    const inTunnel = tunnels({ T, W, pt, skin, BAND, ran, place, at });
    const clear = m => !inTunnel.some(([a, b]) => m > a && m < b);
    // the waterfall
    if (T.def.falls) { const r0 = Math.floor((at(T.def.falls).a + 40) / T.ds / STEP); for (const [r, n] of [[r0, 1], [r0 + 4, 2]]) skin(Array.from({ length: n + 1 }, (_, i) => rows[r + i].slice(0, 9).map((p, c) => { const h = T.h[((r + i) * STEP) % T.n], f = c ? 1.1 : 0; return [p[0] - Math.cos(h) * f, p[1] + .7, p[2] - Math.sin(h) * f]; })), (_, c, k) => tmp.set((c + k) % 2 ? 0xf4ffff : 0xbfe9ee), { glow: true }); }
    // trees: a few by the water, some at the foot of the cliffs, some up on the ledges
    for (let m = 10; m < T.L; m += 7) { if (!clear(m)) continue; const p = T.at(m), add = (d, y, s) => spots.push([p.x + Math.cos(p.h) * d, p.y + y, p.z + Math.sin(p.h) * d, s, rnd()]); if (rnd() < .3) add(-ran(W + 7, W + 13), -3.4, ran(.4, .75)); if (rnd() < .3) add(W + ran(5, 7), -2, ran(.35, .6)); }
    for (let r = 0; r < N; r++) for (const c of [3, 5, 7]) if (rnd() < .5) { const a = rows[r][c - 1], b = rows[r][c], f = ran(.45, .9); spots.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - .4, a[2] + (b[2] - a[2]) * f, ran(.6, 1.15), rnd()]); }
    // the railroad runs beside you on the way back
    const movers = []; if (T.def.train) {
      const a = at(T.def.train[0]).a, b = at(T.def.train[1]).b, i0 = Math.floor(a / T.ds), i1 = Math.floor(b / T.ds), D = -(W + 19), bed = []; for (let i = i0; i <= i1; i += 2) bed.push([[D + 6, -4], [D + 3, -1.6], [D - 3, -1.6], [D - 4, -16]].map(([d, y]) => pt(i, d, y)));
      skin(bed, (r, c) => tmp.set([0x9a8a6c, 0x7d756a, 0x8f7f66][c]).multiplyScalar(ran(.92, 1.05))); for (const o of [-.75, .75]) skin(bed.map((_, r) => [pt(i0 + r * 2, D + o - .12, -1.35), pt(i0 + r * 2, D + o + .12, -1.35)]), () => tmp.set(0xd5dadd));
      for (let k = 0; k < 8; k++) { const G = new THREE.Group(), eng = k === 0; mesh(box(3, eng ? 3.9 : 4.3, 20.5), lam(eng ? 0x2a4a7a : 0xd3dade), 0, 2.9, 0, G); mesh(box(3.06, .7, 20.5), lam(eng ? 0xe0301e : 0x2a56c6), 0, eng ? 2 : 1.6, 0, G); mesh(box(3.08, .8, 18), lam(0x24303a), 0, 3.9, 0, G); mesh(box(2.4, .7, 17), lam(0x2b2f33), 0, .5, 0, G); if (eng) { mesh(box(2.6, 1.2, .2), lam(0x24303a), 0, 4, -10.3, G); mesh(box(.7, .5, .2), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), 0, 2.6, -10.35, G); } scene.add(G); movers.push(t => { const run = b - a - 200, s = a + 180 + (t * 34) % run - k * 21.5, p = T.at(s); G.position.set(p.x + Math.cos(p.h) * D, p.y - 1.4, p.z + Math.sin(p.h) * D); G.rotation.set(Math.atan(p.slope), -p.h, 0, 'YXZ'); }); }
    }
    // rafters
    const end = at((T.def.tunnels || [['x']])[0][0]).a - 150; for (let k = 0; k < 9; k++) { const G = new THREE.Group(), col = [0xffd21f, 0xe0301e, 0x2a56c6][k % 3]; for (const s of [-1, 1]) { mesh(box(.9, .9, 5.4), lam(col), s * 1.3, .4, 0, G); mesh(box(3.4, .9, .9), lam(col), 0, .5, s * 2.6, G); for (const z of [-1.3, .3, 1.7]) { mesh(box(.6, .9, .5), lam(0xff8a1e), s * .9, 1.2, z, G); mesh(box(.42, .42, .42), lam(0xffffff), s * .9, 1.9, z, G); } } scene.add(G); const s0 = 200 + k * (end - 200) / 9, d = -ran(52, 75), ph = ran(0, 6); movers.push(t => { const s = 200 + (s0 + t * 5) % (end - 200), p = T.at(s); G.position.set(p.x + Math.cos(p.h) * d, RIVER + Math.sin(t * 2 + ph) * .3, p.z + Math.sin(p.h) * d); G.rotation.set(Math.sin(t * 1.7 + ph) * .12, -p.h + Math.sin(t * .5 + ph) * .5, Math.sin(t * 2.3 + ph) * .1); }); }
    return t => movers.forEach(f => f(t));
  }
  window.Canyon = { ground, dress, tools, tunnels };
})();
