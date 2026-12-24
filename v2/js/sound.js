// เสียงทั้งหมด: เพลงประกอบ (ดังเฉพาะจอที่ฉาย/เครื่องผู้สร้างห้อง) และเสียงเอฟเฟกต์สังเคราะห์แนวเครื่องดนตรีไทย
const Sound = (() => {
  const MUSIC_VOL = [0, .4, .85], SFX_VOL = [0, .55, 1], LABEL = ['เสียง: ปิด', 'เสียง: เบา', 'เสียง: ดัง'];
  let ac = null, level = 2, want = null, cur = null, musicBus = null, sfxBus = null, worker = null, duckTimer = 0;
  const cache = {}, waiting = {};
  const version = (((document.currentScript || {}).src || '').match(/\?v=\d+/) || [''])[0]; // ไฟล์ใหม่ต้องไม่ติดแคชเก่า
  try { const v = localStorage.getItem('ayn2-vol'); if (v !== null) level = +v; } catch (e) {}

  // ---------- เครื่องดนตรีของเสียงเอฟเฟกต์: (ctx, ปลายทาง, เวลาเริ่ม) ---------- ใช้ OfflineAudioContext ตรวจได้
  function note(c, out, f, t, dur, vol, type = 'sine', attack = 0.005) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  const gong = (c, out, t, f = 98, vol = 0.3) => [[1, 1], [1.5, 0.45], [2, 0.32], [2.74, 0.14]].forEach(([m, v]) => note(c, out, f * m, t, 2.6, vol * v, 'sine', 0.02));
  const ranad = (c, out, t, f, vol = 0.22) => { note(c, out, f, t, 0.45, vol, 'triangle'); note(c, out, f * 3.9, t, 0.09, vol * 0.35); };
  const ching = (c, out, t, vol = 0.09) => [2794, 3520, 4699].forEach((f) => note(c, out, f, t, 0.5, vol, 'sine', 0.002));
  const drum = (c, out, t, f = 110, vol = 0.45) => { const o = note(c, out, f, t, 0.35, vol); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.3); };
  // เสียงต่ำเอื้อนลง ใช้ตอนสูญเสีย (คล้ายปี่)
  const low = (c, out, t, f, dur, vol) => {
    const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.94, t + dur);
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  };
  // บันไดห้าเสียง โด เร ฟา ซอล ลา (ชุดเดียวกับเพลง)
  const P = [523, 587, 698, 784, 880, 1047, 1175, 1397];
  const run = (c, out, t, idx, gap, vol) => idx.forEach((i, k) => ranad(c, out, t + k * gap, P[i], vol));

  const SFX = {
    reveal: (c, o, t) => { run(c, o, t, [0, 2, 3, 5], 0.11); ching(c, o, t + 0.45); },
    night: (c, o, t) => { gong(c, o, t, 87, 0.32); gong(c, o, t + 0.7, 110, 0.14); },
    dawn: (c, o, t) => { run(c, o, t, [0, 1, 2, 3, 4, 5, 6, 7], 0.085, 0.2); ching(c, o, t + 0.75); },
    day: (c, o, t) => { ching(c, o, t); ranad(c, o, t + 0.12, P[3]); },
    vote: (c, o, t) => [0, 0.22, 0.44].forEach((d) => drum(c, o, t + d)),
    verdict: (c, o, t) => { drum(c, o, t, 90, 0.5); gong(c, o, t + 0.05, 65, 0.32); },
    death: (c, o, t) => { gong(c, o, t, 65, 0.34); [[220, 0.15], [196, 0.75]].forEach(([f, d]) => low(c, o, t + d, f, 1.5, 0.16)); },
    saved: (c, o, t) => { run(c, o, t, [2, 4, 5], 0.13, 0.18); ching(c, o, t + 0.4); },
    win: (c, o, t) => { run(c, o, t, [0, 2, 3, 5, 3, 5, 7], 0.14, 0.22); ching(c, o, t + 1.0); gong(c, o, t + 1.0, 131, 0.2); },
    lose: (c, o, t) => { [[349, 0], [294, 0.45], [262, 0.9], [220, 1.35]].forEach(([f, d]) => low(c, o, t + d, f, 1.2, 0.15)); gong(c, o, t + 1.35, 65, 0.24); },
    tick: (c, o, t) => { note(c, o, 1397, t, 0.09, 0.26, 'square'); },
    tap: (c, o, t) => { note(c, o, 784, t, 0.1, 0.24, 'triangle'); },
    send: (c, o, t) => { ranad(c, o, t, P[2], 0.16); ranad(c, o, t + 0.09, P[5], 0.16); },
    message: (c, o, t) => { ranad(c, o, t, P[4], 0.1); },
  };
  const BIG = ['reveal', 'night', 'dawn', 'vote', 'verdict', 'death', 'saved', 'win', 'lose']; // เสียงใหญ่: หรี่เพลงชั่วครู่

  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        musicBus = ac.createGain(); musicBus.connect(ac.destination);
        sfxBus = ac.createGain(); sfxBus.connect(ac.destination);
        musicBus.gain.value = MUSIC_VOL[level]; sfxBus.gain.value = SFX_VOL[level];
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { return; }
    apply();
  }

  function sfx(name) {
    if (!level || !ac || !SFX[name]) return;
    SFX[name](ac, sfxBus, ac.currentTime + 0.01);
    if (BIG.includes(name)) {
      const g = musicBus.gain, now = ac.currentTime;
      g.cancelScheduledValues(now); g.setTargetAtTime(MUSIC_VOL[level] * .45, now, .08);
      clearTimeout(duckTimer); duckTimer = setTimeout(() => g.setTargetAtTime(MUSIC_VOL[level], ac.currentTime, .5), 1600);
    }
  }

  // เพลงแต่ละแบบคำนวณครั้งเดียว
  function load(mode) {
    if (cache[mode]) return cache[mode];
    return (cache[mode] = new Promise((done) => {
      try {
        if (!worker) {
          worker = new Worker('js/music-worker.js' + version);
          worker.onmessage = (e) => { const d = e.data, b = ac.createBuffer(2, d.L.length, d.rate); b.getChannelData(0).set(d.L); b.getChannelData(1).set(d.R); waiting[d.mode](b); };
        }
        waiting[mode] = done; worker.postMessage(mode);
      } catch (e) { console.warn('เล่นเพลงไม่ได้', e); }
    }));
  }

  function fadeOut(item) {
    const now = ac.currentTime;
    item.gain.gain.cancelScheduledValues(now); item.gain.gain.setValueAtTime(item.gain.gain.value, now); item.gain.gain.linearRampToValueAtTime(0, now + 1.4);
    if (item.src) item.src.stop(now + 1.5);
  }
  // ทำให้สิ่งที่ดังอยู่ตรงกับสิ่งที่ต้องการ
  function apply() {
    if (!ac) return;
    const mode = level ? want : null;
    if (cur && cur.mode === mode) return;
    if (cur) { fadeOut(cur); cur = null; }
    if (!mode) return;
    const item = { mode, gain: ac.createGain(), src: null };
    item.gain.gain.value = 0; item.gain.connect(musicBus); cur = item;
    load(mode).then((buffer) => {
      if (cur !== item) return;
      item.src = ac.createBufferSource(); item.src.buffer = buffer; item.src.loop = true; item.src.connect(item.gain); item.src.start();
      item.gain.gain.setValueAtTime(0, ac.currentTime); item.gain.gain.linearRampToValueAtTime(1, ac.currentTime + 1.6);
      ['night', 'day', 'vote'].forEach(load); // เตรียมแบบที่เหลือไว้ก่อน
    });
  }
  // เรียกซ้ำได้: เปลี่ยนเพลงเฉพาะเมื่อโหมดเปลี่ยน
  function music(mode) { want = mode; apply(); }
  function toggle() {
    level = (level + 2) % 3; // ดัง → เบา → ปิด → ดัง
    try { localStorage.setItem('ayn2-vol', level); } catch (e) {}
    unlock();
    if (ac) { musicBus.gain.setTargetAtTime(MUSIC_VOL[level], ac.currentTime, .05); sfxBus.gain.value = SFX_VOL[level]; }
  }
  return { unlock, sfx, music, toggle, label: () => LABEL[level], state: () => ({ want, playing: cur && cur.src ? cur.mode : null, level, ac: ac && ac.state }), SFX };
})();
