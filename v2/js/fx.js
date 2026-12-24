// เอฟเฟกต์บนจอ: ฉากเปลี่ยนช่วง และกลีบทองโปรยตอนชนะ (เอฟเฟกต์การ์ด/ตราประทับอยู่ใน style.css)
const Fx = (() => {
  const $ = (id) => document.getElementById(id);
  const SCENE = {
    reveal: ['night', 'จับอาชีพ', 'ดูคนเดียว อย่าให้ใครเห็น'],
    night: ['night', 'ราตรีมาเยือน', 'ก้มดูมือถือของตัวเอง'],
    dawn: ['day', 'ฟ้าสางแล้ว', 'เมื่อคืนเกิดอะไรขึ้น'],
    vote: ['wine', 'ถึงเวลาลงมติ', 'จะขับใครออกจากเมือง'],
    end: ['wine', 'จบเกม', 'เฉลยอาชีพทุกคน'],
  };
  let timer = 0;
  function curtain(phase) {
    for (const p of document.querySelectorAll('.petals')) p.remove();
    const c = SCENE[phase], el = $('curtain'); if (!c) return;
    el.hidden = true; void el.offsetWidth; // เริ่มแอนิเมชันใหม่
    el.className = c[0];
    el.innerHTML = `<i></i><p>${c[1]}</p><small>${c[2]}</small>`;
    el.hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, 2200);
  }
  function petals() {
    const box = document.createElement('div'); box.className = 'petals';
    for (let i = 0; i < 46; i++) {
      const p = document.createElement('i');
      p.style.cssText = `left:${Math.random() * 100}%;animation-delay:${(Math.random() * 2.5).toFixed(2)}s;animation-duration:${(3 + Math.random() * 3).toFixed(2)}s;width:${8 + Math.random() * 10}px;background:${['#f2b63d', '#ffe9a0', '#e8677a', '#fff6df'][i % 4]}`;
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 9000);
  }
  return { curtain, petals };
})();
