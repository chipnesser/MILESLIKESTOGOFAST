// Racing friends: talks to the little server in server/. Other cars are guessed forward between updates so they move smoothly.
(function () {
  // The race server's address. Leave it empty and the Friends button stays hidden.
  const SERVER = 'wss://miles-race.tempestmadison.workers.dev';
  const override = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('server'), BASE = override || SERVER;
  const WORDS = ['FAST', 'ZOOM', 'TURBO', 'BOOST', 'DRIFT', 'PIT', 'LAP', 'GEAR', 'RACE', 'SPEED', 'NITRO', 'KERB', 'APEX', 'FLAG', 'WHEEL', 'MOTOR', 'ROCKET', 'VROOM'];
  let ws = null, offset = 0, bestRtt = 1e9, pinger = null, open = false; const on = {};
  const N = {
    ready: !!BASE && !window.claude, id: 0, code: '', room: null,
    on(k, f) { on[k] = f; }, now: () => Date.now() + offset, get live() { return open; },
    get host() { return !!N.room && N.room.players.some(p => p.id === N.id && p.host); },
    send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); },
    clean: s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
    make(info) { let tries = 0; const go = () => { const r = crypto.getRandomValues(new Uint32Array(2)); return connect(WORDS[r[0] % WORDS.length] + String(100 + r[1] % 900), info, true).catch(e => { if (e === 'taken' && ++tries < 5) return go(); throw e; }); }; return go(); },
    join(code, info) { code = N.clean(code); return /^[A-Z]{3,6}\d{3}$/.test(code) ? connect(code, info, false) : Promise.reject('code'); },
    leave() { const w = ws; ws = null; open = false; N.room = null; N.code = ''; clearInterval(pinger); if (w) w.close(1000); }
  };
  function connect(code, info, fresh) {
    N.leave(); bestRtt = 1e9;
    return new Promise((ok, no) => {
      const w = new WebSocket(`${BASE}/room/${code}?name=${encodeURIComponent(info.name)}&paint=${info.paint}&track=${info.track}&new=${fresh ? 1 : 0}`); ws = w; let settled = false; const fail = why => { if (!settled) { settled = true; if (ws === w) { ws = null; open = false; } no(why); } }, late = setTimeout(() => { fail('offline'); w.close(); }, 9000);
      const ping = () => N.send({ t: 'ping', c: Date.now() });
      w.onmessage = e => {
        if (ws !== w) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.t === 'no') { clearTimeout(late); fail(m.why); return; }
        if (m.t === 'you') { clearTimeout(late); settled = true; open = true; N.id = m.id; N.code = code; offset = m.now - Date.now(); for (let i = 0; i < 5; i++) setTimeout(ping, i * 200); clearInterval(pinger); pinger = setInterval(ping, 5000); ok(code); return; }
        if (m.t === 'pong') { const rtt = Date.now() - m.c; if (rtt <= bestRtt + 15) { bestRtt = Math.min(bestRtt, rtt); offset = m.now + rtt / 2 - Date.now(); } return; }
        if (m.t === 'room') N.room = m; if (on[m.t]) on[m.t](m);
      };
      w.onclose = () => { clearTimeout(late); fail('offline'); if (ws === w) { ws = null; open = false; N.room = null; clearInterval(pinger); if (on.lost) on.lost(); } };
    });
  }
  // move a car we only hear about: guess where it is now, then ease toward the guess
  function hear(a, s, d, v, at, yaw, up) { a.net = { s, d, v, at, yaw: yaw || 0, up: up || 0 }; if (a.first) { a.first = false; a.prog = s; a.d = d; } }
  function glide(a, now, dt) {
    const n = a.net; if (!n) return; const age = Math.max(0, (now - n.at) / 1000), quiet = age > 2.5; // silent for a while: let it roll to a stop
    const v = quiet ? 0 : n.v, goal = n.s + n.v * Math.min(age, 1.2), gap = goal - a.prog;
    if (Math.abs(gap) > 60) a.prog = goal; else a.prog += v * dt + (gap - v * dt) * Math.min(1, dt * 5) * (quiet ? 0 : 1);
    a.d += (n.d - a.d) * Math.min(1, dt * 7); a.v = v; const off = n.yaw - (a.yaw || 0); a.yaw = (a.yaw || 0) + off * Math.min(1, dt * 8); a.up = (a.up || 0) + (n.up - (a.up || 0)) * Math.min(1, dt * 12);
  }
  N.hear = hear; N.glide = glide; window.Net = N;
})();
