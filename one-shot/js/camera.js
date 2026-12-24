// The camera work. Each line is a moment in the run and where the camera should be by then:
// [jump number, when, angle, height angle, distance]
// when: 'in' = rolling up to it, 'air' = over the gap, 'out' = after landing
// angle: 0 = side on with the sea behind. Minus swings behind the rider, plus swings in front. Past 90 you're looking from the sea side.
(function () {
  const MOVES = [
    [0, 'start', -48, 20, 13], [0, 'in', -30, 14, 12], [0, 'air', 6, 9, 11.5],
    [1, 'in', -14, 12, 12], [1, 'air', 34, 12, 12], [2, 'in', -16, 16, 12.5], [2, 'air', -48, 27, 13],
    [3, 'in', -58, 20, 12], [3, 'air', -34, 16, 14], [4, 'in', -6, 8, 12], [4, 'air', 44, 7, 12],
    [5, 'in', 4, 16, 12], [5, 'air', -30, 34, 14], ['swap', '', -8, 11, 10.5],
    [6, 'in', -28, 18, 12], [6, 'air', -62, 38, 14], [7, 'in', -88, 36, 13], [7, 'air', -132, 42, 15],
    [8, 'in', -158, 24, 14], [8, 'air', -188, 20, 14], [9, 'in', -200, 22, 14], [9, 'air', -262, 30, 14], [9, 'out', -312, 20, 13],
    [10, 'in', -352, 13, 12], [10, 'air', -322, 10, 12], [11, 'in', -396, 18, 13], [11, 'air', -318, 13, 16], [11, 'out', -376, 16, 14], ['end', '', -392, 24, 17]
  ];
  function create(K) {
    const keys = MOVES.map(([j, w, a, e, r]) => { const J = K.jumps[j], x = j === 'swap' ? K.swap.x : j === 'end' ? K.end + 10 : w === 'start' ? 0 : w === 'in' ? J.x - 7 : w === 'air' ? J.x + (J.land - J.x) * .55 : J.land + 14; return [x, a, e, r]; }), n = keys.length;
    // a smooth curve through the moments that never overshoots
    const slope = c => { const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); return m; }, S = [0, slope(1), slope(2), slope(3)];
    return x => { let i = 0; while (i < n - 2 && keys[i + 1][0] < x) i++; const A = keys[i], B = keys[i + 1], h = B[0] - A[0], t = Math.max(0, Math.min(1, (x - A[0]) / h)), q = t * t, u = q * t; return [1, 2, 3].map(c => (2 * u - 3 * q + 1) * A[c] + (u - 2 * q + t) * h * S[c][i] + (3 * q - 2 * u) * B[c] + (u - q) * h * S[c][i + 1]); };
  }
  window.Shots = { create, MOVES };
})();
