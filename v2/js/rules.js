// กติกาของเกมทั้งหมดอยู่ไฟล์นี้ที่เดียว — ฟังก์ชันล้วน ไม่แตะ DOM/Firebase (ใช้ได้ทั้งในเกมและใน test/sim.js)
(function (root) {
  const ROLES = {
    serf:   { name: 'ไพร่',   color: '#c9b08a', team: 'town',  ability: 'โหวตหาศัตรูตอนเช้า',               goal: 'ชนะเมื่อศัตรูหมด',       night: 'ใครน่าสงสัยที่สุด' },
    doctor: { name: 'แพทย์',  color: '#3fbf85', team: 'town',  ability: 'รักษาได้คืนละ 1 คน',                goal: 'ชนะเมื่อศัตรูหมด',       night: 'จะรักษาใคร' },
    noble:  { name: 'ขุนนาง', color: '#e0a24a', team: 'town',  ability: 'สืบได้คืนละ 1 คน ว่าเป็นศัตรูไหม', goal: 'ชนะเมื่อศัตรูหมด',       night: 'จะสืบใคร' },
    enemy:  { name: 'ศัตรู',   color: '#e0454f', team: 'enemy', ability: 'เลือกกำจัดคืนละ 1 คน',              goal: 'ชนะเมื่อมีจำนวนเท่าชาวเมือง', night: 'จะกำจัดใคร' },
    mad:    { name: 'คนบ้า',  color: '#a97ad8', team: 'mad',   ability: 'ทำให้ตัวเองถูกโหวตออก',             goal: 'ชนะถ้าได้เสียงโหวตมากสุด (ตั้งแต่วันที่ 2)', night: 'ใครน่าสงสัยที่สุด' },
  };
  const MIN_PLAYERS = 4, MAX_PLAYERS = 40, MAD_FROM_DAY = 2;

  // จำนวนอาชีพตามจำนวนคน (ปรับจากผลจำลองใน test/sim.js)
  function setup(n) {
    const enemy = n <= 5 ? 1 : n <= 9 ? 2 : n <= 15 ? 3 : n <= 19 ? 4 : n <= 23 ? 5 : n <= 27 ? 6 : n <= 31 ? 7 : n <= 35 ? 8 : 9;
    const doctor = n >= 24 ? 2 : 1;
    const noble = n < 5 ? 0 : n >= 16 ? 2 : 1;
    const mad = n >= 7 ? 1 : 0;
    return { enemy, doctor, noble, mad, serf: n - enemy - doctor - noble - mad };
  }
  // ห้องใหญ่: ออกพร้อมกันได้มากขึ้น เพื่อให้จบทันคาบ
  const killsPerNight = (n) => (n >= 22 ? 2 : 1);
  const votesOutPerDay = (n) => (n >= 30 ? 3 : n >= 16 ? 2 : 1);

  function shuffle(a, rnd = Math.random) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function deal(pids, rnd) {
    const c = setup(pids.length), bag = [];
    for (const r in c) for (let i = 0; i < c[r]; i++) bag.push(r);
    shuffle(bag, rnd);
    return Object.fromEntries(pids.map((p, i) => [p, bag[i]]));
  }
  // นับคะแนน: เอาผู้ได้เสียงมากสุด k คน (เสมอกัน = สุ่ม)
  function topK(picks, k, rnd) {
    const tally = {};
    for (const t of picks) tally[t] = (tally[t] || 0) + 1;
    const order = shuffle(Object.keys(tally), rnd).sort((a, b) => tally[b] - tally[a]);
    return { top: order.slice(0, k), tally };
  }
  const aliveList = (roles, alive) => Object.keys(roles).filter((p) => alive[p]);

  function winner(roles, alive) {
    const list = aliveList(roles, alive);
    const e = list.filter((p) => roles[p] === 'enemy').length;
    if (e === 0) return 'town';
    if (e >= list.length - e) return 'enemy';
    return null;
  }

  // actions: { pid: targetPid } ของคืนนั้น (นับเฉพาะคนที่ยังรอดและเลือกเป้าที่ยังรอด)
  function resolveNight(roles, alive, actions, n, rnd) {
    const of = (r) => aliveList(roles, alive).filter((p) => roles[p] === r);
    const pick = (p) => (actions[p] && alive[actions[p]] ? actions[p] : null);
    const attacks = of('enemy').map(pick).filter((t) => t && roles[t] !== 'enemy');
    const targets = topK(attacks, killsPerNight(n), rnd).top;
    const protect = new Set(of('doctor').map(pick).filter(Boolean));
    const checks = of('noble').map((p) => ({ by: p, target: pick(p) })).filter((c) => c.target)
      .map((c) => ({ ...c, isEnemy: roles[c.target] === 'enemy' }));
    return { targets, dead: targets.filter((t) => !protect.has(t)), saved: targets.filter((t) => protect.has(t)).length, checks };
  }

  function resolveVote(roles, alive, votes, n, day, rnd) {
    const picks = aliveList(roles, alive).map((p) => votes[p]).filter((t) => t && alive[t]);
    const { top, tally } = topK(picks, votesOutPerDay(n), rnd);
    // เหลือคนน้อยแล้วเอาออกทีละคน กันห้องใหญ่จบแบบกวาดทีเดียว
    const out = aliveList(roles, alive).length <= 8 ? top.slice(0, 1) : top;
    const madWins = day >= MAD_FROM_DAY && out.length > 0 && roles[out[0]] === 'mad';
    return { out, tally, madWins };
  }

  const api = { ROLES, MIN_PLAYERS, MAX_PLAYERS, MAD_FROM_DAY, setup, killsPerNight, votesOutPerDay, shuffle, deal, topK, winner, resolveNight, resolveVote };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
