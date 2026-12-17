// Vəziyyəti qiymətləndirmə funksiyaları (HEUR env ilə seçilir)
"use strict";
const HEUR = process.env.HEUR || "A";
const PEN = +(process.env.PEN || 20), HOLE = +(process.env.HOLE || 60);

function evaluate(s) {
  const b = s.board;
  let h = s.cleared * 10000, filled = 0;
  for (let i = 0; i < 20; i++) {
    let n = 0;
    for (let j = 0; j < 10; j++) n += i < 10 ? b[i * 10 + j] : b[j * 10 + (i - 10)];
    if (i < 10) filled += n;
    h += HEUR === "D" ? n * n : n * n * n;
  }
  if (HEUR === "B") h -= filled * PEN;
  // E: qoyulan xana sayını mükafatla (böyük fiqurlara üstünlük → az israf)
  if (HEUR === "E") h += ((s.score - s.cleared * 100) / 5) * PEN;
  if (HEUR === "D") {
    // D: taxtanı açıq saxla — dolu xana və tək boşluq (4 tərəfi bağlı) cəriməsi
    h -= filled * PEN;
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < 10; x++) {
        if (b[y * 10 + x]) continue;
        const l = x === 0 || b[y * 10 + x - 1], r = x === 9 || b[y * 10 + x + 1];
        const u = y === 0 || b[(y - 1) * 10 + x], d = y === 9 || b[(y + 1) * 10 + x];
        if (l && r && u && d) h -= HOLE;
        else if ((l && r) || (u && d)) h -= HOLE / 4;
      }
  }
  return h;
}
module.exports = { evaluate };
