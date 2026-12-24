// The line: one ridge, twelve jumps. Change JUMPS to change the run. No graphics in here.
// v: speed at the lip (metres a second), lip: how steep the takeoff is (degrees), t: seconds in the air
(function () {
  const G = 9.8, RAD = Math.PI / 180, SLOPE = -9 * RAD, DX = .25, POP = 2.3; // POP: the extra lift from a perfect release
  const JUMPS = [
    { v: 12, lip: 26, t: 1.1, name: 'Warm-up' }, { v: 13, lip: 30, t: 1.3, name: 'Fence Line' }, { v: 13, lip: 31, t: 1.4, name: 'Cow Hop' }, { v: 13, lip: 24, t: 1.65, name: 'Step-down', deep: 1 },
    { v: 14, lip: 35, t: 1.65, name: 'Golden Gap' }, { v: 14, lip: 35, t: 1.7, name: 'Twin One' }, { v: 14, lip: 35, t: 1.7, name: 'Twin Two' }, { v: 14.5, lip: 37, t: 1.8, name: 'Sea Breeze' },
    { v: 13.5, lip: 31, t: 1.5, name: 'Quick Hit' }, { v: 15, lip: 39, t: 1.95, name: 'Pelican' }, { v: 15, lip: 38, t: 1.95, name: 'Last Light' }, { v: 17, lip: 43, t: 2.5, name: 'The One', deep: 1, big: true }
  ];
  const bend = x => Math.sin(x * .0165 + .4) * 15 + Math.sin(x * .0071 + 1.2) * 17, turn = x => Math.atan2(bend(x + .5) - bend(x - .5), 1);
  function build() {
    const P = [[0, 0]]; let x = 0, y = 0; const to = (a, b) => { P.push([x = a, y = b]); };
    const line = (len, a) => { for (let s = 0; s < len; s += .5) to(x + Math.cos(a) * .5, y + Math.sin(a) * .5); };
    const arc = (a, b, R) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) * R / .4)); for (let i = 1; i <= n; i++) { const q = a + (b - a) * (i - .5) / n, d = Math.abs(b - a) * R / n; to(x + Math.cos(q) * d, y + Math.sin(q) * d); } };
    const jumps = []; let swap = null; line(26, SLOPE);
    for (const J of JUMPS) {
      const a = J.lip * RAD; line(J.big ? 26 : 13, SLOPE); arc(SLOPE, a, 9); const lx = x, ly = y, lazy = J.v * .9, vx = lazy * Math.cos(a), vy = lazy * Math.sin(a), X = lx + vx * J.t, Y = ly + vy * J.t - G / 2 * J.t * J.t, phi = Math.atan2(vy - G * J.t, vx) * .74, back = 2.6, kx = X - back, ky = Y - Math.tan(phi) * back;
      // a lazy takeoff just reaches the landing; a good pop sails further down it. Now drop off the back of the lip, across the gap, up to the top of the landing
      const dip = Math.min(ly, ky) - (J.deep ? 3 : 1.7), wide = kx - lx; to(lx + .5, ly - .35); to(lx + 1.5, ly - 1.3); for (let i = 1; i < 12; i++) { const f = i / 12, e = f * f * (3 - 2 * f), px = lx + 1.5 + (wide - 1.5) * f, top = ly - 1.3 + (ky - ly + 1.3) * e; to(px, top + (dip - top) * Math.sin(f * Math.PI) * .75); } to(kx, ky);
      jumps.push(Object.assign({ x: lx, y: ly, a, kx, land: X, phi }, J)); { // the landing is long enough for a perfect pop at a sensible speed. Come in too hot and you'll sail past it
        const V = J.v * 1.1, ux = V * Math.cos(a), uy = V * Math.sin(a) + POP; let t = J.t, far = X; while (t < 6) { const px = lx + ux * t, py = ly + uy * t - G / 2 * t * t; if (py <= Y + Math.tan(phi) * (px - X)) { far = px; break; } t += .01; } line(back + (far - X) / Math.cos(phi) + 2.5, phi); jumps[jumps.length - 1].last = x; jumps[jumps.length - 1].best = t; } arc(phi, SLOPE, 15);
      if (jumps.length === 6) { // halfway: a ledge with the second bike waiting at the edge, and a steep drop below it
        line(12, SLOPE); arc(SLOPE, -.02, 12); line(11, -.02); swap = { x, y, from: x - 12, stop: x - 2.6, bike: x - 1.15 }; to(x + .12, y - 3.3); line(17, -.47); arc(-.47, SLOPE, 20); line(8, SLOPE); }
    }
    // the end of the ridge: a flat bluff, then nothing but air and ocean
    line(20, SLOPE); arc(SLOPE, .015, 22); line(17, .015); const finish = { x, y, from: x - 19, stop: x - 2.4 }; to(x + .5, y - 5); to(x + 2.5, y - 17); to(x + 9, y - 36); line(34, -.22); const L = x, n = Math.floor(L / DX), h = new Float64Array(n + 1); let j = 0; for (let i = 0; i <= n; i++) { const q = i * DX; while (j < P.length - 2 && P[j + 1][0] < q) j++; const A = P[j], B = P[j + 1]; h[i] = A[1] + (B[1] - A[1]) * Math.max(0, Math.min(1, (q - A[0]) / (B[0] - A[0] || 1))); }
    // the natural hillside under the dirt: never above the trail
    const lo = new Float64Array(n + 1), base = new Float64Array(n + 1), W = 44; for (let i = 0; i <= n; i++) { let m = 1e9; for (let k = -W; k <= W; k += 2) m = Math.min(m, h[Math.max(0, Math.min(n, i + k))]); lo[i] = m; } for (let i = 0; i <= n; i++) { let t = 0, c = 0; for (let k = -W; k <= W; k += 2) { t += lo[Math.max(0, Math.min(n, i + k))]; c++; } base[i] = Math.min(h[i], t / c); }
    const at = arr => q => { const f = Math.max(0, Math.min(n - 1.001, q / DX)), i = Math.floor(f); return arr[i] + (arr[i + 1] - arr[i]) * (f - i); }, H = at(h);
    return { L, finish, bend, turn, swap, end: finish.stop, jumps, h: H, base: at(base), slope: q => Math.atan2(H(q + .3) - H(q - .3), .6), G };
  }
  window.Course = { build, POP };
})();
