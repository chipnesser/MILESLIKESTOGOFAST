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
  const ringB = ([z, w, f, s, t]) => [[-w, f, z], [-w, s, z], [-w * .8, t, z], [w * .8, t, z], [w, s, z], [w, f, z]], ringC = ([z, w, b, t]) => [[-w, b, z], [-w * .78, t, z], [w * .78, t, z], [w, b, z]];
  function exterior(spec, ghost, tint) {
    if (spec.bike) return Bike.exterior(spec, ghost, tint);
    const G = new THREE.Group(), paint = ghost ? new THREE.MeshBasicMaterial({ color: 0x35d6ff, transparent: true, opacity: .42, depthWrite: false }) : lam(tint == null ? spec.color : tint, { side: THREE.DoubleSide });
    const dark = ghost ? paint : lam(0x15181d), glass = ghost ? paint : lam(0x26343f, { side: THREE.DoubleSide, emissive: 0x0b1a26 }), lit = c => ghost ? paint : new THREE.MeshBasicMaterial({ color: c }), B = spec.body, nose = B[0], tail = B[B.length - 1];
    mesh(skin(B.map(ringB)), paint, 0, 0, 0, G);
    if (spec.cabin) { const K = spec.cabin, roof = Math.max(...K.map(k => k[3])), top = K.filter(k => k[3] > roof - .06), z0 = top[0][0], z1 = top[top.length - 1][0]; mesh(skin(K.map(ringC)), glass, 0, 0, 0, G); mesh(box(top[0][1] * 1.52, .035, Math.max(.5, z1 - z0 + .1)), paint, 0, roof + .01, (z0 + z1) / 2, G); }
    if (spec.open) { const w = mesh(box(1.42, .42, .04), glass, 0, 1.1, -.55, G); w.rotation.x = -.55; mesh(box(1.3, .06, 1.5), dark, 0, .95, .25, G); for (const s of [-1, 1]) { mesh(box(.46, .5, .16), lam(0xb58a5c), s * .36, 1.12, .5, G); mesh(box(.26, .16, .1), lam(0xb58a5c), s * .36, 1.42, .52, G); } mesh(box(1.35, .16, .4), dark, 0, 1.02, 1.1, G); }
    if (!ghost) {
      mesh(box(nose[1] * 1.35, .16, .06), dark, 0, (nose[2] + nose[3]) / 2, nose[0] - .01, G); mesh(box(1.5, .1, .08), dark, 0, .25, B[1][0] - .04, G); mesh(box(tail[1] * 1.8, .16, .1), dark, 0, tail[2] + .02, tail[0] - .06, G);
      for (const s of [-1, 1]) { mesh(box(.34, .08, .1), lit(0xfff6d8), s * B[1][1] * .68, B[1][3] + .02, B[1][0] - .05, G).rotation.y = -s * .3; mesh(box(.2, .1, .26), paint, s * (B[3][1] + .07), B[3][4] + .06, -.45, G); mesh(box(tail[1] * .6, .07, .06), lit(0xff2a1f), s * tail[1] * .62, tail[3] + .02, tail[0] - .01, G); mesh(new THREE.CylinderGeometry(.07, .07, .14, 8), lam(0x9aa3ab), s * .5, .32, tail[0], G).rotation.x = Math.PI / 2; }
    }
    if (spec.wing) { mesh(box(1.5, .04, .24), dark, 0, 1.1, 1.92, G); for (const s of [-1, 1]) mesh(box(.05, .14, .16), dark, s * .55, 1.02, 1.92, G); }
    if (spec.rally) { mesh(box(1.3, .05, .3), paint, 0, 1.5, 1.5, G); mesh(box(.9, .1, .12), dark, 0, 1.52, -.12, G); if (!ghost) for (const x of [-.32, 0, .32]) mesh(box(.2, .13, .05), lit(0xfff6d8), x, 1.53, -.19, G); for (const s of [-1, 1]) mesh(box(.3, .3, .03), dark, s * .84, .26, 1.72, G); }
    const wheels = [], r = spec.rally ? .38 : .35, tyre = new THREE.CylinderGeometry(r, r, .27, 14), rim = new THREE.CylinderGeometry(r * .66, r * .66, .28, spec.open || spec.rally ? 6 : 5), wx = B[2][1] - .1;
    for (const [x, z] of [[-wx, -1.3], [wx, -1.3], [-wx, 1.3], [wx, 1.3]]) { const w = new THREE.Group(); w.position.set(x, r, z); const spin = new THREE.Group(); w.add(spin); mesh(tyre, dark, 0, 0, 0, spin).rotation.z = Math.PI / 2; if (!ghost) mesh(rim, lam(0xc9d0d6), 0, 0, 0, spin).rotation.z = Math.PI / 2; G.add(w); wheels.push({ w, spin, front: z < 0 }); }
    if (!ghost) { const sh = mesh(new THREE.PlaneGeometry(2.7, 5), new THREE.MeshBasicMaterial({ color: 0x0a1218, transparent: true, opacity: .4, depthWrite: false }), .3, .07, .1, G); sh.name = 'blob'; sh.rotation.x = -Math.PI / 2; }
    G.userData = { wheels, paint, glass, roll(d, steer) { for (const q of wheels) { q.spin.rotation.x -= d / r; if (q.front) q.w.rotation.y = -steer * .4; } } };
    return G;
  }
  // a side-on outline for the menu buttons
  function outline(spec) { if (spec.bike) return Bike.outline(); const X = z => ((z + 2.4) * 20).toFixed(1), Y = y => (34 - y * 20).toFixed(1), top = []; const B = spec.body, K = spec.cabin; for (const b of B) if (!K || b[0] < K[0][0] || b[0] > K[K.length - 1][0]) top.push([b[0], b[4]]); if (K) for (const k of K) top.push([k[0], k[3]]); else { top.push([-.7, .94], [-.42, 1.32], [-.4, .96], [.42, .96], [.5, 1.42], [.6, .96]); } top.sort((a, b) => a[0] - b[0]); const lo = [...B].reverse().map(b => [b[0], b[2]]); const w = z => `M${X(z - .4)} ${Y(.36)}a8 8 0 1 0 16 0a8 8 0 1 0-16 0`; return 'M' + [...top, ...lo].map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z' + w(-1.3) + w(1.3); }
  // spy kit: plates, bull bar and twin blasters. Added once, shown only in spy mode.
  function armor(G, inside) {
    if (G.userData.bike) return Bike.armor(G, inside);
    const K = new THREE.Group(), steel = lam(0x4a525a), dark = lam(0x15181d), glow = new THREE.MeshBasicMaterial({ color: 0x35f0ff }); G.add(K);
    if (inside) { for (const s of [-1, 1]) { const b = mesh(new THREE.CylinderGeometry(.035, .045, .7, 8), steel, .36 + s * .42, -.4, -1.75, K); b.rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.022, .022, .02, 8), glow, .36 + s * .42, -.4, -2.105, K).rotation.x = Math.PI / 2; } return K; }
    mesh(box(1.7, .3, .16), steel, 0, .42, -2.2, K); for (const s of [-1, 1]) { mesh(box(.09, .34, 1.7), steel, s * 1.0, .52, .02, K); mesh(box(.12, .5, .2), dark, s * .55, .5, -2.26, K); const b = mesh(new THREE.CylinderGeometry(.06, .08, .9, 8), dark, s * .5, .96, -1.05, K); b.rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.045, .045, .02, 8), glow, s * .5, .96, -1.51, K).rotation.x = Math.PI / 2; }
    mesh(box(.75, .1, .5), dark, 0, 1.36, .25, K); mesh(box(.5, .05, .06), glow, 0, 1.36, -.02, K); return K;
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
    mesh(box(.44, .2, .05), black, 0, -.31, -.68, G); const scr = mesh(new THREE.PlaneGeometry(.41, .171), new THREE.MeshBasicMaterial({ map: tex }), 0, -.31, -.65, G);
    // pillars, roof and mirror
    const bar = (a, b, w, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = mesh(box(w, A.distanceTo(B), w * .8), m, 0, 0, 0, G); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return q; };
    const lid = []; bar([-.8, -.45, -.8], [-.56, .42, -.42], .06, dark); bar([1.52, -.45, -.8], [1.28, .42, -.42], .06, dark); lid.push(bar([-.6, .415, -.45], [1.32, .415, -.45], .07, dark));
    mesh(box(.25, .075, .03), black, .22, .3, -.55, G); mesh(box(.23, .055, .005), lam(0x8fb6cc, { emissive: 0x2c4a5a }), .22, .3, -.533, G);
    // steering wheel and gloves
    const col = new THREE.Group(); col.position.set(0, -.525, -.5); col.rotation.x = -.32; G.add(col); const W = new THREE.Group(); col.add(W);
    mesh(new THREE.TorusGeometry(.175, .017, 7, 26), black, 0, 0, 0, W); mesh(box(.3, .035, .015), trim, 0, 0, 0, W); mesh(box(.035, .16, .015), trim, 0, -.08, 0, W); mesh(new THREE.CylinderGeometry(.05, .05, .03, 14), trim, 0, 0, .005, W).rotation.x = Math.PI / 2; mesh(box(.022, .035, .037), red, 0, .175, 0, W);
    for (const s of [-1, 1]) { const h = mesh(box(.058, .085, .065), red, s * .172, -.05, .01, W); h.rotation.z = -s * .15; mesh(box(.05, .035, .05), lam(0xf4f4f0), s * .172, -.115, .03, W); }
    const g = cv.getContext('2d');
    function dial(mph, r, gear) {
      g.fillStyle = '#0a0e13'; g.fillRect(0, 0, 384, 160);
      for (let i = 0; i < 24; i++) { const on = i / 24 < r; g.fillStyle = i > 20 ? (on ? '#ff3b2f' : '#451512') : on ? '#fff' : '#26303a'; g.fillRect(12 + i * 15, 12, 11, 22); }
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 96px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(mph, 180, 128); g.font = '700 26px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillStyle = '#8fa1b0'; g.fillText('mph', 288, 126); g.fillStyle = '#ffd21f'; g.font = '900 64px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(gear, 50, 118); tex.needsUpdate = true;
    }
    G.userData = { W, dial, paint, lid }; return G;
  }
  // --- jet ski
  function skiBody(color, ghost) {
    const G = new THREE.Group(), paint = ghost ? new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, depthWrite: false }) : lam(color, { side: THREE.DoubleSide }), white = ghost ? paint : lam(0xffffff, { side: THREE.DoubleSide }), dark = ghost ? paint : lam(0x1a1d24), pink = ghost ? paint : lam(0xff3f9b);
    const hull = [[-1.75, .1, .35, .62], [-1.3, .42, .02, .66], [-.4, .6, -.12, .6], [.9, .62, -.12, .52], [1.5, .52, -.02, .46]].map(([z, w, f, t]) => [[-w * .5, f, z], [-w, (f + t) / 2 + .08, z], [-w * .88, t, z], [w * .88, t, z], [w, (f + t) / 2 + .08, z], [w * .5, f, z]]); mesh(skin(hull), white, 0, 0, 0, G);
    const top = [[-1.62, .08, .6, .66], [-1.0, .34, .6, .95], [-.55, .3, .6, 1.02], [-.35, .22, .58, .86], [1.1, .24, .5, .78], [1.4, .2, .46, .6]].map(([z, w, f, t]) => [[-w * 1.3, f, z], [-w, t, z], [w, t, z], [w * 1.3, f, z]]); mesh(skin(top), paint, 0, 0, 0, G);
    mesh(box(.4, .1, 1.25), dark, 0, .84, .4, G); const bar = new THREE.Group(); bar.position.set(0, 1.12, -.45); G.add(bar); mesh(box(.86, .05, .05), dark, 0, 0, 0, bar);
    // the rider
    const suit = ghost ? paint : lam(0x2a56c6), skinM = ghost ? paint : lam(0xf0b48a); const body = new THREE.Group(); body.position.set(0, .95, .3); G.add(body); mesh(box(.46, .62, .28), pink, 0, .36, -.08, body).rotation.x = -.25; const head = mesh(new THREE.IcosahedronGeometry(.19, 1), ghost ? paint : lam(0xffd21f), 0, .86, -.16, body); head.scale.y = 1.1;
    for (const s of [-1, 1]) { const arm = mesh(box(.11, .11, .72), skinM, s * .32, .36, -.42, body); arm.rotation.x = .35; const leg = mesh(box(.17, .17, .66), suit, s * .34, -.1, -.12, body); leg.rotation.x = -.5; mesh(box(.16, .5, .17), suit, s * .4, -.36, -.4, body); }
    G.userData = { paint, roll(d, steer) { bar.rotation.y = -steer * .4; body.rotation.z = -steer * .22; } }; return G;
  }
  function skiSeat(color) {
    const G = new THREE.Group(), paint = lam(color, { side: THREE.DoubleSide }), white = lam(0xffffff, { side: THREE.DoubleSide }), dark = lam(0x20242a), pink = lam(0xff3f9b), hand = lam(0xf0b48a);
    mesh(skin([[-.5, .5, -.62, -.44], [-1.1, .5, -.62, -.42], [-1.7, .34, -.62, -.44], [-2.2, .06, -.6, -.5]].map(([z, w, f, t]) => [[-w * 1.25, f - .1, z], [-w, t - .06, z], [-w * .5, t, z], [w * .5, t, z], [w, t - .06, z], [w * 1.25, f - .1, z]])), paint, 0, 0, 0, G);
    mesh(box(.1, .012, 1.0), white, 0, -.415, -1.35, G);
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 160; const tex = new THREE.CanvasTexture(cv); mesh(box(.42, .19, .06), dark, 0, -.31, -.76, G); mesh(new THREE.PlaneGeometry(.39, .163), new THREE.MeshBasicMaterial({ map: tex }), 0, -.31, -.725, G);
    const bar = new THREE.Group(); bar.position.set(0, -.44, -.62); G.add(bar); mesh(box(.3, .07, .08), dark, 0, 0, 0, bar);
    for (const s of [-1, 1]) { const arm = mesh(box(.3, .035, .035), dark, s * .27, .02, .02, bar); arm.rotation.set(0, -s * .25, s * .12); mesh(box(.13, .05, .05), pink, s * .46, .045, .07, bar).rotation.y = -s * .25; const h = mesh(box(.1, .075, .085), hand, s * .43, .05, .065, bar); h.rotation.y = -s * .25; }
    const g = cv.getContext('2d');
    function dial(mph, r) { g.fillStyle = '#12061f'; g.fillRect(0, 0, 384, 160); for (let i = 0; i < 24; i++) { g.fillStyle = i / 24 < r ? `hsl(${330 - i * 6} 100% 62%)` : '#33204a'; g.fillRect(12 + i * 15, 12, 11, 22); } g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 96px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(mph, 180, 128); g.font = '700 26px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillStyle = '#ff9bd0'; g.fillText('mph', 288, 126); tex.needsUpdate = true; }
    G.userData = { W: bar, bars: true, dial, paint }; return G;
  }
  window.CarModel = { outline, armor, skiBody, skiSeat, exterior, cockpit, skin, lam, mesh, box };
})();
