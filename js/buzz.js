// Steering you can feel: the phone buzzes harder the further the wheel is from straight ahead.
// Browsers can't set the strength, so stronger means longer pulses, closer together.
// Works on Android phones. Apple doesn't let web pages vibrate, and iPads have nothing to vibrate with.
(function () {
  let wait = 0;
  window.Buzz = {
    can: !!navigator.vibrate && matchMedia('(any-pointer: coarse)').matches, on: true,
    pulse(turn, v) { // turn 0..1 off centre -> { on, every } in milliseconds, or null for nothing
      const x = (Math.abs(turn) - .12) / .88; if (x <= 0 || Math.abs(v) < 4) return null;
      return { on: Math.round(8 + x * 32), every: Math.round(150 - x * 85) };
    },
    wheel(dt, c) {
      if (!this.can || !this.on || !c) { wait = 0; return; }
      wait -= dt * 1000; if (wait > 0) return; const p = this.pulse(c.steer, c.v); if (!p) return;
      wait = p.every; navigator.vibrate(p.on);
    }
  };
})();
