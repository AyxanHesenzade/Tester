# Dərs 1: Bot, brauzer imitasiyası və bot qoruması

## Mövzular
1. Əsas anlayışlar
2. Layihənin qurulması
3. Test 1: sadə bot
4. Test 2: User-Agent saxtalaşdırma
5. Test 3: proxy
6. Test 4: headless brauzer
7. Nəticələrin oxunması
8. Domenin logda gizlədilməsi
9. Növbəti dərs
10. **Kodun sətir-sətir izahı (`bot_test.ts`)**
11. **Gün 1 tapşırıqları** → [gun-1/](gun-1/README.md)

---

## 1. Əsas anlayışlar

| Anlayış | Nədir |
|---|---|
| **Bot / scraper** | Sayta insan əvəzinə proqramla daxil olub məlumat çəkən kod |
| **User-Agent (UA)** | Hər sorğuda gedən "mən kiməm" yazısı (`Chrome/131`, `python-requests` və s.) |
| **Header-lər** | Sorğu ilə gedən əlavə məlumatlar: dil, qəbul edilən format, haradan gəldiyi |
| **Headless brauzer** | Pəncərəsi olmayan əsl brauzer (Chromium), kodla idarə olunur |
| **Proxy** | Sorğunu başqa IP-dən göndərən vasitəçi server |
| **Cloudflare** | Saytın qarşısında dayanıb şübhəli sorğuları süzən qoruma xidməti |

**Niyə öyrənirik:** saytların botları necə tanıdığını və botların özlərini necə gizlətməyə çalışdığını başa düşmək üçün. Bu bilik həm test, həm də müdafiə üçün lazımdır.

---

## 2. Layihənin qurulması

**Nə etdik:** `bot-test` adlı qovluq yaratdıq.

```
bot-test/
├── bot_test.ts     əsas skript (TypeScript)
├── bot_test.py     eyni skriptin Python versiyası
├── package.json    asılılıqlar və işə salma əmrləri
└── DERS_1.md       bu fayl
```

**Necə etdik:**
```powershell
npm install                      # playwright, undici, tsx yüklənir
npx playwright install chromium  # headless brauzer yüklənir
npm run test:ts                  # skript işə salınır
```

| Paket | Nə üçündür |
|---|---|
| `undici` | Node-un HTTP kitabxanası. `fetch` + proxy dəstəyi verir |
| `playwright` | Brauzeri kodla idarə etmək üçün |
| `tsx` | TypeScript faylını birbaşa işə salmaq üçün |

---

## 3. Test 1: sadə bot

**Nə etdik:** heç bir gizlətmə olmadan sorğu göndərdik.
```ts
const r = await fetch(TARGET_URL);
```
**Necə işləyir:** Node özünü `undici` kimi təqdim edir. Sayt bunun brauzer olmadığını dərhal görür.

**Nəticə:** `403` + "Just a moment..." → Cloudflare blokladı. ✅

---

## 4. Test 2: User-Agent saxtalaşdırma

**Nə etdik:** sorğuya saxta header-lər əlavə edib özümüzü Chrome kimi göstərdik.
```ts
const r = await fetch(TARGET_URL, { headers: FAKE_HEADERS });
```
**Necə işləyir:** `User-Agent`, `Accept-Language` və `Referer` real brauzerdəki kimi yazılır.

**Nəticə:** yenə `403`. ✅

**Niyə tutuldu:** Cloudflare təkcə UA-ya baxmır:
- **TLS barmaq izi:** Node-un şifrələmə "əl sıxması" Chrome-unkundan fərqlidir.
- **JS yoxlaması:** "Just a moment..." səhifəsi JS kodu işlətməyi tələb edir, `fetch` isə JS işlədə bilmir.
- **Header-lərin sırası və tamlığı:** real Chrome `Sec-Ch-Ua`, `Sec-Fetch-*` kimi header-lər də göndərir.

**Dərs:** UA saxtalaşdırmaq yalnız ən zəif qorumanı aldadır.

---

## 5. Test 3: proxy

**Nə etdik:** testi `PROXY = null` ilə söndürdük.

**Niyə:** proxy yalnız IP-yə görə qoruma (limit, ölkə bloku) varsa lazımdır. Saytda belə limit yoxdursa, IP dəyişməyin heç bir faydası olmur.

**Nəticə:** `PROXY yoxdur, keçildi`. Bu normaldır.

---

## 6. Test 4: headless brauzer

**Nə etdik:** əsl Chromium-u gizli rejimdə açıb sayta girdik.
```ts
const browser = await chromium.launch({ headless: true });
const page = await context.newPage();
await page.goto(TARGET_URL);
await page.waitForTimeout(3000);   // Cloudflare yoxlamasına vaxt veririk
```
**Necə işləyir:** bu, əsl brauzerdir. TLS Chrome-unku ilə eynidir və JS işləyir. Ona görə Cloudflare yoxlamasını həll edə bilir.

**Nəticə:** `200`. Saytın real məzmunu açıldı (`lang="az"`). ⚠️

**Əlavə müşahidə:** `navigator.webdriver = true`. Brauzer "məni kod idarə edir" deyə açıq siqnal verir, amma standart Cloudflare ayarı buna baxmır.

---

## 7. Nəticələrin oxunması

| Status | Mənası |
|---|---|
| `200` | Səhifə açıldı |
| `403` | Qadağan edildi (bot kimi tanındı) |
| `429` | Çox sorğu göndərildi (limit) |
| `fetch failed` | Ünvan tapılmadı və ya bağlantı alınmadı |

**Bizim yekun:**

| Bot növü | Nəticə |
|---|---|
| Sadə bot | ✅ Bloklandı |
| Saxta UA | ✅ Bloklandı |
| Headless brauzer | ⚠️ Keçdi |

---

## 8. Domenin logda gizlədilməsi

**Nə etdik:** domen heç bir logda görünməsin deyə `gizlet()` funksiyası yazdıq.
```ts
const DOMEN = new URL(TARGET_URL).hostname;
function gizlet(s: string) { return s.split(DOMEN).join("[DOMEN]"); }
```
**Dərs:** loglarda həssas məlumatları (domen, şifrə, token) həmişə maskalamaq lazımdır.

---

## 9. Növbəti dərs: Dərs 2, "Sayt botu necə tanıyır?"

Bu dəfə **müdafiə tərəfində** olacağıq: öz kiçik saytımızı yazıb botları özümüz tutacağıq.

**Plan:**
1. **Lokal Express server qurmaq.** `localhost`-da işləyən kiçik sayt yazacağıq.
2. **Server tərəfində aşkarlama.** Gələn header-ləri oxuyub `undici` və `python-requests` kimi botları tutacağıq.
3. **Brauzer tərəfində aşkarlama.** Səhifəyə JS yerləşdirib `navigator.webdriver`, plugin-lər və ekran ölçüsü kimi əlamətləri yoxlayacağıq.
4. **Rate limit.** Bir IP-dən çox sorğu gələndə `429` qaytaracağıq.
5. **Dərs 1-in botunu ona qarşı işlətmək.** Hansı testin harada tutulduğunu görəcəyik.

**Məqsəd:** Cloudflare-in daxildə nə etdiyini sadə formada özümüz qurub başa düşmək.

---
---

## 10. Kodun sətir-sətir izahı (`bot_test.ts`)

> Hər blokda əvvəlcə kod, sonra **hər simvolun** izahı verilir.
> Bir simvol ilk dəfə görünəndə ətraflı izah olunur, sonrakı dəfələrdə qısa.

---

### 🔤 Əvvəlcə: TypeScript-in əsas simvolları (lüğət)

| Simvol | Adı | Mənası |
|---|---|---|
| `//` | şərh | Bu işarədən sətrin sonuna qədər olan hər şey **kompüter üçün deyil**, insan üçündür. İşə düşmür. |
| `;` | nöqtəli vergül | Əmrin sonu. Cümlənin sonundakı nöqtə kimidir |
| `" "` | dırnaq | İçindəkilər **mətn** (string) sayılır, kod yox |
| `` ` ` `` | backtick | "Şablon mətni". İçinə `${dəyişən}` yazıb dəyər yerləşdirmək olar |
| `${ }` | interpolyasiya | Backtick içində: "bu dəyişənin dəyərini bura qoy" |
| `( )` | mötərizə | Funksiyanı çağırmaq və ya ona parametr vermək üçün |
| `{ }` | fiqurlu mötərizə | 1) kod bloku (funksiyanın gövdəsi), 2) obyekt (açar: dəyər) |
| `[ ]` | kvadrat mötərizə | Massiv (siyahı): `[1, 2, 3]` |
| `=` | mənimsətmə | Sağdakını soldakına yaz |
| `===` | ciddi bərabərlik | "Eynidirmi?" (növü də eyni olmalıdır) |
| `:` | iki nöqtə | 1) TypeScript-də **tip** göstərir (`ad: string`), 2) obyektdə açar ilə dəyəri ayırır |
| `.` | nöqtə | Obyektin içindəkinə müraciət: `PROXY.server` = "PROXY-nin server-i" |
| `,` | vergül | Siyahıda elementləri ayırır |
| `=>` | ox | Qısa funksiya: `() => x` = "heç nə qəbul etmir, x qaytarır" |
| `?` `:` | ternar | `şərt ? A : B` = "şərt doğrudursa A, deyilsə B" |
| `??` | nullish | `A ?? B` = "A boşdursa (`null`/`undefined`), B götür" |
| `?.` | optional chaining | `A?.b` = "A varsa onun b-sini götür, yoxdursa xəta vermə" |
| `!` | inkar | `!x` = "x deyilsə" (doğrunu yalana çevirir) |
| `\|` | union | Tipdə "və ya": `string \| null` = mətn və ya boş |
| `&` | intersection | Tipdə "və": iki tipi birləşdirir |
| `+` | toplama | Ədədləri toplayır, mətnləri birləşdirir |

---

### Sətir 1–3: Başlıq şərhi
```ts
// ============================================================
//  ÖZ SAYTININ bot qorumasını yoxlamaq üçün test skripti
// ============================================================
```
- `//` → şərhdir, kompüter bu sətirləri **tamamilə ötür**.
- `====` → sadəcə bəzək xəttidir, faylın başlığını gözə çarpan etmək üçün.
- **Niyə yazılır:** faylı açan adam (və ya 3 aydan sonra siz) bunun nə olduğunu dərhal başa düşsün.

---

### Sətir 4: Playwright-ı daxil etmək
```ts
import { chromium } from "playwright";
```
| Hissə | İzah |
|---|---|
| `import` | "Başqa yerdən kod gətir". Açar sözdür |
| `{ chromium }` | Fiqurlu mötərizə = paketin içindən **yalnız** `chromium` adlı hissəni götür (adlı import). Paketin içində `firefox`, `webkit` də var, onlar lazım deyil |
| `from` | "...-dan" |
| `"playwright"` | Paketin adı. `npm install playwright` ilə yüklədiyimiz, `node_modules/playwright` qovluğundadır |
| `;` | əmrin sonu |

**Tərcümə:** "playwright paketindən chromium-u gətir."
`chromium` = Chrome-un açıq mənbəli versiyasını idarə edən obyekt.

---

### Sətir 5: Undici-ni daxil etmək
```ts
import { fetch, ProxyAgent } from "undici";   // proxy dəstəkli fetch
```
| Hissə | İzah |
|---|---|
| `{ fetch, ProxyAgent }` | Vergüllə **iki** şey götürürük |
| `fetch` | HTTP sorğu göndərən funksiya (brauzerdəki `fetch`-in eynisi) |
| `ProxyAgent` | Sorğunu proxy-dən keçirən "agent". Böyük hərflə başlayır, çünki **class**-dır (`new` ilə yaradılır) |
| `"undici"` | Node.js-in rəsmi HTTP kitabxanası |
| `// proxy dəstəkli fetch` | Sətrin sonundakı şərh. Kod işləyir, `//`-dan sonrası ignor olunur |

**Sual: Node-da `fetch` onsuz da var, niyə undici-dən götürürük?**
Node-un daxili `fetch`-i proxy qəbul etmir. Undici-nin `fetch`-i isə `dispatcher` parametri ilə qəbul edir (sətir 72).

---

### Sətir 6: Boş sətir
Kompüter üçün heç bir mənası yoxdur. Kodu bloklara bölüb oxunaqlı etmək üçündür.

---

### Sətir 10: Hədəf ünvan
```ts
const TARGET_URL = "https://example-saytim.az/test-sehife";      // <-- ÖZ SAYTIN
```
| Hissə | İzah |
|---|---|
| `const` | "Sabit". Bir dəfə dəyər verilir, sonra **dəyişdirilə bilməz**. (`let` dəyişdirilə bilər) |
| `TARGET_URL` | Dəyişənin adı. **BÖYÜK_HƏRF_ALT_XƏTT** yazılış qaydası "bu, ayardır, kodun yuxarısında dəyişilir" deməkdir |
| `=` | sağdakı dəyəri bu ada yaz |
| `"https://..."` | mətn (string) |
| `https://` | protokol. `s` = secure (şifrəli) |
| `example-saytim.az` | domen (hostname) |
| `/test-sehife` | yol (path), saytın içindəki səhifə |
| `// <-- ÖZ SAYTIN` | sizə xatırlatma: "bunu dəyiş" |

**Tip niyə yazılmayıb?** TypeScript `"..."`-ı görüb özü anlayır ki, bu `string`-dir (*type inference*).

---

### Sətir 12–14: Proxy ayarı
```ts
// Proxy yoxdursa null saxla. Varsa aşağıdakı kimi doldur:
// { server: "http://111.222.333.444:8080", username: "PROXY_USER", password: "PROXY_PASS" }
const PROXY: { server: string; username: string; password: string } | null = null;
```
Sətir 12–13 şərhdir: nümunə göstərir, işə düşmür.

Sətir 14 bu faylın **ən mürəkkəb** sətridir, ona görə hissə-hissə baxaq:

```
const PROXY : { server: string; username: string; password: string } | null = null ;
│     │     │ └──────────────────── TİP ──────────────────────────────┘    │   │  │    │
│     │     │                                                         "və ya" │ dəyər son
│     │     "tipi belədir:"                                                  boş
│     ad
sabit
```

| Hissə | İzah |
|---|---|
| `PROXY` | dəyişənin adı |
| `:` | **TypeScript tipi** başlayır: "bu dəyişən belə olmalıdır" |
| `{ ... }` | burada obyekt **tipidir** (forması), dəyəri deyil |
| `server: string;` | "server adlı sahə olmalıdır və o mətn olmalıdır". `;` sahələri ayırır |
| `username: string;` | eyni qayda |
| `password: string` | eyni qayda |
| `\| null` | "**və ya** null". Yəni ya yuxarıdakı formada obyekt, ya da boş |
| `= null` | indiki dəyər: **boş** (proxy yoxdur) |

**Niyə tip yazırıq?** TypeScript yazılışı yoxlayır: sonra `PROXY.servr` (səhv) yazsanız, kodu işə salmazdan **əvvəl** qırmızı xətt göstərəcək.

**`null` nədir?** "Qəsdən boş qoyulub" deməkdir. `0` və ya `""` deyil, "heç nə"dir.

---

### Sətir 16–18: Saxta User-Agent
```ts
const FAKE_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
```
| Hissə | İzah |
|---|---|
| `=` sonra yeni sətir | Uzun mətni oxunaqlı olsun deyə iki sətrə bölmüşük. JS üçün fərqi yoxdur |
| `+` | iki mətni **birləşdirir** (konkatenasiya) |
| `" "` birinci mətnin sonunda boşluq | Birləşəndə sözlər yapışmasın deyə |

**UA-nın özü (hər hissə):**

| Hissə | Mənası |
|---|---|
| `Mozilla/5.0` | Tarixi səbəbdən **bütün** brauzerlər bununla başlayır (90-cı illərdən qalma) |
| `(Windows NT 10.0; Win64; x64)` | Əməliyyat sistemi: Windows 10/11, 64-bit |
| `AppleWebKit/537.36` | Render mühərriki (Chrome WebKit-dən törəyib) |
| `(KHTML, like Gecko)` | Yenə tarixi: "KHTML-əm, Gecko kimiyəm" (köhnə saytları aldatmaq üçün) |
| `Chrome/131.0.0.0` | **Əsl** brauzer və versiyası |
| `Safari/537.36` | Yenə uyğunluq üçün |

Maraqlı fakt: UA-nın yarısı "yalan"dır, brauzerlər özləri də bir-birini imitasiya edir 😄

---

### Sətir 20–26: Saxta header-lər
```ts
const FAKE_HEADERS: Record<string, string> = {
  "User-Agent": FAKE_UA,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "az-AZ,az;q=0.9,en;q=0.8",
  Referer: "https://www.google.com/",
  Cookie: "session_id=SAXTA_SESSION_12345",   // <-- SAXTA (login lazımdırsa)
};
```
| Hissə | İzah |
|---|---|
| `: Record<string, string>` | Tip: "açarı da mətn, dəyəri də mətn olan obyekt". `< >` **generic** mötərizədir, tipə parametr verir |
| `= {` | obyekt başlayır |
| `"User-Agent": FAKE_UA,` | Açar dırnaqda yazılıb, çünki içində **`-`** var. Dırnaqsız `User-Agent` JS üçün "User **minus** Agent" olardı! Dəyər isə yuxarıdakı sabitdir. `,` növbəti elementə keçir |
| `Accept:` | `-` yoxdur, dırnaq lazım deyil |
| `};` | obyekt bitdi və əmr bitdi |

**Header dəyərlərinin mənası:**

| Header | Dəyər | Mənası |
|---|---|---|
| `Accept` | `text/html,...;q=0.9,*/*;q=0.8` | "HTML istəyirəm. `q=0.9` = 90% üstünlük, `*/*` = qalan hər şey 80%" |
| `Accept-Language` | `az-AZ,az;q=0.9,en;q=0.8` | "Əvvəlcə Azərbaycan dili, sonra ingilis" |
| `Referer` | `https://www.google.com/` | "Bu sayta Google-dan gəldim" (yalan) |
| `Cookie` | `session_id=...` | Login cookie-si. Sizin saytda lazım deyil, **saxtadır** |

> `Referer` səhv yazılış deyil! HTTP standartında tarixən belə səhv yazılıb (`Referrer` olmalı idi) və elə də qalıb.

---

### Sətir 32: Domeni çıxarmaq
```ts
const DOMEN = new URL(TARGET_URL).hostname;
```
| Hissə | İzah |
|---|---|
| `new` | class-dan yeni obyekt **yarat** |
| `URL` | JS-in daxili class-ı. Ünvanı hissələrə ayırır |
| `(TARGET_URL)` | ona ünvanımızı veririk |
| `.hostname` | yaranmış obyektdən **yalnız domen** hissəsini götür |

```
new URL("https://example-saytim.az/test-sehife")
  .protocol → "https:"
  .hostname → "example-saytim.az"   ← bunu götürürük
  .pathname → "/test-sehife"
```

---

### Sətir 33–35: `gizlet` funksiyası
```ts
function gizlet(s: string): string {
  return s.split(DOMEN).join("[DOMEN]");
}
```
| Hissə | İzah |
|---|---|
| `function` | funksiya yaradır |
| `gizlet` | adı |
| `(s: string)` | **parametr**: `s` adlı bir mətn qəbul edir |
| `): string` | mötərizədən sonrakı `:` = **qaytardığı** tip: mətn qaytarır |
| `{` ... `}` | funksiyanın gövdəsi |
| `return` | "nəticə budur, funksiyadan çıx" |
| `s.split(DOMEN)` | mətni domenin olduğu yerlərdən **kəsir** və massivə çevirir |
| `.join("[DOMEN]")` | massivi yenidən birləşdirir, kəsilən yerlərə `[DOMEN]` qoyur |

**Addım-addım nümunə:**
```
s = "xəta: sayt.az tapılmadı, sayt.az yoxdur"
split("sayt.az") → ["xəta: ", " tapılmadı, ", " yoxdur"]
join("[DOMEN]")  → "xəta: [DOMEN] tapılmadı, [DOMEN] yoxdur"
```
**Niyə `replace` yox?** `replace("sayt.az", ...)` yalnız **birinci** rast gəldiyini dəyişir. `split + join` isə **hamısını** dəyişir.

---

### Sətir 37–41: `netice` funksiyası
```ts
function netice(ad: string, status: number, metn: string): void {
  const v = status === 200 ? "KEÇDİ ✅" : "BLOKLANDI ❌";
  console.log(`[${ad}] status=${status} → ${v}`);
  console.log("   ilk 100 simvol:", gizlet(metn.slice(0, 100).replace(/\n/g, " ")), "\n");
}
```
**Sətir 37:**

| Hissə | İzah |
|---|---|
| `(ad: string, status: number, metn: string)` | 3 parametr: testin adı (mətn), status kodu (**ədəd**), cavabın mətni |
| `: void` | "heç nə qaytarmır", sadəcə ekrana yazır |

**Sətir 38 (ternar operator):**
```
const v = status === 200 ? "KEÇDİ ✅" : "BLOKLANDI ❌";
          └── şərt ───┘   └─ doğru ─┘   └── yalan ──┘
```
- `===` → "dəqiq bərabərdirmi?" `==` (iki) də var, amma o `"200" == 200`-ü də `true` sayır. `===` isə tipi də yoxlayır, daha etibarlıdır.

**Sətir 39 (template string):**
```ts
`[${ad}] status=${status} → ${v}`
```
- `` ` `` → backtick (klaviaturada `Esc`-in altında, `~` düyməsi)
- `${ad}` → `ad`-ın dəyərini bura qoy
- Nəticə: `[1. Sadə bot] status=403 → BLOKLANDI ❌`
- `console.log` → terminala yazır

**Sətir 40 (zəncir, içəridən çölə oxuyun):**
```
metn                        → "<!DOCTYPE html>\n<html>...(50000 simvol)"
  .slice(0, 100)            → ilk 100 simvol (0-cıdan 100-cüyə qədər, 100 daxil deyil)
  .replace(/\n/g, " ")      → yeni sətirləri boşluğa çevir (bir sətirdə görünsün)
gizlet(...)                 → domeni [DOMEN] et
```
| Simvol | İzah |
|---|---|
| `/\n/g` | **Regex** (axtarış nümunəsi). `/ /` = regex sərhədi, `\n` = yeni sətir simvolu, `g` = **global**, hamısını tap (yoxsa yalnız birincini) |
| `"   ilk 100 simvol:"` | əvvəldəki 3 boşluq yazını sağa çəkir (görünüş üçün) |
| `"\n"` | sonda boş sətir, testlər bir-birinə yapışmasın |
| `console.log(a, b, c)` | vergüllə verilənləri **boşluqla ayırıb** yazır |

---

### Sətir 46–49: Test 1, sadə bot
```ts
async function testSade() {
  const r = await fetch(TARGET_URL);
  netice("1. Sadə bot", r.status, await r.text());
}
```
| Hissə | İzah |
|---|---|
| `async` | "Bu funksiya **gözləyə** bilər". İnternet sorğusu vaxt aparır, `async` olmadan `await` yazmaq olmaz |
| `await` | "Cavab gələnə qədər **burada dayan**, sonra davam et" |
| `fetch(TARGET_URL)` | GET sorğusu göndərir. Header vermirik, undici öz default-unu göndərir (`User-Agent: undici`) |
| `r` | cavab (Response) obyekti. Qısa ad: **r**esponse |
| `r.status` | status kodu (200, 403...) |
| `await r.text()` | cavabın gövdəsini (HTML) mətn kimi oxu. Bu da vaxt alır, ona görə yenə `await` |

**`await` olmasa nə olar?** `r` cavab yox, **Promise** ("söz verirəm, sonra gətirəcəm") olardı və `r.status` `undefined` verərdi.

---

### Sətir 54–57: Test 2, saxta UA
```ts
const r = await fetch(TARGET_URL, { headers: FAKE_HEADERS });
```
Test 1-dən **yeganə** fərq: ikinci parametr.
- `{ headers: FAKE_HEADERS }` → ayarlar obyekti. "Bu header-ləri göndər."
- Beləcə eyni kodun nəticəsini müqayisə edə bilirik: dəyişən **tək** şey header-lərdir. Elmi təcrübədə buna *nəzarət olunan dəyişən* deyilir.

---

### Sətir 62–75: Test 3, proxy
```ts
async function testProxy() {
  if (!PROXY) return console.log("[3. Proxy] PROXY yoxdur, keçildi\n");
```
| Hissə | İzah |
|---|---|
| `if ( )` | şərt |
| `!PROXY` | "PROXY **yoxdursa**". `null` JS-də "yalan" (falsy) sayılır, `!` onu "doğru" edir |
| `return console.log(...)` | yaz və **funksiyadan çıx**. Aşağıdakı kod işləmir |

```ts
  const u = new URL(PROXY.server);
  u.username = PROXY.username;
  u.password = PROXY.password;
```
- Proxy ünvanını URL obyektinə çeviririk və içinə login və şifrəni yerləşdiririk.
- Nəticə: `http://PROXY_USER:PROXY_PASS@111.222.333.444:8080`
- **Niyə əl ilə birləşdirmirik?** Şifrədə `@` və ya `:` olsa, ünvan pozulardı. `URL` obyekti onları avtomatik kodlayır (`@` → `%40`).

> TypeScript burada `PROXY`-nin `null` olmadığını **bilir**, çünki yuxarıda `if (!PROXY) return` yazmışıq. Buna *type narrowing* (tipin daraldılması) deyilir.

```ts
  const r = await fetch(TARGET_URL, {
    headers: FAKE_HEADERS,
    dispatcher: new ProxyAgent(u.toString()),
  });
```
- `dispatcher` → undici-yə məxsus parametr: "sorğunu **kim** göndərsin?"
- `new ProxyAgent(...)` → proxy agenti yaradır
- `u.toString()` → URL obyektini yenidən mətnə çevirir
- Sonuncu elementdən sonrakı `,` (trailing comma) icazəlidir və tövsiyə olunur: yeni sətir əlavə edəndə səhv azalır.

---

### Sətir 80–101: Test 4, headless brauzer

**Sətir 81–84: brauzeri açmaq**
```ts
  const browser = await chromium.launch({
    headless: true,                 // false etsən brauzeri görərsən
    proxy: PROXY ?? undefined,
  });
```
| Hissə | İzah |
|---|---|
| `chromium.launch` | Chromium proqramını **işə salır** (arxa planda əsl brauzer açılır) |
| `headless: true` | pəncərəsiz rejim |
| `PROXY ?? undefined` | PROXY `null`-dursa `undefined` ver. **Niyə?** Playwright `null`-u qəbul etmir, `undefined` isə "bu parametr yoxdur" deməkdir |

**`null` və `undefined` fərqi:**
- `null` → "qəsdən boş qoydum"
- `undefined` → "heç təyin olunmayıb"

**Sətir 85–89: kontekst (brauzer profili)**
```ts
  const context = await browser.newContext({
    userAgent: FAKE_UA,
    locale: "az-AZ",
    viewport: { width: 1366, height: 768 },
  });
```
- **Context** → ayrıca, təmiz brauzer profili kimidir (öz cookie-ləri, öz ayarları). Inkognito pəncərəsinə bənzəyir.
- `userAgent` → headless Chromium-un öz UA-sında `HeadlessChrome` yazılır. Onu əvəz edirik, yoxsa dərhal tutulardı.
- `locale` → dil (`Accept-Language` header-i və `navigator.language` buna görə qurulur)
- `viewport` → ekran ölçüsü. 1366×768 ən çox yayılmış noutbuk ölçüsüdür. `{ }` içində `{ }` = obyekt içində obyekt.

**Sətir 90: tab açmaq**
```ts
  const page = await context.newPage();
```
Yeni tab açır.

**Sətir 92–93: sayta getmək**
```ts
  const resp = await page.goto(TARGET_URL, { timeout: 30_000 });
  await page.waitForTimeout(3000);   // JS challenge varsa gözlə
```
- `page.goto` → ünvan sətrinə yazıb Enter basmaq kimidir
- `30_000` → 30000 (millisaniyə = 30 san). `_` sadəcə oxunaqlılıq üçündür, JS onu görmür
- `waitForTimeout(3000)` → 3 saniyə gözlə. Cloudflare yoxlaması JS ilə bir neçə saniyə çəkir.

**Sətir 95–96: brauzerin içində kod işlətmək** ⭐
```ts
  const webdriver = await page.evaluate(() => navigator.webdriver);
```
- `page.evaluate(...)` → içindəki funksiyanı **brauzerin içində** işlədir (Node-da yox!)
- `() => navigator.webdriver` → ox funksiyası: parametri yoxdur, `navigator.webdriver`-i qaytarır
- `navigator` → brauzerin "özü haqqında məlumat" obyekti. Node-da **yoxdur**, ona görə `evaluate` lazımdır

**Sətir 98: şəkil çəkmək**
```ts
  await page.screenshot({ path: "headless_netice.png", fullPage: true });
```
- `path` → faylın adı (skriptin işlədiyi qovluqda yaranır)
- `fullPage: true` → yalnız görünən hissəni yox, bütün səhifəni çək

**Sətir 99: nəticə**
```ts
  netice("4. Headless", resp?.status() ?? 0, await page.content());
```
| Hissə | İzah |
|---|---|
| `resp?.status()` | `resp` `null` ola bilər (məs. səhifə yüklənmədi). `?.` → "resp varsa status-u götür, yoxdursa `undefined`" |
| `?? 0` | `undefined` olarsa `0` yaz |
| `status()` | Diqqət: burada **funksiyadır** (mötərizə ilə). Undici-də isə `r.status` **xassədir** (mötərizəsiz). Fərqli kitabxanalar, fərqli qaydalar |
| `page.content()` | səhifənin **cari** HTML-i (JS işlədikdən sonrakı) |

**Sətir 100:**
```ts
  await browser.close();
```
Brauzeri bağla. Yazmasaq, arxa planda Chromium prosesi açıq qalar və yaddaş yeyər.

---

### Sətir 106–117: `main`, hamısını işə salmaq
```ts
async function main() {
  for (const t of [testSade, testUaSpoof, testProxy, testHeadless]) {
```
| Hissə | İzah |
|---|---|
| `for (... of ...)` | massivin hər elementi üçün dövr |
| `const t` | hər dövrdə `t` növbəti funksiya olur |
| `[testSade, ...]` | **funksiyaların özlərinin** massivi. Mötərizəsiz yazılıb, yəni hələ çağırılmayıb, sadəcə siyahıya qoyulub |

```ts
    try {
      await t();
    } catch (e) {
```
- `t()` → funksiyanı **indi** çağır
- `try { } catch (e) { }` → "sına; xəta olsa proqram **dayanmasın**, `catch`-ə keç". `e` = xəta obyekti
- **Niyə vacibdir:** Test 1 xəta versə, Test 2, 3, 4 yenə işləsin

```ts
      const err = e as Error & { cause?: { code?: string; message?: string } };
```
| Hissə | İzah |
|---|---|
| `as` | TypeScript-ə "**mənə inan**, bu bu tipdir" demək (type assertion). `catch`-dəki `e`-nin tipi `unknown`-dur |
| `Error` | standart xəta tipi (`.message` var) |
| `&` | "**və** əlavə olaraq" |
| `cause?:` | `?` = bu sahə **olmaya da bilər** (optional) |
| `{ code?: string; message?: string }` | `cause`-un forması |

```ts
      console.log(`[${t.name}] XƏTA:`, gizlet(err.message));
      if (err.cause) console.log("   SƏBƏB:", err.cause.code ?? "", gizlet(err.cause.message ?? ""));
      console.log();
```
- `t.name` → funksiyanın **adı** mətn kimi (`"testSade"`)
- `if (err.cause)` → səbəb varsa yaz. `fetch failed`-in əsl səbəbi (`ENOTFOUND` və s.) burada gizlənir
- `?? ""` → yoxdursa boş mətn yaz (ekranda `undefined` görünməsin)
- `console.log()` → boş sətir

**Sətir 118:**
```ts
main();
```
Hər şeyi işə salan **tək** sətir budur. Yuxarıdakılar sadəcə funksiya **təyinləri** idi, yəni "resept". Bu sətir isə "bişir" deyir. Silsəniz, skript heç nə etməz.

---

### 🧠 Ümumi axın (bütün fayl bir baxışda)
```
1. import         → alətləri gətir
2. const ...      → ayarları qur
3. function ...   → köməkçiləri və testləri TƏYİN et (hələ işləmir)
4. main()         → İŞƏ SAL
      ├─ testSade()      → fetch, header yoxdur
      ├─ testUaSpoof()   → fetch + FAKE_HEADERS
      ├─ testProxy()     → PROXY null → keçildi
      └─ testHeadless()  → Chromium → goto → evaluate → screenshot
         (hər biri try/catch içində: biri yıxılsa, digərləri davam edir)
```

---

## 11. Gün 1 tapşırıqları

Öyrəndiklərinizi möhkəmləndirmək üçün praktiki tapşırıqlar: [gun-1/README.md](gun-1/README.md)
