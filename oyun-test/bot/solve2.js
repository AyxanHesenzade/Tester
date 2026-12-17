// Təkmilləşdirilmiş beam search: node solve2.js level width heur seed maxMoves -> JSON sətri
"use strict";
const S = require("./sim.js");
const [lv, W, H, SEED, MAXM] = process.argv.slice(2).map(Number);
let rs = (SEED * 2654435761) >>> 0;
const rnd = () => { rs = (rs + 0x6d2b79f5) >>> 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const P = [3, 2.5, 4, 3, 3.5][H % 5], HOLE = [40, 20, 60, 0, 30][H % 5], NOISE = SEED ? 0.08 : 0;
function ev(s) {
  const b = s.board; let h = s.cleared * 4000;
  for (let i = 0; i < 20; i++) {
    let n = 0;
    for (let j = 0; j < 10; j++) n += i < 10 ? b[i * 10 + j] : b[j * 10 + (i - 10)];
    h += Math.pow(n, P) * (P >= 4 ? 0.1 : 1);
  }
  if (HOLE) for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    if (b[y * 10 + x]) continue;
    const l = x === 0 || b[y * 10 + x - 1], r = x === 9 || b[y * 10 + x + 1];
    const u = y === 0 || b[y * 10 - 10 + x], d = y === 9 || b[y * 10 + 10 + x];
    if (l && r && u && d) h -= HOLE;
  }
  return h * (1 + NOISE * (rnd() - 0.5));
}
const start = S.initLevel(lv), cfg = start.cfg;
let beam = [start], best = null;
for (let d = 0; d < MAXM - 1 && beam.length && !best; d++) {
  const next = new Map();
  for (const s of beam) for (let slot = 0; slot < 3; slot++) {
    const sid = s.pieces[slot]; if (s.pieces.indexOf(sid) < slot) continue;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
      if (!S.canPlace(s.board, sid, x, y)) continue;
      const n = S.applyMove(s, slot, x, y);
      if (n.cleared >= cfg.targetLines) { if (!best) best = n; continue; }
      const k = Buffer.from(n.board).toString("latin1") + n.pieces.slice().sort().join(",") + n.rng;
      if (!next.has(k)) { n.h = ev(n); n.path = null; n.par = s; n.mv = [slot, x, y]; next.set(k, n); }
    }
  }
  beam = [...next.values()].sort((a, b) => b.h - a.h).slice(0, W);
  for (const s of beam) { s.path = s.par.path.concat([s.mv]); }
  for (const s of beam) { s.par = null; }
}
console.log(JSON.stringify(best ? { level: lv, moves: best.moves, path: best.path } : { level: lv, moves: null }));
