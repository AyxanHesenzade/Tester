// Block Maker oyununun məntiqinin dəqiq surəti (game.js-dən köçürülüb).
// Məqsəd: hər raund üçün 3 ulduz verən gediş ardıcıllığını tapmaq.
"use strict";
const SHAPES = require("./shapes.js");
const ROWS = 10, COLS = 10, NCOLORS = 6;

// --- game.js: createLevelConfig ---
function levelConfig(level) {
  const boss = level % 10 === 0;
  const targetLines = 1 + Math.floor((level - 1) / 4) + (boss ? 1 : 0);
  const shapeTier = Math.min(4, Math.floor((level - 1) / 20));
  const initialDensity = Math.min(0.29, 0.03 + (level - 1) * 0.00225 + (boss ? 0.018 : 0));
  const moveLimit = Math.max(targetLines + 6,
    13 + Math.ceil(targetLines * 2.25) - Math.floor(level / 25) - (boss ? 2 : 0));
  return { level, boss, targetLines, shapeTier, initialDensity, moveLimit };
}

// --- game.js: mulberry32 (vəziyyəti kopyalana bilən variant) ---
function rngNext(st) {
  st.v = (st.v + 0x6d2b79f5) >>> 0;
  let r = st.v;
  r = Math.imul(r ^ (r >>> 15), r | 1);
  r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
}

function shapeCells(cells) {
  const out = [];
  for (let r = 0; r < cells.length; r++)
    for (let c = 0; c < cells[r].length; c++) if (cells[r][c]) out.push([c, r]);
  return out;
}
const SHAPE_DATA = SHAPES.map((s, i) => ({ id: i, difficulty: s.difficulty, cells: shapeCells(s.cells) }));

// --- game.js: randomShape + createBlockColors (RNG çağırış sırası eynidir) ---
function randomShape(cfg, st) {
  const allowed = SHAPE_DATA.filter((s) => s.difficulty <= cfg.shapeTier);
  const bias = cfg.shapeTier === 0 ? 0 : rngNext(st);
  let cand = allowed;
  if (bias > 0.45) {
    const harder = allowed.filter((s) => s.difficulty >= Math.max(0, cfg.shapeTier - 1));
    if (harder.length) cand = harder;
  }
  const shape = cand[Math.floor(rngNext(st) * cand.length)];
  for (let i = 0; i < shape.cells.length; i++) rngNext(st); // rənglər
  return shape.id;
}

function canPlace(board, sid, x, y) {
  for (const [c, r] of SHAPE_DATA[sid].cells) {
    const bx = x + c, by = y + r;
    if (bx < 0 || by < 0 || bx >= COLS || by >= ROWS || board[by * COLS + bx]) return false;
  }
  return true;
}
function fitsAnywhere(board, sid) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (canPlace(board, sid, x, y)) return true;
  return false;
}

// --- game.js: generateInitialBoard + createPieces + ensureStartingMove ---
function initLevel(level) {
  const cfg = levelConfig(level);
  const st = { v: (level * 982451653 + 13579) >>> 0 };
  const board = new Uint8Array(ROWS * COLS);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const lower = 0.7 + (y / (ROWS - 1)) * 0.55;
      const edge = x === 0 || x === COLS - 1 ? 0.84 : 1;
      if (rngNext(st) < cfg.initialDensity * lower * edge) { board[y * COLS + x] = 1; rngNext(st); }
    }
  if (level <= 15)
    for (let y = 3; y <= 6; y++) for (let x = 3; x <= 6; x++) if (rngNext(st) < 0.75) board[y * COLS + x] = 0;
  for (let y = 0; y < ROWS; y++) {
    let full = true;
    for (let x = 0; x < COLS; x++) if (!board[y * COLS + x]) { full = false; break; }
    if (full) board[y * COLS + Math.floor(rngNext(st) * COLS)] = 0;
  }
  for (let x = 0; x < COLS; x++) {
    let full = true;
    for (let y = 0; y < ROWS; y++) if (!board[y * COLS + x]) { full = false; break; }
    if (full) board[Math.floor(rngNext(st) * ROWS) * COLS + x] = 0;
  }
  let pieces = [randomShape(cfg, st), randomShape(cfg, st), randomShape(cfg, st)];
  let ok = false;
  for (let a = 0; a < 30; a++) {
    if (pieces.some((p) => fitsAnywhere(board, p))) { ok = true; break; }
    pieces = [randomShape(cfg, st), randomShape(cfg, st), randomShape(cfg, st)];
  }
  if (!ok) {
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(rngNext(st) * ROWS), c = Math.floor(rngNext(st) * COLS);
      board[r * COLS + c] = 0;
    }
    pieces = [randomShape(cfg, st), randomShape(cfg, st), randomShape(cfg, st)];
  }
  return { cfg, board, pieces, rng: st.v, cleared: 0, moves: 0, score: 0, path: [] };
}

// Bir gediş: slot-dakı fiquru (x,y)-ə qoy, yenisini yarat, xətləri sil.
function applyMove(s, slot, x, y) {
  const board = s.board.slice();
  const sid = s.pieces[slot];
  for (const [c, r] of SHAPE_DATA[sid].cells) board[(y + r) * COLS + x + c] = 1;
  const st = { v: s.rng };
  const pieces = s.pieces.slice();
  pieces[slot] = randomShape(s.cfg, st);
  const rows = [], cols = [];
  for (let yy = 0; yy < ROWS; yy++) {
    let f = true; for (let xx = 0; xx < COLS; xx++) if (!board[yy * COLS + xx]) { f = false; break; }
    if (f) rows.push(yy);
  }
  for (let xx = 0; xx < COLS; xx++) {
    let f = true; for (let yy = 0; yy < ROWS; yy++) if (!board[yy * COLS + xx]) { f = false; break; }
    if (f) cols.push(xx);
  }
  for (const r of rows) for (let xx = 0; xx < COLS; xx++) board[r * COLS + xx] = 0;
  for (const c of cols) for (let yy = 0; yy < ROWS; yy++) board[yy * COLS + c] = 0;
  const lines = rows.length + cols.length;
  return {
    cfg: s.cfg, board, pieces, rng: st.v,
    cleared: s.cleared + lines, moves: s.moves + 1,
    score: s.score + SHAPE_DATA[sid].cells.length * 5 + lines * 100,
    path: s.path.concat([[slot, x, y]]),
  };
}

function stars(cfg, moves) {
  const ratio = (cfg.moveLimit - moves) / cfg.moveLimit;
  return ratio >= 0.34 ? 3 : ratio >= 0.13 ? 2 : 1;
}

module.exports = { ROWS, COLS, SHAPE_DATA, levelConfig, initLevel, applyMove, canPlace, fitsAnywhere, stars };
