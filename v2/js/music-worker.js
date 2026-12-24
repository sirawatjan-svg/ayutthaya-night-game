// คำนวณเพลงในเธรดแยก หน้าจอจะไม่สะดุด
importScripts('music.js' + location.search);
onmessage = (e) => {
  const { L, R, rate } = Music.render(e.data);
  postMessage({ mode: e.data, L, R, rate }, [L.buffer, R.buffer]);
};
