// The part that learns. "level" runs from 0 (needs a hand) to 1 (flying) and is remembered between games.
// Crashing makes the car more forgiving straight away. Clean laps make the pole time quicker.
(function () {
  const KEY = 'mlgf-level';
  let level = .35, mercy = 0;
  try { const v = parseFloat(localStorage.getItem(KEY)); if (v >= 0 && v <= 1) level = v; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, level.toFixed(3)); } catch (e) {} };
  window.Coach = {
    get level() { return level; },
    get help() { return Math.max(0, Math.min(1, .62 - level * .75 + mercy)); },
    crash() { mercy = Math.min(.7, mercy + .16); },
    tick(dt) { mercy = Math.max(0, mercy - dt * .004); },
    lap(crashes, offs) {
      if (crashes === 0 && offs <= 1) { level = Math.min(1, level + .14); mercy *= .4; }
      else if (crashes >= 3) level = Math.max(0, level - .14);
      else if (crashes === 0) level = Math.min(1, level + .05);
      save();
    },
    lapNote(crashes) { if (!crashes) mercy *= .6; },
    result(place, of) { level = Math.max(0, Math.min(1, level + (place === 1 ? .13 : place <= 3 ? .05 : place > of - 3 ? -.12 : -.03))); save(); },
    poleFactor() { return 1.30 - level * .32; } // times the perfect lap
  };
})();
