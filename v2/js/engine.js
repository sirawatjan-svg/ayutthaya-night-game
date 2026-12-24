// เครื่องยนต์เกม — รันเฉพาะเครื่องผู้สร้างห้อง
// ไม่เก็บสถานะไว้ในตัว: อ่านทุกอย่างจากฐานข้อมูล จึงรีเฟรชหน้าแล้วเล่นต่อได้
const Engine = (() => {
  const SEC = { reveal: 30, night: 40, dawn: 10, day: 90, vote: 30, verdict: 10 };
  const NIGHT_MIN = 12; // กันคืนจบแวบเดียวจนจับได้ว่าใครกด
  let code = null, R = null, room = null, unsub = null, timer = null, busy = false, onChange = null;

  async function create(opts) {
    await Net.ready();
    for (let i = 0; i < 8; i++) {
      const c = String(Math.floor(100000 + Math.random() * 900000));
      if (await Net.once(`rooms/${c}/meta`)) continue;
      await Net.set(`rooms/${c}`, {
        meta: { v: 2, code: c, hostUid: Net.uid() || 'local', phase: 'lobby', day: 0, game: 1, dayLen: opts.dayLen || SEC.day, online: !!opts.online, hostPlays: !!opts.hostPlays, created: Net.now() },
      });
      return c;
    }
    throw new Error('สร้างห้องไม่สำเร็จ ลองอีกครั้ง');
  }

  function start(roomCode, listener) {
    stop();
    code = roomCode; R = 'rooms/' + code; onChange = listener || null;
    unsub = Net.on(R, (v) => { room = v; if (onChange) onChange(v); });
    timer = setInterval(tick, 500);
    keepAwake();
  }
  // จอเครื่องที่เดินเกมต้องไม่ดับ (ขอใหม่ทุกครั้งที่กลับมาที่หน้านี้)
  function keepAwake() { if (timer && navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
  function stop() {
    if (unsub) unsub();
    if (timer) clearInterval(timer);
    unsub = timer = room = null;
  }

  const get = () => ({
    meta: (room && room.meta) || {}, players: Object.fromEntries(Object.entries((room && room.players) || {}).filter(([, p]) => p && p.name)), roles: (room && room.roles) || {},
    alive: (room && room.alive) || {}, act: (room && room.act) || {}, votes: (room && room.votes) || {},
    results: (room && room.results) || {}, chat: (room && room.chat && room.chat.town) || {}, priv: (room && room.private) || {}, winner: room && room.winner && room.winner.team,
  });
  const phaseUpdate = (phase, extra = {}) => ({
    'meta/phase': phase, 'meta/startedAt': Net.now(), 'meta/endsAt': Net.now() + (phase === 'day' ? get().meta.dayLen : SEC[phase] || 0) * 1000, ...extra,
  });
  const write = async (obj) => { busy = true; try { await Net.update(R, obj); } finally { busy = false; } };

  // ห้องออนไลน์: ประกาศเหตุการณ์ลงแชทลานเมือง จะได้คุยกันถูกเรื่อง
  const announce = (s, key, text) => (s.meta.online ? { ['chat/town/' + key]: { sys: true, t: text, at: Net.now() } } : {});
  const names = (s, list) => list.map((p) => (s.players[p] || {}).name || '?').join(', ');

  async function close() {
    const path = R;
    stop();
    App.save('ayn2-host', null);
    if (path) await Net.remove(path);
  }

  async function deal() {
    const s = get(), pids = Object.keys(s.players);
    if (s.meta.phase !== 'lobby' || pids.length < Rules.MIN_PLAYERS || pids.length > Rules.MAX_PLAYERS) return false;
    const roles = Rules.deal(pids);
    const priv = {};
    for (const p of pids) {
      priv[p] = { hits: 0 };
      if (roles[p] === 'enemy') priv[p].mates = Object.fromEntries(pids.filter((q) => q !== p && roles[q] === 'enemy').map((q) => [q, true]));
    }
    await write(phaseUpdate('reveal', {
      'meta/day': 1, 'meta/n': pids.length, roles, private: priv, act: null, votes: null, results: null, winner: null, chat: null,
      alive: Object.fromEntries(pids.map((p) => [p, true])),
    }));
    return true;
  }

  async function newGame() {
    const s = get();
    await write({ 'meta/phase': 'lobby', 'meta/day': 0, 'meta/game': (s.meta.game || 1) + 1, 'meta/endsAt': 0, roles: null, alive: null, private: null, act: null, votes: null, results: null, winner: null, chat: null });
  }

  const aliveOf = (s, role) => Object.keys(s.roles).filter((p) => s.alive[p] && (!role || s.roles[p] === role));

  async function resolveNight(s) {
    const d = s.meta.day, actions = s.act['n' + d] || {};
    const r = Rules.resolveNight(s.roles, s.alive, actions, s.meta.n);
    const up = {};
    for (const p of r.dead) up['alive/' + p] = false;
    for (const c of r.checks) up[`private/${c.by}/checks/d${d}`] = { t: c.target, e: c.isEnemy };
    // คนที่ตายไปแล้วทายว่าคืนนี้ใครจะถูกกำจัด
    for (const p in actions) {
      if (!s.alive[p] && r.dead.includes(actions[p])) up[`private/${p}/hits`] = ((s.priv[p] && s.priv[p].hits) || 0) + 1;
    }
    up[`results/d${d}/night`] = { dead: r.dead, saved: r.saved };
    Object.assign(up, announce(s, `s${d}a`, r.dead.length ? `เช้าวันที่ ${d}: ${names(s, r.dead)} ถูกกำจัดเมื่อคืน` : `เช้าวันที่ ${d}: ไม่มีใครถูกกำจัด${r.saved ? ' หมอยาช่วยไว้ได้' : ''}`));
    await write(phaseUpdate('dawn', up));
  }

  async function resolveVote(s) {
    const d = s.meta.day;
    const r = Rules.resolveVote(s.roles, s.alive, s.votes['d' + d] || {}, s.meta.n, d);
    const up = {};
    for (const p of r.out) up['alive/' + p] = false;
    up[`results/d${d}/vote`] = { out: r.out, roles: r.out.map((p) => s.roles[p]), mad: r.madWins };
    Object.assign(up, announce(s, `s${d}b`, r.out.length ? `ชาวเมืองขับ ${r.out.map((p) => `${names(s, [p])} (${Rules.ROLES[s.roles[p]].name})`).join(', ')} ออกจากเมือง` : 'ไม่มีใครถูกขับออก'));
    await write(phaseUpdate('verdict', up));
  }

  async function finish(team) {
    await write({ winner: { team, day: get().meta.day }, 'meta/phase': 'end', 'meta/endsAt': 0 });
  }

  // ขุนนางเลือกแล้วรู้ผลทันที ไม่ต้องรอเช้า
  async function instantChecks(s) {
    const d = s.meta.day, actions = s.act['n' + d] || {}, up = {};
    for (const p of aliveOf(s, 'noble')) {
      const t = actions[p];
      if (t && s.alive[t] && !(s.priv[p] && s.priv[p].checks && s.priv[p].checks['d' + d])) up[`private/${p}/checks/d${d}`] = { t, e: s.roles[t] === 'enemy' };
    }
    if (Object.keys(up).length) await write(up);
  }

  async function advance(forced) {
    if (busy || !room) return;
    const s = get(), m = s.meta, now = Net.now(), over = forced || now >= m.endsAt;
    const day = m.day;
    if (m.phase === 'reveal') {
      const ready = s.act.r0 || {};
      if (over || Object.keys(s.players).every((p) => ready[p])) await write(phaseUpdate('night'));
    } else if (m.phase === 'night') {
      const a = s.act['n' + day] || {};
      const actors = aliveOf(s).filter((p) => ['enemy', 'doctor', 'noble'].includes(s.roles[p]));
      if (over || (now - m.startedAt > NIGHT_MIN * 1000 && actors.every((p) => a[p]))) await resolveNight(s);
      else await instantChecks(s);
    } else if (m.phase === 'dawn' && over) {
      const w = Rules.winner(s.roles, s.alive);
      if (w) await finish(w); else await write(phaseUpdate('day'));
    } else if (m.phase === 'day' && over) {
      await write(phaseUpdate('vote'));
    } else if (m.phase === 'vote') {
      const v = s.votes['d' + day] || {};
      if (over || aliveOf(s).every((p) => v[p])) await resolveVote(s);
    } else if (m.phase === 'verdict' && over) {
      const res = s.results['d' + day];
      const w = res && res.vote && res.vote.mad ? 'mad' : Rules.winner(s.roles, s.alive);
      if (w) await finish(w); else await write(phaseUpdate('night', { 'meta/day': day + 1 }));
    }
  }
  function tick() {
    if (!room || !room.meta) return;
    const p = room.meta.phase;
    if (p !== 'lobby' && p !== 'end') advance(false).catch((e) => console.error(e));
  }

  return { create, start, stop, close, deal, newGame, skip: () => advance(true), get, SEC };
})();
