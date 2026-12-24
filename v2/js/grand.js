// ฉากหน้าแรกแบบอลังการ: จอกว้าง (1600×900) และมือถือแนวตั้ง — ขยับด้วย CSS ล้วน
const Grand = (() => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = (v) => v.toFixed(1);
  const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const GOLD = '#f2b63d';

  function stars(count = 230, x0 = 0, width = 1600, height = 520) {
    let s = '';
    for (let i = 0; i < count; i++) {
      const tw = i % 6 === 0;
      s += `<circle cx="${n(x0 + rnd() * width)}" cy="${n(rnd() * height)}" r="${n(0.5 + rnd() * (tw ? 2 : 1.2))}" fill="#fff" opacity="${n(0.35 + rnd() * 0.6)}"${tw ? ` class="g-tw" style="animation-delay:-${n(rnd() * 4)}s"` : ''}/>`;
    }
    return s;
  }
  // ดอกไม้เพลิง
  function burst(x, y, r, color, delay) {
    let s = '';
    for (let i = 0; i < 18; i++) {
      const a = Math.PI * 2 * i / 18, k = i % 2 ? 0.72 : 1;
      s += `<path d="M${n(x + Math.cos(a) * r * 0.3)} ${n(y + Math.sin(a) * r * 0.3)}L${n(x + Math.cos(a) * r * k)} ${n(y + Math.sin(a) * r * k)}" stroke="${color}" stroke-width="3" stroke-linecap="round"/><circle cx="${n(x + Math.cos(a) * r * k * 1.14)}" cy="${n(y + Math.sin(a) * r * k * 1.14)}" r="3.4" fill="#fff6d0"/>`;
    }
    return `<g class="g-fw" style="transform-origin:${x}px ${y}px;animation-delay:${delay}s">${s}</g>`;
  }
  // วิหารหลังคาซ้อนชั้น มีช่อฟ้า หางหงส์ หน้าต่างมีแสง
  function hall(x, base, w, h, body) {
    let s = `<rect x="${x - w * 0.38}" y="${base - h * 0.4}" width="${w * 0.76}" height="${h * 0.4}" fill="${body}"/>`;
    for (let i = 0; i < 6; i++) {
      const wx = x - w * 0.32 + i * w * 0.128;
      s += `<path d="M${n(wx - w * 0.022)} ${base - h * 0.08}v-${n(h * 0.17)}q${n(w * 0.022)} -${n(h * 0.11)} ${n(w * 0.044)} 0v${n(h * 0.17)}Z" fill="#ffd978" class="g-glow" style="animation-delay:-${n(rnd() * 3)}s"/>`;
    }
    for (let t = 0; t < 3; t++) {
      const tw = w * (1 - t * 0.24), y = base - h * (0.38 + t * 0.17), top = y - h * 0.3;
      s += P(`M${x - tw / 2} ${y}Q${x - tw * 0.2} ${y - h * 0.07} ${x} ${top}Q${x + tw * 0.2} ${y - h * 0.07} ${x + tw / 2} ${y}Z`, body, `stroke="${GOLD}" stroke-width="2.5" stroke-linejoin="round"`);
      for (const d of [-1, 1]) s += `<path d="M${x + d * tw / 2} ${y}q${d * 16} -2 ${d * 14} -20" stroke="${GOLD}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      s += `<path d="M${x} ${top}q-2 -18 12 -30" stroke="${GOLD}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    }
    return s;
  }
  // กำแพงเมืองพร้อมใบเสมา
  function wall() {
    let s = `<rect x="0" y="676" width="1600" height="34" fill="#1b1242"/>`;
    for (let x = 4; x < 1600; x += 30) s += P(`M${x} 678v-13q10 -15 20 0v13Z`, '#1b1242', `stroke="#6a4d86" stroke-width="1.2"`);
    return s + `<path d="M0 692H1600" stroke="#6a4d86" stroke-width="2"/>`;
  }
  const torch = (x) => `<g><path d="M${x} 704V640" stroke="#7a4a1c" stroke-width="7"/><path d="M${x - 13} 640h26l-5 12h-16Z" fill="${GOLD}"/><circle cx="${x}" cy="622" r="46" fill="url(#gf)" class="g-glow"/><path class="g-flame" style="transform-origin:${x}px 640px;animation-delay:-${n(rnd())}s" d="M${x} 600q22 26 0 40q-22 -14 0 -40Z" fill="#ff9d2e"/><path class="g-flame" style="transform-origin:${x}px 640px;animation-delay:-${n(rnd())}s" d="M${x} 615q11 15 0 24q-11 -9 0 -24Z" fill="#ffe9a0"/></g>`;
  // เรือพระราชพิธีหัวหงส์ พร้อมฝีพายและบุษบก
  function barge() {
    let crew = '';
    for (let i = 0; i < 11; i++) {
      const x = 100 + i * 34;
      if (i > 3 && i < 7) continue;
      crew += `<g class="g-row" style="transform-origin:${x}px 42px"><path d="M${x + 4} 32L${x + 26} 76" stroke="${GOLD}" stroke-width="3.5"/><ellipse cx="${x + 28}" cy="80" rx="4" ry="9" fill="${GOLD}" transform="rotate(-27 ${x + 28} 80)"/></g><circle cx="${x}" cy="28" r="8" fill="#140c30"/><path d="M${x - 9} 52q0 -18 9 -18t9 18Z" fill="#9c2238"/>`;
    }
    const pavilion = `<path d="M232 52V16h80v36" fill="#7d1c36" stroke="${GOLD}" stroke-width="2.5"/><path d="M222 18q28 -8 50 -38q22 30 50 38Z" fill="#9c2238" stroke="${GOLD}" stroke-width="2.5"/><path d="M272 -18V-46" stroke="${GOLD}" stroke-width="3.5"/><circle cx="272" cy="30" r="9" fill="#ffd978" class="g-glow"/>`;
    const hull = P('M14 42C60 66 110 70 180 70H390C440 70 470 60 482 40C492 20 486 -6 500 -26C508 -38 528 -36 532 -26L552 -20L530 -14C516 -20 510 -10 510 4C510 40 488 76 440 86H150C90 86 40 72 14 42Z', 'url(#gg)', 'stroke="#7a4a0c" stroke-width="2"')
      + P('M14 42C6 20 10 -4 30 -18C22 2 28 26 52 52Z', 'url(#gg)', 'stroke="#7a4a0c" stroke-width="2"')
      + '<path d="M60 70H440" stroke="#9c2238" stroke-width="6" stroke-dasharray="14 8"/><circle cx="519" cy="-28" r="3" fill="#7a1024"/><path d="M546 -20q4 14 -2 24" stroke="#f2b63d" stroke-width="3" fill="none"/><circle cx="544" cy="10" r="6" fill="#c22f45"/>';
    return pavilion + crew + hull;
  }
  // ประทีปลอยน้ำ
  const lamp = (x, y, k) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})"><g class="g-bob" style="animation-delay:-${n(rnd() * 4)}s"><ellipse cx="0" cy="12" rx="34" ry="6" fill="#ffcf6a" opacity=".3"/><path d="M-22 0Q0 16 22 0L14 -2Q18 -12 8 -8Q6 -18 0 -9Q-6 -18 -8 -8Q-18 -12 -14 -2Z" fill="#d2557a" stroke="#ffd1dc" stroke-width="1.2"/><circle cx="0" cy="-18" r="17" fill="url(#gf)"/><path d="M0 -28q7 9 0 16q-7 -7 0 -16Z" fill="#ffe9a0"/></g></g>`;
  // พวงอุบะห้อยมุมบน
  function garland(W = 1600, count = 3) {
    let s = '';
    for (const side of [0, 1]) {
      let g = '';
      for (let i = 0; i < count; i++) {
        const x = i * 120;
        g += `<path d="M${x} -4q60 ${86 - i * 18} 120 -4" stroke="${GOLD}" stroke-width="4" fill="none"/>`;
        for (let k = 1; k < 8; k++) { const t = k / 8, y = 2 * (1 - t) * t * (86 - i * 18) - 4; g += `<circle cx="${n(x + t * 120)}" cy="${n(y)}" r="5.5" fill="${k % 2 ? '#fff6df' : '#e0454f'}"/>`; }
      }
      for (let i = 0; i < count; i++) g += `<g class="g-sway" style="transform-origin:${i * 120 + 4}px 0;animation-delay:-${i}s"><path d="M${i * 120 + 4} 0V${70 - i * 12}" stroke="${GOLD}" stroke-width="2.5"/><circle cx="${i * 120 + 4}" cy="${74 - i * 12}" r="8" fill="#fff6df"/><path d="M${i * 120 + 4} ${80 - i * 12}l-9 24h18Z" fill="${GOLD}"/></g>`;
      s += side ? `<g transform="translate(${W} 0) scale(-1 1)">${g}</g>` : g;
    }
    return s;
  }
  function leaves(flip, x = flip ? 1610 : -10) {
    let s = '';
    [[-70, 210], [-38, 250], [-8, 220], [22, 180]].forEach(([a, len]) => {
      s += `<g transform="rotate(${a})"><path d="M0 0Q${len * 0.1} ${-len * 0.6} ${len * 0.62} ${-len}Q${len * 0.5} ${-len * 0.4} 0 0Z" fill="#0b0720"/><path d="M0 0Q${len * 0.2} ${-len * 0.55} ${len * 0.6} ${-len * 0.96}" stroke="#2a1c55" stroke-width="2.5" fill="none"/></g>`;
    });
    return `<g transform="translate(${x} 910) scale(${flip ? -1 : 1} 1)">${s}</g>`;
  }

  const DEFS = `<defs>
<linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070626"/><stop offset=".38" stop-color="#1e1658"/><stop offset=".66" stop-color="#55306f"/><stop offset=".88" stop-color="#b0586a"/><stop offset="1" stop-color="#f0a45e"/></linearGradient>
<linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4270"/><stop offset=".35" stop-color="#2c1d55"/><stop offset="1" stop-color="#08061c"/></linearGradient>
<linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".5" stop-color="#f2b63d"/><stop offset="1" stop-color="#a5691a"/></linearGradient>
<radialGradient id="gf"><stop offset="0" stop-color="#ffd27a" stop-opacity=".85"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<radialGradient id="gm"><stop offset=".35" stop-color="#ffedba" stop-opacity=".65"/><stop offset="1" stop-color="#ffedba" stop-opacity="0"/></radialGradient></defs>`;
  function build() {
    seed = 7;
    const { prang, chedi, palm } = Scene.shapes;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${DEFS}
<rect width="1600" height="710" fill="url(#gs)"/>`;
    s += stars();
    s += `<circle cx="800" cy="370" r="370" fill="url(#gm)" class="g-glow"/><circle cx="800" cy="370" r="196" fill="#ffedba"/><g fill="#f4d995" opacity=".6"><circle cx="730" cy="315" r="30"/><circle cx="868" cy="420" r="44"/><circle cx="853" cy="290" r="16"/></g>`;
    // เมฆลายไทย
    for (const [x, y, k, d] of [[120, 250, 1.1, 0], [1180, 290, 0.9, -20], [560, 130, 0.7, -35]]) s += `<g class="g-drift" style="animation-delay:${d}s"><path transform="translate(${x} ${y}) scale(${k})" d="M0 30q20 -26 48 -12q6 -30 44 -22q30 -24 62 0q30 -8 40 16q34 -6 50 18q-30 -8 -44 4q-22 -12 -44 2q-28 -14 -52 0q-30 -14 -56 0q-22 -12 -48 -6Z" fill="#c99ac0" opacity=".28"/></g>`;
    s += burst(250, 190, 92, '#ffc94d', 0) + burst(1360, 150, 108, '#ff7a8a', 1.7) + burst(1150, 270, 66, '#7fe0c0', 3.1) + burst(440, 320, 60, '#c9a0ff', 4.4) + burst(1480, 370, 58, '#ffc94d', 5.6);
    // เมืองชั้นไกล
    for (const [x, h, w] of [[40, 190, 62], [190, 150, 48], [520, 170, 50], [1060, 180, 52], [1540, 200, 62]]) s += prang(x, 690, h, w, '#47337a');
    for (const [x, h, w] of [[115, 140, 74], [455, 130, 70], [610, 105, 60], [985, 110, 62], [1470, 150, 80]]) s += chedi(x, 690, h, w, '#47337a');
    // พระปรางค์ใหญ่ฝั่งซ้าย และเจดีย์สามองค์ฝั่งขวา
    s += prang(275, 680, 360, 122, '#2c1f5e') + prang(170, 680, 205, 68, '#2c1f5e') + prang(380, 680, 205, 68, '#2c1f5e');
    s += chedi(1205, 680, 270, 142, '#2c1f5e') + chedi(1325, 680, 300, 156, '#2c1f5e') + chedi(1445, 680, 270, 142, '#2c1f5e');
    for (const [x, y] of [[275, 290], [1205, 415], [1325, 385], [1445, 415]]) s += `<circle cx="${x}" cy="${y}" r="26" fill="url(#gf)" class="g-glow" style="animation-delay:-${n(rnd() * 3)}s"/><circle cx="${x}" cy="${y}" r="3.5" fill="#fff0b8"/>`;
    s += hall(105, 690, 230, 210, '#1f1548') + hall(520, 690, 210, 175, '#1f1548') + hall(1080, 690, 210, 175, '#1f1548') + hall(1540, 690, 220, 200, '#1f1548');
    s += palm(30, 690, 210, 14, '#130c30') + palm(415, 690, 150, -12, '#130c30') + palm(960, 690, 120, 8, '#130c30') + palm(1160, 690, 160, -10, '#130c30') + palm(1575, 690, 230, -18, '#130c30');
    s += wall() + [60, 250, 440, 630, 970, 1160, 1350, 1540].map(torch).join('');
    // แม่น้ำ
    s += `<rect y="708" width="1600" height="192" fill="url(#gw)"/><path d="M0 708H1600" stroke="#ffcf8a" stroke-width="2" opacity=".5"/>`;
    for (let j = 0; j < 90; j++) {
      const m = j < 34, w = m ? 30 + rnd() * 80 : 12 + rnd() * 40, x = m ? 800 + (rnd() - 0.5) * 240 : rnd() * 1600, y = 716 + rnd() * 172;
      s += `<rect class="g-ripple" style="animation-delay:-${n(rnd() * 5)}s" x="${n(x - w / 2)}" y="${n(y)}" width="${n(w)}" height="2.4" rx="1.2" fill="#ffdf9c" opacity="${n(0.2 + rnd() * 0.4)}"/>`;
    }
    for (const x of [60, 250, 440, 630, 970, 1160, 1350, 1540]) s += `<rect class="g-ripple" x="${x - 4}" y="716" width="8" height="66" rx="4" fill="#ff9d2e" opacity=".28"/>`;
    s += `<g class="g-boat"><g transform="translate(0 752)">${barge()}</g></g>`;
    for (const [x, y, k] of [[150, 800, 1], [330, 862, 1.3], [500, 795, 0.8], [1080, 800, 0.85], [1240, 856, 1.35], [1420, 798, 1], [1530, 872, 1.1], [60, 870, 1.2], [640, 872, 1], [960, 868, 1.05]]) s += lamp(x, y, k);
    for (let i = 0; i < 26; i++) s += `<circle class="g-fly" style="animation-delay:-${n(rnd() * 8)}s" cx="${n(rnd() < 0.5 ? rnd() * 420 : 1180 + rnd() * 420)}" cy="${n(520 + rnd() * 330)}" r="2.6" fill="#fff4a8"/>`;
    return s + leaves(false) + leaves(true) + garland() + '</svg>';
  }

  // จอแนวตั้ง (มือถือ): ชุดเดียวกับจอกว้าง จัดใหม่ในกรอบ 450×900 เผื่อข้างไว้ -150..600 สำหรับแท็บเล็ต
  function buildPortrait() {
    seed = 7;
    const { prang, chedi, palm } = Scene.shapes;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 0 750 900" preserveAspectRatio="xMidYMax slice">${DEFS}<rect x="-150" width="750" height="566" fill="url(#gs)"/>`;
    s += stars(150, -150, 750, 430);
    s += `<circle cx="225" cy="285" r="255" fill="url(#gm)" class="g-glow"/><circle cx="225" cy="285" r="128" fill="#ffedba"/><g fill="#f4d995" opacity=".6"><circle cx="180" cy="250" r="19"/><circle cx="270" cy="318" r="28"/><circle cx="260" cy="232" r="10"/></g>`;
    for (const [x, y, k, d] of [[-60, 190, .7, 0], [300, 330, .6, -20], [60, 90, .5, -35]]) s += `<g class="g-drift" style="animation-delay:${d}s"><path transform="translate(${x} ${y}) scale(${k})" d="M0 30q20 -26 48 -12q6 -30 44 -22q30 -24 62 0q30 -8 40 16q34 -6 50 18q-30 -8 -44 4q-22 -12 -44 2q-28 -14 -52 0q-30 -14 -56 0q-22 -12 -48 -6Z" fill="#c99ac0" opacity=".28"/></g>`;
    s += burst(52, 175, 50, '#ffc94d', 0) + burst(398, 140, 58, '#ff7a8a', 1.7) + burst(405, 300, 36, '#7fe0c0', 3.6);
    for (const [x, h, w] of [[-95, 150, 48], [15, 125, 40], [240, 110, 36], [545, 160, 50]]) s += prang(x, 548, h, w, '#47337a');
    for (const [x, h, w] of [[-40, 95, 52], [130, 85, 48], [300, 80, 46], [495, 105, 56]]) s += chedi(x, 548, h, w, '#47337a');
    s += prang(62, 540, 262, 88, '#2c1f5e') + chedi(322, 540, 158, 84, '#2c1f5e') + chedi(385, 540, 184, 96, '#2c1f5e') + chedi(448, 540, 158, 84, '#2c1f5e');
    for (const [x, y] of [[62, 258], [385, 353]]) s += `<circle cx="${x}" cy="${y}" r="18" fill="url(#gf)" class="g-glow"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff0b8"/>`;
    s += hall(-75, 548, 130, 120, '#1f1548') + hall(150, 548, 120, 100, '#1f1548') + hall(300, 548, 120, 100, '#1f1548') + hall(525, 548, 130, 120, '#1f1548');
    s += palm(12, 548, 130, 9, '#130c30') + palm(440, 548, 150, -12, '#130c30');
    s += `<g transform="translate(-150 -146)">${wall()}</g><g transform="translate(0 -146)">${[-70, 28, 120, 330, 422, 520].map(torch).join('')}</g>`;
    s += `<rect x="-150" y="562" width="750" height="338" fill="url(#gw)"/><path d="M-150 562H600" stroke="#ffcf8a" stroke-width="2" opacity=".5"/>`;
    for (let j = 0; j < 55; j++) {
      const m = j < 22, w = m ? 24 + rnd() * 56 : 10 + rnd() * 30, x = m ? 225 + (rnd() - .5) * 150 : -150 + rnd() * 750, y = 570 + rnd() * 318;
      s += `<rect class="g-ripple" style="animation-delay:-${n(rnd() * 5)}s" x="${n(x - w / 2)}" y="${n(y)}" width="${n(w)}" height="2.4" rx="1.2" fill="#ffdf9c" opacity="${n(.2 + rnd() * .35)}"/>`;
    }
    s += `<g class="g-boat-p"><g transform="translate(0 825) scale(.62)">${barge()}</g></g>`;
    for (const [x, y, k] of [[40, 868, .85], [150, 884, .65], [318, 872, .9], [420, 852, .65], [18, 760, .55], [436, 728, .6], [-90, 820, .8], [540, 830, .8]]) s += lamp(x, y, k);
    for (let i = 0; i < 14; i++) s += `<circle class="g-fly" style="animation-delay:-${n(rnd() * 8)}s" cx="${n(rnd() < .5 ? rnd() * 90 : 360 + rnd() * 90)}" cy="${n(470 + rnd() * 360)}" r="2.2" fill="#fff4a8"/>`;
    s += leaves(false, -55) + leaves(true, 505) + '</svg>';
    return s + `<svg class="g-top" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 112" preserveAspectRatio="xMidYMin meet">${garland(900, 2)}</svg>`;
  }

  let kind = '';
  function mount(el) {
    const next = matchMedia('(orientation: portrait)').matches ? 'tall' : 'wide';
    if (next !== kind) { el.innerHTML = next === 'tall' ? buildPortrait() : build(); kind = next; }
  }
  return { mount };
})();
