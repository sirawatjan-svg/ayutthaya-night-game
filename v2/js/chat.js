// แชทในเกม (เฉพาะห้องที่เลือก "ออนไลน์"): ลานเมือง / แชทลับของศัตรู / ห้องวิญญาณ
// อยู่นอก #play-body เพื่อให้ข้อความที่กำลังพิมพ์ไม่หายตอนจอเกมวาดใหม่
const Chat = (() => {
  const { $, esc } = App;
  const NAME = { town: 'ลานเมือง', enemy: 'แชทลับศัตรู', dead: 'ห้องวิญญาณ' };
  const QUICK = {
    town: ['ฉันสงสัย…', 'ฉันไม่ใช่ศัตรู', 'มีเหตุผลอะไร', 'เห็นด้วย', 'ไม่เห็นด้วย', 'เลือกใครกันดี'],
    enemy: ['คืนนี้เลือก…', 'เห็นด้วย', 'เปลี่ยนคนดีกว่า', 'ตอนเช้าทำเฉยไว้'],
    dead: ['ฉันทายว่าคืนนี้…', 'น่าเสียดายจัง', 'ลุ้นมาก', 'รอบหน้าเอาใหม่'],
  };
  let code = null, pid = null, ctx = {}, unsubs = {}, msgs = {}, seen = {}, tab = 'town', open = false, lastSent = 0, phaseKey = '', picking = null, total = 0;

  function start(roomCode, id) { stop(); code = roomCode; pid = id; }
  function stop() {
    for (const k in unsubs) unsubs[k]();
    unsubs = {}; msgs = {}; seen = {}; code = null; phaseKey = ''; total = 0; tab = 'town'; setOpen(false);
    $('btn-chat').hidden = true;
  }

  const inGame = () => !['lobby', 'end'].includes(ctx.phase);
  function channels() {
    const list = ['town'];
    if (inGame() && ctx.role === 'enemy' && ctx.alive) list.push('enemy');
    if (inGame() && !ctx.alive) list.push('dead');
    return list;
  }
  function closedReason(ch) {
    if (ch === 'enemy') return '';
    if (ch === 'dead') return '';
    if (!inGame()) return '';
    if (!ctx.alive) return 'คุณถูกกำจัดแล้ว อ่านได้อย่างเดียว';
    if (ctx.phase === 'night' || ctx.phase === 'reveal') return 'กลางคืน ลานเมืองเงียบ คุยได้อีกครั้งตอนเช้า';
    return '';
  }

  function subscribe(list) {
    for (const ch of list) {
      if (unsubs[ch]) continue;
      unsubs[ch] = Net.on(`rooms/${code}/chat/${ch}`, (v) => {
        msgs[ch] = Object.values(v || {}).filter((m) => m && m.t).sort((a, b) => a.at - b.at).slice(-80);
        draw();
      });
    }
    for (const ch in unsubs) if (!list.includes(ch)) { unsubs[ch](); delete unsubs[ch]; delete msgs[ch]; }
  }

  // เรียกทุกครั้งที่จอเกมวาดใหม่
  function sync(next) {
    ctx = next;
    if (!code || !ctx.online) { $('btn-chat').hidden = true; setOpen(false); return; }
    const list = channels();
    subscribe(list);
    const k = `${ctx.phase}.${ctx.day}.${ctx.alive}`;
    if (k !== phaseKey) {
      phaseKey = k; picking = null;
      // ช่วงกลางวันเปิดแชทให้เลย ช่วงที่ต้องแตะเลือกให้พับไว้
      if (list.includes('dead')) tab = 'dead';
      else if (ctx.phase === 'night' && list.includes('enemy')) tab = 'enemy';
      else tab = 'town';
      setOpen(ctx.phase === 'day');
    }
    if (!list.includes(tab)) tab = 'town';
    $('btn-chat').hidden = false;
    draw();
  }

  function setOpen(on) {
    open = on;
    $('chat').hidden = !on;
    document.body.classList.toggle('chatting', on);
  }

  const unread = (ch) => (msgs[ch] || []).filter((m) => !m.sys && m.p !== pid && m.at > (seen[ch] || 0)).length;

  function draw() {
    if (!code || !ctx.online) return;
    const list = channels();
    if (open && msgs[tab] && msgs[tab].length) seen[tab] = msgs[tab][msgs[tab].length - 1].at;
    const waiting = list.reduce((a, ch) => a + unread(ch), 0);
    if (waiting > total && !open) Sound.sfx('message');
    total = waiting;
    $('btn-chat').innerHTML = `แชท${waiting ? ` <b>${waiting > 99 ? '99+' : waiting}</b>` : ''}`;
    if (!open) return;
    $('chat-tabs').innerHTML = list.map((ch) => `<button type="button" data-tab="${ch}" aria-pressed="${ch === tab}">${NAME[ch]}${ch !== tab && unread(ch) ? ` <b>${unread(ch)}</b>` : ''}</button>`).join('');
    const box = $('chat-list'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80 || box.dataset.tab !== tab;
    box.dataset.tab = tab;
    box.innerHTML = (msgs[tab] || []).map((m) => {
      if (m.sys) return `<p class="sys">${esc(m.t)}</p>`;
      const who = ctx.players[m.p] || { name: '?' };
      return `<div class="msg${m.p === pid ? ' mine' : ''}">${Avatar.img(who.look, 'head')}<div><b>${esc(who.name)}</b><span>${esc(m.t)}</span></div></div>`;
    }).join('') || '<p class="sys">ยังไม่มีข้อความ แตะประโยคด้านล่างเพื่อเริ่มคุย</p>';
    if (stick) box.scrollTop = box.scrollHeight;
    const why = closedReason(tab);
    $('chat-closed').textContent = why; $('chat-closed').hidden = !why;
    $('chat-form').hidden = $('chat-quick').hidden = !!why;
    if (why) return;
    const names = picking && Object.keys(ctx.players).filter((p) => p !== pid && ctx.players[p].name && (tab === 'dead' || !ctx.aliveMap || ctx.aliveMap[p] !== false));
    const quick = picking
      ? '<button type="button" data-cancel>ยกเลิก</button>' + names.map((p) => `<button type="button" data-say="${esc(picking + ' ' + ctx.players[p].name)}">${esc(ctx.players[p].name)}</button>`).join('')
      : QUICK[tab].map((q) => (q.endsWith('…') ? `<button type="button" data-ask="${q.slice(0, -1)}">${q}</button>` : `<button type="button" data-say="${q}">${q}</button>`)).join('');
    const bar = $('chat-quick');
    if (bar._html !== quick) { bar.innerHTML = bar._html = quick; bar.scrollLeft = 0; }
  }

  async function send(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!t || !code || closedReason(tab)) return false;
    if (Date.now() - lastSent < 1200) { App.toast('ช้าลงนิดนึง'); return false; }
    lastSent = Date.now(); picking = null;
    try { await Net.push(`rooms/${code}/chat/${tab}`, { p: pid, t, at: Net.now() }); Sound.sfx('tap'); return true; }
    catch (e) { App.toast('ส่งข้อความไม่สำเร็จ'); return false; }
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('btn-chat').onclick = () => { setOpen(!open); draw(); if (open) $('chat-list').scrollTop = 1e9; };
    $('chat-close').onclick = () => { setOpen(false); draw(); };
    $('chat').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; picking = null; return draw(); }
      if (b.dataset.ask) { picking = b.dataset.ask; return draw(); }
      if (b.dataset.cancel != null) { picking = null; return draw(); }
      if (b.dataset.say) send(b.dataset.say).then(draw);
    });
    $('chat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('chat-input'), text = input.value;
      if (await send(text)) input.value = '';
    });
    // แป้นพิมพ์มือถือ (โดยเฉพาะ iPhone) บังของที่ตรึงขอบล่าง จึงยกแชทขึ้นตาม
    const vv = window.visualViewport;
    if (vv) {
      const lift = () => { $('chat').style.bottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + 'px'; };
      vv.addEventListener('resize', lift); vv.addEventListener('scroll', lift);
    }
  });

  return { start, stop, sync };
})();
