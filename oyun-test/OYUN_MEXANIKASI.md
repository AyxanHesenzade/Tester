# Block Maker — oyun mexanikası (koddan oxunub: `game.js`, `app-state.js`)

## Oyun zamanı ekrandakı göstəricilər
| Göstərici | Nədir |
|---|---|
| **Score** | Xal (sağ yuxarı) |
| **Moves** | Qalan gediş sayı |
| **Target / progress bar** | Neçə xətt silmək lazımdır |
| **Level / Chapter** | Raund və bölmə (10 bölmə × 10 raund) |
| **Boss** | Hər 10-cu raund (10, 20 … 100) — daha çətin |

## Xal (score) qaydası
- Fiqur qoymaq: **fiqurdakı hər blok × 5 xal**
- Xətt silmək: **hər xətt × 100 xal**

## Ulduz qaydası (xala görə YOX, qalan gedişə görə!)
`qalan gediş / gediş limiti`:
- ≥ 34% → ⭐⭐⭐
- ≥ 13% → ⭐⭐
- az → ⭐

## Raund parametrləri (formula)
- Hədəf xətt = `1 + floor((raund-1)/4)` (+1 boss)
- Gediş limiti = `max(hədəf+6, 13 + ceil(hədəf×2.25) - floor(raund/25) - (boss?2:0))`
- Başlanğıcda taxtada hazır blok sıxlığı: 3% → maks 29%
- Fiqur çətinliyi hər 20 raundda artır

| Raund | Hədəf xətt | Gediş limiti | 3 ulduz üçün maks. gediş |
|---|---|---|---|
| 1 | 1 | 16 | 10 |
| 10 (boss) | 4 | 20 | 13 |
| 50 (boss) | 14 | 41 | 27 |
| 100 (boss) | 26 | 66 | 43 |

## Saxlanan məlumat (localStorage)
`blockMakerBestScore`, `blockMakerUnlockedLevel`, `blockMakerLevelStars`,
`blockMakerLevelScores`, `blockMakerLastLevel`, `blockMakerLastScore`, `blockMakerSettings`

## Tester qeydləri
- Ulduz xala yox, gedişə bağlıdır — UI-da bu izah olunmursa, **UX tapıntısı** (Low).
- Bütün məntiq client-side — xal/ulduz asan dəyişdirilir (offline üçün Low).
