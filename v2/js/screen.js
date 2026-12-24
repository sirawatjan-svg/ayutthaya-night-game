// จอผู้สร้างห้องที่ไม่ได้เล่น (ฉายโปรเจกเตอร์) — ไม่แสดงอาชีพของใครจนกว่าจะจบเกม
const Screen = (() => {
  const { $, board, reveal, paint, sure, recap, countdown } = App;
  let code = null, lastPhase = '', cued = '';
  const PHASE = { lobby: 'รอชาวเมืองมาถึง', reveal: 'รับอาชีพ', night: 'ราตรีมาเยือน', dawn: 'รุ่งเช้า', day: 'กลางวัน — คุยกันหาศัตรู', vote: 'ลงมติ', verdict: 'ผลการลงมติ', end: 'จบเกม' };
  const WIN = { town: 'ชาวเมืองชนะ', enemy: 'ศัตรูชนะ', mad: 'คนบ้าชนะ' };

  function start(roomCode) {
    code = roomCode; lastPhase = ''; $('screen-body')._html = null;
    App.show('v-screen');
    App.setHash('h' + code);
    Engine.start(code, render);
    clearInterval(start._t);
    start._t = setInterval(() => countdown($('screen-clock'), Engine.get().meta, true), 250);
  }

  function body(s) {
    const m = s.meta, ids = Object.keys(s.players).sort((a, b) => (s.players[a].at || 0) - (s.players[b].at || 0)), n = ids.length, d = m.day;
    const res = s.results['d' + d] || {};
    if (m.phase === 'lobby') {
      const c = n >= Rules.MIN_PLAYERS ? Rules.setup(n) : null;
      return `<div class="lobby"><div><div class="ribbon">ประตูเมือง</div><div class="card join"><p>สแกนหรือใส่รหัส</p><div class="code">${code}</div><div id="qr" title="แตะเพื่อขยาย"></div><p class="small">แตะ QR เพื่อขยายเต็มจอ</p>
        <button class="btn gold" data-act="deal" ${c ? '' : 'disabled'}>${c ? `เริ่มเกม (${n} คน)` : `ต้องมีอย่างน้อย ${Rules.MIN_PLAYERS} คน`}</button>
        ${c ? `<p class="mix">${Object.keys(c).filter((r) => c[r]).map((r) => `${Rules.ROLES[r].name} ${c[r]}`).join(' · ')}</p>` : ''}
        <p class="row"><button class="link" data-invite="${code}">คัดลอกลิงก์</button> <button class="link" data-help>วิธีเล่น</button> <button class="link leave" data-act="close">ปิดห้อง</button></p></div></div>
        <div><p class="hint">ชาวเมืองมาแล้ว ${n} คน${n ? ' · แตะสองครั้งเพื่อเอาออก' : ''}</p>${board(ids, s.players, { pick: true })}</div></div>`;
    }
    const everyone = () => board(ids, s.players, { alive: s.alive });
    // ห้องออนไลน์: ครูเห็นข้อความล่าสุดในลานเมืองบนจอ
    const feed = () => {
      if (!m.online) return '';
      const list = Object.values(s.chat).filter((c) => c && c.t).sort((a, b) => a.at - b.at).slice(-4);
      return `<div class="feed">${list.map((c) => (c.sys ? `<p class="sys">${App.esc(c.t)}</p>` : `<p><b>${App.esc((s.players[c.p] || {}).name || '?')}</b> ${App.esc(c.t)}</p>`)).join('') || '<p class="sys">รอข้อความจากชาวเมือง</p>'}</div>`;
    };
    const living = ids.filter((p) => s.alive[p]);
    const big = (t, sub = '') => `<h2 class="big-title">${t}</h2>${sub ? `<p class="big-sub">${sub}</p>` : ''}`;
    if (m.phase === 'reveal') { const r = Object.keys(s.act.r0 || {}).length; return big('ดูอาชีพในมือถือของตัวเอง', `รับทราบแล้ว ${r} / ${n} คน`) + everyone(); }
    if (m.phase === 'night') return big('ทุกคนก้มดูมือถือของตัวเอง', `ชาวเมืองที่ยังอยู่ ${living.length} คน`) + everyone();
    if (m.phase === 'dawn') {
      const night = res.night || {}, dead = night.dead || [];
      return dead.length ? big('เมื่อคืนมีผู้ถูกกำจัด') + `<div class="fallen stage-board" data-stamp="สิ้นชีพ">${board(dead, s.players)}</div>` : big('ไม่มีใครถูกกำจัด', night.saved ? 'หมอยาช่วยชีวิตไว้ได้ทัน' : 'คืนนี้เงียบสงบ');
    }
    if (m.phase === 'day') return big(`เหลือคนในเมือง ${living.length} คน`, `รอบนี้มีศัตรูทั้งหมด ${Rules.setup(m.n).enemy} คน<br>เกร็ดกรุงศรี: ` + '' + App.FACTS[(d - 1) % App.FACTS.length]) + feed() + everyone();
    if (m.phase === 'vote') {
      const v = s.votes['d' + d] || {}, badge = {};
      for (const q in v) badge[v[q]] = (badge[v[q]] || 0) + 1;
      return big('เลือกคนที่จะขับออกจากเมือง', `ลงมติแล้ว ${Object.keys(v).length} / ${living.length} คน`) + feed() + board(living, s.players, { badge });
    }
    if (m.phase === 'verdict') {
      const vote = res.vote || {}, out = vote.out || [];
      if (!out.length) return big('ไม่มีใครถูกขับออก');
      const sub = {}; out.forEach((p, i) => { sub[p] = Rules.ROLES[vote.roles[i]].name; });
      return big('ชาวเมืองขับออก') + `<div class="fallen stage-board" data-stamp="ขับออก">${board(out, s.players, { sub })}</div>`;
    }
    const w = (Engine.get().winner) || null;
    const team = w || Rules.winner(s.roles, s.alive) || (res.vote && res.vote.mad ? 'mad' : null);
    const extra = {}; for (const p in s.roles) if (s.priv[p] && s.priv[p].hits) extra[p] = ` · ทายถูก ${s.priv[p].hits}`;
    return `<h2 class="big-title">${WIN[team] || 'จบเกม'}</h2>${reveal(ids, s.players, s.roles, { extra })}<button class="btn gold wide" data-act="again">เล่นอีกรอบ (คนเดิมอยู่ในห้อง)</button>${recap(s.results, s.players, s.roles)}<p class="center"><button class="link leave" data-act="close">ปิดห้อง</button></p>`;
  }

  // ขยายรูปผู้เล่นให้ใหญ่ที่สุดที่ยังเห็นครบในจอเดียว เด็กหลังห้องจะได้อ่านชื่อออก
  function fit() {
    for (const b of $('screen-body').querySelectorAll('.board')) {
      const n = b.children.length; if (!n) continue;
      const big = !!b.closest('.stage-board'), end = Engine.get().meta.phase === 'end';
      const W = b.clientWidth, H = innerHeight - (b.getBoundingClientRect().top + scrollY) - (end ? 86 : 20);
      let t = big ? 250 : 200;
      for (; t > 72; t -= 2) {
        const cols = Math.floor((W + 8) / (t + 8));
        if (Math.ceil(n / cols) * (t * 1.22 + (end || big ? 48 : 30) + 8) <= H) break;
      }
      b.style.setProperty('--tile', t + 'px');
    }
  }

  function render(room) {
    if (!room || !room.meta) return;
    const s = Engine.get(), m = s.meta;
    if (m.phase !== lastPhase) { if (lastPhase) { if (m.phase !== 'end') Sound.sfx(m.phase); Fx.curtain(m.phase); } lastPhase = m.phase; }
    Sound.music(m.phase === 'end' ? null : m.phase === 'vote' ? 'vote' : ['day', 'verdict'].includes(m.phase) ? 'day' : 'night');
    const res = s.results['d' + m.day];
    const cue = m.phase === 'dawn' && res && res.night ? ((res.night.dead || []).length ? 'death' : res.night.saved ? 'saved' : null) : m.phase === 'end' && s.winner ? 'win' : null;
    const k = `${m.game}.${m.day}.${cue}`;
    if (cue && cued !== k) { cued = k; setTimeout(() => Sound.sfx(cue), 700); if (cue === 'win') Fx.petals(); }
    App.setSky(m.phase);
    $('screen-phase').textContent = PHASE[m.phase] + (m.day && !['lobby', 'end', 'reveal'].includes(m.phase) ? ` · ${m.phase === 'night' ? 'คืน' : 'วัน'}ที่ ${m.day}` : '');
    $('screen-code').textContent = m.phase === 'lobby' ? '' : 'รหัสห้อง ' + code;
    $('btn-skip-screen').hidden = $('btn-abort-screen').hidden = ['lobby', 'end'].includes(m.phase);
    paint($('screen-body'), body(s));
    const qr = $('screen-body').querySelector('#qr');
    if (qr && !qr.firstChild && window.QRCode) new QRCode(qr, { text: location.origin + location.pathname + '?room=' + code, width: 640, height: 640 });
    fit();
  }

  addEventListener('resize', () => { if (code && !$('v-screen').hidden) fit(); });
  document.addEventListener('DOMContentLoaded', () => {
    $('screen-body').addEventListener('click', (e) => {
      const q = e.target.closest('#qr'); if (q) return q.classList.toggle('zoom');
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.act === 'deal') return Engine.deal();
      if (b.dataset.act === 'again') return Engine.newGame();
      if (b.dataset.act === 'close') {
        if (!sure('close', 'แตะอีกครั้งเพื่อปิดห้อง ทุกคนจะออกจากเกม')) return;
        clearInterval(start._t); Sound.music(null); Engine.close().then(App.home); return;
      }
      const p = b.dataset.pick;
      if (p && Engine.get().meta.phase === 'lobby') {
        if (sure('kick' + p, 'แตะอีกครั้งเพื่อเอาออกจากห้อง')) Net.remove(`rooms/${code}/players/${p}`);
      }
    });
    $('btn-skip-screen').onclick = () => { if (sure('skip', 'แตะอีกครั้งเพื่อข้ามเวลา')) Engine.skip(); };
    $('btn-abort-screen').onclick = () => { if (sure('abort', 'แตะอีกครั้งเพื่อยกเลิกรอบนี้')) Engine.newGame(); };
  });
  return { start };
})();
