// Everything you see outside the car: road, hills, trees, stands, signs and cows.
(function () {
  const { lam, mesh, box } = CarModel;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ran = (a, b) => a + rnd() * (b - a);
  const C = hex => new THREE.Color(hex);
  function strip(T, a, b, dy, color, from = 0, to = T.n, every = 1) { // ribbon beside the centre line
    const v = [], cs = [], rows = [];
    for (let i = from; i <= to; i += every) { const q = ((i % T.n) + T.n) % T.n, cx = Math.cos(T.h[q]), sx = Math.sin(T.h[q]); rows.push([a, b].map(d => [T.x[q] + cx * d, T.y[q] + dy, T.z[q] + sx * d])); }
    for (let r = 0; r < rows.length - 1; r++) { const [p, q] = rows[r], [s, t] = rows[r + 1]; v.push(...p, ...q, ...s, ...q, ...t, ...s); const c = color(r * every + from); for (let k = 0; k < 6; k++) cs.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, Looks.grain(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.userData.flat = true; return m;
  }
  function sign(text, w, h, bg, fg, sub) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = c.height * (sub ? .5 : .68); const font = z => `italic 900 ${z}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.font = font(s); while (g.measureText(text).width > 940) { s *= .93; g.font = font(s); }
    g.fillText(text, 512, c.height * (sub ? .4 : .54)); if (sub) { g.font = font(c.height * .22); g.fillText(sub, 512, c.height * .78); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  }
  function build(T, scene) {
    if (T.def.water) return Bay.build(T, scene);
    seed = 7; const look = T.def.look, HW = T.hw, WALL = T.wall, haze = look.haze || 0xcfe4ea, city = look.city, night = city === 'night', sk = (look.sky || [haze, 0x2980d6]).map(C);
    const sea = (x, z) => { if (!T.def.sea) return false; const [e, n, c] = T.def.sea; return e * (x + T.def.origin[0]) + n * (T.def.origin[1] - z) > c; };
    scene.background = C(haze); scene.fog = new THREE.Fog(haze, 260, 1150);
    const hemi = night ? new THREE.HemisphereLight(0xb9a8ff, 0x5a3a78, .8) : new THREE.HemisphereLight(0xdff1ff, 0x6d7a42, .72); scene.add(hemi); const sun = new THREE.DirectionalLight(night ? 0xff9bd8 : 0xfff0cf, night ? .35 : .78); sun.position.set(-.55, .7, .35); scene.add(sun);
    // sky dome with a real gradient, plus chunky clouds
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1700, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { lo: { value: look.sky ? sk[0] : new THREE.Color(.81, .894, .918) }, hi: { value: look.sky ? sk[1] : new THREE.Color(.16, .5, .84) }, sunny: { value: night ? 0 : 1 } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 lo,hi;uniform float sunny;varying vec3 p;void main(){float h=clamp(p.y*1.9,0.,1.);vec3 c=mix(lo,hi,pow(h,.7));float s=max(0.,dot(normalize(p),normalize(vec3(-.55,.42,.35))));c+=vec3(1.,.8,.45)*(pow(s,350.)*1.2+pow(s,9.)*.16)*sunny;c+=(1.-sunny)*vec3(1.,.96,.85)*smoothstep(.9985,.9989,s);gl_FragColor=vec4(c,1.);}' }));
    sky.renderOrder = -5; scene.add(sky);
    const clouds = new THREE.Group(), cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8fa6b2, fog: false }), cg = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < (night ? 0 : 17); i++) { const a = i / 17 * 6.283 + ran(-.1, .1), r = ran(950, 1350), y = ran(190, 420); for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(cg, cm), s = ran(30, 62); m.position.set(Math.cos(a) * r + ran(-75, 75), y + ran(-6, 8), Math.sin(a) * r + ran(-75, 75)); m.scale.set(s * 1.5, s * .55, s); clouds.add(m); } } scene.add(clouds);
    // ground
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    x0 -= 420; x1 += 420; z0 -= 420; z1 += 420;
    const noise = (x, z) => Math.sin(x * .011 + 1) * Math.cos(z * .009) * 8 + Math.sin(x * .027 + z * .021) * 3.5;
    const wild = T.def.canyon ? Canyon : T.def.coast ? Riviera : null; // places that draw their own scenery
    function ground(x, z) { if (wild) return wild.ground(T, x, z); let w = 0, y = 0, m = 1e9; for (let i = 0; i < T.n; i += 4) { const d = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (d < m) m = d; const q = 1 / (d * d + 1); w += q; y += q * T.y[i]; } const d = Math.sqrt(m), f = Math.max(0, Math.min(1, (d - 26) / 90)); const wetHere = d > WALL + 13 && sea(x, z); return { y: wetHere ? -7 : y / w + (city ? 0 : (noise(x, z) + 7) * f) - (d < 34 ? 1.6 : 0) + (look.rise ? Math.max(0, d - 110) * look.rise : Math.max(0, d - 190) * (night ? 0 : .1)), d, sea: wetHere }; }
    const cell = T.L > 5000 ? 16 : 13, nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), H = [], pos = [], col = [], [G1, G2, G3] = look.grass.map(C), t = new THREE.Color();
    for (let i = 0; i <= nx; i++) { H.push([]); for (let j = 0; j <= nz; j++) H[i].push(ground(x0 + i * cell, z0 + j * cell).y); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = (a, b) => [x0 + a * cell, H[a][b], z0 + b * cell]; for (const tr of [[[i, j], [i, j + 1], [i + 1, j]], [[i + 1, j], [i, j + 1], [i + 1, j + 1]]]) { const n = noise(i * 9, j * 9) / 22 + .5; t.copy(G2).lerp(G1, Math.max(0, Math.min(1, n + ran(-.15, .15)))).lerp(G3, rnd() * .18); for (const q of tr) { pos.push(...p(...q)); col.push(t.r, t.g, t.b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); { const land = new THREE.Mesh(g, Looks.grain(new THREE.MeshLambertMaterial({ vertexColors: true }))); land.userData.flat = true; scene.add(land); }
    // road, verge, lines and kerbs
    const [r1, r2] = (look.road || [0x4a4f57, 0x454a52]).map(C), [v1, v2] = look.verge.map(C), white = C(0xf7f7f2), red = C(0xe0301e);
    scene.add(strip(T, -HW, HW, .03, i => i % 8 < 4 ? r1 : r2));
    for (const s of [-1, 1]) {
      scene.add(strip(T, s * HW, s * (WALL + 3), 0, i => i % 16 < 8 ? v1 : v2)); 
      { const a = strip(T, s * (WALL + 3), s * (WALL + 14), 0, () => v2, 0, T.n, 2), p = a.geometry.attributes.position; for (let i = 0; i < p.count; i++) if ([1, 3, 4].includes(i % 6)) p.setY(i, p.getY(i) - 4.5); a.geometry.computeVertexNormals(); scene.add(a); }
      scene.add(strip(T, s * (HW - .45), s * (HW - .2), .045, () => white));
    }
    for (const q of T.segs) if (q.kind !== 'S' && q.deg > 20) { const a = Math.floor(q.a / T.ds) - 5, b = Math.ceil(q.b / T.ds) + 5; for (const s of [-1, 1]) scene.add(strip(T, s * (HW - .1), s * (HW + 1.1), .06, i => ((i % 2) + 2) % 2 ? white : red, a, b)); }
    // walls: posts-and-rail look, tyres on the outside of tight corners
    for (const s of [-1, 1]) {
      const wv = [], wc = []; for (let i = 0; i < T.n; i++) { const j = (i + 1) % T.n, P = (q, y) => [T.x[q] + Math.cos(T.h[q]) * s * WALL, T.y[q] + y, T.z[q] + Math.sin(T.h[q]) * s * WALL]; const tight = Math.abs(T.k[i]) > .013 && Math.sign(T.k[i]) === -s; for (const [a, b, c] of (T.def.low || []).includes(s) ? [[0, .38, i % 2 ? C(0xd8cbb0) : C(0xc6b797)]] : tight ? [[0, 1.15, i % 2 ? red : white]] : [[.35, .62, C(0xb9c3c9)], [.7, .98, C(0xdbe2e6)]]) { wv.push(...P(i, a), ...P(j, a), ...P(i, b), ...P(j, a), ...P(j, b), ...P(i, b)); for (let k = 0; k < 6; k++) wc.push(c.r, c.g, c.b); } }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3)); wg.computeVertexNormals(); scene.add(new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x222222 })));
    }
    const place = (o, s, d, up = 0, turn = 0) => { const p = T.at(s); o.position.set(p.x + Math.cos(p.h) * d, p.y + up, p.z + Math.sin(p.h) * d); o.rotation.y = -p.h + turn; scene.add(o); return o; };
    // start line and gantry
    const chk = strip(T, -HW, HW, .05, () => white, 0, 1); scene.add(chk); { const v = [], c = []; for (let a = 0; a < 15; a++) for (let b = 0; b < 3; b++) { const m = mesh(box(1, .01, 1), new THREE.MeshBasicMaterial({ color: (a + b) % 2 ? 0x15181d : 0xffffff })); place(m, b, -7 + a, .06); } }
    function gantry(s, text, bg, fg) { const G = new THREE.Group(), steel = lam(0xe9edf0); for (const q of [-1, 1]) mesh(box(.6, 8.4, .6), steel, q * (HW + 2.6), 4.2, 0, G); mesh(box(HW * 2 + 6, 2.5, .7), lam(bg), 0, 7.6, 0, G); const a = sign(text, HW * 2 + 4, 2, '#' + C(bg).getHexString(), fg); a.position.set(0, 7.6, .37); G.add(a); const back = a.clone(); back.position.z = -.37; back.rotation.y = Math.PI; G.add(back); place(G, s, 0); return G; }
    const start = gantry(2, 'MILES LIKES TO GO FAST', 0xe0301e, '#ffffff'); const lamps = []; for (let i = 0; i < 5; i++) lamps.push(mesh(new THREE.CylinderGeometry(.42, .42, .2, 14), new THREE.MeshBasicMaterial({ color: 0x3a1512 }), -3 + i * 1.5, 5.9, .4, start)); lamps.forEach(l => l.rotation.x = Math.PI / 2); mesh(box(7.8, 1.1, .3), lam(0x15181d), 0, 5.9, .15, start);
    // second banner
    { const [n, m, words] = T.def.bridge; gantry(T.segs.find(q => q.name === n).b + m, words, 0xffd21f, '#15181d'); }
    // grandstands full of people
    const people = [0xe0301e, 0x2a56c6, 0xffd21f, 0xffffff, 0x1f9d55, 0xff8a1e, 0x222831], fans = [];
    function stand(s, d, len) { const G = new THREE.Group(); for (let r = 0; r < 6; r++) mesh(box(2, 1 + r * .9, len), lam(r % 2 ? 0xc6ced3 : 0xaeb8be), r * 2, (1 + r * .9) / 2, 0, G); mesh(box(13, .3, len + 2), lam(0x2a56c6), 5.5, 10.4, 0, G); for (const z of [-len / 2, len / 2]) mesh(box(.4, 10.4, .4), lam(0xffffff), 11, 5.2, z, G); place(G, s, d, 0, d < 0 ? Math.PI : 0); G.updateMatrixWorld(true); for (let r = 0; r < 6; r++) for (let z = -len / 2 + 1; z < len / 2; z += 1.05) if (rnd() < .8) fans.push([new THREE.Vector3(r * 2, 1.55 + r * .9, z).applyMatrix4(G.matrixWorld), people[Math.floor(rnd() * 7)]]); }
    const at = n => (T.segs.find(q => q.name === n) || T.segs[0]);
    if (!city && !wild) { stand(70, 24, 62); stand(T.L - 70, 24, 46); } for (const [n, m, d] of T.def.stands) stand(at(n).a + m, d, 40);
    const FG = box(.62, 1.15, .55), fi = new THREE.InstancedMesh(FG, new THREE.MeshLambertMaterial({ color: 0xffffff }), fans.length), M = new THREE.Matrix4(); fans.forEach(([p, c], i) => { M.makeTranslation(p.x, p.y, p.z); fi.setMatrixAt(i, M); fi.setColorAt(i, C(c)); }); fi.frustumCulled = false; scene.add(fi);
    // pit building
    if (!city && !wild) { const G = new THREE.Group(); mesh(box(10, 6, 110), lam(0xf4f4ef), 0, 3, 0, G); mesh(box(11, .6, 112), lam(0xe0301e), 0, 6.2, 0, G); for (let i = 0; i < 12; i++) { mesh(box(.2, 3.6, 6.6), lam(i % 2 ? 0x2b3138 : 0x39424b), 5.05, 1.8, -49.5 + i * 9, G); mesh(box(.2, 1.2, 6.6), lam(0x7fb4cf), 5.05, 4.8, -49.5 + i * 9, G); } place(G, 10, -29, 0); }
    // corner names and braking boards
    for (const q of T.segs) { if (!q.name) continue; const out = q.k > 0 ? -1 : 1, G = new THREE.Group(), a = sign(q.name.toUpperCase(), 9, 1.9, '#ffffff', '#15181d'); a.position.y = 3.1; G.add(a); mesh(box(9.3, 2.2, .15), lam(0x2a56c6), 0, 3.1, -.1, G); for (const x of [-3.6, 3.6]) mesh(box(.25, 3, .25), lam(0x59636b), x, 1.2, -.2, G); place(G, q.kind === 'S' ? q.a + 30 : q.a - 12, out * (WALL + 6), 0, -out * .22);
      if (q.kind !== 'S' && q.deg > 60) [1, 2, 3].forEach(n => { const b = new THREE.Group(), f = sign(String(n), 1.5, 1.9, '#ffd21f', '#15181d'); f.position.y = 1.6; b.add(f); mesh(box(1.6, 2, .1), lam(0x15181d), 0, 1.6, -.07, b); mesh(box(.15, 1, .1), lam(0x59636b), 0, .4, -.05, b); place(b, q.a - 8 - n * 27, out * Math.min(HW + 3.4, WALL + 1)); }); }
    // arrows on the outside wall of the tight corners
    for (const q of T.segs) if (q.kind !== 'S' && q.deg > 60) for (let m = q.a + 5; m < q.b; m += 20) { const o = sign(q.k > 0 ? '› › ›' : '‹ ‹ ‹', 6, 1.7, '#e0301e', '#ffffff'); place(o, m, (q.k > 0 ? -1 : 1) * (WALL + .5), 2.1, q.k > 0 ? -.75 : .75); o.material.side = THREE.DoubleSide; }
    const blocks = city ? City.dress({ T, scene, look, ground, place, ran, rnd, sea, at, strip }) : [];
    // trees
    const spots = [], alive = wild ? wild.dress({ T, scene, place, ran, rnd, at, spots }) : null; let tries = 0; while (spots.length < look.forest && tries++ < 9000) { const x = ran(x0, x1), z = ran(z0, z1), q = ground(x, z); if (q.sea || (city && (q.d > 150 || blocks.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2])))) continue; if (q.d < (look.edge || 33) || (!look.edge && q.d < 62 && rnd() < .45) || (look.edge && q.d > 170 && rnd() < .75)) continue; if (noise(x * 1.7, z * 1.7) < -5) continue; const far = Math.abs(T.x[0] - x) < 48 && Math.abs(z - T.z[0]) < 150; if (far) continue; spots.push([x, q.y - .3, z, ran(.8, 1.6), rnd()]); }
    const flat = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
    const kinds = [{ g: [[flat(new THREE.ConeGeometry(3.1, 5.4, 7)), 4.4], [flat(new THREE.ConeGeometry(2.3, 4.6, 7)), 7.4], [flat(new THREE.ConeGeometry(1.4, 3.6, 7)), 10]], c: [0x2f6b3c, 0x28603a, 0x3b7a41] }, { g: [[flat(new THREE.IcosahedronGeometry(3.3, 0)), 6.4], [flat(new THREE.IcosahedronGeometry(2.3, 0)), 8.9]], c: look.trees }];
    kinds.forEach((K, ki) => { const L = spots.filter(s => (s[4] < look.pines ? 0 : 1) === ki), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); const put = (geo, m, y, colr, sy = 1) => { const im = new THREE.InstancedMesh(geo, m, L.length); L.forEach((s, i) => { Q.setFromAxisAngle(up, s[4] * 60); S.set(s[3], s[3] * sy, s[3]); V.set(s[0], s[1] + y * s[3], s[2]); M.compose(V, Q, S); im.setMatrixAt(i, M); if (colr) im.setColorAt(i, C(K.c[Math.floor(s[4] * 997) % K.c.length])); }); im.frustumCulled = false; scene.add(im); };
      for (const [geo, y] of K.g) put(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), y, true); put(new THREE.CylinderGeometry(.35, .5, 5, 5), lam(0x6b4a2f), 1.8); });
    // a barn and some Wisconsin cows
    const cow = () => { const G = new THREE.Group(), w = lam(0xffffff), b = lam(0x1d1f22); mesh(box(1.1, 1.1, 2.2), w, 0, 1.5, 0, G); mesh(box(1.14, .7, .7), b, 0, 1.7, .3, G); mesh(box(1.12, .5, .5), b, 0, 1.4, -.8, G); mesh(box(.6, .7, .8), w, 0, 2, -1.4, G); mesh(box(.62, .3, .25), lam(0xf0a9a0), 0, 1.8, -1.75, G); for (const [x, z] of [[-.4, -.8], [.4, -.8], [-.4, .8], [.4, .8]]) mesh(box(.25, 1, .25), b, x, .5, z, G); return G; };
    const cows = []; const herd = (s, side) => { for (let i = 0; i < 6; i++) { const p = T.at(s + ran(-22, 22)), d = side * ran(40, 58), x = p.x + Math.cos(p.h) * d, z = p.z + Math.sin(p.h) * d, q = ground(x, z); if (q.d < 36) continue; const c = cow(); c.position.set(x, q.y + (q.d < 34 ? 1.4 : .2), z); c.rotation.y = ran(0, 6); scene.add(c); cows.push(c); } };
    for (const [n, m, side] of T.def.cows || []) herd(at(n).a + m, side);
    if (T.def.barn) { const p = T.at(at(T.def.barn[0]).b + T.def.barn[1] - 30), x = p.x - Math.cos(p.h) * 75, z = p.z - Math.sin(p.h) * 75, y = ground(x, z).y, G = new THREE.Group(); mesh(box(12, 8, 18), lam(0xb5291c), 0, 4, 0, G); const roof = mesh(new THREE.CylinderGeometry(.1, 8.6, 5, 4), lam(0xe9edf0), 0, 10.4, 0, G); roof.rotation.y = Math.PI / 4; roof.scale.z = 1.35; mesh(new THREE.CylinderGeometry(2.6, 2.6, 14, 12), lam(0xd5dce0), 10, 7, -4, G); mesh(new THREE.SphereGeometry(2.6, 12, 6), lam(0x9fb0ba), 10, 14, -4, G); G.position.set(x, y - .5, z); scene.add(G); }
    if (T.def.castle) { const [ex, no] = T.def.castle, x = ex - T.def.origin[0], z = T.def.origin[1] - no, y = ground(x, z).y + 40, st = lam(0xa9a196), rf = lam(0x4b4f57), G = new THREE.Group(); // a ruined castle on its hill
      const hill = mesh(new THREE.ConeGeometry(150, 90, 14), lam(0x44783a), 0, -40, 0, G); hill.scale.y = 1; mesh(new THREE.CylinderGeometry(9, 10, 40, 10), st, 0, 18, 0, G); mesh(new THREE.ConeGeometry(11, 13, 10), rf, 0, 44, 0, G); for (const [a, b, h] of [[-26, 12, 20], [24, 14, 17], [16, -22, 23]]) { mesh(new THREE.CylinderGeometry(5, 5.6, h, 8), st, a, h / 2 - 4, b, G); mesh(new THREE.ConeGeometry(6.4, 7, 8), rf, a, h - .5, b, G); } mesh(box(52, 11, 3), st, -1, 1, 14, G); mesh(box(3, 11, 38), st, 20, 1, -4, G); G.position.set(x, y, z); scene.add(G); }
    const tufts = city ? null : Looks.grass(T, scene, C, look.verge.concat(look.grass));
    return { sun: night ? null : sun, hemi, grass: tufts, lamps(n, go) { lamps.forEach((l, i) => l.material.color.set(go ? 0x2dff6a : i < n ? 0xff2a1f : 0x3a1512)); }, tick(cam, t) { sky.position.copy(cam.position); clouds.position.set(cam.position.x * .8, 0, cam.position.z * .8); clouds.rotation.y = t * .002; if (alive) alive(t); cows.forEach((c, i) => { c.children[3].rotation.x = Math.max(0, Math.sin(t * .6 + i)) * .5; }); } };
  }
  window.World = { build, strip, sign, C, wave: () => 0 };
})();
