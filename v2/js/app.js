// ส่วนกลาง: ตัวช่วยวาดหน้าจอ หน้าแรก สร้างห้อง เข้าร่วม และเสียง
const App = (() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = () => (Net.isLocal ? sessionStorage : localStorage); // โหมดทดสอบ: แต่ละแท็บเป็นคนละเครื่อง
  const load = (k) => { try { return JSON.parse(store().getItem(k)); } catch (e) { return null; } };
  const save = (k, v) => { try { v == null ? store().removeItem(k) : store().setItem(k, JSON.stringify(v)); } catch (e) {} };

  const FACTS = [
    'กรุงศรีอยุธยาเป็นราชธานี 417 ปี (พ.ศ. 1893–2310) มีพระมหากษัตริย์ 33 พระองค์ จาก 5 ราชวงศ์',
    'ไพร่ต้องเข้าเวรรับราชการปีละ 6 เดือน เรียกว่า "เข้าเดือนออกเดือน" ใครไม่อยากเข้าเวรต้องส่งส่วยแทน',
    'อยุธยาค้าขายกับจีน ญี่ปุ่น อินเดีย เปอร์เซีย และยุโรป สินค้าออกสำคัญคือข้าว ดีบุก หนังกวาง และไม้ฝาง',
    'พระคลังสินค้าผูกขาดการค้ากับต่างชาติ',
    'กฎหมายตราสามดวงลงโทษไส้ศึกและกบฏหนักที่สุด เพราะความมั่นคงของพระนครสำคัญเหนือสิ่งอื่นใด',
    'หมอหลวงอยุธยารักษาด้วยสมุนไพรตามคัมภีร์แพทย์แผนโบราณ',
    'การเสียกรุงครั้งที่ 1 พ.ศ. 2112 มีสาเหตุส่วนหนึ่งจากไส้ศึกภายในพระนคร',
    'สมเด็จพระนเรศวรมหาราชทรงประกาศอิสรภาพที่เมืองแครง พ.ศ. 2127',
  ];

  const ICON = {
    serf: '<path d="M32 54V26M32 30q-12-2-13-16q12 1 13 16ZM32 30q12-2 13-16q-12 1-13 16ZM32 44q-11-2-12-13q10 1 12 13ZM32 44q11-2 12-13q-10 1-12 13Z"/>',
    doctor: '<path d="M14 32h36q-2 18-18 20q-16-2-18-20ZM24 52h16M38 30L50 10M22 22q4-6 0-12M31 22q4-6 0-12"/>',
    noble: '<circle cx="27" cy="27" r="15"/><path d="M38 38l15 15"/>',
    enemy: '<path d="M46 8L26 36l5 5L52 16l2-9ZM20 34l13 13M25 42L13 54"/>',
    mad: '<path d="M32 32q0-6 6-5t4 8q-4 9-14 6t-9-15q4-13 19-11t17 18q-1 19-23 21"/>',
  };
  const icon = (role, size = 44) => `<span class="ico" style="--c:${Rules.ROLES[role].color};width:${size}px;height:${size}px"><svg viewBox="0 0 64 64">${ICON[role]}</svg></span>`;

  // การ์ดอาชีพ: ตัวละครที่ผู้เล่นแต่งเองถืออุปกรณ์ของอาชีพ (เห็นเฉพาะจอเจ้าของ)
  const roleCard = (role, extra = '', look) => {
    const r = Rules.ROLES[role];
    return `<div class="rolebox"><div class="roleart">${Avatar.img(look, 'role', '', role)}</div><div class="ribbon">${r.name}</div><div class="card role"><p class="big">${icon(role, 46)}<span>${r.ability}</span></p><p class="goal">${r.goal}</p>${extra}</div></div>`;
  };

  // กระดานผู้เล่น: items = [pid], o = {pick:true, sel, badge:{pid:'x'}, alive, sub:{pid:'ข้อความ'}}
  function board(items, players, o = {}) {
    return `<div class="board">${items.map((p) => {
      const pl = players[p] || { name: '?' };
      const dead = o.alive && o.alive[p] === false;
      const tag = o.pick ? 'button' : 'div';
      return `<${tag} class="who${dead ? ' dead' : ''}${o.sel === p ? ' sel' : ''}${o.me === p ? ' me' : ''}${o.cls && o.cls[p] ? ' ' + o.cls[p] : ''}" data-pick="${esc(p)}">${Avatar.img(pl.look, 'head')}<span>${esc(pl.name)}</span>${o.sub && o.sub[p] ? `<em>${o.sub[p]}</em>` : ''}${o.badge && o.badge[p] ? `<b>${o.badge[p]}</b>` : ''}</${tag}>`;
    }).join('')}</div>`;
  }

  // เปลี่ยน DOM เฉพาะเมื่อเนื้อหาเปลี่ยนจริง กันจอกระพริบและกันปุ่มหายตอนกำลังกด
  function paint(el, html) {
    if (el._html === html) return;
    if (!el._html) el.innerHTML = html;
    else { const t = document.createElement('template'); t.innerHTML = html; morphKids(el, t.content); }
    el._html = html;
  }
  const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-pick') || n.id || '' : '');
  function morphKids(from, to) {
    const next = [...to.childNodes];
    next.forEach((n, i) => {
      const o = from.childNodes[i];
      if (!o) return from.appendChild(n);
      if (o.nodeName !== n.nodeName || keyOf(o) !== keyOf(n)) return from.replaceChild(n, o);
      if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
      if (n.id === 'qr') return; // เก็บ QR ที่วาดไว้แล้ว
      for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
      for (const a of n.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
      morphKids(o, n);
    });
    while (from.childNodes.length > next.length) from.lastChild.remove();
  }
  const within = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่')), ms))]);
  const setHash = (h) => history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
  const clock = (end) => { if (!end) return ''; const s = Math.max(0, Math.ceil((end - Net.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const toast = (msg) => { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); };

  // แตะสองครั้งภายใน 3 วินาที = ยืนยัน (ไม่ใช้กล่อง confirm ของเบราว์เซอร์)
  let armed = { key: '', at: 0 };
  const sure = (key, msg) => {
    if (armed.key === key && Date.now() - armed.at < 3000) { armed = { key: '', at: 0 }; return true; }
    armed = { key, at: Date.now() }; toast(msg); return false;
  };

  function help() {
    $('help-roles').innerHTML = Object.keys(Rules.ROLES).map((k) => {
      const r = Rules.ROLES[k];
      return `<div class="help-role">${icon(k, 40)}<p><b style="color:${r.color}">${r.name}</b> ${r.ability}<br><small>${r.goal}</small></p></div>`;
    }).join('');
    $('help').hidden = false;
  }

  // เฉลยตอนจบ: ศัตรูขึ้นก่อน แล้วคนบ้า ขุนนาง แพทย์ ไพร่
  const ORDER = ['enemy', 'mad', 'noble', 'doctor', 'serf'];
  function reveal(items, players, roles, o = {}) {
    const list = items.filter((p) => roles[p]).sort((a, b) => ORDER.indexOf(roles[a]) - ORDER.indexOf(roles[b]));
    const sub = {}, cls = {};
    for (const p of list) { sub[p] = Rules.ROLES[roles[p]].name + (o.extra && o.extra[p] ? o.extra[p] : ''); cls[p] = 'r-' + roles[p]; }
    return board(list, players, Object.assign({}, o, { sub, cls }));
  }

  // สรุปเหตุการณ์ทั้งเกม ใช้คุยกันหลังจบ
  function recap(results, players, roles) {
    const who = (p) => `<b>${esc((players[p] || {}).name || '?')}</b> (${roles[p] ? Rules.ROLES[roles[p]].name : '?'})`;
    const days = Object.keys(results || {}).map((k) => +k.slice(1)).sort((a, b) => a - b);
    if (!days.length) return '';
    return `<div class="card recap"><h2>เกิดอะไรขึ้นบ้าง</h2>${days.map((d) => {
      const n = results['d' + d].night, v = results['d' + d].vote;
      let h = '';
      if (n) h += `<p><span>คืน ${d}</span><i>${(n.dead || []).length ? 'ถูกกำจัด: ' + n.dead.map(who).join(', ') : n.saved ? 'หมอยาช่วยไว้ได้' : 'ไม่มีใครถูกกำจัด'}</i></p>`;
      if (v) h += `<p><span>วัน ${d}</span><i>${(v.out || []).length ? 'ขับออก: ' + v.out.map(who).join(', ') : 'ไม่ได้ขับใครออก'}</i></p>`;
      return h;
    }).join('')}</div>`;
  }

  const buzz = () => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate([150, 80, 150]); };
  // นาฬิกานับถอยหลัง: 5 วินาทีสุดท้ายกระพริบและมีเสียง (speak = เครื่องนี้ออกเสียง)
  function countdown(el, meta, speak) {
    const t = clock(meta.endsAt);
    if (el.textContent === t) return;
    el.textContent = t;
    const left = Math.ceil((meta.endsAt - Net.now()) / 1000);
    const hurry = ['night', 'day', 'vote'].includes(meta.phase) && left > 0 && left <= 5;
    el.classList.toggle('hurry', hurry);
    if (hurry && speak) Sound.sfx('tick');
  }
  const soundLabel = () => { for (const b of document.querySelectorAll('[data-sound]')) b.textContent = Sound.label(); };

  const setSky = (phase) => {
    const mode = ['day', 'vote', 'verdict'].includes(phase) ? 'day' : 'night';
    const wide = innerWidth > innerHeight, key = mode + wide;
    if (document.body.dataset.sky !== key) { document.body.dataset.sky = key; $('sky').style.backgroundImage = Scene.url(mode, wide); }
  };

  // ชวนเพื่อนเข้าห้อง: ใช้หน้าแชร์ของเครื่องถ้ามี ไม่งั้นคัดลอกลิงก์
  async function invite(code) {
    const url = location.origin + location.pathname + '?room=' + code;
    try {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) return await navigator.share({ title: 'ค่ำคืนว้าวุ่น', text: `เข้ามาเล่นด้วยกัน รหัสห้อง ${code}`, url });
      await navigator.clipboard.writeText(url); toast('คัดลอกลิงก์ชวนเพื่อนแล้ว');
    } catch (e) { if (e.name !== 'AbortError') toast('ลิงก์: ' + url); }
  }

  // ---------- หน้าแรก / สร้างห้อง / เข้าร่วม ----------
  let look = null, dayLen = 90, online = false;
  const show = (id) => { for (const v of document.querySelectorAll('.view')) v.hidden = v.id !== id; window.scrollTo(0, 0); };

  const CAST = [
    ['serf', { skin: 1, hair: 0, top: 0, shirt: 4, jong: 3 }],
    ['doctor', { skin: 0, hair: 2, top: 0, shirt: 3, jong: 0 }],
    ['enemy', { skin: 2, hair: 0, top: 0, shirt: 2, jong: 2 }],
    ['noble', { skin: 1, hair: 0, top: 0, shirt: 1, jong: 1 }],
    ['mad', { skin: 2, hair: 1, top: 1, shirt: 0, jong: 4 }],
  ];
  function home() {
    setSky('lobby');
    setHash('');
    Sound.music(null);
    // ฉากอลังการ + ตัวละครครบ 5 อาชีพ (ผังต่างกันตามแนวจอ จัดด้วย CSS)
    Grand.mount($('grand'));
    if (!$('cast').firstChild) $('cast').innerHTML = CAST.map(([role, l], i) => `<figure class="c-${role}" style="animation-delay:-${i * 0.9}s">${Avatar.img(l, 'role', '', role)}<figcaption>${Rules.ROLES[role].name}</figcaption></figure>`).join('');
    const me = load('ayn2-me'), host = load('ayn2-host');
    $('back-row').innerHTML = (host ? `<button class="btn ghost" data-resume="host">กลับไปห้องที่สร้าง ${esc(host.code)}</button>` : '')
      + (me && (!host || host.code !== me.code) ? `<button class="btn ghost" data-resume="me">กลับเข้าห้อง ${esc(me.code)}</button>` : '');
    show('v-home');
  }

  // หน้าแต่งตัว ใช้ร่วมกันทั้งตอนเข้าห้องและตอนแก้ชุดในล็อบบี้
  function drawPicker() {
    $('pick-preview').innerHTML = Avatar.img(look, 'full');
    $('pick-rows').innerHTML = Avatar.ROWS.map(([key, label, list, box]) => `<h3>${label}</h3><div class="opts">${list.map((v, i) => {
      const on = `aria-pressed="${look[key] === i}" data-k="${key}" data-i="${i}"`;
      if (!box) return `<button class="sw" ${on} style="background:${v}" aria-label="${label} ${i + 1}"></button>`;
      return `<button class="pic" ${on}>${Avatar.img(Object.assign({}, look, { [key]: i }), box)}<span>${v}</span></button>`;
    }).join('')}</div>`).join('');
  }

  let editing = null; // {code,pid} เมื่อแก้ชุดในล็อบบี้
  function openJoin(code, edit) {
    editing = edit || null;
    look = Avatar.norm(load('ayn2-look') || Avatar.random());
    setSky('lobby');
    $('join-fields').hidden = !!editing;
    $('join-title').textContent = editing ? 'แก้ชุด' : 'เข้าร่วมเกม';
    $('btn-join-go').textContent = editing ? 'ใช้ชุดนี้' : 'เข้าเมือง';
    if (code) $('join-code').value = code;
    $('join-err').textContent = '';
    drawPicker();
    show('v-join');
  }

  async function submitJoin() {
    save('ayn2-look', look);
    if (editing) {
      const at = `rooms/${editing.code}/players/${editing.pid}`;
      if (await Net.once(at + '/name')) await Net.set(at + '/look', look); // ถูกเอาออกแล้วอย่าสร้างผู้เล่นไร้ชื่อขึ้นมา
      return Play.start(editing.code, editing.pid);
    }
    const code = $('join-code').value.trim(), name = $('join-name').value.trim(), err = $('join-err');
    err.textContent = '';
    if (!/^\d{6}$/.test(code)) { err.textContent = 'กรอกรหัสห้อง 6 หลัก'; return; }
    if (!name) { err.textContent = 'กรอกชื่อก่อน'; return; }
    $('btn-join-go').disabled = true;
    try { Play.start(code, await within(Play.join(code, name, look))); }
    catch (e) { err.textContent = e.message || String(e); }
    $('btn-join-go').disabled = false;
  }

  async function createRoom() {
    const playToo = $('play-too').checked;
    const name = $('host-name').value.trim();
    if (playToo && !name) return toast('ใส่ชื่อของผู้สร้างห้องก่อน');
    $('btn-create-go').disabled = true;
    try {
      const code = await within(Engine.create({ dayLen, online, hostPlays: playToo }));
      save('ayn2-host', { code });
      if (playToo) {
        const myLook = Avatar.norm(load('ayn2-look') || Avatar.random());
        const pid = await Play.join(code, name, myLook);
        Engine.start(code);
        Play.start(code, pid);
      } else Screen.start(code);
    } catch (e) { console.error(e); toast(/permission/i.test(e.message) ? 'ฐานข้อมูลไม่อนุญาต ลองรีเฟรชหน้าแล้วสร้างใหม่' : e.message || String(e)); }
    $('btn-create-go').disabled = false;
  }

  async function resume(kind) {
    await Net.ready();
    if (kind === 'host') {
      const { code } = load('ayn2-host') || {};
      const meta = code && await Net.once(`rooms/${code}/meta`);
      if (!meta || meta.hostUid !== (Net.uid() || 'local')) { save('ayn2-host', null); toast('ห้องนั้นปิดไปแล้ว'); return home(); }
      if (!meta.hostPlays) return Screen.start(code);
      Engine.start(code);
    }
    const me = load('ayn2-me');
    if (me && await Net.once(`rooms/${me.code}/players/${me.pid}`)) return Play.start(me.code, me.pid);
    save('ayn2-me', null); toast('ไม่พบที่นั่งเดิมในห้องนั้น'); home();
  }

  function init() {
    Net.init();
    $('help').addEventListener('click', (e) => { if (e.target.id === 'help' || e.target.closest('[data-close-help]')) $('help').hidden = true; });
    matchMedia('(orientation: portrait)').addEventListener('change', () => { if (!$('v-home').hidden) home(); });
    addEventListener('resize', () => setSky((document.body.dataset.sky || '').startsWith('day') ? 'day' : 'night'));
    document.addEventListener('pointerdown', () => Sound.unlock());
    soundLabel();
    $('btn-go-create').onclick = () => show('v-create');
    $('btn-go-join').onclick = () => openJoin();
    $('btn-create-go').onclick = createRoom;
    $('btn-join-go').onclick = submitJoin;
    $('btn-random').onclick = () => { look = Avatar.random(); drawPicker(); };
    $('play-too').onchange = (e) => { $('host-name-row').hidden = !e.target.checked; };
    document.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sound != null) { Sound.toggle(); soundLabel(); }
      else if (b.dataset.help != null) help();
      else if (b.dataset.invite) invite(b.dataset.invite);
      else if (b.dataset.online) {
        online = b.dataset.online === '1'; dayLen = online ? 150 : 90; // คุยด้วยการพิมพ์ต้องใช้เวลามากกว่า
        for (const x of document.querySelectorAll('[data-online]')) x.setAttribute('aria-pressed', x === b);
        for (const x of document.querySelectorAll('[data-day]')) x.setAttribute('aria-pressed', +x.dataset.day === dayLen);
      }
      else if (b.dataset.home != null) { if (editing) return Play.start(editing.code, editing.pid); home(); }
      else if (b.dataset.resume) resume(b.dataset.resume);
      else if (b.dataset.day) { dayLen = +b.dataset.day; for (const x of document.querySelectorAll('[data-day]')) x.setAttribute('aria-pressed', x === b); }
      else if (b.dataset.k) { Sound.sfx('tap'); look[b.dataset.k] = +b.dataset.i; drawPicker(); }
    });
    // ทางเข้าจากลิงก์/QR ใช้ฟังก์ชันเดียวกับปุ่ม "เข้าร่วม"
    const room = new URLSearchParams(location.search).get('room');
    const me = load('ayn2-me'), host = load('ayn2-host');
    const [, kind, hashCode] = location.hash.match(/^#([hp])(\d{6})$/) || [];
    if (kind === 'h' && host && host.code === hashCode) { home(); setHash('h' + hashCode); resume('host'); }
    else if (kind === 'p' && me && me.code === hashCode) { home(); setHash('p' + hashCode); resume('me'); }
    else if (/^\d{6}$/.test(room || '')) { if (me && me.code === room) { home(); resume('me'); } else openJoin(room); }
    else home();
  }
  document.addEventListener('DOMContentLoaded', init);

  return { $, esc, load, save, icon, roleCard, board, reveal, paint, clock, toast, sure, help, recap, setHash, buzz, countdown, setSky, show, home, openJoin, FACTS };
})();
