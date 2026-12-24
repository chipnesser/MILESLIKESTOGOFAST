// The extra realism that quality.js switches on: long sun shadows, texture in the ground, thicker grass.
(function () {
  const fine = { value: 0 };
  // grain in the road, mottling in the ground, fading out with distance
  function grain(m) {
    m.onBeforeCompile = s => { s.uniforms.fine = fine; s.vertexShader = 'varying vec3 gw;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngw=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = 'uniform float fine;varying vec3 gw;float gh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(fine>.5){vec2 q=mod(gw.xz+gw.y*.7,512.);float far=length(gw-cameraPosition),hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),road=1.-smoothstep(.05,.16,(hi-lo)/max(hi,.01));float big=gn(q*.13)*.6+gn(q*.45)*.4,mid=gn(q*2.3),tiny=gn(q*19.);float k=1.+(big-.5)*mix(.34,.20,road);k+=(mid-.5)*mix(.30,.10,road)*exp(-far/70.);k+=(tiny-.5)*mix(.28,.36,road)*exp(-far/16.);diffuseColor.rgb*=k;}'); };
    m.customProgramCacheKey = () => 'grain'; return m;
  }
  // make the scene match the current level
  function apply(gl, scene, place) {
    const L = Quality.now, sun = place.sun, on = !!L.sh; fine.value = L.fine; gl.shadowMap.enabled = on; gl.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = on; if (!sun.target.parent) scene.add(sun.target);
    if (on) { const c = sun.shadow.camera, r = L.reach; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 340; c.updateProjectionMatrix(); sun.shadow.bias = -.0012; sun.shadow.normalBias = .10 * r / 26; if (sun.shadow.mapSize.x !== L.sh) { sun.shadow.mapSize.set(L.sh, L.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } }
    place.blades.count = Math.round(place.blades.userData.most * L.grass);
    scene.traverse(o => { if (o.name === 'blob') o.visible = !on; if (!o.isMesh) return; const m = [].concat(o.material)[0]; if (m.isMeshLambertMaterial && !m.transparent) { o.receiveShadow = o !== place.blades; o.castShadow = (!o.userData.flat || L.sh > 1024) && o !== place.blades; if (o.userData.flat) m.shadowSide = THREE.FrontSide; } for (const q of [].concat(o.material)) q.needsUpdate = true; });
  }
  // keep the shadow area on the rider, moving in whole steps so edges don't crawl
  const D = new THREE.Vector3(); function follow(place, x, y, z) { const s = place.sun; D.copy(s.position).normalize(); if (!s.castShadow) return; const g = Quality.now.reach * 2 / Quality.now.sh * 6, q = v => Math.round(v / g) * g; s.target.position.set(q(x), q(y), q(z)); s.position.copy(s.target.position).addScaledVector(D, 170); s.target.updateMatrixWorld(); }
  window.Looks = { grain, apply, follow };
})();
