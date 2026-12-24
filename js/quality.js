// Graphics that fit the device. It times every frame: if there's room it turns things up, and if frames slip it backs off.
// Big changes (shadows, grass) only happen on the menu, where a hiccup doesn't matter. While you drive it only sharpens or softens the picture.
(function () {
  const dpr = window.devicePixelRatio || 1;
  // px: sharpness (screen pixels per dot), fine: road texture and car reflections, sh: shadow detail, reach: how far shadows go, grass: how much
  const LEVELS = [
    { px: 1, fine: 0, sh: 0, grass: 0 }, { px: 1.4, fine: 0, sh: 0, grass: 0 }, { px: 1.75, fine: 1, sh: 0, grass: .15 }, { px: 1.75, fine: 1, sh: 1024, reach: 55, grass: .4 },
    { px: 2.25, fine: 1, sh: 2048, reach: 80, grass: .7 }, { px: 3, fine: 1, sh: 2048, reach: 100, grass: 1 }, { px: Math.max(3, Math.min(4, dpr * 1.5)), over: 1, fine: 1, sh: 4096, reach: 150, grass: 1 }
  ], TOP = LEVELS.length - 1;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('mlgf-' + k); localStorage.setItem('mlgf-' + k, v); } catch (e) { return null; } };
  let mode = store('gfx') || 'auto', level = Math.max(0, Math.min(TOP, parseInt(store('gfxlevel') || '3', 10))), cap = TOP, capUntil = 0, scale = 1, base = 1 / 60, box = [], skip = 1.2, goodRun = 0, top = 1, topUntil = 0, holdUntil = 0, fps = 60, change = () => {};
  const pick = () => mode === 'basic' ? 1 : mode === 'max' ? TOP : level;
  const Q = {
    LEVELS, TOP, get mode() { return mode; }, get level() { return pick(); }, get fps() { return Math.round(fps); }, get now() { return LEVELS[pick()]; }, get scale() { return scale; }, on(f) { change = f; },
    get ratio() { const L = LEVELS[pick()]; return Math.max(.6, (L.over ? L.px : Math.min(dpr, L.px)) * scale); },
    next() { mode = { auto: 'basic', basic: 'max', max: 'auto' }[mode]; store('gfx', mode); scale = 1; box = []; skip = .8; change('level'); },
    settle(s = .6) { box = []; skip = s; goodRun = 0; }, // call after anything slow, such as loading a track
    // dt: seconds since the last frame. driving: true while the car is moving
    feed(dt, driving, t) {
      if (dt > .25) { Q.settle(.4); return; } if (skip > 0) { skip -= dt; return; } box.push(dt); if (box.length < 45) return;
      const s = [...box].sort((a, b) => a - b), mid = s[22]; fps = 45 / box.reduce((a, b) => a + b, 0); box = []; if (mode !== 'auto') return;
      if (base > .02 && mid < .022) base = 1 / 60; // the device is allowed to run fast again
      const late = s.filter(v => v > base * 1.4).length / 45, bad = late > .12 || mid > base * 1.25, good = late < .05; if (t > capUntil) cap = TOP; if (t > topUntil) top = 1;
      if (bad && driving) { goodRun = 0; if (t < holdUntil) return;
        if (scale > .66) { top = Math.max(.62, scale * .95); topUntil = t + 45; scale = Math.max(.62, scale * .86); change('sharp'); skip = .25; }
        else if (level > 2) { cap = level = 2; capUntil = t + 180; scale = .85; store('gfxlevel', level); change('level'); Q.settle(.9); } // still struggling: drop the shadows, even mid-race
        else { scale = 1; holdUntil = t + 45; change('sharp'); Q.settle(); } // softening didn't help, so don't look soft for nothing
      } else if (bad) { goodRun = 0;
        if (level > 0) { cap = level - 1; capUntil = t + 120; level--; scale = 1; store('gfxlevel', level); change('level'); Q.settle(.5); }
        else if (base < .02 && mid > .031 && mid < .036 && s[40] < .038) { base = 1 / 30; Q.settle(); cap = 3; capUntil = t + 600; } // some phones hold games to 30 a second (low power mode): aim for that
      } else if (good && ++goodRun >= (driving ? 4 : 2)) { goodRun = 0;
        if (scale < (driving ? top : 1)) { scale = Math.min(driving ? top : 1, scale * 1.08); change('sharp'); skip = .25; } else if (!driving && level < cap) { level++; store('gfxlevel', level); change('level'); Q.settle(.9); }
      }
    },
    label: () => 'Graphics: ' + { auto: 'auto', basic: 'basic', max: 'max' }[mode], detail: () => 'Graphics level ' + (pick() + 1) + ' of ' + (TOP + 1) + (scale < 1 ? ', softened a little' : '') + ', ' + Q.fps + ' frames a second.'
  };
  window.Quality = Q;
})();
