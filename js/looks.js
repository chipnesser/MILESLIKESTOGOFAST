// The extra realism that Quality switches on: sun shadows, reflections, road texture and roadside grass.
(function () {
  const fine = { value: 0 };
  // grain in the road, mottling in the ground, fading out with distance
  function grain(m) {
    m.onBeforeCompile = s => { s.uniforms.fine = fine; s.vertexShader = 'varying vec3 gw;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngw=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = 'uniform float fine;varying vec3 gw;float gh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(fine>.5){vec2 q=mod(gw.xz+gw.y*.7,512.);float far=length(gw-cameraPosition),hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),road=1.-smoothstep(.05,.16,(hi-lo)/max(hi,.01));float big=gn(q*.13)*.6+gn(q*.45)*.4,mid=gn(q*2.3),tiny=gn(q*19.);float k=1.+(big-.5)*mix(.34,.20,road);k+=(mid-.5)*mix(.30,.10,road)*exp(-far/70.);k+=(tiny-.5)*mix(.28,.36,road)*exp(-far/16.);diffuseColor.rgb*=k;}'); };
    m.customProgramCacheKey = () => 'grain'; return m;
  }
  const BLADE = [[-.07, 0, 0], [.07, 0, 0], [.03, .42, .04], [.02, 0, .1], [.13, 0, .06], [.16, .34, .12], [-.12, 0, .05], [-.02, 0, .09], [-.13, .3, .02]]; // three blades, drawn from both sides
  // blades of grass along the verge, shuffled so that showing only some of them still looks even
  function grass(T, scene, C, tint) {
    const N = Math.min(42000, Math.round(T.L * 8)), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5, 6, 7, 8, 1, 0, 2, 4, 3, 5, 7, 6, 8].reduce((o, i) => o.concat(BLADE[i]), []), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 54 }, (_, i) => i % 3 === 1 ? 1 : 0), 3));
    const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), c = tint.map(C), t = new THREE.Color(); let seed = 91; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const s = rnd() * T.L, p = T.at(s), side = rnd() < .5 ? -1 : 1, out = rnd() < .45 ? T.hw + 1.4 + rnd() * Math.max(.2, T.wall - T.hw - 1.8) : T.wall + .3 + rnd() * rnd() * 11, d = side * out, drop = Math.max(0, out - T.wall - 3) / 11 * 4.5, k = .6 + rnd() * .9; P.set(p.x + Math.cos(p.h) * d, p.y - drop - .02, p.z + Math.sin(p.h) * d); M.compose(P, Q.setFromAxisAngle(U, rnd() * 6.28), S.set(k * 1.2, k * (out < T.wall ? .6 : 1), k * 1.2)); im.setMatrixAt(i, M); t.copy(c[Math.floor(rnd() * c.length)]).multiplyScalar(.82 + rnd() * .42); im.setColorAt(i, t); }
    im.frustumCulled = false; im.userData.most = N; im.count = 0; im.visible = false; scene.add(im); return im;
  }
  let sunOff = new THREE.Vector3(), cube = null;
  function flags(root, inCar) { root.traverse(o => { if (!o.isMesh || !o.material) return; const m = [].concat(o.material)[0]; if (!m.isMeshLambertMaterial) { return; } const ghost = m.transparent; o.receiveShadow = !ghost && !inCar; o.castShadow = !ghost && !inCar && !o.userData.flat; }); }
  // make a scene match the current level
  function apply(gl, scene, world, inside) {
    const L = Quality.now, sun = world.sun; fine.value = L.fine; const on = !!(L.sh && sun); gl.shadowMap.enabled = on; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    if (sun) { if (!sun.userData.dir) { sun.userData.dir = sun.position.clone().normalize(); sun.userData.full = sun.intensity; world.sky0 = world.hemi.intensity; scene.add(sun.target); } sun.castShadow = on; sun.intensity = sun.userData.full * (on ? 1.3 : 1); world.hemi.intensity = world.sky0 * (on ? .84 : 1); sunOff.copy(sun.userData.dir).multiplyScalar(260);
      if (on) { const c = sun.shadow.camera, r = L.reach; c.left = c.bottom = -r; c.right = c.top = r; c.near = 20; c.far = 520; c.updateProjectionMatrix(); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12 * r / 55; if (sun.shadow.mapSize.x !== L.sh) { sun.shadow.mapSize.set(L.sh, L.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } } }
    if (world.grass) { world.grass.count = Math.round(world.grass.userData.most * L.grass); world.grass.visible = world.grass.count > 0; world.grass.castShadow = false; }
    if (on) flags(scene); for (const p of inside) flags(p, true); scene.traverse(o => { if (o.name === 'blob') o.visible = !on; for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
  }
  // keep the shadow area around the car, moving in whole steps so edges don't crawl
  function follow(world, x, y, z, h) { const s = world.sun; if (!s || !s.castShadow) return; const r = Quality.now.reach, g = r * 2 / Quality.now.sh * 8, cx = Math.round((x + Math.sin(h) * r * .62) / g) * g, cz = Math.round((z - Math.cos(h) * r * .62) / g) * g; s.target.position.set(cx, y, cz); s.position.copy(s.target.position).add(sunOff); s.target.updateMatrixWorld(); }
  // reflections: a picture of the surroundings, taken once per track, wrapped onto paint and glass
  function reflect(gl, scene, T, hide, models) {
    if (!Quality.now.fine) { for (const G of models) G.traverse(o => { const m = o.material; if (m && m.envMap) { m.envMap = null; m.needsUpdate = true; } }); return; }
    if (cube) cube.renderTarget.dispose(); cube = new THREE.CubeCamera(1, 2500, new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })); const p = T.at(T.L - 60), was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); cube.position.set(p.x, p.y + 2.2, p.z); cube.update(gl, scene); hide.forEach((o, i) => { o.visible = was[i]; });
    const shiny = new Map(); for (const G of models) { if (G.userData.paint) shiny.set(G.userData.paint, .22); if (G.userData.glass) shiny.set(G.userData.glass, .5); } for (const [m, r] of shiny) { if (!m.isMeshLambertMaterial || m.transparent) continue; m.envMap = cube.renderTarget.texture; m.reflectivity = r; m.combine = THREE.MixOperation; m.needsUpdate = true; }
  }
  window.Looks = { grain, grass, apply, follow, reflect, flags };
})();
