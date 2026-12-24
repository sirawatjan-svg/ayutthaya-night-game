// ฉากหลังพระนคร กลางคืน/กลางวัน — วาดครั้งเดียว ใช้เป็นภาพพื้นหลัง
const Scene = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;

  function prang(x, base, h, w, c) {
    let d = `M${x - w / 2} ${base}`, y = base, cw = w;
    const step = h * 0.07, th = h * 0.075;
    for (let i = 0; i < 3; i++) { d += `V${y - step}H${x - cw / 2 + w * 0.06}`; y -= step; cw -= w * 0.12; }
    d += `V${y - h * 0.17}`; y -= h * 0.17;
    for (let i = 0; i < 6; i++) { const nw = cw * (0.93 - i * 0.012); d += `H${x - cw / 2 - 2}V${y - 3}H${x - nw / 2}Q${x - nw / 2 - 1} ${y - th * 0.6} ${x - nw * 0.44} ${y - th}`; y -= th; cw = nw * 0.88; }
    d += `Q${x - cw / 3} ${y - h * 0.06} ${x} ${y - h * 0.08}Q${x + cw / 3} ${y - h * 0.06} ${x + cw * 0.5} ${y}`;
    const right = []; let ty = base - step * 3 - h * 0.17, rw = w - w * 0.36;
    for (let i = 0; i < 6; i++) { const n = rw * (0.93 - i * 0.012); right.push([rw, n, ty]); ty -= th; rw = n * 0.88; }
    for (let i = 5; i >= 0; i--) { const [a, n, yy] = right[i]; d += `Q${x + n / 2 + 1} ${yy - th * 0.6} ${x + n / 2} ${yy - 3}H${x + a / 2 + 2}V${yy}`; }
    const by = base - step * 3;
    d += `H${x + (w - w * 0.36) / 2}V${by}H${x + (w - w * 0.24) / 2}V${by + step}H${x + (w - w * 0.12) / 2}V${by + 2 * step}H${x + w / 2}V${base}Z`;
    return path(d, c) + `<path d="M${x} ${y - h * 0.08}v${-h * 0.09}M${x - 4} ${y - h * 0.15}q0 6 4 6q4 0 4-6" stroke="${c}" stroke-width="2.2" fill="none"/>`;
  }
  function chedi(x, base, h, w, c) {
    return path(`M${x - w / 2} ${base}v${-h * 0.1}h${w * 0.1}v${-h * 0.07}h${w * 0.1}C${x - w * 0.27} ${base - h * 0.3} ${x - w * 0.3} ${base - h * 0.52} ${x - w * 0.12} ${base - h * 0.55}v${-h * 0.07}h${w * 0.07}L${x} ${base - h}L${x + w * 0.05} ${base - h * 0.62}h${w * 0.07}v${h * 0.07}C${x + w * 0.3} ${base - h * 0.52} ${x + w * 0.27} ${base - h * 0.3} ${x + w * 0.3} ${base - h * 0.17}h${w * 0.1}v${h * 0.07}h${w * 0.1}V${base}Z`, c);
  }
  function palm(x, base, h, lean, c) {
    const tx = x + lean, ty = base - h;
    let s = `<path d="M${x} ${base}Q${x + lean * 0.2} ${base - h * 0.55} ${tx} ${ty}" stroke="${c}" stroke-width="5" fill="none"/>`;
    for (let a = 0; a < 13; a++) {
      const an = Math.PI * 2 * a / 13, r = 20 + (a % 3) * 4;
      const p = (d, k) => `${(tx + Math.cos(an + d) * r * k).toFixed(1)} ${(ty + Math.sin(an + d) * r * k).toFixed(1)}`;
      s += path(`M${tx} ${ty}L${p(-0.14, 0.75)}L${p(0, 1)}L${p(0.14, 0.75)}Z`, c);
    }
    return s;
  }
  function build(mode, wide) {
    const vx = wide ? -445 : 0, vw = wide ? 1280 : 390; // จอแนวนอน: ขยายฉากออกซ้ายขวา พระจันทร์อยู่กลางเสมอ
    seed = 11;
    const night = mode === 'night';
    const c = night
      ? { sky: ['#0d0b2b', '#2b1f5c', '#6b3b77', '#d0776a'], far: '#4b3478', mid: '#271c52', tree: '#160f36', water: ['#6a3f70', '#0d0b25'], orb: '#ffedba', line: '#ffdf9c', deep: '#0d0b25' }
      : { sky: ['#4aa3d8', '#8fcbe4', '#cfe6dd', '#ffe0a8'], far: '#8fa9bd', mid: '#5d7f8c', tree: '#2f5a4c', water: ['#8fc4d0', '#2f6478'], orb: '#fff6cf', line: '#ffffff', deep: '#2f6478' };
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${vw} 600" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset=".45" stop-color="${c.sky[1]}"/><stop offset=".75" stop-color="${c.sky[2]}"/><stop offset="1" stop-color="${c.sky[3]}"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.water[0]}"/><stop offset="1" stop-color="${c.water[1]}"/></linearGradient><radialGradient id="h"><stop offset=".4" stop-color="${c.orb}" stop-opacity=".6"/><stop offset="1" stop-color="${c.orb}" stop-opacity="0"/></radialGradient></defs><rect x="${vx}" width="${vw}" height="470" fill="url(#s)"/>`;
    if (night) for (let i = 0; i < (wide ? 200 : 70); i++) s += `<circle cx="${(vx + rnd() * vw).toFixed(1)}" cy="${(rnd() * 320).toFixed(1)}" r="${(0.4 + rnd() * 1.3).toFixed(1)}" fill="#fff" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`;
    const [ox, oy, or] = night ? [195, 190, 72] : [305, 110, 36];
    s += `<circle cx="${ox}" cy="${oy}" r="${or * 1.9}" fill="url(#h)"/><circle cx="${ox}" cy="${oy}" r="${or}" fill="${c.orb}"/>`;
    if (!night) s += `<g fill="#fff" opacity=".85"><ellipse cx="80" cy="120" rx="52" ry="15"/><circle cx="70" cy="108" r="19"/><ellipse cx="220" cy="190" rx="40" ry="11"/><circle cx="226" cy="182" r="13"/></g>`;
    s += prang(92, 462, 170, 54, c.far) + chedi(140, 462, 110, 60, c.far) + chedi(262, 462, 128, 66, c.far) + prang(312, 462, 150, 48, c.far);
    s += chedi(52, 466, 120, 82, c.mid) + prang(350, 468, 128, 56, c.mid) + chedi(8, 466, 80, 50, c.mid);
    s += palm(22, 472, 138, 6, c.tree) + palm(372, 472, 108, -10, c.tree) + palm(330, 472, 72, 4, c.tree);
    if (wide) for (const dx of [-390, 390]) s += `<g transform="translate(${dx},0)">${chedi(120, 466, 116, 70, c.mid) + prang(215, 464, 146, 50, c.far) + chedi(300, 466, 96, 58, c.far) + prang(60, 468, 112, 50, c.mid) + palm(355, 472, 116, -8, c.tree)}</g>`;
    for (const dx of wide ? [-780, -390, 0, 390, 780] : [0]) s += path(`M${dx} 462q96-14 195-4t195-2v16H${dx}Z`, c.tree);
    s += `<rect x="${vx}" y="470" width="${vw}" height="130" fill="url(#w)"/>`;
    for (let j = 0; j < 40; j++) {
      const y = 476 + rnd() * 110, m = j < 18, w = m ? 18 + rnd() * 44 : 8 + rnd() * 22, x = m ? ox + (rnd() - 0.5) * 90 : rnd() * 390;
      s += `<rect x="${(x - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="1.6" rx=".8" fill="${c.line}" opacity="${(0.15 + rnd() * 0.4).toFixed(2)}"/>`;
    }
    s += `<g fill="${c.tree}"><path d="M14 500q10 10 34 10h32q20 0 30-12q-14 4-24 4H46q-18 0-32-2Z"/><path d="M58 502v-16q10-8 20 0v16Z"/></g></svg>`;
    return s;
  }
  const cache = {};
  const url = (mode, wide) => cache[mode + wide] || (cache[mode + wide] = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(build(mode, wide))}")`);
  return { url, shapes: { prang, chedi, palm } };
})();
