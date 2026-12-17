// Bütün raundları ardıcıl oynayır: oyna → ekran şəkli → NEXT LEVEL → (reklam varsa bağla).
// İstifadə: node run.js <başla> <son>
// Başlamazdan əvvəl telefonda <başla> raundunun oyun ekranı açıq olmalıdır.
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { playLevel, openLevelFromList, adb, sleep } = require("./play.js");

const ADB_PATH = "C:/Users/ayxan.hv/AppData/Local/vysor/app-6.0.23/resources/app/native/win32/adb.exe";
const SHOTS = path.join(__dirname, "..", "ekranlar");
fs.mkdirSync(SHOTS, { recursive: true });
const LOG = path.join(__dirname, "run-log.txt");
const log = (m) => { console.log(m); fs.appendFileSync(LOG, `${new Date().toISOString()} ${m}\n`); };

function resumed() {
  const out = adb("shell", "dumpsys activity activities | grep topResumedActivity");
  return out.trim();
}

// Oyuna qayıt: reklam açıqdırsa yalnız onu BACK ilə bağla; oyundan çıxılıbsa oyunu yenidən aç.
function closeAds() {
  for (let i = 0; i < 40; i++) {
    const r = resumed();
    if (r.includes("az.hewart.blockmaker/.MainActivity")) return true;
    if (r.includes("AdActivity") || r.includes("com.google.android.gms")) {
      if (i === 0) log("  reklam aşkarlandı — bağlanır");
      adb("shell", "input", "keyevent", "KEYCODE_BACK");
    } else {
      log("  oyun önündə deyil — yenidən açılır");
      adb("shell", "monkey", "-p", "az.hewart.blockmaker", "-c", "android.intent.category.LAUNCHER", "1");
      sleep(5000);
    }
    sleep(1500);
  }
  return false;
}

// Levels səhifəsinə get (səhifə həmişə yuxarıdan açılır).
function gotoLevelsPage() {
  adb("shell", "input", "keyevent", "KEYCODE_BACK"); // oyun → levels
  sleep(2500);
  if (!closeAds()) return false;
  // oyun yenidən açılıbsa ana ekrandayıq → PLAY
  const raw = require("child_process").execFileSync(ADB_PATH, ["exec-out", "screencap"], { maxBuffer: 1e8 });
  const off = raw.length - 720 * 1600 * 4, i = off + (825 * 720 + 200) * 4;
  if (raw[i + 2] > 200 && raw[i + 1] > 180 && raw[i] < 80) { adb("shell", "input", "tap", "360", "825"); sleep(2500); }
  return true;
}

function screenshot(file) {
  adb("shell", "screencap", "-p", "/sdcard/bm.png");
  adb("pull", "/sdcard/bm.png", file);
}

// Nəticə ekranında 3 ulduzun sarı olub-olmadığını piksel ilə yoxla.
function starsOnScreen(file) {
  const py = `from PIL import Image;im=Image.open(r"${file}").convert("RGB")
n=0
for x in (280,360,440):
  r,g,b=im.getpixel((x,665))
  n+= r>200 and g>170 and b<90
print(n)`;
  return +execFileSync("python", ["-c", py], { encoding: "utf8" }).trim();
}

// Həll hələ hesablanmayıbsa, solve.js yazana qədər gözlə.
function getSolution(lv) {
  for (;;) {
    try {
      const all = JSON.parse(fs.readFileSync(path.join(__dirname, "solutions.json"), "utf8"));
      if (all[lv]) return all[lv];
    } catch (e) { /* fayl yazılarkən oxundu — yenidən cəhd */ }
    sleep(5000);
  }
}
const from = +process.argv[2], to = +process.argv[3];
for (let lv = from; lv <= to; lv++) {
  const sol = getSolution(lv);
  if (!sol || !sol.path.length) { log(`Level ${lv}: həll yoxdur — dayandım`); process.exit(1); }
  if (!closeAds()) { log("Oyuna qayıtmaq olmadı — dayandım"); process.exit(1); }
  let ok = playLevel(lv, sol, log);
  for (let retry = 1; !ok && retry <= 3; retry++) {
    log(`Level ${lv}: ayrı düşdü — Levels səhifəsindən yenidən açılır (cəhd ${retry})`);
    if (!gotoLevelsPage()) break;
    openLevelFromList(lv);
    sleep(1500);
    ok = playLevel(lv, sol, log);
  }
  if (!ok) { log(`Level ${lv}: alınmadı — dayandım`); process.exit(1); }
  sleep(4000); // RESULT_DELAY 1900 ms + səhifə keçidi
  const file = path.join(SHOTS, `level-${String(lv).padStart(3, "0")}.png`);
  screenshot(file);
  const st = starsOnScreen(file);
  log(`Level ${lv}: ${sol.path.length} gediş, gözlənilən ${sol.stars}⭐, ekranda ${st}⭐, xal ${sol.score}`);
  if (st < sol.stars) { log(`Level ${lv}: gözlənilən nəticə alınmadı — dayandım`); process.exit(1); }
  if (lv === 100) break;
  adb("shell", "input", "tap", "360", "941"); // NEXT LEVEL
  sleep(2500);
}
log("Bitdi.");
