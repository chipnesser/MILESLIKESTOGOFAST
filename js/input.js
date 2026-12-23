// Arrow keys, touch pedals and tilt all end up as the same three numbers.
(function () {
  const keys = {}, touch = {}, state = { steer: 0, gas: 0, brake: 0, fire: 0, use: 0 };
  const map = { ArrowUp: 'gas', ArrowDown: 'brake', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'gas', KeyS: 'brake', KeyA: 'left', KeyD: 'right', Space: 'fire', ShiftLeft: 'use', ShiftRight: 'use', KeyX: 'use' };
  addEventListener('keydown', e => { const k = map[e.code]; if (k && !(e.target.closest && e.target.closest('input'))) { keys[k] = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { const k = map[e.code]; if (k) keys[k] = 0; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; for (const k in touch) touch[k] = 0; });
  const tilt = { on: false, gas: false, value: 0, pitch: 0, level: null, flip: 1, seen: 0, hold: 0 };
  function onTilt(e) {
    if (e.beta == null || e.gamma == null) return;
    const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
    const ang = (screen.orientation && screen.orientation.angle != null ? screen.orientation.angle : (window.orientation || 0)) * Math.PI / 180;
    const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b);             // "up" as the device feels it
    const lean = Math.asin(Math.max(-1, Math.min(1, -(ux * Math.cos(ang) - uy * Math.sin(ang))))) * 180 / Math.PI;
    const su = ux * Math.sin(ang) + uy * Math.cos(ang), uz = Math.cos(b) * Math.cos(g); tilt.pitch = Math.atan2(uz, su) * 180 / Math.PI; // 0 held upright, 90 lying flat
    const m = Math.max(0, Math.abs(lean) - 2) / 28;
    tilt.value = Math.sign(lean) * Math.min(1, Math.pow(m, 1.15)) * tilt.flip; tilt.seen = Date.now();
  }
  async function enableTilt() { // resolves true if the device is sending tilt
    try {
      if (window.claude && claude.use) {
        const p = await claude.use('permissions');
        if (p && (await p.state('motion')) === 'prompt') { try { sessionStorage.setItem('mlgf-tilt', '1'); } catch (e) {} await p.request(['motion']); }
      }
      const D = window.DeviceOrientationEvent; if (!D) return false;
      if (D.requestPermission && (await D.requestPermission()) !== 'granted') return false;
    } catch (e) { return false; }
    addEventListener('deviceorientation', onTilt);
    await new Promise(r => setTimeout(r, 900));
    tilt.on = Date.now() - tilt.seen < 900;
    if (!tilt.on) removeEventListener('deviceorientation', onTilt);
    return tilt.on;
  }
  // tip the top away from you for gas, back toward you to brake; the resting angle is wherever you hold it at the start
  function pedalsFromPitch() {
    if (tilt.level == null) tilt.level = tilt.pitch; const d = Track.wrap((tilt.pitch - tilt.level) * Math.PI / 180) * 180 / Math.PI;
    state.gas = d < -4 ? 0 : Math.max(0, Math.min(1, .45 + (d > 2 ? (d - 2) / 11 * .55 : d < 0 ? d / 4 * .45 : 0))); state.brake = d < -7 ? Math.min(1, (-7 - d) / 11) : 0;
  }
  function disableTilt() { tilt.on = tilt.gas = false; removeEventListener('deviceorientation', onTilt); }
  function pedal(el, name) {
    const on = e => { e.preventDefault(); touch[name] = 1; el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (x) {} };
    const off = () => { touch[name] = 0; el.classList.remove('down'); };
    el.addEventListener('pointerdown', on); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, off);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  window.Input = {
    tilt, level() { tilt.level = tilt.on ? tilt.pitch : null; }, enableTilt, disableTilt, pedal,
    read() {
      const l = keys.left || touch.left, r = keys.right || touch.right;
      state.steer = l || r ? (r ? 1 : 0) - (l ? 1 : 0) : tilt.on ? tilt.value : 0;
      state.gas = keys.gas || touch.gas ? 1 : 0; state.brake = keys.brake || touch.brake ? 1 : 0;
      if (tilt.on && tilt.gas && !state.gas && !state.brake) pedalsFromPitch(); state.fire = keys.fire || touch.fire ? 1 : 0; state.use = keys.use || touch.use ? 1 : 0;
      return state;
    }
  };
})();
