"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const ROWS = 10;
const COLS = 10;
const TOTAL_LEVELS = 100;
const PIECE_LIFT = 160;
const GRID_LIFT = 155;
const BASE_GRID_Y = 98;
const GRID_CARD_GAP = 24;
const PLACE_DURATION = 360;
const CLEAR_DURATION = 420;
const INTRO_DURATION = 1250;
const RESULT_DELAY = 1900;

const app = window.BlockMakerApp;
const gameSettings = app.getSettings();
const gameLanguage = app.getLanguage();

function gameText(key, parameters) {
  return app.t(key, parameters, gameLanguage);
}

function formatGameNumber(value) {
  return app.formatNumber(value, gameLanguage);
}

document.title = gameText("game.documentTitle");

const query = new URLSearchParams(window.location.search);
const requestedLevel = query.get("level") || 1;
const currentLevel = Math.min(
  app.clampLevel(requestedLevel),
  app.getUnlockedLevel(),
);
app.setLastLevel(currentLevel);
canvas.setAttribute(
  "aria-label",
  gameText("game.aria", { level: formatGameNumber(currentLevel) }),
);

let W = 0;
let H = 0;
let DPR = 1;
let cell = 36;
let dragBlock = 35;
let boardY = BASE_GRID_Y;

let score = 0;
let clearedLines = 0;
let movesLeft = 0;

let dragging = false;
let selected = -1;
let activePointerId = null;
let inputLocked = true;
let fingerX = 0;
let fingerY = 0;
let ghostX = 0;
let ghostY = 0;

let board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
let pieces = [];
let pieceColors = [];

let clearAnimation = null;
const placementAnimations = new Map();
let particles = [];
let burstFlash = null;

let introActive = true;
let introStart = performance.now();

let gameOver = false;
let gameOverReason = "moves";
let gameOverStart = 0;
let levelComplete = false;
let levelCompleteStart = 0;
let earnedStars = 0;
let redirectScheduled = false;

const colors = [
  "#00d9ff",
  "#ff3b81",
  "#8cff00",
  "#ffcc00",
  "#9b59ff",
  "#ff6b35",
];

const chapterNames = Array.from({ length: 10 }, (_, index) =>
  gameText(`chapter.${index + 1}`),
);

let audioContext = null;
let masterGain = null;
let effectsGain = null;
let musicGain = null;
let musicTimer = null;
let musicStep = 0;
let audioDisposed = false;

const MUSIC_MELODY = [
  261.63,
  329.63,
  392,
  329.63,
  293.66,
  null,
  329.63,
  440,
  392,
  329.63,
  293.66,
  null,
];

function createAudioContext() {
  if (
    audioDisposed ||
    audioContext ||
    (!gameSettings.sound && !gameSettings.music)
  ) {
    return audioContext;
  }

  const AudioContextConstructor =
    window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;

  try {
    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    effectsGain = audioContext.createGain();
    musicGain = audioContext.createGain();

    masterGain.gain.value = 0.28;
    effectsGain.gain.value = 0.18;
    musicGain.gain.value = 0.04;

    effectsGain.connect(masterGain);
    musicGain.connect(masterGain);
    masterGain.connect(audioContext.destination);
  } catch (error) {
    console.warn("Audio başladılmadı:", error);
    audioContext = null;
    masterGain = null;
    effectsGain = null;
    musicGain = null;
  }

  return audioContext;
}

function playSynthNote(
  frequency,
  delay,
  duration,
  volume,
  wave,
  destination,
) {
  if (
    audioDisposed ||
    !audioContext ||
    audioContext.state !== "running" ||
    !destination
  ) {
    return;
  }

  try {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const startAt = audioContext.currentTime + Math.max(0, delay);
    const endAt = startAt + Math.max(0.04, duration);

    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    envelope.gain.setValueAtTime(0.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, volume),
      startAt + 0.015,
    );
    envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);

    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.start(startAt);
    oscillator.stop(endAt + 0.02);
    oscillator.addEventListener(
      "ended",
      () => {
        oscillator.disconnect();
        envelope.disconnect();
      },
      { once: true },
    );
  } catch (error) {
    console.warn("Səs effekti səsləndirilmədi:", error);
  }
}

function playSoundEffect(name, intensity = 1) {
  if (!gameSettings.sound || !audioContext || !effectsGain) return;

  const boost = Math.min(3, Math.max(1, intensity));

  if (name === "placement") {
    playSynthNote(260, 0, 0.075, 0.38, "triangle", effectsGain);
    playSynthNote(390, 0.035, 0.09, 0.24, "sine", effectsGain);
    return;
  }

  if (name === "clear") {
    playSynthNote(440, 0, 0.12, 0.42, "sine", effectsGain);
    playSynthNote(
      587.33 + (boost - 1) * 45,
      0.075,
      0.16,
      0.38,
      "triangle",
      effectsGain,
    );
    playSynthNote(783.99, 0.15, 0.2, 0.3, "sine", effectsGain);
    return;
  }

  if (name === "success") {
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      playSynthNote(
        frequency,
        index * 0.095,
        0.24,
        0.34,
        "triangle",
        effectsGain,
      );
    });
    return;
  }

  if (name === "failure") {
    [392, 329.63, 261.63, 196].forEach((frequency, index) => {
      playSynthNote(
        frequency,
        index * 0.11,
        0.22,
        0.3,
        "sine",
        effectsGain,
      );
    });
  }
}

function scheduleMusicNote() {
  if (
    audioDisposed ||
    !gameSettings.music ||
    !audioContext ||
    audioContext.state !== "running" ||
    !musicGain
  ) {
    musicTimer = null;
    return;
  }

  const frequency = MUSIC_MELODY[musicStep % MUSIC_MELODY.length];
  musicStep += 1;

  if (frequency) {
    playSynthNote(frequency, 0, 0.5, 0.28, "sine", musicGain);
    playSynthNote(frequency / 2, 0, 0.58, 0.12, "triangle", musicGain);
  }

  musicTimer = window.setTimeout(scheduleMusicNote, 680);
}

function startMusic() {
  if (musicTimer !== null || !gameSettings.music) return;
  scheduleMusicNote();
}

function unlockAudio() {
  const context = createAudioContext();
  if (!context || audioDisposed) return;

  const startWhenReady = () => {
    if (!audioDisposed && context.state === "running") startMusic();
  };

  if (context.state === "suspended") {
    try {
      const resumeResult = context.resume();
      if (resumeResult && typeof resumeResult.then === "function") {
        resumeResult.then(startWhenReady).catch(() => {});
      } else {
        startWhenReady();
      }
    } catch (error) {
      console.warn("Audio aktivləşdirilmədi:", error);
    }
    return;
  }

  startWhenReady();
}

function vibrateFeedback(pattern) {
  if (!gameSettings.vibration || typeof navigator.vibrate !== "function")
    return;

  try {
    navigator.vibrate(pattern);
  } catch (error) {
    console.warn("Vibrasiya başladılmadı:", error);
  }
}

function stopAudio() {
  audioDisposed = true;

  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }

  if (typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(0);
    } catch (_error) {
      /* Vibrasiyanın dayandırılması dəstəklənmirsə əlavə iş tələb olunmur. */
    }
  }

  if (audioContext && audioContext.state !== "closed") {
    try {
      const closeResult = audioContext.close();
      if (closeResult && typeof closeResult.catch === "function") {
        closeResult.catch(() => {});
      }
    } catch (_error) {
      /* Səhifə bağlanarkən audio kontekst artıq bağlanmış ola bilər. */
    }
  }

  audioContext = null;
  masterGain = null;
  effectsGain = null;
  musicGain = null;
}

/*
  difficulty 0: çox sadə
  difficulty 1: sadə
  difficulty 2: orta
  difficulty 3: çətin
  difficulty 4: çox çətin
*/
const SHAPE_LIBRARY = [
  { difficulty: 0, cells: [[1]] },
  { difficulty: 0, cells: [[1, 1]] },
  { difficulty: 0, cells: [[1], [1]] },
  { difficulty: 0, cells: [[1, 1, 1]] },
  { difficulty: 0, cells: [[1], [1], [1]] },

  {
    difficulty: 1,
    cells: [
      [1, 1],
      [1, 0],
    ],
  },
  {
    difficulty: 1,
    cells: [
      [1, 1],
      [0, 1],
    ],
  },
  {
    difficulty: 1,
    cells: [
      [1, 0],
      [1, 1],
    ],
  },
  {
    difficulty: 1,
    cells: [
      [0, 1],
      [1, 1],
    ],
  },
  {
    difficulty: 1,
    cells: [
      [1, 1],
      [1, 1],
    ],
  },
  { difficulty: 1, cells: [[1, 1, 1, 1]] },
  { difficulty: 1, cells: [[1], [1], [1], [1]] },

  {
    difficulty: 2,
    cells: [
      [1, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [0, 1],
      [1, 1],
      [0, 1],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [0, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [1, 0],
      [1, 1],
      [1, 0],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [1, 1, 0],
      [0, 1, 1],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [0, 1, 1],
      [1, 1, 0],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [0, 1],
      [0, 1],
      [1, 1],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [1, 1],
      [1, 0],
      [1, 0],
    ],
  },
  {
    difficulty: 2,
    cells: [
      [1, 1],
      [0, 1],
      [0, 1],
    ],
  },

  { difficulty: 3, cells: [[1, 1, 1, 1, 1]] },
  { difficulty: 3, cells: [[1], [1], [1], [1], [1]] },
  {
    difficulty: 3,
    cells: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    difficulty: 3,
    cells: [
      [1, 0, 1],
      [1, 1, 1],
    ],
  },
  {
    difficulty: 3,
    cells: [
      [1, 1],
      [1, 1],
      [1, 0],
    ],
  },
  {
    difficulty: 3,
    cells: [
      [1, 1],
      [1, 1],
      [0, 1],
    ],
  },
  {
    difficulty: 3,
    cells: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 0, 0],
    ],
  },
  {
    difficulty: 3,
    cells: [
      [1, 1, 1],
      [0, 0, 1],
      [0, 0, 1],
    ],
  },

  {
    difficulty: 4,
    cells: [
      [1, 1, 1],
      [1, 1, 1],
    ],
  },
  {
    difficulty: 4,
    cells: [
      [1, 1],
      [1, 1],
      [1, 1],
    ],
  },
  {
    difficulty: 4,
    cells: [
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 1],
    ],
  },
  {
    difficulty: 4,
    cells: [
      [0, 0, 1],
      [0, 1, 1],
      [1, 1, 0],
    ],
  },
  {
    difficulty: 4,
    cells: [
      [1, 1, 1],
      [1, 0, 1],
    ],
  },
  {
    difficulty: 4,
    cells: [
      [1, 0, 1],
      [1, 1, 1],
    ],
  },
  {
    difficulty: 4,
    cells: [
      [1, 1, 0],
      [0, 1, 0],
      [0, 1, 1],
    ],
  },
  {
    difficulty: 4,
    cells: [
      [0, 1, 1],
      [0, 1, 0],
      [1, 1, 0],
    ],
  },
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createLevelConfig(level) {
  const chapter = Math.floor((level - 1) / 10);
  const boss = level % 10 === 0;
  const targetLines = 1 + Math.floor((level - 1) / 4) + (boss ? 1 : 0);
  const shapeTier = Math.min(4, Math.floor((level - 1) / 20));
  const initialDensity = Math.min(
    0.29,
    0.03 + (level - 1) * 0.00225 + (boss ? 0.018 : 0),
  );
  const moveLimit = Math.max(
    targetLines + 6,
    13 +
      Math.ceil(targetLines * 2.25) -
      Math.floor(level / 25) -
      (boss ? 2 : 0),
  );

  return {
    level,
    chapter,
    chapterName: chapterNames[chapter],
    boss,
    targetLines,
    shapeTier,
    initialDensity,
    moveLimit,
  };
}

/* Bu massiv real olaraq 1-dən 100-ə qədər bütün level parametrlərini saxlayır. */
const LEVELS = Array.from({ length: TOTAL_LEVELS }, (_, index) =>
  createLevelConfig(index + 1),
);
const levelConfig = LEVELS[currentLevel - 1];
movesLeft = levelConfig.moveLimit;

function mulberry32(seed) {
  let value = seed >>> 0;
  return function random() {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

/* Hər level öz sabit başlanğıc düzülüşünə və fiqur ardıcıllığına malikdir. */
const levelRandom = mulberry32(currentLevel * 982451653 + 13579);

function randomColor() {
  return colors[Math.floor(levelRandom() * colors.length)];
}

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  updateLayout();
}

function getCardLayout() {
  const sidePadding = 12;
  const gap = Math.max(8, Math.min(12, W * 0.025));
  const size = Math.min(110, (W - sidePadding * 2 - gap * 2) / 3);
  const start = (W - (size * 3 + gap * 2)) / 2;
  const y = H - size - 18;
  return { size, gap, start, y };
}

function updateLayout() {
  const cards = getCardLayout();
  const availableBottom = cards.y - GRID_CARD_GAP;
  const verticalRoom = availableBottom - BASE_GRID_Y;
  cell = Math.max(18, Math.min((W - 20) / COLS, verticalRoom / ROWS, 40));

  const boardHeight = ROWS * cell;
  const freeRoom = Math.max(0, verticalRoom - boardHeight);
  boardY = BASE_GRID_Y + freeRoom / 2;
  dragBlock = Math.min(35, cell);
}

function gridX() {
  return (W - COLS * cell) / 2;
}

function gridY() {
  return boardY;
}

function cloneShape(shape) {
  return shape.map((row) => [...row]);
}

function randomShape() {
  const allowed = SHAPE_LIBRARY.filter(
    (item) => item.difficulty <= levelConfig.shapeTier,
  );
  const difficultyBias = levelConfig.shapeTier === 0 ? 0 : levelRandom();

  let candidates = allowed;
  if (difficultyBias > 0.45) {
    const harder = allowed.filter(
      (item) => item.difficulty >= Math.max(0, levelConfig.shapeTier - 1),
    );
    if (harder.length > 0) candidates = harder;
  }

  const selectedShape =
    candidates[Math.floor(levelRandom() * candidates.length)];
  return cloneShape(selectedShape.cells);
}

function createBlockColors(shape) {
  const result = [];
  for (const row of shape) {
    for (const value of row) {
      if (value) result.push(randomColor());
    }
  }
  return result;
}

function generateInitialBoard() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const lowerBoardBias = 0.7 + (y / (ROWS - 1)) * 0.55;
      const edgeRelief = x === 0 || x === COLS - 1 ? 0.84 : 1;
      const chance = levelConfig.initialDensity * lowerBoardBias * edgeRelief;

      if (levelRandom() < chance) {
        board[y][x] = randomColor();
      }
    }
  }

  /* İlk levellərdə mərkəzdə rahat oyun sahəsi saxlanılır. */
  if (currentLevel <= 15) {
    for (let y = 3; y <= 6; y += 1) {
      for (let x = 3; x <= 6; x += 1) {
        if (levelRandom() < 0.75) board[y][x] = null;
      }
    }
  }

  /* Oyun başlamadan hazır dolu sətir və ya sütun yaranmasına icazə verilmir. */
  for (let y = 0; y < ROWS; y += 1) {
    if (board[y].every(Boolean)) {
      board[y][Math.floor(levelRandom() * COLS)] = null;
    }
  }

  for (let x = 0; x < COLS; x += 1) {
    let full = true;
    for (let y = 0; y < ROWS; y += 1) {
      if (!board[y][x]) {
        full = false;
        break;
      }
    }
    if (full) board[Math.floor(levelRandom() * ROWS)][x] = null;
  }
}

function createPieces() {
  pieces = [];
  pieceColors = [];

  for (let i = 0; i < 3; i += 1) {
    const shape = randomShape();
    pieces.push(shape);
    pieceColors.push(createBlockColors(shape));
  }
}

function ensureStartingMove() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (hasAvailableMove()) return;
    createPieces();
  }

  /* Çox nadir halda sahədə yer yoxdursa bir neçə xana boşaldılır. */
  for (let i = 0; i < 12; i += 1) {
    board[Math.floor(levelRandom() * ROWS)][Math.floor(levelRandom() * COLS)] =
      null;
  }
  createPieces();
}

function roundedRectPath(context, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function shadeColor(hex, amount) {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  const r = clamp((value >> 16) + amount, 0, 255);
  const g = clamp(((value >> 8) & 0xff) + amount, 0, 255);
  const b = clamp((value & 0xff) + amount, 0, 255);
  return `rgb(${r}, ${g}, ${b})`;
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const p = t - 1;
  return 1 + c3 * p * p * p + c1 * p * p;
}

function drawBlock(x, y, size, color, options = {}) {
  const { scale = 1, alpha = 1, glow = 8, flash = 0 } = options;
  const inset = Math.max(1.5, size * 0.045);
  const radius = Math.max(3, size * 0.14);
  const cx = x + size / 2;
  const cy = y + size / 2;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  const gradient = ctx.createLinearGradient(x, y, x, y + size);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.22, color);
  gradient.addColorStop(1, shadeColor(color, -70));

  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = gradient;
  roundedRectPath(
    ctx,
    x + inset,
    y + inset,
    size - inset * 2,
    size - inset * 2,
    radius,
  );
  ctx.fill();

  ctx.shadowBlur = 0;
  const shine = ctx.createLinearGradient(x, y, x + size, y + size);
  shine.addColorStop(0, "rgba(255,255,255,0.62)");
  shine.addColorStop(0.42, "rgba(255,255,255,0.15)");
  shine.addColorStop(1, "rgba(255,255,255,0)");

  ctx.fillStyle = shine;
  roundedRectPath(
    ctx,
    x + size * 0.12,
    y + size * 0.12,
    size * 0.76,
    size * 0.27,
    Math.max(2, radius * 0.7),
  );
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = Math.max(0.7, size * 0.025);
  roundedRectPath(
    ctx,
    x + inset,
    y + inset,
    size - inset * 2,
    size - inset * 2,
    radius,
  );
  ctx.stroke();

  if (flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, flash)})`;
    roundedRectPath(
      ctx,
      x + inset,
      y + inset,
      size - inset * 2,
      size - inset * 2,
      radius,
    );
    ctx.fill();
  }

  ctx.restore();
}

function canPlace(shape, x, y) {
  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) continue;

      const boardX = x + col;
      const boardY = y + row;

      if (
        boardX < 0 ||
        boardY < 0 ||
        boardX >= COLS ||
        boardY >= ROWS ||
        board[boardY][boardX]
      ) {
        return false;
      }
    }
  }
  return true;
}

function shapeCanFitAnywhere(shape) {
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (canPlace(shape, x, y)) return true;
    }
  }
  return false;
}

function hasAvailableMove() {
  return pieces.some((shape) => shapeCanFitAnywhere(shape));
}

function countShapeBlocks(shape) {
  let total = 0;
  for (const row of shape) {
    for (const value of row) total += value ? 1 : 0;
  }
  return total;
}

function placePiece(shape, colorsArray, x, y) {
  let colorIndex = 0;
  const now = performance.now();

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) continue;

      const boardX = x + col;
      const boardY = y + row;
      board[boardY][boardX] = colorsArray[colorIndex];
      placementAnimations.set(`${boardX},${boardY}`, now);
      colorIndex += 1;
    }
  }

  score += countShapeBlocks(shape) * 5;
  movesLeft -= 1;
  playSoundEffect("placement");
  vibrateFeedback(12);
  scheduleLineClear();
}

function scheduleLineClear() {
  const fullRows = [];
  const fullCols = [];

  for (let y = 0; y < ROWS; y += 1) {
    if (board[y].every(Boolean)) fullRows.push(y);
  }

  for (let x = 0; x < COLS; x += 1) {
    let full = true;
    for (let y = 0; y < ROWS; y += 1) {
      if (!board[y][x]) {
        full = false;
        break;
      }
    }
    if (full) fullCols.push(x);
  }

  const linesThisTurn = fullRows.length + fullCols.length;

  if (linesThisTurn === 0) {
    window.setTimeout(resolveTurn, 90);
    return;
  }

  playSoundEffect("clear", linesThisTurn);
  vibrateFeedback(linesThisTurn > 1 ? [18, 28, 24] : 22);

  const keys = new Set();
  const cells = [];

  for (const row of fullRows) {
    for (let x = 0; x < COLS; x += 1) keys.add(`${x},${row}`);
  }

  for (const col of fullCols) {
    for (let y = 0; y < ROWS; y += 1) keys.add(`${col},${y}`);
  }

  for (const key of keys) {
    const [x, y] = key.split(",").map(Number);
    cells.push({ x, y, color: board[y][x] });
  }

  clearedLines += linesThisTurn;
  score += linesThisTurn * 100;
  inputLocked = true;

  clearAnimation = {
    start: performance.now(),
    duration: CLEAR_DURATION,
    keys,
    cells,
  };
}

function resolveTurn() {
  if (gameOver || levelComplete) return;

  if (clearedLines >= levelConfig.targetLines) {
    startLevelComplete();
    return;
  }

  if (movesLeft <= 0) {
    startGameOver("moves");
    return;
  }

  if (!hasAvailableMove()) {
    startGameOver("nomoves");
    return;
  }

  inputLocked = false;
}

function calculateStars() {
  const remainingRatio = movesLeft / levelConfig.moveLimit;
  if (remainingRatio >= 0.34) return 3;
  if (remainingRatio >= 0.13) return 2;
  return 1;
}

function saveLevelResult() {
  earnedStars = calculateStars();
  app.recordWin(currentLevel, score, earnedStars);
}

function startLevelComplete() {
  if (levelComplete || gameOver) return;

  levelComplete = true;
  inputLocked = true;
  dragging = false;
  selected = -1;
  activePointerId = null;
  levelCompleteStart = performance.now();
  saveLevelResult();
  playSoundEffect("success");
  vibrateFeedback([32, 38, 52]);

  if (!redirectScheduled) {
    redirectScheduled = true;
    window.setTimeout(() => {
      app.navigate("levelComplete", {
        level: currentLevel,
        score,
        stars: earnedStars,
        next: Math.min(TOTAL_LEVELS, currentLevel + 1),
        completedAll: currentLevel === TOTAL_LEVELS ? 1 : 0,
      });
    }, RESULT_DELAY);
  }
}

function startGameOver(reason) {
  if (gameOver || levelComplete) return;

  gameOver = true;
  gameOverReason = reason;
  inputLocked = true;
  dragging = false;
  selected = -1;
  activePointerId = null;
  gameOverStart = performance.now();

  app.recordLoss(currentLevel, score);
  playSoundEffect("failure");
  vibrateFeedback([48, 45, 48]);

  if (!redirectScheduled) {
    redirectScheduled = true;
    window.setTimeout(() => {
      app.navigate("gameOver", {
        level: currentLevel,
        score,
        reason,
      });
    }, RESULT_DELAY);
  }
}

function spawnParticles(cells) {
  const x0 = gridX();
  const y0 = gridY();
  const now = performance.now();
  const diagonal = Math.hypot(W, H);

  burstFlash = { start: now, duration: 520 };

  for (const cellInfo of cells) {
    const centerX = x0 + (cellInfo.x + 0.5) * cell;
    const centerY = y0 + (cellInfo.y + 0.5) * cell;

    for (let i = 0; i < 14; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = diagonal * (0.22 + Math.random() * 0.34);
      const isSpark = Math.random() < 0.45;

      particles.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - diagonal * 0.04,
        size: Math.max(2.2, cell * (0.07 + Math.random() * 0.12)),
        color: Math.random() < 0.22 ? "#ffffff" : cellInfo.color,
        start: now,
        duration: 800 + Math.random() * 650,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 15,
        type: isSpark ? "spark" : "block",
      });
    }
  }

  if (particles.length > 700)
    particles = particles.slice(particles.length - 700);
}

function updateAnimations(now) {
  if (introActive && now - introStart >= INTRO_DURATION) {
    introActive = false;
    inputLocked = false;
    resolveTurn();
  }

  if (clearAnimation) {
    const progress = (now - clearAnimation.start) / clearAnimation.duration;
    if (progress >= 1) {
      for (const cellInfo of clearAnimation.cells) {
        board[cellInfo.y][cellInfo.x] = null;
        placementAnimations.delete(`${cellInfo.x},${cellInfo.y}`);
      }

      spawnParticles(clearAnimation.cells);
      clearAnimation = null;
      window.setTimeout(resolveTurn, 80);
    }
  }

  particles = particles.filter(
    (particle) => now - particle.start < particle.duration,
  );
  if (burstFlash && now - burstFlash.start >= burstFlash.duration)
    burstFlash = null;
}

function drawBackground() {
  const background = ctx.createLinearGradient(0, 0, 0, H);
  background.addColorStop(0, "#161626");
  background.addColorStop(1, "#090911");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(
    W / 2,
    H * 0.28,
    20,
    W / 2,
    H * 0.28,
    W * 0.7,
  );
  glow.addColorStop(0, "rgba(84,77,255,0.10)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
}

function drawHeader() {
  const padding = 18;
  const progress = clamp(clearedLines / levelConfig.targetLines, 0, 1);
  const barY = 59;
  const barWidth = W - padding * 2;

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 19px Arial";
  ctx.fillText(
    `${gameText("common.level")} ${formatGameNumber(currentLevel)}`,
    padding,
    25,
  );

  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font =
    gameLanguage === "RUS" && levelConfig.boss
      ? "600 10px Arial"
      : "600 12px Arial";
  ctx.fillText(
    levelConfig.boss
      ? `${levelConfig.chapterName} · ${gameText("game.bossLevel")}`
      : levelConfig.chapterName,
    padding,
    44,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffcc00";
  ctx.font = "800 18px Arial";
  ctx.fillText(formatGameNumber(score), W - padding, 25);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "600 12px Arial";
  ctx.fillText(
    gameText("game.moves", { count: formatGameNumber(movesLeft) }),
    W - padding,
    44,
  );

  ctx.fillStyle = "rgba(255,255,255,0.09)";
  roundedRectPath(ctx, padding, barY, barWidth, 10, 5);
  ctx.fill();

  if (progress > 0) {
    const gradient = ctx.createLinearGradient(
      padding,
      0,
      padding + barWidth,
      0,
    );
    gradient.addColorStop(0, "#00d9ff");
    gradient.addColorStop(0.5, "#9b59ff");
    gradient.addColorStop(1, "#ff3b81");
    ctx.shadowColor = "#9b59ff";
    ctx.shadowBlur = 10;
    ctx.fillStyle = gradient;
    roundedRectPath(
      ctx,
      padding,
      barY,
      Math.max(10, barWidth * progress),
      10,
      5,
    );
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "600 12px Arial";
  ctx.fillText(
    gameText("game.clear", {
      current: formatGameNumber(clearedLines),
      target: formatGameNumber(levelConfig.targetLines),
    }),
    padding,
    87,
  );

  ctx.textAlign = "right";
  ctx.fillText(
    `${formatGameNumber(currentLevel)}/${formatGameNumber(TOTAL_LEVELS)}`,
    W - padding,
    87,
  );
}

function drawGrid(now) {
  const x0 = gridX();
  const y0 = gridY();
  const boardWidth = COLS * cell;
  const boardHeight = ROWS * cell;

  ctx.fillStyle = "rgba(255,255,255,0.025)";
  roundedRectPath(ctx, x0 - 7, y0 - 7, boardWidth + 14, boardHeight + 14, 13);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1;

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      ctx.strokeRect(x0 + x * cell, y0 + y * cell, cell, cell);
      const color = board[y][x];
      if (!color) continue;

      let scale = 1;
      let alpha = 1;
      let glow = Math.max(5, cell * 0.22);
      let flash = 0;
      const key = `${x},${y}`;
      const placementStart = placementAnimations.get(key);

      if (placementStart !== undefined) {
        const progress = Math.min(1, (now - placementStart) / PLACE_DURATION);
        scale *= 0.72 + 0.28 * easeOutBack(progress);
        if (progress >= 1) placementAnimations.delete(key);
      }

      if (clearAnimation && clearAnimation.keys.has(key)) {
        const progress = Math.min(
          1,
          (now - clearAnimation.start) / clearAnimation.duration,
        );
        scale *= 1 + Math.sin(progress * Math.PI) * 0.18;
        alpha *= 1 - Math.max(0, (progress - 0.36) / 0.64);
        glow = 16 + Math.sin(progress * Math.PI) * 28;
        flash = Math.sin(progress * Math.PI) * 0.62;
      }

      drawBlock(x0 + x * cell, y0 + y * cell, cell, color, {
        scale,
        alpha,
        glow,
        flash,
      });
    }
  }
}

function drawGhost(shape) {
  const valid = canPlace(shape, ghostX, ghostY);
  const x0 = gridX();
  const y0 = gridY();

  ctx.save();
  ctx.strokeStyle = valid ? "#00ff66" : "#ff3b4f";
  ctx.shadowColor = valid ? "#00ff66" : "#ff3b4f";
  ctx.shadowBlur = 10;
  ctx.lineWidth = Math.max(2, cell * 0.07);

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) continue;
      roundedRectPath(
        ctx,
        x0 + (ghostX + col) * cell + 3,
        y0 + (ghostY + row) * cell + 3,
        cell - 6,
        cell - 6,
        Math.max(3, cell * 0.12),
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFloating(shape, x, y, colorsArray) {
  const width = shape[0].length * dragBlock;
  const height = shape.length * dragBlock;
  const startX = x - width / 2;
  const startY = y - PIECE_LIFT - height / 2;
  let colorIndex = 0;

  for (let row = 0; row < shape.length; row += 1) {
    for (let col = 0; col < shape[row].length; col += 1) {
      if (!shape[row][col]) continue;
      drawBlock(
        startX + col * dragBlock,
        startY + row * dragBlock,
        dragBlock,
        colorsArray[colorIndex],
        { glow: 14 },
      );
      colorIndex += 1;
    }
  }
}

function drawCards() {
  const { size, gap, start, y } = getCardLayout();

  for (let index = 0; index < pieces.length; index += 1) {
    const shape = pieces[index];
    const x = start + index * (size + gap);
    const usable = shapeCanFitAnywhere(shape);

    const cardGradient = ctx.createLinearGradient(x, y, x, y + size);
    cardGradient.addColorStop(
      0,
      usable ? "rgba(50,50,72,0.96)" : "rgba(55,32,42,0.92)",
    );
    cardGradient.addColorStop(
      1,
      usable ? "rgba(23,23,35,0.96)" : "rgba(30,16,23,0.92)",
    );

    ctx.save();
    ctx.shadowColor = usable ? "rgba(0,0,0,0.45)" : "rgba(255,59,79,0.25)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = cardGradient;
    roundedRectPath(ctx, x, y, size, size, Math.max(10, size * 0.11));
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = usable
      ? "rgba(255,255,255,0.10)"
      : "rgba(255,59,79,0.45)";
    ctx.lineWidth = 1;
    roundedRectPath(
      ctx,
      x + 0.5,
      y + 0.5,
      size - 1,
      size - 1,
      Math.max(10, size * 0.11),
    );
    ctx.stroke();

    const shapeBlock = Math.min(28, size * 0.255);
    const shapeWidth = shape[0].length * shapeBlock;
    const shapeHeight = shape.length * shapeBlock;
    const originX = x + (size - shapeWidth) / 2;
    const originY = y + (size - shapeHeight) / 2;
    let colorIndex = 0;

    ctx.save();
    ctx.globalAlpha = usable ? 1 : 0.42;
    for (let row = 0; row < shape.length; row += 1) {
      for (let col = 0; col < shape[row].length; col += 1) {
        if (!shape[row][col]) continue;
        drawBlock(
          originX + col * shapeBlock,
          originY + row * shapeBlock,
          shapeBlock,
          pieceColors[index][colorIndex],
          { glow: usable ? 7 : 2 },
        );
        colorIndex += 1;
      }
    }
    ctx.restore();
  }
}

function drawParticles(now) {
  if (burstFlash) {
    const progress = Math.min(
      1,
      (now - burstFlash.start) / burstFlash.duration,
    );
    const strength = Math.sin(progress * Math.PI) * 0.16;
    ctx.fillStyle = `rgba(255,255,255,${strength})`;
    ctx.fillRect(0, 0, W, H);
  }

  for (const particle of particles) {
    const progress = Math.min(1, (now - particle.start) / particle.duration);
    const seconds = (now - particle.start) / 1000;
    const x = particle.x + particle.vx * seconds;
    const y = particle.y + particle.vy * seconds + 90 * seconds * seconds;
    const alpha = Math.pow(1 - progress, 1.2);
    const size = particle.size * (1 - progress * 0.5);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(particle.rotation + particle.spin * seconds);
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = particle.type === "spark" ? 20 : 14;
    ctx.fillStyle = particle.color;

    if (particle.type === "spark") {
      roundedRectPath(
        ctx,
        -size * 0.25,
        -size * 1.7,
        size * 0.5,
        size * 3.4,
        size * 0.25,
      );
    } else {
      roundedRectPath(
        ctx,
        -size / 2,
        -size / 2,
        size,
        size,
        Math.max(1, size * 0.3),
      );
    }

    ctx.fill();
    ctx.restore();
  }
}

function drawPanel(title, subtitle, accent, now, startTime, footer) {
  const progress = Math.min(1, (now - startTime) / 500);
  const scale = 0.72 + 0.28 * easeOutBack(progress);
  const width = Math.min(340, W - 36);
  const height = 225;
  const x = (W - width) / 2;
  const y = (H - height) / 2;

  ctx.save();
  ctx.fillStyle = `rgba(5,5,14,${0.79 * progress})`;
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -H / 2);

  const gradient = ctx.createLinearGradient(x, y, x, y + height);
  gradient.addColorStop(0, "rgba(60,45,88,0.98)");
  gradient.addColorStop(1, "rgba(22,18,36,0.98)");
  ctx.shadowColor = accent;
  ctx.shadowBlur = 34;
  ctx.fillStyle = gradient;
  roundedRectPath(ctx, x, y, width, height, 24);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.5;
  roundedRectPath(ctx, x + 1, y + 1, width - 2, height - 2, 23);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 34px Arial";
  ctx.fillText(title, W / 2, y + 65);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "600 15px Arial";
  ctx.fillText(subtitle, W / 2, y + 101);

  ctx.fillStyle = accent;
  ctx.font = "800 25px Arial";
  ctx.fillText(
    gameText("game.score", { score: formatGameNumber(score) }),
    W / 2,
    y + 145,
  );

  ctx.fillStyle = "rgba(255,255,255,0.56)";
  ctx.font = "500 13px Arial";
  ctx.fillText(footer, W / 2, y + 190);
  ctx.restore();
}

function drawIntro(now) {
  if (!introActive) return;

  const elapsed = now - introStart;
  const enter = clamp(elapsed / 330, 0, 1);
  const leave = clamp((INTRO_DURATION - elapsed) / 260, 0, 1);
  const alpha = Math.min(enter, leave);
  const scale = 0.82 + easeOutBack(enter) * 0.18;

  ctx.save();
  ctx.fillStyle = `rgba(5,5,14,${0.66 * alpha})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = alpha;
  ctx.translate(W / 2, H / 2);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -H / 2);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = gameLanguage === "RUS" ? "900 42px Arial" : "900 48px Arial";
  ctx.shadowColor = levelConfig.boss ? "#ff3b81" : "#9b59ff";
  ctx.shadowBlur = 24;
  ctx.fillText(
    `${gameText("common.level")} ${formatGameNumber(currentLevel)}`,
    W / 2,
    H / 2 - 34,
  );
  ctx.shadowBlur = 0;

  ctx.fillStyle = levelConfig.boss ? "#ffcc00" : "#00d9ff";
  ctx.font = "800 18px Arial";
  ctx.fillText(
    levelConfig.boss ? gameText("game.bossLevel") : levelConfig.chapterName,
    W / 2,
    H / 2 + 2,
  );

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "600 15px Arial";
  ctx.fillText(
    gameText("game.target", {
      count: formatGameNumber(levelConfig.targetLines),
    }),
    W / 2,
    H / 2 + 40,
  );
  ctx.fillText(
    gameText("game.moveLimit", {
      count: formatGameNumber(levelConfig.moveLimit),
    }),
    W / 2,
    H / 2 + 66,
  );
  ctx.restore();
}

function drawGameOver(now) {
  if (!gameOver) return;
  const subtitle =
    gameOverReason === "moves"
      ? gameText("game.outOfMoves")
      : gameText("game.noMoves");
  drawPanel(
    gameText("game.lost"),
    subtitle,
    "#ff3b81",
    now,
    gameOverStart,
    gameText("game.openingLoss"),
  );
}

function drawLevelComplete(now) {
  if (!levelComplete) return;

  const progress = Math.min(1, (now - levelCompleteStart) / 500);
  const scale = 0.72 + 0.28 * easeOutBack(progress);
  const width = Math.min(340, W - 36);
  const height = 250;
  const x = (W - width) / 2;
  const y = (H - height) / 2;

  ctx.save();
  ctx.fillStyle = `rgba(5,5,14,${0.8 * progress})`;
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -H / 2);

  const gradient = ctx.createLinearGradient(x, y, x, y + height);
  gradient.addColorStop(0, "rgba(43,72,89,0.99)");
  gradient.addColorStop(1, "rgba(18,28,40,0.99)");
  ctx.shadowColor = "#00d9ff";
  ctx.shadowBlur = 36;
  ctx.fillStyle = gradient;
  roundedRectPath(ctx, x, y, width, height, 24);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.5;
  roundedRectPath(ctx, x + 1, y + 1, width - 2, height - 2, 23);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font =
    gameLanguage === "RUS" ? "900 27px Arial" : "900 31px Arial";
  ctx.fillText(gameText("game.complete"), W / 2, y + 57);

  ctx.fillStyle = "#ffcc00";
  ctx.font = "900 43px Arial";
  ctx.fillText(
    `${"★".repeat(earnedStars)}${"☆".repeat(3 - earnedStars)}`,
    W / 2,
    y + 112,
  );

  ctx.fillStyle = "#00d9ff";
  ctx.font = "800 25px Arial";
  ctx.fillText(
    gameText("game.score", { score: formatGameNumber(score) }),
    W / 2,
    y + 157,
  );

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "600 14px Arial";
  ctx.fillText(
    gameText("game.remainingMoves", {
      count: formatGameNumber(movesLeft),
    }),
    W / 2,
    y + 187,
  );

  ctx.fillStyle = "rgba(255,255,255,0.52)";
  ctx.font = "500 13px Arial";
  ctx.fillText(gameText("game.openingResult"), W / 2, y + 222);
  ctx.restore();
}

function draw(now) {
  updateLayout();
  updateAnimations(now);
  drawBackground();
  drawHeader();
  drawGrid(now);
  drawCards();

  if (dragging && selected >= 0) {
    const shape = pieces[selected];
    ghostX = Math.floor((fingerX - gridX()) / cell);
    ghostY = Math.floor((fingerY - GRID_LIFT - gridY()) / cell);
    drawGhost(shape);
    drawFloating(shape, fingerX, fingerY, pieceColors[selected]);
  }

  drawParticles(now);
  drawIntro(now);
  drawGameOver(now);
  drawLevelComplete(now);
  requestAnimationFrame(draw);
}

function findCardAt(x, y) {
  const { size, gap, start, y: cardY } = getCardLayout();
  for (let i = 0; i < 3; i += 1) {
    const cardX = start + i * (size + gap);
    if (x >= cardX && x <= cardX + size && y >= cardY && y <= cardY + size)
      return i;
  }
  return -1;
}

function endDrag() {
  if (!dragging || selected < 0) return;

  const shape = pieces[selected];
  if (canPlace(shape, ghostX, ghostY)) {
    inputLocked = true;
    placePiece(shape, pieceColors[selected], ghostX, ghostY);

    const newShape = randomShape();
    pieces[selected] = newShape;
    pieceColors[selected] = createBlockColors(newShape);
  }

  dragging = false;
  selected = -1;
  activePointerId = null;
}

if (gameSettings.sound || gameSettings.music) {
  window.addEventListener("pointerdown", unlockAudio, {
    once: true,
    passive: true,
    capture: true,
  });
}

canvas.addEventListener("pointerdown", (event) => {
  if (inputLocked || introActive || gameOver || levelComplete) return;

  const index = findCardAt(event.clientX, event.clientY);
  if (index < 0 || !shapeCanFitAnywhere(pieces[index])) return;

  selected = index;
  dragging = true;
  activePointerId = event.pointerId;
  fingerX = event.clientX;
  fingerY = event.clientY;
  canvas.setPointerCapture?.(event.pointerId);
  event.preventDefault();
});

canvas.addEventListener("pointermove", (event) => {
  if (!dragging || event.pointerId !== activePointerId) return;
  fingerX = event.clientX;
  fingerY = event.clientY;
  event.preventDefault();
});

canvas.addEventListener("pointerup", (event) => {
  if (!dragging || event.pointerId !== activePointerId) return;
  endDrag();
  canvas.releasePointerCapture?.(event.pointerId);
  event.preventDefault();
});

canvas.addEventListener("pointercancel", (event) => {
  if (!dragging || event.pointerId !== activePointerId) return;
  dragging = false;
  selected = -1;
  activePointerId = null;
  canvas.releasePointerCapture?.(event.pointerId);
});

window.addEventListener("resize", resize);
window.addEventListener("pagehide", stopAudio, { once: true });

generateInitialBoard();
createPieces();
ensureStartingMove();
resize();
requestAnimationFrame(draw);
