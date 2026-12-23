// The car, built from simple shapes: an original all-wheel-drive two-seat coupe.
(function () {
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); if (p) p.add(q); return q; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // join outlines along the car's length into one faceted skin
  function skin(rings) {
    const v = [], tri = (a, b, c) => v.push(...a, ...b, ...c);
    for (let r = 0; r < rings.length - 1; r++) { const A = rings[r], B = rings[r + 1], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[i]); tri(A[j], B[j], B[i]); } }
    const cap = (R, f) => { for (let i = 1; i < R.length - 1; i++) f ? tri(R[0], R[i], R[i + 1]) : tri(R[0], R[i + 1], R[i]); };
    cap(rings[0], false); cap(rings[rings.length - 1], true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  }
  // [z, half width, floor, shoulder height, top height]; the nose points to -z
  const body = [[-2.12, .72, .34, .5, .56], [-1.95, .88, .22, .58, .68], [-1.35, .97, .18, .68, .82], [-.6, .95, .17, .72, .9], [.5, .96, .17, .76, .94], [1.35, 1.0, .18, .8, .98], [1.95, .92, .24, .8, .97], [2.1, .8, .4, .76, .9]]
    .map(([z, w, f, s, t]) => [[-w, f, z], [-w, s, z], [-w * .8, t, z], [w * .8, t, z], [w, s, z], [w, f, z]]);
  const cabin = [[-.78, .7, .86, .88], [-.1, .74, .9, 1.27], [.45, .72, .9, 1.3], [1.45, .66, .92, 1.0]].map(([z, w, b, t]) => [[-w, b, z], [-w * .78, t, z], [w * .78, t, z], [w, b, z]]);
  function exterior(color, ghost) {
    const G = new THREE.Group(), paint = ghost ? new THREE.MeshBasicMaterial({ color: 0x35d6ff, transparent: true, opacity: .42, depthWrite: false }) : lam(color, { side: THREE.DoubleSide });
    const dark = ghost ? paint : lam(0x15181d), glass = ghost ? paint : lam(0x26343f, { side: THREE.DoubleSide, emissive: 0x0b1a26 }), lit = c => ghost ? paint : new THREE.MeshBasicMaterial({ color: c });
    mesh(skin(body), paint, 0, 0, 0, G); mesh(skin(cabin), glass, 0, 0, 0, G);
    mesh(box(1.12, .035, .62), paint, 0, 1.3, .2, G);
    if (!ghost) {
      mesh(box(1.0, .2, .06), dark, 0, .42, -2.1, G); mesh(box(1.5, .1, .08), dark, 0, .25, -2.0, G); mesh(box(1.5, .16, .1), dark, 0, .36, 2.04, G);
      for (const s of [-1, 1]) { mesh(box(.36, .07, .1), lit(0xfff6d8), s * .6, .6, -2.0, G).rotation.y = -s * .3; mesh(box(.2, .1, .3), paint, s * 1.02, .98, -.45, G); mesh(box(.5, .07, .06), lit(0xff2a1f), s * .5, .84, 2.09, G); mesh(new THREE.CylinderGeometry(.07, .07, .14, 8), lam(0x9aa3ab), s * .5, .32, 2.1, G).rotation.x = Math.PI / 2; }
      mesh(box(.9, .02, .05), lit(0xff2a1f), 0, .84, 2.1, G);
    }
    mesh(box(1.5, .04, .24), ghost ? paint : dark, 0, 1.1, 1.92, G); for (const s of [-1, 1]) mesh(box(.05, .14, .16), dark, s * .55, 1.02, 1.92, G);
    const wheels = [], tyre = new THREE.CylinderGeometry(.35, .35, .27, 14), rim = new THREE.CylinderGeometry(.23, .23, .28, 5);
    for (const [x, z] of [[-.86, -1.32], [.86, -1.32], [-.88, 1.3], [.88, 1.3]]) { const w = new THREE.Group(); w.position.set(x, .35, z); const spin = new THREE.Group(); w.add(spin); mesh(tyre, dark, 0, 0, 0, spin).rotation.z = Math.PI / 2; if (!ghost) mesh(rim, lam(0xc9d0d6), 0, 0, 0, spin).rotation.z = Math.PI / 2; G.add(w); wheels.push({ w, spin, front: z < 0 }); }
    if (!ghost) { const sh = mesh(new THREE.PlaneGeometry(2.7, 5), new THREE.MeshBasicMaterial({ color: 0x0a1218, transparent: true, opacity: .4, depthWrite: false }), .3, .07, .1, G); sh.rotation.x = -Math.PI / 2; }
    G.userData = { wheels, paint, roll(d, steer) { for (const q of wheels) { q.spin.rotation.x -= d / .35; if (q.front) q.w.rotation.y = -steer * .4; } } };
    return G;
  }
  // what the driver sees; origin is the driver's eye
  function cockpit(color) {
    const G = new THREE.Group(), paint = lam(color, { side: THREE.DoubleSide }), dark = lam(0x20242a), trim = lam(0x343a42), black = lam(0x101317), metal = lam(0xaeb6bd), red = lam(0xe3261b);
    const hood = [[-.95, .86, -.47], [-1.5, .84, -.5], [-2.1, .78, -.58], [-2.55, .66, -.72]].map(([z, w, y]) => [[-w + .36, y - .3, z], [-w * .92 + .36, y - .05, z], [-w * .55 + .36, y, z], [.36, y - .035, z], [w * .55 + .36, y, z], [w * .92 + .36, y - .05, z], [w + .36, y - .3, z]]);
    mesh(skin(hood), paint, 0, 0, 0, G);
    const dash = skin([[-.98, -.47, -.75], [-.62, -.40, -.7], [-.5, -.44, -1]].map(([z, a, b]) => [[-.75, b, z], [-.72, a, z], [1.45, a, z], [1.48, b, z]])); mesh(dash, new THREE.MeshLambertMaterial({ color: 0x20242a, side: THREE.DoubleSide }), 0, 0, 0, G);
    mesh(box(2.1, .015, .02), red, .36, -.425, -.6, G);
    for (const x of [.42, .62, 1.2]) { const v = mesh(new THREE.CylinderGeometry(.055, .055, .03, 14), metal, x, -.47, -.55, G); v.rotation.x = 1.4; mesh(new THREE.CylinderGeometry(.042, .042, .034, 14), black, x, -.47, -.548, G).rotation.x = 1.4; }
    // digital dial
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 160; const tex = new THREE.CanvasTexture(cv);
    mesh(box(.44, .2, .05), black, 0, -.325, -.68, G); const scr = mesh(new THREE.PlaneGeometry(.41, .171), new THREE.MeshBasicMaterial({ map: tex }), 0, -.325, -.65, G);
    // pillars, roof and mirror
    const bar = (a, b, w, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = mesh(box(w, A.distanceTo(B), w * .8), m, 0, 0, 0, G); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return q; };
    bar([-.8, -.45, -.8], [-.56, .42, -.42], .06, dark); bar([1.52, -.45, -.8], [1.28, .42, -.42], .06, dark); bar([-.6, .415, -.45], [1.32, .415, -.45], .07, dark);
    mesh(box(.25, .075, .03), black, .22, .3, -.55, G); mesh(box(.23, .055, .005), lam(0x8fb6cc, { emissive: 0x2c4a5a }), .22, .3, -.533, G);
    // steering wheel and gloves
    const col = new THREE.Group(); col.position.set(0, -.5, -.5); col.rotation.x = -.32; G.add(col); const W = new THREE.Group(); col.add(W);
    mesh(new THREE.TorusGeometry(.175, .017, 7, 26), black, 0, 0, 0, W); mesh(box(.3, .035, .015), trim, 0, 0, 0, W); mesh(box(.035, .16, .015), trim, 0, -.08, 0, W); mesh(new THREE.CylinderGeometry(.05, .05, .03, 14), trim, 0, 0, .005, W).rotation.x = Math.PI / 2; mesh(box(.03, .036, .037), red, 0, .175, 0, W);
    for (const s of [-1, 1]) { const h = mesh(box(.058, .085, .065), red, s * .178, .02, .01, W); h.rotation.z = -s * .15; mesh(box(.05, .035, .05), lam(0xf4f4f0), s * .185, -.045, .03, W); const arm = mesh(new THREE.CylinderGeometry(.032, .045, .34, 7), lam(0x2a56c6), s * .2, -.14, .15, W); arm.rotation.x = .9; }
    const g = cv.getContext('2d');
    function dial(mph, r, gear) {
      g.fillStyle = '#0a0e13'; g.fillRect(0, 0, 384, 160);
      for (let i = 0; i < 24; i++) { const on = i / 24 < r; g.fillStyle = i > 20 ? (on ? '#ff3b2f' : '#451512') : on ? '#fff' : '#26303a'; g.fillRect(12 + i * 15, 12, 11, 22); }
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 96px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(mph, 180, 128); g.font = '700 26px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillStyle = '#8fa1b0'; g.fillText('mph', 288, 126); g.fillStyle = '#ffd21f'; g.font = '900 64px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(gear, 50, 118); tex.needsUpdate = true;
    }
    G.userData = { W, dial, paint }; return G;
  }
  window.CarModel = { exterior, cockpit, skin, lam, mesh, box };
})();
