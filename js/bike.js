// Dirt bikes: the bike, the rider, the view from the seat, and the wipeout.
(function () {
  const { lam, mesh, box, skin } = CarModel, HIP = .98, FALL = 2.7; // FALL: seconds from flying off to riding again
  const bar = (p, m, a, b, w) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = mesh(new THREE.CylinderGeometry(w, w, A.distanceTo(B), 7), m, 0, 0, 0, p); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return q; };
  function exterior(spec, ghost, tint) {
    const G = new THREE.Group(), B = new THREE.Group(), paint = lam(tint == null ? spec.color : tint, { side: THREE.DoubleSide }), dark = lam(0x15181d), metal = lam(0xb9c1c8), white = lam(0xf6f6f1); G.add(B);
    // bike
    const wheels = [], R = .36, tyre = new THREE.TorusGeometry(R - .06, .075, 6, 16), wheel = (p, z) => { const w = new THREE.Group(); w.position.set(0, R, z); mesh(tyre, dark, 0, 0, 0, w).rotation.y = Math.PI / 2; for (let i = 0; i < 3; i++) mesh(box(.02, R * 1.6, .025), metal, 0, 0, 0, w).rotation.x = i * Math.PI / 3; mesh(box(.12, .1, .1), metal, 0, 0, 0, w); p.add(w); wheels.push(w); };
    const F = new THREE.Group(); B.add(F); wheel(F, -.76); wheel(B, .72);
    for (const s of [-1, 1]) { bar(F, metal, [s * .09, .36, -.76], [s * .09, 1.08, -.44], .03); bar(B, dark, [s * .07, .42, .72], [s * .07, .46, .1], .035); bar(F, dark, [0, 1.1, -.42], [s * .4, 1.16, -.32], .02); mesh(box(.13, .05, .05), paint, s * .4, 1.16, -.32, F); }
    mesh(box(.16, .04, .62), paint, 0, .84, -.78, F).rotation.x = .12; mesh(box(.24, .26, .03), white, 0, 1.02, -.56, F).rotation.x = -.35;
    mesh(box(.26, .34, .36), dark, 0, .52, -.02, B); mesh(box(.2, .2, .22), metal, 0, .74, -.06, B); bar(B, metal, [.13, .55, -.15], [.17, .72, .62], .045);
    mesh(skin([[-.42, .07, .82, 1.02], [-.2, .17, .74, 1.06], [.1, .13, .8, .98]].map(([z, w, f, t]) => [[-w, f, z], [-w * .7, t, z], [w * .7, t, z], [w, f, z]])), paint, 0, 0, 0, B); mesh(box(.2, .1, .72), dark, 0, .93, .36, B); mesh(box(.18, .05, .5), paint, 0, .93, .86, B).rotation.x = -.22;
    // rider: pivot at the hips. sit = riding, up = everything else
    const P = new THREE.Group(), sit = new THREE.Group(), up = new THREE.Group(), pants = lam(0x2b3340), glove = lam(0xe3261b), lens = lam(0x35d6ff, { emissive: 0x0b3a4a }); G.add(P); P.add(sit, up);
    const head = (p, y, z) => { const h = new THREE.Group(); h.position.set(0, y, z); p.add(h); mesh(new THREE.IcosahedronGeometry(.18, 1), white, 0, 0, 0, h); mesh(box(.27, .11, .1), lens, 0, .01, -.13, h); mesh(box(.27, .04, .2), paint, 0, .14, -.18, h).rotation.x = .2; mesh(box(.16, .09, .14), paint, 0, -.12, -.14, h); return h; };
    mesh(box(.4, .56, .24), paint, 0, .3, -.12, sit).rotation.x = -.42; head(sit, .74, -.3); mesh(box(.3, .2, .3), pants, 0, .04, .06, sit);
    for (const s of [-1, 1]) { bar(sit, paint, [s * .22, .48, -.22], [s * .42, .28, -.4], .06); bar(sit, paint, [s * .42, .28, -.4], [s * .4, .19, -.52], .05); mesh(box(.1, .1, .12), glove, s * .4, .2, -.54, sit); bar(sit, pants, [s * .13, .02, .02], [s * .24, -.08, -.42], .085); bar(sit, pants, [s * .24, -.08, -.42], [s * .2, -.5, -.08], .07); mesh(box(.12, .12, .3), dark, s * .2, -.54, -.12, sit); }
    mesh(box(.4, .56, .24), paint, 0, .32, 0, up); mesh(box(.34, .18, .24), pants, 0, 0, 0, up); head(up, .82, 0); const arms = [], legs = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .25, .54, 0); up.add(a); mesh(box(.12, .5, .12), paint, 0, -.24, 0, a); mesh(box(.12, .12, .12), glove, 0, -.52, 0, a); arms.push(a); const l = new THREE.Group(); l.position.set(s * .11, -.05, 0); up.add(l); mesh(box(.15, .72, .16), pants, 0, -.38, 0, l); mesh(box(.15, .14, .3), dark, 0, -.8, -.06, l); legs.push(l); }
    const sh = mesh(new THREE.PlaneGeometry(.9, 2.3), new THREE.MeshBasicMaterial({ color: 0x0a1218, transparent: true, opacity: .4, depthWrite: false }), .1, .07, 0, G); sh.name = 'blob'; sh.rotation.x = -Math.PI / 2;
    let lean = 0, down = false; const seat = () => { P.position.set(-Math.sin(lean) * HIP, Math.cos(lean) * HIP, .3); P.rotation.set(0, 0, lean); }; up.visible = false; seat();
    // the wipeout. t: seconds since the crash (less than 0 = riding). side: which way to fall, -1 left, 1 right
    const mix = (a, b, f) => a + (b - a) * Math.max(0, Math.min(1, f)), soft = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); };
    function fall(t, side = 1) {
      if (t < 0 || t >= FALL) { if (down) { down = false; sit.visible = true; up.visible = false; lean = 0; B.rotation.set(0, 0, 0); B.position.y = 0; seat(); } return; }
      down = true; const FAR = 8.5, X = side * 2.2; const lay = soft(t / .3) * (1 - soft((t - 2.05) / .3)); B.rotation.set(0, 0, -side * 1.35 * lay); B.position.y = .12 * lay;
      const hop = t > 2.35; sit.visible = hop && t > 2.6; up.visible = !sit.visible;
      if (t < .95) { const f = t / .95; P.position.set(X * f, HIP + Math.sin(f * Math.PI) * 2.6 - f * .75, .3 - FAR * f); P.rotation.set(-f * Math.PI * 2 - f * 1.5, 0, side * f * 1.2); arms.forEach((a, i) => a.rotation.set(Math.sin(t * 22 + i) * .8, 0, (i ? 1 : -1) * 1.9)); legs.forEach((l, i) => l.rotation.set(Math.sin(t * 20 + i * 3) * .8, 0, (i ? 1 : -1) * .4)); }
      else if (t < 1.3) { const f = (t - .95) / .35; P.position.set(X, .23 + Math.abs(Math.sin(f * Math.PI)) * .25, .3 - FAR - f * .9); P.rotation.set(-1.5, 0, side * 1.2 * (1 - f)); }
      else if (t < 1.6) { const f = soft((t - 1.3) / .3); P.position.set(X, mix(.23, .92, f), -FAR - .6); P.rotation.set(mix(-1.5, 0, f), mix(0, Math.PI, f), 0); arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * mix(1.9, .2, f))); legs.forEach(l => l.rotation.set(0, 0, 0)); }
      else if (!hop) { const f = (t - 1.6) / .75, k = Math.sin(t * 26); P.position.set(mix(X, side * .55, f), .92 + Math.abs(k) * .08, mix(-FAR - .6, .2, f)); P.rotation.set(.18, Math.PI, 0); legs.forEach((l, i) => l.rotation.x = (i ? k : -k) * .95); arms.forEach((a, i) => a.rotation.set((i ? -k : k) * .95, 0, (i ? 1 : -1) * .25)); }
      else { const f = soft((t - 2.35) / .28); P.position.set(mix(side * .55, 0, f), mix(.92, HIP, f) + Math.sin(f * Math.PI) * .6, mix(.2, .3, f)); P.rotation.set(0, mix(Math.PI, 0, f), 0); legs.forEach((l, i) => l.rotation.set(-.4 * f, 0, (i ? 1 : -1) * f)); }
    }
    G.userData = { bike: true, wheels, paint, fall, roll(d, steer) { if (down) return; for (const w of wheels) w.rotation.x -= d / R; F.rotation.y = -steer * .22; const want = -Math.max(-1, Math.min(1, steer)) * .72 * Math.min(1, Math.abs(d) * 4); lean += (want - lean) * .14; B.rotation.z = lean; seat(); } };
    return G;
  }
  // from the saddle; origin is the rider's eye
  function seat(color) {
    const G = new THREE.Group(), paint = lam(color, { side: THREE.DoubleSide }), dark = lam(0x20242a), metal = lam(0xb9c1c8), glove = lam(0xe3261b), white = lam(0xf6f6f1), W = new THREE.Group(); W.position.set(0, -.44, -.62); G.add(W);
    mesh(skin([[-.25, .2, -.72, -.5], [-.5, .17, -.7, -.47], [-.7, .08, -.68, -.5]].map(([z, w, f, t]) => [[-w, f, z], [-w * .7, t, z], [w * .7, t, z], [w, f, z]])), paint, 0, 0, 0, G);
    mesh(box(.12, .05, .08), metal, 0, 0, 0, W); for (const s of [-1, 1]) { bar(W, dark, [0, 0, 0], [s * .2, .05, 0], .014); bar(W, dark, [s * .2, .05, 0], [s * .44, .06, .1], .014); mesh(box(.13, .045, .045), dark, s * .4, .058, .085, W).rotation.y = -s * .4; mesh(box(.11, .08, .09), glove, s * .39, .062, .075, W).rotation.y = -s * .4; mesh(box(.17, .075, .02), paint, s * .4, .07, -.04, W).rotation.y = -s * .4; bar(W, metal, [s * .09, .02, -.02], [s * .09, -.55, -.42], .022); }
    mesh(box(.14, .03, .6), paint, 0, -.36, -.62, W).rotation.x = .1; mesh(new THREE.TorusGeometry(.3, .07, 6, 18), dark, 0, -.72, -.6, W).rotation.y = Math.PI / 2; mesh(box(.27, .2, .02), white, 0, -.02, -.14, W).rotation.x = -.3;
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 160; const tex = new THREE.CanvasTexture(cv), g = cv.getContext('2d'); mesh(box(.3, .14, .04), dark, 0, .11, -.05, W); mesh(new THREE.PlaneGeometry(.28, .117), new THREE.MeshBasicMaterial({ map: tex }), 0, .11, -.028, W);
    function dial(mph, r, gear) { g.fillStyle = '#0d1206'; g.fillRect(0, 0, 384, 160); for (let i = 0; i < 24; i++) { g.fillStyle = i / 24 < r ? (i > 20 ? '#ff3b2f' : '#c6f135') : '#2a3318'; g.fillRect(12 + i * 15, 12, 11, 22); } g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 100px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(mph, 190, 130); g.fillStyle = '#c6f135'; g.font = '900 64px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(gear, 48, 120); g.font = '700 26px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText('mph', 320, 128); tex.needsUpdate = true; }
    G.userData = { W, bars: true, bike: true, dial, paint }; return G;
  }
  const ring = x => `M${x - 9} 25a9 9 0 1 0 18 0a9 9 0 1 0-18 0M${x - 5.500} 25a5.500 5.500 0 1 1 11 0a5.500 5.500 0 1 1-11 0`;
  const outline = () => ring(24) + ring(72) + 'M24 26L31 8L27 5L34 3L38 8L46 7L56 11L78 8L80 11L64 16L72 24L70 27L54 23L52 27L40 27L36 15L27 27Z';
  function armor(G, inside) { const K = new THREE.Group(), dark = lam(0x15181d), glow = new THREE.MeshBasicMaterial({ color: 0x35f0ff }); G.add(K); for (const s of [-1, 1]) { const x = s * (inside ? .3 : .24), y = inside ? -.5 : .8, z = inside ? -1 : -.75; mesh(new THREE.CylinderGeometry(.03, .04, .5, 8), dark, x, y, z, K).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.022, .022, .02, 8), glow, x, y, z - .26, K).rotation.x = Math.PI / 2; } return K; }
  window.Bike = { exterior, seat, outline, armor, FALL };
})();
