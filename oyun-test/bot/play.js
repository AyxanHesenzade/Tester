// solutions.json-dakı gedişləri telefonda adb swipe ilə real oynayır.
// Hər gedişdən sonra ekrandakı taxtanı oxuyub simulyatorla müqayisə edir.
"use strict";
const { execFileSync } = require("child_process");
const S = require("./sim.js");
const ADB = "C:/Users/ayxan.hv/AppData/Local/vysor/app-6.0.23/resources/app/native/win32/adb.exe";

// Ekran: 720x1600 px, density 300 → DPR 1.875 → CSS 384 x 853.33 (game.js layout formulası)
const SW = 720, SH = 1600;
const DPR = 300 / 160, W = SW / DPR, H = SH / DPR;
const GRID_LIFT = 155, BASE_GRID_Y = 98, GRID_CARD_GAP = 24;
const gap = Math.max(8, Math.min(12, W * 0.025));
const size = Math.min(110, (W - 24 - gap * 2) / 3);
const cardStart = (W - (size * 3 + gap * 2)) / 2;
const cardY = H - size - 18;
const room = cardY - GRID_CARD_GAP - BASE_GRID_Y;
const cell = Math.max(18, Math.min((W - 20) / 10, room / 10, 40));
const boardY = BASE_GRID_Y + Math.max(0, room - 10 * cell) / 2;
const gridX = (W - 10 * cell) / 2;

const px = (v) => Math.round(v * DPR);
const adb = (...a) => execFileSync(ADB, a, { encoding: "utf8" });
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// Ekrandan taxtanı oxu: hər xananın mərkəzi parlaqdırsa — dolu.
function readBoard() {
  const raw = execFileSync(ADB, ["exec-out", "screencap"], { maxBuffer: 1e8 });
  const off = raw.length - SW * SH * 4;
  const b = new Uint8Array(100);
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 10; x++) {
      const cx = px(gridX + (x + 0.5) * cell), cy = px(boardY + (y + 0.62) * cell);
      const i = off + (cy * SW + cx) * 4;
      b[y * 10 + x] = Math.max(raw[i], raw[i + 1], raw[i + 2]) > 110 ? 1 : 0;
    }
  return b;
}
const same = (a, b) => a.every((v, i) => v === b[i]);
const show = (b) => Array.from({ length: 10 }, (_, y) => Array.from(b.slice(y * 10, y * 10 + 10)).map((v) => (v ? "#" : ".")).join("")).join("\n");

function swipeMove(slot, x, y) {
  const fromX = cardStart + slot * (size + gap) + size / 2;
  const fromY = cardY + size / 2;
  // game.js: ghostX = floor((fingerX - gridX)/cell), ghostY = floor((fingerY - GRID_LIFT - boardY)/cell)
  const toX = gridX + (x + 0.5) * cell;
  const toY = boardY + GRID_LIFT + (y + 0.5) * cell;
  // Oyun ghost xananı yalnız draw() zamanı hesablayır — barmağı hədəfdə bir az saxlamaq lazımdır,
  // yoxsa fiqur barmağın əvvəlki mövqeyinə (1 xana sağ/aşağı) düşə bilər.
  const [ax, ay, bx, by] = [px(fromX), px(fromY), px(toX), px(toY)];
  const steps = [0.25, 0.5, 0.75, 1].map((t) => `input motionevent MOVE ${Math.round(ax + (bx - ax) * t)} ${Math.round(ay + (by - ay) * t)}`);
  adb("shell", [`input motionevent DOWN ${ax} ${ay}`, ...steps, "sleep 0.15", `input motionevent MOVE ${bx} ${by}`, "sleep 0.15", `input motionevent UP ${bx} ${by}`].join("; "));
}

// Taxta gözlənilən vəziyyətə gələnə qədər gözlə (2 ardıcıl uyğun oxunuş).
function waitBoard(expected, timeoutMs) {
  const end = Date.now() + timeoutMs;
  let hits = 0, last = null;
  while (Date.now() < end) {
    last = readBoard();
    if (same(last, expected)) { if (++hits >= 2) return { ok: true, last }; }
    else hits = 0;
    sleep(150);
  }
  return { ok: false, last };
}

// Raundu oyna. Uğurlu olsa true; ayrı düşsə false.
function playLevel(level, sol, log = console.log) {
  let s = S.initLevel(level);
  const first = waitBoard(s.board, 6000);
  if (!first.ok) { log(`  başlanğıc taxta uyğun deyil:\n${show(first.last)}`); return false; }
  sleep(300);
  for (let i = 0; i < sol.path.length; i++) {
    const [slot, x, y] = sol.path[i];
    const prev = s.board;
    s = S.applyMove(s, slot, x, y);
    const last = i === sol.path.length - 1;
    let done = false;
    for (let attempt = 0; attempt < 3 && !done; attempt++) {
      swipeMove(slot, x, y);
      if (last) { done = true; break; } // son gedişdən sonra nəticə ekranı açılır
      let r = waitBoard(s.board, 3500);
      if (!r.ok) r = waitBoard(s.board, 4000); // animasiya gecikibsə bir az da gözlə
      if (r.ok) { done = true; break; }
      if (same(r.last, prev)) { log(`  gediş ${i + 1} itdi — yenidən göndərilir`); continue; }
      log(`  gediş ${i + 1}: taxta fərqlidir\ngözlənilən:\n${show(s.board)}\nekranda:\n${show(r.last)}`);
      return false;
    }
    if (!done) return false;
    sleep(250); // resolveTurn → inputLocked=false
  }
  return true;
}

// Levels səhifəsindən (scroll=0) istənilən raundu aç.
function openLevelFromList(level) {
  let rows = Math.floor((level - 1) / 3);
  while (rows > 0) {
    const r = Math.min(3, rows);
    adb("shell", "input", "swipe", "360", "1250", "360", String(1250 - r * 253), "1500");
    sleep(700);
    rows -= r;
  }
  const col = (level - 1) % 3;
  adb("shell", "input", "tap", String([137, 360, 584][col]), "393");
}

module.exports = { playLevel, openLevelFromList, readBoard, adb, sleep, px, show };
