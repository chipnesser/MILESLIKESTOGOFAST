// Turns track data into points the game can drive on. No graphics in here.
(function () {
  const RAD = Math.PI / 180, STEP = 3;
  // corner points -> straights and corners
  function fromPoints(def) {
    const P = def.points, n = P.length, C = P.map((p, i) => {
      const a = P[(i + n - 1) % n], b = P[(i + 1) % n], h1 = Math.atan2(p[0] - a[0], p[1] - a[1]), t = wrap(Math.atan2(b[0] - p[0], b[1] - p[1]) - h1);
      return { h1, t, cut: p[2] * Math.tan(Math.abs(t) / 2), into: Math.hypot(p[0] - a[0], p[1] - a[1]) };
    });
    const leg = i => C[i].into - C[i].cut - C[(i + n - 1) % n].cut, road = [], first = leg(0);
    road.push(['S', first * (1 - def.startAt)]);
    P.forEach((p, i) => { road.push([C[i].t > 0 ? 'R' : 'L', p[2], Math.abs(C[i].t) / RAD, p[3]]); const len = i === n - 1 ? first * def.startAt : leg(i + 1); if (len < 5) console.warn('Corner too wide near point', i, p[3], len); road.push(['S', Math.max(1, len), p[4]]); });
    def.road = road; def.heading = C[0].h1 / RAD;
    def.origin = [P[n - 1], P[0]]; const u = (C[n - 1].cut + first * def.startAt) / C[0].into; def.origin = [P[n - 1][0] + (P[0][0] - P[n - 1][0]) * u, P[n - 1][1] + (P[0][1] - P[n - 1][1]) * u];
  }
  function build(def) {
    if (def.points && !def.road) fromPoints(def);
    // 1. curvature every few metres along the lap
    const segs = []; let s = 0;
    for (const p of def.road) {
      const turn = p[0] !== 'S', len = turn ? p[1] * p[2] * RAD : p[1];
      segs.push({ kind: p[0], a: s, b: s + len, k: turn ? (p[0] === 'R' ? 1 : -1) / p[1] : 0, name: p[turn ? 3 : 2], deg: turn ? p[2] : 0 });
      s += len;
    }
    const L = s, n = Math.round(L / STEP), ds = L / n, raw = new Float64Array(n), k = new Float64Array(n);
    let j = 0;
    for (let i = 0; i < n; i++) { const m = (i + .5) * ds; while (m > segs[j].b) j++; raw[i] = segs[j].k; }
    // smooth it so corners ease in and out
    const W = 4;
    for (let i = 0; i < n; i++) { let t = 0; for (let w = -W; w <= W; w++) t += raw[(i + w + n) % n]; k[i] = t / (2 * W + 1); }
    let tot = 0; for (const v of k) tot += v * ds;
    const fix = (Math.sign(tot) * 2 * Math.PI - tot) / n; // one full turn, either way round
    // 2. walk along it to get positions; spread any closing error round the lap
    const x = new Float64Array(n), z = new Float64Array(n), h = new Float64Array(n), y = new Float64Array(n);
    let X = 0, Z = 0, H = def.heading * RAD;
    for (let i = 0; i < n; i++) { x[i] = X; z[i] = Z; h[i] = H; const d = k[i] * ds + fix, m = H + d / 2; X += Math.sin(m) * ds; Z -= Math.cos(m) * ds; H += d; }
    for (let i = 0; i < n; i++) { x[i] -= X * i / n; z[i] -= Z * i / n; }
    // 3. hills
    const P = def.hills, c = P.length;
    for (let i = 0; i < n; i++) {
      const f = i / n; let a = c - 1; for (let q = 0; q < c; q++) if (P[q][0] <= f) a = q;
      const b = (a + 1) % c, span = (P[b][0] - P[a][0] + 1) % 1, t = (f - P[a][0]) / span, u = (1 - Math.cos(t * Math.PI)) / 2;
      y[i] = P[a][1] + (P[b][1] - P[a][1]) * u;
    }
    const jumps = def.ramps ? segs.filter(q => q.kind === 'S' && q.a > 0 && q.b < L - 1).sort((a, b) => (b.b - b.a) - (a.b - a.a)).slice(0, def.ramps).map(q => (q.a + q.b) / 2) : [];
    const T = { jumps, def, n, L, ds, x, y, z, h, k, segs, gap: Math.hypot(X, Z), hw: def.halfWidth, wall: def.wall };
    T.at = function (m) { // position at distance m
      const f = ((m % L) + L) % L / ds, i = Math.floor(f) % n, q = (i + 1) % n, t = f - Math.floor(f);
      return { x: x[i] + (x[q] - x[i]) * t, y: y[i] + (y[q] - y[i]) * t, z: z[i] + (z[q] - z[i]) * t, h: h[i] + wrap(h[q] - h[i]) * t, k: k[i], slope: (y[q] - y[i]) / ds };
    };
    T.locate = function (px, pz, near) { // nearest place on track, searching near the last one
      let best = 1e9, bi = near;
      for (let w = -14; w <= 14; w++) { const i = (near + w + n) % n, d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < best) { best = d; bi = i; } }
      const dx = px - x[bi], dz = pz - z[bi], H = h[bi], along = dx * Math.sin(H) - dz * Math.cos(H);
      return { i: bi, s: ((bi * ds + along) % L + L) % L, d: dx * Math.cos(H) + dz * Math.sin(H) };
    };
    // 4. fastest sensible speed everywhere (used by the ghost, the demo and the braking helper)
    T.pace = function (grip, brake, accel, vmax) {
      const v = new Float64Array(n);
      for (let i = 0; i < n; i++) v[i] = Math.min(vmax, Math.sqrt(grip / Math.max(1e-5, Math.abs(k[i]))));
      for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) { const q = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[q] ** 2 + 2 * brake * ds)); }
      for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const q = (i - 1 + n) % n; v[i] = Math.min(v[i], Math.sqrt(v[q] ** 2 + 2 * accel(v[q]) * ds)); }
      const t = new Float64Array(n + 1); for (let i = 0; i < n; i++) t[i + 1] = t[i] + ds / ((v[i] + v[(i + 1) % n]) / 2);
      return { v, t, lap: t[n], where(sec) { sec = Math.min(sec, t[n]); let a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; t[m] <= sec ? a = m : b = m; } return (a + (sec - t[a]) / (t[b] - t[a])) * ds; }, when(s) { const f = s / ds, i = Math.min(n - 1, Math.floor(f)); return t[i] + (t[i + 1] - t[i]) * (f - i); } };
    };
    return T;
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  window.Track = { build, wrap };
})();
