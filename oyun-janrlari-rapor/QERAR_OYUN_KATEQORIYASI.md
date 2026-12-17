# Qərar: Hansı kateqoriyada oyun yazırıq?

Texnologiya: **Flutter + Flame**, sonra Java backend (leaderboard).
Tələb: dikey, bir əllə, qısa sessiya, offline, tək developer.

## 1. Namizədlərin müqayisəsi (1–5 bal)

| Kateqoriya | Trend | Flame ilə asanlıq | Tək dev üçün həcm | Səviyyə dizaynı | Test etmək | Cəmi |
|---|---|---|---|---|---|---|
| **Sort puzzle (rəng/top/maye sıralama)** | 5 | 5 | 5 | 4 (generatorla) | 5 | **24** |
| Jam puzzle (avtobus/maşın tıxacı) | 5 | 4 | 3 | 2 (əl ilə çətin) | 4 | 18 |
| Screw puzzle (vint açma) | 4 | 3 (fizika) | 3 | 2 | 3 | 15 |
| Block puzzle (10x10) | 4 | 5 | 5 | 5 (səviyyə yoxdur) | 4 | 23 |
| Match-3 | 4 | 3 | 2 (çox animasiya, kaskad) | 2 | 3 | 14 |
| Runner / hyper-casual | 2 | 4 | 4 | 3 | 3 | 16 |
| Idle | 3 | 4 | 3 | 3 (balans çətin) | 3 | 16 |

## 2. Qərar

### ✅ Seçim: **Rəng sıralama puzzle (Color Sort)**
Tüplər (və ya qablar) var, içində rəngli toplar/maye. Bir tüpə toxun → üstdəki rəngi başqa tüpə tök. Hər tüpdə bir rəng qalanda səviyyə bitir.

**Niyə:**
- Trenddədir və avtobusda oynanan oyunun bütün tələblərinə cavab verir (bir toxunuş, 1–3 dəq səviyyə, offline, səssiz başa düşülür).
- Mexanika sadədir: məntiq = stack (yığın) əməliyyatları. Flutter developer üçün 1–2 həftədə işləyən prototip realdır.
- **Səviyyələri kod yaradır** (generator + solver): əl ilə yüzlərlə səviyyə çəkmək lazım deyil.
- Tester üçün ideal: hər səviyyənin **həll olunduğunu avtomatik yoxlamaq** olar (solver). Bu, portfolioda güclü nümunədir.
- Sonradan meta əlavə etmək asandır (hybrid-casual): skin-lər, gündəlik tapşırıq, undo/əlavə tüp üçün rewarded reklam.

### Ehtiyat variant: Block puzzle
Səviyyə dizaynı tələb etmir, amma oxşar oyun çox və fərqlənmək çətindir.

## 3. Original olmaq

Mövcud oyunun kopyası olmamalıdır (ad, dizayn, qrafika). Fərqlənmə ideyaları:
- Öz vizual mövzu (məs. ədviyyat qabları, kitab rəfi, boya qutuları).
- Öz əlavə mexanika: gizli (sual işarəli) toplar, kilidli tüp, məhdud gediş sayı.

## 4. MVP (ilk versiya) tərkibi

1. Oyun ekranı: tüplər, toxunub tökmə, undo.
2. Qələbə/məğlubiyyət yoxlaması.
3. Səviyyə generatoru + solver (hər səviyyə həll olunur).
4. Səviyyə seçimi, proqresin lokal saxlanması.
5. Ayarlar (səs, vibrasiya).
6. Reklam, backend, leaderboard: **MVP-dən sonra**.

## 5. Növbəti addım
Oyun dizayn sənədi (GDD) + test planı.
