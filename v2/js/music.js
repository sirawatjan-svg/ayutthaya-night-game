// เพลงประกอบแต่งเอง: ทำนองเดียว 16 ห้อง เล่นสามแบบ (กลางคืน กลางวัน ลงมติ) จะได้กลมกลืนกันตอนเปลี่ยนช่วง
// คำนวณเสียงเองทีละตัวอย่าง ไม่มีไฟล์เสียง และวนต่อกันสนิทเพราะหางโน้ตท้ายเพลงพับกลับมาต้นเพลง
const Music = (() => {
  const RATE = 32000, TAU = Math.PI * 2;
  // บันไดห้าเสียง โด เร ฟา ซอล ลา (ชุดเดียวกับเสียงเอฟเฟกต์)
  const BASE = [261.63, 293.66, 349.23, 392.0, 440.0];
  const hz = (i) => BASE[((i % 5) + 5) % 5] * Math.pow(2, Math.floor(i / 5));
  // [ขั้นเสียง, จังหวะ] r = หยุด
  const r = null;
  const THEME = [
    [[5, 1], [4, 1], [3, 2]], [[4, .5], [5, .5], [6, 1], [5, 2]], [[7, 1.5], [6, .5], [5, 1], [4, 1]], [[3, 3], [r, 1]],
    [[2, 1], [3, 1], [4, 1], [5, 1]], [[6, 1.5], [5, .5], [4, 2]], [[3, 1], [4, .5], [3, .5], [2, 1], [1, 1]], [[0, 3], [r, 1]],
    [[3, 1], [5, 1], [6, 2]], [[8, 1.5], [7, .5], [6, 2]], [[7, 1], [6, 1], [5, 1], [6, 1]], [[4, 3], [r, 1]],
    [[5, .5], [6, .5], [7, 1], [6, 1], [5, 1]], [[4, 1], [3, 1], [5, 2]], [[4, .5], [3, .5], [2, 1], [3, 1], [1, 1]], [[0, 4]],
  ];
  const ROOT = [0, 0, 2, 3, 2, 1, 3, 0, 3, 3, 2, 4, 0, 3, 1, 0]; // เสียงหลักของแต่ละห้อง
  const MODES = { night: { bpm: 66, bars: 16 }, day: { bpm: 88, bars: 16 }, vote: { bpm: 88, bars: 8 } };
  const LEVEL = 0.075; // ความดังเฉลี่ยเท่ากันทุกแบบ เปลี่ยนช่วงแล้วไม่สะดุ้ง

  function studio(n) {
    const L = new Float32Array(n), R = new Float32Array(n), S = new Float32Array(n); // S = ส่งเข้าเสียงก้อง
    // โน้ตหนึ่งตัว: parts = [[ตัวคูณความถี่, ความดัง]], เข้า attack วินาที แล้วค่อย ๆ จาง (decay) หรือคงไว้แล้วปล่อย (hold)
    function voice(t, f, dur, vol, o) {
      const start = Math.round(t * RATE), attack = (o.attack || .005) * RATE, len = Math.round((dur + (o.release || 0)) * RATE);
      const gl = Math.cos(((o.pan || 0) + 1) * Math.PI / 4) * vol, gr = Math.sin(((o.pan || 0) + 1) * Math.PI / 4) * vol, send = (o.send || 0) * vol;
      // ดึงค่าออกมาไว้ก่อนวนลูป เพราะลูปนี้ทำงานหลายสิบล้านรอบ
      const parts = o.parts.length, step = o.parts.map((p) => TAU * f * p[0] / RATE), amp = o.parts.map((p) => p[1]), phase = new Float64Array(parts);
      const hold = !!o.hold, vib = o.vibrato || 0, drop = o.drop || 0, body = Math.round(dur * RATE);
      const decay = Math.pow(.001, 1 / Math.max(1, len - attack));
      let env = 1, k = start % n;
      for (let i = 0; i < len; i++) {
        let g = i < attack ? i / attack : 1;
        if (hold) { if (i > body) g *= Math.max(0, 1 - (i - body) / (len - body)); } else if (i >= attack) g = env *= decay;
        let bend = 1;
        if (vib) bend += vib * Math.min(1, i / (RATE * .6)) * Math.sin(TAU * 5.2 * i / RATE);
        if (drop) bend -= drop * Math.min(1, i / (RATE * .24));
        let v = 0;
        for (let p = 0; p < parts; p++) v += Math.sin(phase[p] += step[p] * bend) * amp[p];
        v *= g;
        L[k] += v * gl; R[k] += v * gr; S[k] += v * send;
        if (++k === n) k = 0; // พับหางกลับต้นเพลง
      }
    }
    return { L, R, S, voice };
  }

  function kit(st) {
    const v = st.voice;
    const WOOD = [[1, 1], [3, -.11], [5, .04]], GONG = [[1, 1], [2, .28], [2.76, .12]];
    return {
      // ขลุ่ย: เสียงนุ่ม มีลูกคอ
      khlui(f, t, dur, vol) { v(t, f, dur, vol, { parts: [[1, 1], [2, .22], [3, .1], [4, .03]], attack: .07, hold: true, release: .2, vibrato: .0035, send: .6 }); },
      // ระนาด: ไม้เคาะ สั้น ใส
      ranad(f, t, vol) { v(t, f, .5, vol, { parts: WOOD, attack: .003, pan: -.25, send: .3 }); v(t, f * 3.93, .07, vol * .28, { parts: [[1, 1]], attack: .002, pan: -.25 }); },
      // ฆ้องวง: กังวานอุ่น
      khong(f, t, vol, dur = 1.3) { v(t, f, dur, vol, { parts: GONG, pan: .3, send: .4 }); },
      // ฉิ่ง (เปิด กังวาน) / ฉับ (ปิด สั้น)
      ching(t, vol, open) { v(t, 2794, open ? .7 : .09, vol, { parts: [[1, 1], [1.26, .5], [1.68, .33]], attack: .002, pan: .15, send: .25 }); },
      drum(t, f, vol) { v(t, f, .3, vol, { parts: [[1, 1], [2, .12]], attack: .004, drop: .45, send: .12 }); },
      pad(f, t, dur, vol) { v(t, f, dur, vol, { parts: [[1, .83], [1.5, .45], [2.003, .31]], attack: dur * .35, hold: true, release: .6, send: .2 }); },
    };
  }

  function arrange(k, mode, beat) {
    for (let b = 0; b < MODES[mode].bars; b++) {
      const t0 = b * 4 * beat, root = ROOT[b] - 5;
      let x = 0;
      for (const [d, len] of THEME[b]) {
        const t = t0 + x * beat, dur = len * beat; x += len;
        if (d === r) continue;
        if (mode === 'night') { k.khlui(hz(d), t, dur * .9, .14); k.ranad(hz(d), t, .06); } // ระนาดแตะต้นโน้ต ให้ฟังเป็นทำนองเดียวกับกลางวัน
        else if (mode === 'day') {
          // ระนาดเล่นทางเก็บ: แบ่งจังหวะเป็นสองพยางค์ สลับเสียงข้างเคียง
          const steps = Math.max(1, Math.round(len * 2));
          for (let i = 0; i < steps; i++) k.ranad(hz(i % 2 ? d - 1 : d), t + i * (dur / steps), i % 2 ? .13 : .2);
          if (len >= 2) k.khlui(hz(d), t, dur * .9, .05);
        } else if (b % 2 === 0) k.khlui(hz(d - 5), t, dur * .9, .09);
      }
      if (mode === 'night') {
        k.pad(hz(root - 5), t0, 4 * beat, .11);
        k.khong(hz(root), t0, .11, 2.4); k.khong(hz(root + 3), t0 + 2 * beat, .07, 2.0);
        k.ching(t0 + 2 * beat, .022, true);
      } else if (mode === 'day') {
        k.pad(hz(root - 5), t0, 4 * beat, .05);
        [0, 3, 5, 3].forEach((s, i) => k.khong(hz(root + s), t0 + i * beat, .085, .8));
        [1, 3].forEach((i) => k.ching(t0 + i * beat, .03, i === 1));
        k.drum(t0, 118, .17); k.drum(t0 + 3 * beat, 150, .09); k.drum(t0 + 3.5 * beat, 150, .07);
      } else {
        k.pad(hz(root - 5), t0, 4 * beat, .08);
        for (let i = 0; i < 8; i++) k.khong(hz(root + (i % 4 === 2 ? 3 : 0)), t0 + i * beat / 2, i % 2 ? .045 : .09, .35);
        for (let i = 0; i < 4; i++) { k.drum(t0 + i * beat, 95, .2); k.drum(t0 + (i + .28) * beat, 80, .1); }
        k.ching(t0, .025, false); k.ching(t0 + 2 * beat, .025, false);
      }
    }
  }

  // เสียงก้องแบบห้องโถง วนสองรอบเพื่อให้หัวกับท้ายเพลงต่อกัน
  function reverb(S, out, delays) {
    const n = S.length, combs = delays.map((d) => ({ b: new Float32Array(d), i: 0, low: 0 }));
    const alls = [347, 113].map((d) => ({ b: new Float32Array(d), i: 0 }));
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < n; k++) {
        let y = 0;
        for (const c of combs) { const z = c.b[c.i]; c.low = z * .65 + c.low * .35; c.b[c.i] = S[k] + c.low * .76; c.i = (c.i + 1) % c.b.length; y += z; }
        for (const a of alls) { const z = a.b[a.i], w = y + z * .5; a.b[a.i] = w; a.i = (a.i + 1) % a.b.length; y = z - w * .5; }
        if (pass) out[k] += y * .09;
      }
    }
  }

  // คืน { L, R, rate } ความยาวหนึ่งรอบพอดี
  function render(mode) {
    const cfg = MODES[mode], beat = 60 / cfg.bpm;
    const st = studio(Math.round(cfg.bars * 4 * beat * RATE));
    arrange(kit(st), mode, beat);
    reverb(st.S, st.L, [1013, 1171, 1327, 1481]);
    reverb(st.S, st.R, [1051, 1213, 1361, 1523]);
    let sum = 0;
    for (const d of [st.L, st.R]) for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
    const gain = LEVEL / Math.sqrt(sum / (st.L.length * 2) || 1);
    for (const d of [st.L, st.R]) for (let i = 0; i < d.length; i++) d[i] = .72 * Math.tanh((d[i] * gain) / .72);
    return { L: st.L, R: st.R, rate: RATE };
  }

  return { render, MODES };
})();
if (typeof module !== 'undefined') module.exports = Music;
