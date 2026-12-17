// Hər raund üçün ən az gedişlə hədəf xətləri silən ardıcıllığı tapır (beam search).
// İstifadə: node solve.js [başla] [son]   → nəticə: solutions.json
"use strict";
const fs = require("fs");
const path = require("path");
const S = require("./sim.js");
const { ROWS, COLS } = S;

// Vəziyyətin "yaxşılığı": silinmiş xətt + dolmağa yaxın sətir/sütunlar.
const { evaluate } = require("./heur.js");

function key(s) {
  return Buffer.from(s.board).toString("base64") + s.pieces.slice().sort().join(",") + s.rng;
}

function solveLevel(level, width) {
  const start = S.initLevel(level);
  const cfg = start.cfg;
  let beam = [start];
  let best = null;
  for (let depth = 0; depth < cfg.moveLimit && beam.length; depth++) {
    const next = new Map();
    for (const s of beam) {
      for (let slot = 0; slot < 3; slot++) {
        const sid = s.pieces[slot];
        if (s.pieces.indexOf(sid) < slot) continue; // eyni fiqur başqa slotda — nəticə eynidir
        for (let y = 0; y < ROWS; y++)
          for (let x = 0; x < COLS; x++) {
            if (!S.canPlace(s.board, sid, x, y)) continue;
            const n = S.applyMove(s, slot, x, y);
            if (n.cleared >= cfg.targetLines) {
              if (!best || n.moves < best.moves) best = n;
              continue;
            }
            const k = key(n);
            if (!next.has(k)) { n.h = evaluate(n); next.set(k, n); }
          }
      }
    }
    if (best) break; // BFS dərinliyi ilə gedirik — ilk tapılan ən az gedişlidir
    beam = [...next.values()].sort((a, b) => b.h - a.h).slice(0, width);
  }
  return { level, cfg, best };
}

const from = +(process.argv[2] || 1), to = +(process.argv[3] || 100);
const out = path.join(__dirname, "solutions.json");
const all = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
for (let lv = from; lv <= to; lv++) {
  let r = null;
  for (const w of (process.env.WIDTHS || "300,2000").split(",").map(Number)) {
    r = solveLevel(lv, w);
    if (r.best && S.stars(r.cfg, r.best.moves) === 3) break;
  }
  const b = r.best;
  const st = b ? S.stars(r.cfg, b.moves) : 0;
  const old = all[lv];
  if (old && old.moves && (!b || old.moves <= b.moves)) { console.log(`Level ${lv}: köhnə həll saxlanıldı (${old.moves} gediş)`); continue; }
  all[lv] = { target: r.cfg.targetLines, limit: r.cfg.moveLimit, moves: b ? b.moves : null,
              stars: st, score: b ? b.score : 0, path: b ? b.path : [] };
  console.log(`Level ${lv}: hədəf ${r.cfg.targetLines}, limit ${r.cfg.moveLimit}, gediş ${b ? b.moves : "-"}, ulduz ${st}`);
  fs.writeFileSync(out, JSON.stringify(all));
}
