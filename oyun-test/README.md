# Öz oyunum — 100 raundda 3 ulduz (oynamadan)

## Məqsəd
Samsung telefonda quraşdırılmış **local (offline) blok oyununda** 100 raundun hamısında
oynamadan **3 ulduz** əldə etmək.

## Oyun haqqında bildiklərimiz
| Sahə | Məlumat |
|---|---|
| Növ | Blok oyunu |
| Raund sayı | 100 |
| Online? | Xeyir, tam local |
| Cihaz | Samsung (Android) |
| Oyunun adı | ❓ (hələ bilinmir) |
| Paket adı | ❓ (telefon qoşulanda tapılacaq) |
| Mühərrik | ❓ (Unity / digər) |

## Əsas fikir
Oyun local-dırsa, ulduzlar telefonda bir faylda saxlanır. Unity oyunlarında adətən:
```
/data/data/<paket.adı>/shared_prefs/<paket.adı>.v2.playerprefs.xml
```
Fayldakı dəyərləri (məs. `Level_1_Stars`) `3` etsək, oyun açılanda bütün raundlar 3 ulduzlu görünəcək.

## Status
- [x] Kompüterdə `adb` tapıldı (Vysor-un içindən):
  `C:\Users\ayxan.hv\AppData\Local\vysor\app-6.0.23\resources\app\native\win32\adb.exe`
- [x] Telefon qoşuldu: **Galaxy A07 (SM-A075F), Android 17**, serial `R8YYA1TYHKB`
  - Problem 1: "Device Descriptor Request Failed" → yuva/kabel (fiziki)
  - Problem 2: USB tethering rejimi → File transfer-ə keçildi
  - Problem 3: USB debugging sönülü idi → yandırıldı
- [x] Ehtimal olunan oyun: **`az.hewart.blockmaker`** v1.0.0 (Play Store, 17.12.2026 quraşdırılıb)
  - `run-as` → **not debuggable** (release build)
  - Split APK: base + config.az + config.en + config.xhdpi
  - Kompüterdə: Java 17 ✅, Python 3.12 ✅, apktool ❌
- [x] Oyun təsdiqləndi: `az.hewart.blockmaker` (Cordova — HTML/JS, Unity deyil)
- [x] Ulduzlar: WebView `localStorage` → `blockMakerLevelStars` (JSON), `blockMakerUnlockedLevel`
- [x] `app-state.js`-in əvvəlinə 100 raunda 3 ulduz yazan kod əlavə edildi (`patch.py`)
- [x] 4 APK debug açarla imzalandı (uber-apk-signer), köhnə oyun silindi, yenisi quraşdırıldı ✅
- ⚠️ Play Store update etsə — orijinala qayıdır, ulduzlar sıfırlanır

## Nəticə: TAMAMLANDI (17.12.2026)
- [ ] Ulduzların saxlandığı yer
- [ ] Faylı dəyişmək
- [ ] Nəticəni yoxlamaq

## Səndən gözlənilən (telefonu qoşmaq)
1. Settings → About phone → Software information → **Build number**-a 7 dəfə bas.
2. Settings → Developer options → **USB debugging** yandır.
3. Data kabeli ilə qoş, telefonda **Allow** bas (Always allow).
4. Oyunun adını Claude-a yaz.

## Növbəti addımlar (Claude edəcək)
1. `adb devices` — telefon görünür?
2. Paket adını tap: `adb shell pm list packages | findstr <ad>`
3. Debuggable yoxla: `adb shell run-as <paket> ls` 
   - İşləsə → birbaşa faylı oxu/dəyiş.
   - İşləməsə → APK-nı `apktool` ilə debuggable et, yenidən imzala, quraşdır.
     ⚠️ Bu zaman oyun silinib yenidən qurulur — **indiki proqres itə bilər**.
4. Ulduz faylında 100 raunda `3` yaz.
5. Oyunu aç, yoxla.

## Tester qeydi (müsahibə üçün)
Ulduzların lokal fayldan asanlıqla dəyişdirilə bilməsi — **"Client-side data is not protected"**.
Offline oyunda severity: **Low**. Online reytinq/mükafat olsaydı: **High**.

---

# Mərhələ 2: Real oyun bot ilə (17.12.2026)

## Vəziyyət (dayandırılıb)
- Telefonda **orijinal oyun + bir dəfəlik bərpa** (1–39 real nəticələr, 40 açıldı) quraşdırılıb.
- Bot **1–39** və **41–61** raundlarını real oynayıb. Növbəti: **62**.
- 40 və 100 keçilməzdir → `BUG_LEVEL_40.md`.
- Ekran şəkilləri: `ekranlar/level-XXX.png`, log: `bot/run-log.txt`.

## Evdə davam etmək
1. Telefonu qoş (USB debugging, Allow).
2. Oyunda Level 62-ni aç (oyun ekranı görünsün).
3. Terminalda:
   ```
   cd "oyun-test/bot"
   node run.js 62 99
   ```
   Bot hər raundu oynayır, ekran şəkli çəkir, NEXT LEVEL basır. 100-də həll yoxdur.

## Fayllar (bot/)
| Fayl | Nə edir |
|---|---|
| `sim.js` | Oyun məntiqinin dəqiq surəti (game.js-dən) |
| `solve.js` + `heur.js` | Beam search — həlləri tapır → `solutions.json` |
| `play.js` | Gedişləri telefonda edir (motionevent), taxtanı ekrandan oxuyub yoxlayır |
| `run.js` | Raundları ardıcıl oynayır, reklamı bağlayır, ilişəndə raundu yenidən açır |
| `diag.js` | Axtarış diaqnostikası |

## Sonra (istəyə görə)
- 1⭐/2⭐ raundlar üçün güclü axtarış (3⭐ üçün) → yenidən oynamaq (oyun ən yaxşı nəticəni saxlayır).
