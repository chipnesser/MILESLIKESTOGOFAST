// Arrow keys, touch pedals and tilt all end up as the same three numbers.
(function () {
  const keys = {}, touch = {}, state = { steer: 0, gas: 0, brake: 0, fire: 0, use: 0 };
  const map = { ArrowUp: 'gas', ArrowDown: 'brake', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'gas', KeyS: 'brake', KeyA: 'left', KeyD: 'right', Space: 'fire', ShiftLeft: 'use', ShiftRight: 'use', KeyX: 'use' };
  addEventListener('keydown', e => { const k = map[e.code]; if (k && !(e.target.closest && e.target.closest('input'))) { keys[k] = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { const k = map[e.code]; if (k) keys[k] = 0; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; for (const k in touch) touch[k] = 0; });
  const tilt = { on: false, gas: false, value: 0, pitch: 0, level: null, flip: 1, seen: 0, main: 0 };
  // Gravity as [x, y, z] in the device's own frame: x to its right edge, y to its top edge, z out of the screen.
  let turn = null, oddSince = 0; // turn: which way up the picture is, in degrees. Worked out from gravity, because tablets don't agree on how to report it.
  const reported = () => screen.orientation && screen.orientation.angle != null ? screen.orientation.angle : (window.orientation || 0);
  const guess = (ux, uy) => Math.hypot(ux, uy) < .22 ? ((reported() % 360) + 360) % 360 : ((Math.round(Math.atan2(ux, uy) * 180 / Math.PI / 90) * 90) % 360 + 360) % 360;
  function onTilt(e) { if (e.beta == null || e.gamma == null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180; feel(-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)); }
  function onMotion(e) { const a = e.accelerationIncludingGravity; if (!a || a.x == null || Date.now() - tilt.main < 400) return; const n = Math.hypot(a.x, a.y, a.z) || 1; feel(-a.x / n, -a.y / n, -a.z / n, true); } // backup sensor (Apple devices), used only if the first is silent
  function feel(ux, uy, uz, backup) {
    if (!backup) tilt.main = Date.now(); if (turn == null) turn = guess(ux, uy);
    const parts = () => { const r = turn * Math.PI / 180; return [ux * Math.cos(r) - uy * Math.sin(r), ux * Math.sin(r) + uy * Math.cos(r)]; }; let [sr, su] = parts();
    if (Math.hypot(ux, uy) > .3 && Math.abs(Math.atan2(sr, su)) > 1.15) { oddSince = oddSince || Date.now(); if (Date.now() - oddSince > 700) { turn = guess(ux, uy); oddSince = 0; [sr, su] = parts(); } } else oddSince = 0; // held the wrong way round for a while: work it out again
    const lean = Math.asin(Math.max(-1, Math.min(1, -sr))) * 180 / Math.PI; tilt.pitch = Math.atan2(uz, su) * 180 / Math.PI; // 0 held upright, 90 lying flat
    const m = Math.max(0, Math.abs(lean) - 2) / 28; tilt.value = Math.sign(lean) * Math.min(1, Math.pow(m, 1.15)) * tilt.flip; tilt.seen = Date.now();
  }
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // iPads say they are Macs
  async function enableTilt() { // resolves '' when tilt is working, otherwise why not
    try {
      if (window.claude && claude.use) {
        const p = await claude.use('permissions');
        if (p && (await p.state('motion')) === 'prompt') { try { sessionStorage.setItem('mlgf-tilt', '1'); } catch (e) {} await p.request(['motion']); }
      }
      const D = window.DeviceOrientationEvent, M = window.DeviceMotionEvent, ask = D && D.requestPermission ? D : M && M.requestPermission ? M : null; if (!D && !M) return 'none';
      if (ask && (await ask.requestPermission()) !== 'granted') return 'denied';
    } catch (e) { return 'denied'; }
    turn = null; tilt.seen = tilt.main = 0; addEventListener('deviceorientation', onTilt); if (apple) addEventListener('devicemotion', onMotion);
    for (let i = 0; i < 25 && !tilt.seen; i++) await new Promise(r => setTimeout(r, 100));
    tilt.on = !!tilt.seen; if (!tilt.on) disableTilt(); return tilt.on ? '' : 'silent';
  }
  // tip the top away from you for gas, back toward you to brake; the resting angle is wherever you hold it at the start
  function pedalsFromPitch() {
    if (tilt.level == null) tilt.level = tilt.pitch; const d = Track.wrap((tilt.pitch - tilt.level) * Math.PI / 180) * 180 / Math.PI;
    state.gas = d < -4 ? 0 : Math.max(0, Math.min(1, .45 + (d > 2 ? (d - 2) / 11 * .55 : d < 0 ? d / 4 * .45 : 0))); state.brake = d < -7 ? Math.min(1, (-7 - d) / 11) : 0;
  }
  function disableTilt() { tilt.on = tilt.gas = false; removeEventListener('deviceorientation', onTilt); removeEventListener('devicemotion', onMotion); }
  function pedal(el, name) {
    const on = e => { e.preventDefault(); touch[name] = 1; el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (x) {} };
    const off = () => { touch[name] = 0; el.classList.remove('down'); };
    el.addEventListener('pointerdown', on); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, off);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  const handheld = apple || /Android/.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches; // a phone or tablet, not a laptop with a touch screen
  const asks = () => [window.DeviceOrientationEvent, window.DeviceMotionEvent].some(D => D && D.requestPermission); // Apple devices show an Allow box first
  window.Input = {
    tilt, handheld, asks, level(again) { if (again) turn = null; tilt.level = tilt.on && !again ? tilt.pitch : null; }, enableTilt, disableTilt, pedal,
    read() {
      const l = keys.left || touch.left, r = keys.right || touch.right;
      state.steer = l || r ? (r ? 1 : 0) - (l ? 1 : 0) : tilt.on ? tilt.value : 0;
      state.gas = keys.gas || touch.gas ? 1 : 0; state.brake = keys.brake || touch.brake ? 1 : 0;
      if (tilt.on && tilt.gas && !state.gas && !state.brake) pedalsFromPitch(); state.fire = keys.fire || touch.fire ? 1 : 0; state.use = keys.use || touch.use ? 1 : 0;
      return state;
    }
  };
})();
