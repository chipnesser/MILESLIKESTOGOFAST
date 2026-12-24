// The camera work. Each line is a moment in the run and where the camera should be by then:
// [jump number, when, angle, height angle, distance]
// when: 'in' = rolling up to it, 'air' = over the gap, 'out' = after landing
// angle: 180 = from his left, looking at the hills. 270 = right behind him. 360 = from his right, looking at the sea.
// For the swap, 'when' is how far through the pause we are: 0 rolling in, 1 leaving the ledge
(function () {
  const MOVES = [
    // act one: from his left, looking at the hills. The sea is behind the camera, so nobody knows it's there
    [0, 'start', 146, 26, 14], [0, 'in', 166, 12, 11.5], [0, 'air', 194, 4, 11.5], [1, 'in', 176, 20, 12], [1, 'air', 146, 34, 14.5], [2, 'in', 182, 9, 11], [2, 'air', 216, 6, 12.5],
    [3, 'in', 226, 26, 12], [3, 'air', 198, 38, 15], [4, 'in', 172, 7, 11], [4, 'air', 140, 13, 13], [5, 'in', 168, 28, 13], [5, 'air', 204, 12, 13],
    // the pause: over his shoulder and across his line, and there's the ocean
    ['swap', 0, 200, 9, 10], ['swap', .38, 232, 20, 11.5], ['swap', .72, 292, 27, 13], ['swap', 1, 330, 14, 11.5], ['swap', 1.6, 352, 6, 12],
    // act two: from his right, with the sun going down behind him
    [6, 'in', 338, 18, 12], [6, 'air', 304, 40, 15], [7, 'in', 336, 10, 11.5], [7, 'air', 386, 5, 12.5], [8, 'in', 352, 24, 13], [8, 'air', 322, 12, 12], [9, 'in', 306, 24, 12.5], [9, 'air', 350, 36, 15.5],
    [10, 'in', 372, 7, 11], [10, 'air', 408, 15, 13], [11, 'in', 322, 15, 13], [11, 'air', 384, 3, 16], [11, 'out', 350, 16, 13],
    // the ending: in close for the skid, then drifting back until he's a small shape against the sun
    ['fin', 0, 340, 9, 10.5], ['fin', 1, 337, 5, 8.5], ['fin', 2, 335, 6, 13], ['fin', 3.6, 333, 9, 30]
  ];
  // the camera keeps moving after he has stopped, so the ending is timed: 1 is the moment he stops
  const at = (K, u) => u <= 1 ? K.finish.from + (K.finish.stop - K.finish.from) * u : K.finish.stop + (u - 1) * 14;
  function create(K) {
    const keys = MOVES.map(([j, w, a, e, r]) => { const J = K.jumps[j], x = j === 'swap' ? K.swap.from + (K.swap.x - K.swap.from) * w : j === 'fin' ? at(K, w) : w === 'start' ? 0 : w === 'in' ? J.x - 6 : w === 'air' ? J.x + (J.last - J.x) * .5 : J.last + 6; return [x, a, e, r]; }), n = keys.length;
    // a smooth curve through the moments that never overshoots
    const slope = c => { const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); return m; }, S = [0, slope(1), slope(2), slope(3)];
    return x => { let i = 0; while (i < n - 2 && keys[i + 1][0] < x) i++; const A = keys[i], B = keys[i + 1], h = B[0] - A[0], t = Math.max(0, Math.min(1, (x - A[0]) / h)), q = t * t, u = q * t; return [1, 2, 3].map(c => (2 * u - 3 * q + 1) * A[c] + (u - 2 * q + t) * h * S[c][i] + (3 * q - 2 * u) * B[c] + (u - q) * h * S[c][i + 1]); };
  }
  window.Shots = { at, create, MOVES };
})();
