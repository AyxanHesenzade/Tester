# BUG: Level 40 (Boss) praktiki olaraq keçilmir — oyunun irəliləyişi bloklanır

| Sahə | Dəyər |
|---|---|
| Oyun | Block Maker (`az.hewart.blockmaker`) v1.0.0 |
| Cihaz | Samsung Galaxy A07 (SM-A075F), Android 17 |
| Severity | **Critical** — 41–100-cü raundlar heç vaxt açılmır |
| Priority | **High** |
| Təkrarlanma | 100% (raund deterministikdir: seed = level × 982451653 + 13579) |

## Addımlar
1. 1–39-cu raundları keç.
2. Level 40-ı (BOSS LEVEL) aç.
3. 35 gediş ərzində 11 xətti silməyə çalış.

## Gözlənilən
Raund çətin, amma keçilə bilən olmalıdır.

## Faktiki
Keçmək praktiki olaraq mümkün deyil — riyazi hesab:
- 35 gedişdə gələn fiqurlarla taxtaya qoyula bilən **maks. xana: ~92** + başlanğıcda dolu **11** = **~103**
- 11 xətt silmək üçün lazım olan: **11 × 10 = 110 xana**
- Çatışmazlıq yalnız sətir+sütunun **eyni anda** silinməsi (kəsişmə xanası iki dəfə sayılır) ilə ödənə bilər — bunun ən azı 7–8 dəfə və heç bir xana israf olmadan baş verməsi lazımdır.
- Kompüter axtarışı (beam search, 20 000 vəziyyətə qədər, 8 müxtəlif heuristika) heç bir həll tapmadı.
  **Ən yaxşı nəticə: 35 gedişdə 11 xətdən 9-u** — xana çatışmazlığı hesabı ilə üst-üstə düşür.

## Kök səbəb (koddan, `game.js` → `createLevelConfig`)
```js
const targetLines = 1 + Math.floor((level - 1) / 4) + (boss ? 1 : 0);   // 40 → 11
const moveLimit = Math.max(targetLines + 6,
  13 + Math.ceil(targetLines * 2.25) - Math.floor(level / 25) - (boss ? 2 : 0)); // 40 → 35
```
Boss raundunda həm hədəf +1 artır, həm gediş −2 azalır. Level 40-da fiqurlar hələ kiçikdir
(`shapeTier = 1`, 1–4 xanalı), ona görə gediş limiti kifayət etmir. Level 20-də fərq cəmi +4 xanadır (çox çətin, amma mümkün).

## Təklif
- Gediş limitini hədəfə görə yox, gələn fiqurların ümumi xana sayına görə hesablamaq
  və ya boss raundlarında `-2` cəzasını götürmək.
- Release-dən əvvəl hər raund üçün avtomatik "keçilə bilirmi?" testi (simulyator + solver) əlavə etmək.

## Digər çox sıx raundlar (ehtiyat 10 xanadan az)
Level 16 (+6), 17 (+9), 18 (+9), 20B (+4), 38 (+5) — 3 ulduz bu raundlarda çox güman ki, mümkün deyil.

---

# BUG 2: Level 100 (Final Boss) — **sübut olunmuş şəkildə keçilməzdir**

| Sahə | Dəyər |
|---|---|
| Severity | **Critical** — oyunu bitirmək mümkün deyil |
| Priority | **High** |
| Təkrarlanma | 100% (deterministik seed) |

## Faktiki
- Başlanğıc taxta ~32% doludur və səpələnmişdir (`initialDensity` 0.29 limitinə çatır).
- Fiqurlar ən çətin səviyyədədir (`shapeTier = 4`): 2×3 bloklar, 5 xanalı xətlər, S/Z, "+" formaları.
- **Tam axtarış** (heç bir variant atılmadan, bütün mümkün gediş ardıcıllıqları):

| Gediş | Mümkün vəziyyət | Silinmiş xətt |
|---|---|---|
| 1 | 16 | 0 |
| 3 | 249 | 0 |
| 5 | 618 | 0 |
| 7 | 20 | 0 |
| **8** | **0** | — |

→ Hansı yolla oynasan da **8-ci gedişdə heç bir fiqur sığmır** ("No moves") və hədəf 26 xəttin **heç biri** silinə bilmir.

## Kök səbəb
`createLevelConfig` + `generateInitialBoard`: yüksək sıxlıq + ən böyük fiqurlar + 10×10 taxta.
`ensureStartingMove()` yalnız **ilk** gedişin mümkünlüyünü yoxlayır, raundun keçilə bilənliyini yox.

## Təklif
Hər raundun seed-i üçün build zamanı solver ilə "keçilə bilir" testi; keçilməyən seed-ləri dəyişmək.
