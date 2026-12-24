// จอผู้เล่น (มือถือ) — อ่านเฉพาะข้อมูลที่ผู้เล่นควรรู้: ไม่โหลดอาชีพของคนอื่นจนกว่าจะจบเกม
const Play = (() => {
  const { $, esc, board, reveal, paint, toast, roleCard, sure, recap, countdown } = App;
  let code, pid, R, s = {}, unsubs = [], timer = null, sel = null, key = '', lastPhase = '', seen = false, allRoles = null, cued = '';

  async function join(roomCode, name, look) {
    await Net.ready();
    const base = 'rooms/' + roomCode;
    const meta = await Net.once(base + '/meta');
    if (!meta || meta.v !== 2) throw new Error('ไม่พบห้องนี้ ตรวจรหัสอีกครั้ง');
    const players = (await Net.once(base + '/players')) || {};
    const same = Object.keys(players).find((p) => (players[p].name || '').trim().toLowerCase() === name.trim().toLowerCase());
    // จบรอบแล้ว (end) ให้คนใหม่เข้ามารอรอบหน้าได้
    if (meta.phase !== 'lobby' && (same || meta.phase !== 'end')) {
      if (!same) throw new Error('เกมเริ่มแล้ว ถ้าหลุดออกมา ให้พิมพ์ชื่อเดิมให้ตรง');
      App.save('ayn2-me', { code: roomCode, pid: same });
      return same;
    }
    if (same) throw new Error('มีคนใช้ชื่อนี้แล้ว');
    if (Object.keys(players).length >= Rules.MAX_PLAYERS) throw new Error('ห้องเต็มแล้ว');
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await Net.set(`${base}/players/${id}`, { name: name.trim().slice(0, 14), look, at: Net.now() });
    App.save('ayn2-me', { code: roomCode, pid: id });
    return id;
  }

  function stop() { unsubs.forEach((f) => f()); unsubs = []; clearInterval(timer); Sound.music(null); Chat.stop(); }

  function start(roomCode, id) {
    stop();
    code = roomCode; pid = id; R = 'rooms/' + code; s = {}; key = ''; lastPhase = ''; allRoles = null; sel = null;
    $('play-body')._html = null;
    const on = (path, name) => unsubs.push(Net.on(`${R}/${path}`, (v) => { s[name] = v; render(); }));
    on('meta', 'meta'); on('players', 'players'); on('alive', 'alive'); on(`roles/${pid}`, 'role'); on(`private/${pid}`, 'priv');
    on('act', 'act'); on('votes', 'votes'); on('results', 'results'); on('winner', 'winner');
    timer = setInterval(tickClock, 500);
    App.show('v-play');
    Chat.start(code, pid);
    App.setHash(((App.load('ayn2-host') || {}).code === code ? 'h' : 'p') + code);
    render();
  }

  const isHost = () => (s.meta && s.meta.hostPlays && (App.load('ayn2-host') || {}).code === code);
  const alive = () => !s.alive || s.alive[pid] !== false;
  const ids = () => Object.keys(s.players || {}).filter((p) => s.players[p].name).sort((a, b) => (s.players[a].at || 0) - (s.players[b].at || 0));
  const living = () => ids().filter((p) => !s.alive || s.alive[p] !== false);
  const name = (p) => esc((s.players[p] || {}).name || '?');

  function tickClock() {
    const m = s.meta; if (!m) return;
    countdown($('play-clock'), m, isHost());
    $('play-stall').hidden = !(m.endsAt && Net.now() - m.endsAt > 8000);
  }

  const PHASE = { lobby: 'รอเริ่มเกม', reveal: 'รับอาชีพ', night: 'กลางคืน', dawn: 'รุ่งเช้า', day: 'กลางวัน', vote: 'ลงมติ', verdict: 'ผลการลงมติ', end: 'จบเกม' };

  // สิ่งที่เปิดดูตอนกดค้าง: อาชีพ เพื่อนร่วมฝ่าย และผลสืบ
  function secret() {
    const role = s.role; if (!role) return '';
    let extra = '';
    const mates = s.priv && s.priv.mates ? Object.keys(s.priv.mates) : [];
    if (role === 'enemy') extra += `<p class="mates">พวกเดียวกัน: ${mates.length ? mates.map(name).join(', ') : 'ไม่มี มีคุณคนเดียว'}</p>`;
    if (role === 'noble') {
      const c = (s.priv && s.priv.checks) || {};
      extra += `<div class="checks">${Object.keys(c).map((d) => `<p>คืน ${d.slice(1)}: ${name(c[d].t)} — <b class="${c[d].e ? 'bad' : 'good'}">${c[d].e ? 'เป็นศัตรู' : 'ไม่ใช่ศัตรู'}</b></p>`).join('') || '<p>ยังไม่ได้สืบใคร</p>'}</div>`;
    }
    return roleCard(role, extra, (s.players[pid] || {}).look);
  }

  function pickScreen(title, hint, targets, button, opts = {}) {
    if (sel && !targets.includes(sel)) sel = null;
    return `<h2 class="q">${title}</h2>${hint ? `<p class="hint">${hint}</p>` : ''}${board(targets, s.players, Object.assign({ pick: true, sel, me: pid }, opts))}
      <div class="stick"><button class="btn gold" data-act="${button}" ${sel ? '' : 'disabled'}>${sel ? 'ยืนยัน: ' + name(sel) : 'แตะเลือกหนึ่งคน'}</button></div>`;
  }
  const note = (title, text = '') => `<div class="card"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}</div>`;

  const gone = () => '<div class="card gone"><h2>คุณถูกกำจัดแล้ว</h2><p>ห้ามบอกใบ้เพื่อนนะ<br>คืนต่อไปทายได้ว่าใครจะโดน สะสมแต้มได้</p></div>';

  function body() {
    const m = s.meta, me = s.players[pid], d = m.day, res = (s.results && s.results['d' + d]) || {};
    const role = s.role;
    if (m.phase === 'lobby') {
      let host = '';
      if (isHost()) {
        const n = ids().length; // เครื่องผู้สร้างห้องที่เล่นด้วย
        host = `<div class="ribbon">ประตูเมือง</div><div class="card"><p>ให้เพื่อนสแกนหรือใส่รหัสนี้</p><div class="code">${code}</div><div id="qr"></div>
          <button class="btn gold" data-act="deal" ${n >= Rules.MIN_PLAYERS ? '' : 'disabled'}>${n >= Rules.MIN_PLAYERS ? 'เริ่มเกม' : `ต้องมีอย่างน้อย ${Rules.MIN_PLAYERS} คน (ตอนนี้ ${n})`}</button></div>`;
      }
      return `${host}<div class="myself">${Avatar.img(me.look, 'full')}<h2>${esc(me.name)}</h2><button class="btn ghost" data-act="edit">แก้ชุด</button> <button class="btn ghost" data-help>วิธีเล่น</button> <button class="btn ghost" data-sound>${Sound.label()}</button>${m.online ? `<br><button class="btn gold" data-invite="${code}">ชวนเพื่อน · รหัส ${code}</button>` : ''}</div>
        <p class="hint">ชาวเมืองมาแล้ว ${ids().length} คน${isHost() ? ' · แตะสองครั้งเพื่อเอาคนอื่นออก' : ''}</p>${board(ids(), s.players, { me: pid, pick: isHost() })}
        <p class="center"><button class="link leave" data-act="${isHost() ? 'close' : 'leave'}">${isHost() ? 'ปิดห้อง' : 'ออกจากห้อง'}</button></p>`;
    }
    if (!role && m.phase !== 'end') return note('รอรอบหน้า', 'รอบนี้เริ่มไปแล้ว ดูบนจอผู้สร้างห้องได้');
    if (m.phase === 'reveal') {
      const ready = s.act && s.act.r0 && s.act.r0[pid];
      if (!seen && !ready) return `<button class="card flip" data-act="flip"><i class="moonmark"></i><h2>อาชีพของคุณ</h2><p>ดูคนเดียว อย่าให้ใครเห็น<br>แตะเพื่อเปิด</p></button>`;
      return ready ? note('รับทราบแล้ว', 'รอเพื่อน ๆ… กดค้างปุ่มด้านบนเพื่อดูอาชีพอีกครั้ง') : secret() + '<button class="btn gold" data-act="ready">จำได้แล้ว</button>';
    }
    if (m.phase === 'night') {
      const acts = (s.act && s.act['n' + d]) || {}, mine = acts[pid];
      if (!alive()) return mine ? note('ทายแล้ว', `คุณทายว่า ${name(mine)}`) : pickScreen('คืนนี้ใครจะถูกกำจัด', 'คุณถูกกำจัดแล้ว ทายเล่นสะสมแต้มได้', living(), 'night');
      if (mine) {
        const c = role === 'noble' && s.priv && s.priv.checks && s.priv.checks['d' + d];
        return c ? note(`${name(c.t)} <b class="${c.e ? 'bad' : 'good'}">${c.e ? 'เป็นศัตรู' : 'ไม่ใช่ศัตรู'}</b>`, 'จำไว้ แล้วหาวิธีบอกชาวเมืองตอนเช้า') : note('เรียบร้อย', 'หลับตารอรุ่งเช้า…');
      }
      let targets = living(), opts = {};
      if (role === 'enemy') {
        const mates = Object.keys((s.priv && s.priv.mates) || {});
        targets = targets.filter((p) => p !== pid && !mates.includes(p));
        const badge = {};
        for (const q of mates) if (acts[q]) badge[acts[q]] = (badge[acts[q]] || 0) + 1;
        opts.badge = badge;
      } else if (role !== 'doctor') targets = targets.filter((p) => p !== pid);
      const hint = { enemy: 'ตัวเลขคือจำนวนพวกของคุณที่เลือกคนนั้น', doctor: 'เลือกตัวเองได้', noble: 'จะรู้ผลทันที', serf: 'จดไว้ในใจ ไม่มีผลกับเกม', mad: 'จดไว้ในใจ ไม่มีผลกับเกม' }[role];
      return pickScreen(Rules.ROLES[role].night + '?', hint, targets, 'night', opts);
    }
    if (m.phase === 'dawn') {
      const night = res.night || {}, dead = night.dead || [];
      let h = dead.includes(pid) ? gone() : '';
      h += dead.length ? `<div class="card"><h2>เมื่อคืนมีผู้ถูกกำจัด</h2><div class="fallen" data-stamp="สิ้นชีพ">${board(dead, s.players)}</div></div>`
        : `<div class="card ${night.saved ? 'saved' : ''}"><h2>ไม่มีใครถูกกำจัด</h2><p>${night.saved ? 'หมอยาช่วยชีวิตไว้ได้ทัน' : 'คืนนี้เงียบสงบ'}</p></div>`;
      return h;
    }
    if (m.phase === 'day') {
      return `${note('คุยกันหาตัวศัตรู', (alive() ? (m.online ? 'พิมพ์คุยกันในปุ่ม “แชท” ด้านบน' : 'ใครมีพิรุธ เดี๋ยวจะได้ลงมติ') : 'คุณถูกกำจัดแล้ว ฟังอย่างเดียว ห้ามบอกใบ้') + `<br>รอบนี้มีศัตรูทั้งหมด ${Rules.setup(m.n).enemy} คน`)}${board(ids(), s.players, { alive: s.alive, me: pid })}<p class="fact">เกร็ดกรุงศรี: ${App.FACTS[(d - 1) % App.FACTS.length]}</p>`;
    }
    if (m.phase === 'vote') {
      const v = (s.votes && s.votes['d' + d]) || {}, badge = {}, sub = {};
      for (const q in v) badge[v[q]] = (badge[v[q]] || 0) + 1;
      for (const q in v) sub[q] = 'เลือก ' + name(v[q]);
      if (!alive() || v[pid]) return `${note(v[pid] ? 'ลงมติแล้ว' : 'กำลังลงมติ', v[pid] ? `คุณเลือก ${name(v[pid])}` : 'คุณถูกกำจัดแล้ว จึงลงมติไม่ได้')}${board(living(), s.players, { badge, sub, me: pid })}`;
      return pickScreen('จะขับใครออกจากเมือง?', 'ทุกคนเห็นว่าใครเลือกใคร', living().filter((p) => p !== pid), 'vote', { badge });
    }
    if (m.phase === 'verdict') {
      const vote = res.vote || {}, out = vote.out || [];
      if (!out.length) return note('ไม่มีใครถูกขับออก', 'ไม่มีใครลงมติ');
      const sub = {}; out.forEach((p, i) => { sub[p] = Rules.ROLES[vote.roles[i]].name; });
      return `${out.includes(pid) ? gone() : ''}<div class="card"><h2>ชาวเมืองขับออก</h2><div class="fallen" data-stamp="ขับออก">${board(out, s.players, { sub })}</div></div>`;
    }
    // จบเกม
    const w = s.winner; if (!w || !allRoles) return note('กำลังสรุปผล…');
    const won = w.team === Rules.ROLES[role || 'serf'].team;
    const hits = (s.priv && s.priv.hits) || 0;
    return `<div class="ribbon">${WIN[w.team]}</div><div class="card win"><p>${role ? (won ? 'ฝ่ายของคุณชนะ' : 'ฝ่ายของคุณแพ้') : ''}${hits ? ` · ทายถูก ${hits} ครั้ง` : ''}</p></div>
      ${reveal(ids(), s.players, allRoles, { me: pid })}
      ${isHost() ? '<button class="btn gold" data-act="again">เล่นอีกรอบ</button>' : '<p class="hint">รอผู้สร้างห้องเริ่มรอบใหม่</p>'}
      ${recap(s.results, s.players, allRoles)}
      <p class="center"><button class="link leave" data-act="${isHost() ? 'close' : 'leave'}">${isHost() ? 'ปิดห้อง' : 'ออกจากห้อง'}</button></p>`;
  }
  const WIN = { town: 'ชาวเมืองชนะ', enemy: 'ศัตรูชนะ', mad: 'คนบ้าชนะ' };

  function render() {
    const m = s.meta;
    if (m === null && key) { stop(); toast('ห้องถูกปิดแล้ว'); App.save('ayn2-me', null); return App.home(); }
    if (!m || !s.players) return;
    if (!s.players[pid]) { if (key) { stop(); App.save('ayn2-me', null); toast('คุณถูกนำออกจากห้อง'); App.openJoin(code); } return; }
    const k = `${m.game}.${m.phase}.${m.day}`;
    if (k !== key) {
      key = k; sel = null;
      if (m.phase === 'lobby' || m.phase === 'reveal') { allRoles = null; seen = false; }
    }
    if (m.phase !== lastPhase) {
      if (lastPhase) {
        Fx.curtain(m.phase);
        if (m.phase !== 'end') Sound.sfx(m.phase);
        if (['night', 'vote'].includes(m.phase) && alive()) App.buzz();
      }
      lastPhase = m.phase;
    }
    if (m.phase === 'end' && !allRoles) Net.once(R + '/roles').then((r) => { if (r && s.meta && s.meta.phase === 'end') { allRoles = r; render(); } });
    App.setSky(m.phase);
    // เพลงดังเฉพาะเครื่องผู้สร้างห้อง มือถือคนอื่นมีแค่เสียงเอฟเฟกต์สั้น ๆ
    Sound.music(isHost() && m.phase !== 'end' ? (m.phase === 'vote' ? 'vote' : ['day', 'verdict'].includes(m.phase) ? 'day' : 'night') : null);
    // เฉลยผลครั้งเดียวต่อช่วง: เสียงคนตาย/หมอช่วย/แพ้ชนะ + กลีบโปรย
    const res = s.results && s.results['d' + m.day];
    const cue = m.phase === 'dawn' && res && res.night ? ((res.night.dead || []).length ? 'death' : res.night.saved ? 'saved' : null)
      : m.phase === 'end' && s.winner && allRoles && s.role ? (s.winner.team === Rules.ROLES[s.role].team ? 'win' : 'lose') : null;
    if (cue && cued !== k + cue) { cued = k + cue; setTimeout(() => Sound.sfx(cue), 700); if (cue === 'win') Fx.petals(); }
    $('play-phase').textContent = PHASE[m.phase] + (m.day && !['end', 'lobby', 'reveal'].includes(m.phase) ? ` · ${m.phase === 'night' ? 'คืน' : 'วัน'}ที่ ${m.day}` : '');
    $('btn-peek').hidden = !s.role || m.phase === 'lobby';
    $('play-dead').hidden = alive() || m.phase === 'lobby' || m.phase === 'end';
    $('host-bar').hidden = !isHost() || ['lobby', 'end'].includes(m.phase);
    paint($('play-body'), body());
    Chat.sync({ online: !!m.online, phase: m.phase, day: m.day, role: s.role, alive: alive(), aliveMap: s.alive, players: s.players });
    const qr = $('qr');
    if (qr && !qr.firstChild && window.QRCode) new QRCode(qr, { text: location.origin + location.pathname + '?room=' + code, width: 160, height: 160 });
    tickClock();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('play-body').addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pick) {
        const p = b.dataset.pick;
        if (s.meta.phase === 'lobby') { if (p !== pid && sure('kick' + p, 'แตะอีกครั้งเพื่อเอาออกจากห้อง')) Net.remove(`${R}/players/${p}`); return; }
        Sound.sfx('tap'); sel = p; return render();
      }
      const act = b.dataset.act; if (!act) return;
      const m = s.meta;
      if (act === 'flip') { seen = true; Sound.sfx('reveal'); return render(); }
      if (act === 'edit') { stop(); return App.openJoin(code, { code, pid }); }
      if (act === 'deal') return Engine.deal();
      if (act === 'again') return Engine.newGame();
      if (act === 'leave') {
        if (!sure('leave', 'แตะอีกครั้งเพื่อออกจากห้อง')) return;
        stop(); App.save('ayn2-me', null); await Net.remove(`${R}/players/${pid}`); return App.home();
      }
      if (act === 'close') {
        if (!sure('close', 'แตะอีกครั้งเพื่อปิดห้อง ทุกคนจะออกจากเกม')) return;
        stop(); App.save('ayn2-me', null); await Engine.close(); return App.home();
      }
      try {
        if (act === 'ready') await Net.set(`${R}/act/r0/${pid}`, 'ok');
        else if (act === 'night' && sel) await Net.set(`${R}/act/n${m.day}/${pid}`, sel);
        else if (act === 'vote' && sel) await Net.set(`${R}/votes/d${m.day}/${pid}`, sel);
        Sound.sfx('send'); sel = null;
      } catch (err) { toast('ส่งไม่สำเร็จ ลองอีกครั้ง'); }
    });
    // กดค้างเพื่อดูความลับ ปล่อยแล้วซ่อน
    const peek = $('peek'), btn = $('btn-peek');
    const close = () => { peek.hidden = true; peek.innerHTML = ''; };
    btn.addEventListener('pointerdown', () => { peek.innerHTML = secret(); peek.hidden = false; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, close));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    $('btn-skip-play').onclick = () => { if (sure('skip', 'แตะอีกครั้งเพื่อข้ามเวลา')) Engine.skip(); };
    $('btn-abort-play').onclick = () => { if (sure('abort', 'แตะอีกครั้งเพื่อยกเลิกรอบนี้')) Engine.newGame(); };
  });

  return { join, start, stop };
})();
