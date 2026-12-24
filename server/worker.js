// The go-between for racing friends. It passes car positions between up to four players who share a code.
// It keeps no accounts and no history: when everyone leaves, the room is empty again.
import { DurableObject } from 'cloudflare:workers';

const MAX = 4, TRACKS = 16, MODES = ['race', 'spy', 'dash'], EVENTS = ['bolt', 'rocket', 'foe', 'oil', 'oilx', 'crate', 'mhit', 'bhit']; // spy battle events
const okOrigin = o => /^https:\/\/chipnesser\.github\.io$/.test(o || '') || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o || '');
const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 12) || 'Driver';
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
const r2 = v => Math.round(v * 100) / 100;

export default {
  async fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/room\/([A-Z]{3,6}\d{3})$/);
    if (!m) return new Response('Miles Likes to Go Fast race server');
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Use the game to join', { status: 426 });
    if (!okOrigin(req.headers.get('Origin'))) return new Response('Not allowed', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.rate = new Map(); ctx.blockConcurrencyWhile(async () => { this.room = (await ctx.storage.get('room')) || { track: 0, boost: true, phase: 'lobby' }; }); }
  // everyone connected, oldest first; what we know about them is attached to their socket
  people(except) { return this.ctx.getWebSockets().filter(w => w !== except && w.readyState === 1).map(w => ({ w, ...w.deserializeAttachment() })).sort((a, b) => a.id - b.id); }
  send(w, o) { try { w.send(JSON.stringify(o)); } catch (e) {} }
  all(o, except) { const s = JSON.stringify(o); for (const p of this.people(except)) { try { p.w.send(s); } catch (e) {} } }
  save() { return this.ctx.storage.put('room', this.room); }
  tell(except) { const P = this.people(except), R = this.room; const o = { t: 'room', track: R.track, boost: R.boost, mode: R.mode || 'race', phase: R.phase, players: P.map((p, i) => ({ id: p.id, name: p.name, paint: p.paint, host: i === 0, racing: !!p.racing, fin: p.fin ?? null })) }; for (const p of P) this.send(p.w, o); }
  async fetch(req) {
    const q = new URL(req.url).searchParams, P = this.people(), pair = new WebSocketPair(), [client, w] = Object.values(pair);
    const no = why => { w.accept(); w.send(JSON.stringify({ t: 'no', why })); w.close(4000, why); return new Response(null, { status: 101, webSocket: client }); };
    if (q.get('new') === '1' && P.length) return no('taken');
    if (q.get('new') !== '1' && !P.length) return no('empty');
    if (P.length >= MAX) return no('full');
    if (!P.length) { this.room = { track: num(q.get('track'), 0, TRACKS - 1) | 0, boost: true, mode: 'race', phase: 'lobby', next: 1 }; }
    const id = this.room.next++; await this.save();
    const used = P.map(p => p.paint); let paint = num(q.get('paint'), 0, 5) | 0; if (used.includes(paint)) paint = [1, 2, 3, 4, 5, 0].find(c => !used.includes(c)) ?? paint; // everyone gets their own colour
    this.ctx.acceptWebSocket(w); w.serializeAttachment({ id, name: cleanName(q.get('name')), paint });
    this.send(w, { t: 'you', id, now: Date.now() }); this.tell();
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(w, raw) {
    if (typeof raw !== 'string' || raw.length > 700) return;
    const now = Date.now(), r = this.rate.get(w) || { at: now, n: 0 }; if (now - r.at > 1000) { r.at = now; r.n = 0; } this.rate.set(w, r); if (++r.n > 60) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    const me = w.deserializeAttachment(), P = this.people(), host = P[0] && P[0].id === me.id;
    if (m.t === 'ping') return this.send(w, { t: 'pong', c: num(m.c, 0, 1e15), now });
    if (m.t === 'p') return this.all({ t: 'p', id: me.id, s: r2(num(m.s, -500, 1e5)), d: r2(num(m.d, -40, 40)), v: r2(num(m.v, -20, 100)), y: r2(num(m.y, -4, 4)), u: r2(num(m.u, 0, 30)), f: num(m.f, 0, 3) | 0, at: num(m.at, 0, 1e15) }, w);
    if (m.t === 'n' && host && Array.isArray(m.a)) return this.all({ t: 'n', at: num(m.at, 0, 1e15), a: m.a.slice(0, 8).map(a => Array.isArray(a) ? [r2(num(a[0], -500, 1e5)), r2(num(a[1], -40, 40)), r2(num(a[2], -20, 100)), a[3] == null ? null : r2(num(a[3], 0, 5000)), r2(num(a[4], 0, 5))] : [0, 0, 0, null, 0]) }, w);
    if (m.t === 'x' && this.room.mode === 'spy' && me.racing && EVENTS.includes(m.k) && Array.isArray(m.a)) return this.all({ t: 'x', id: me.id, k: m.k, a: m.a.slice(0, 4).map(v => r2(num(v, -1e5, 1e5))), at: num(m.at, 0, 1e15) }, w);
    if (m.t === 'fin' && me.racing && me.fin == null) { me.fin = r2(num(m.time, 0, 5000)); me.racing = false; w.serializeAttachment(me); this.room.firstFin ??= now; if (!this.people().some(p => p.racing)) this.room.phase = 'lobby'; await this.save(); return this.tell(); }
    if (m.t === 'me') { me.name = cleanName(m.name); me.paint = num(m.paint, 0, 5) | 0; w.serializeAttachment(me); return this.tell(); }
    if (m.t === 'quit') { if (me.racing) { me.racing = false; w.serializeAttachment(me); if (!this.people().some(p => p.racing)) { this.room.phase = 'lobby'; await this.save(); } this.tell(); } return; }
    if (!host) return;
    if (m.t === 'set' && this.room.phase === 'lobby') { if (m.track != null) this.room.track = num(m.track, 0, TRACKS - 1) | 0; if (m.boost != null) this.room.boost = !!m.boost; if (m.mode != null) this.room.mode = MODES.includes(m.mode) ? m.mode : 'race'; await this.save(); return this.tell(); }
    if (m.t === 'start') {
      if (P.some(p => p.racing) && !(this.room.firstFin && now - this.room.firstFin > 90000)) return this.send(w, { t: 'wait' });
      const grid = P.map(p => p.id); for (let i = grid.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [grid[i], grid[j]] = [grid[j], grid[i]]; }
      for (const p of P) { const a = p.w.deserializeAttachment(); a.racing = true; a.fin = null; p.w.serializeAttachment(a); }
      this.room.phase = 'race'; this.room.firstFin = undefined; await this.save(); this.tell(); this.all({ t: 'go', at: now + 8500, grid, track: this.room.track, boost: this.room.boost, mode: this.room.mode || 'race', factor: num(m.factor, .9, 1.5) });
    }
  }
  async gone(w) { this.rate.delete(w); const P = this.people(w); if (!P.length) { await this.ctx.storage.deleteAll(); return; } if (!P.some(p => p.racing)) this.room.phase = 'lobby'; await this.save(); this.tell(w); }
  async webSocketClose(w, code) { try { w.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) {} await this.gone(w); }
  async webSocketError(w) { await this.gone(w); }
}
