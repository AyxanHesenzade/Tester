# Dərs 3: Cloudflare-in davranış analizi, klik ilə səhifələmə və API qoruması

> Domen və class adları bu faylda **saxta** nümunələrlə göstərilib.
> `gun-2/` qovluğundakı server tapşırıqları hələ qarşıdadır.

## Mövzular
1. Dərs 2-nin sualı: Cloudflare bizi səhifə 2-də niyə tutdu?
2. Davranış analizi necə işləyir?
3. Siçan hərəkətini saxtalaşdırmaq olarmı?
4. Fikirlər: incognito tab və dinamik IP. Niyə yox?
5. Klik ilə səhifələmə (Üsul 2)
6. Problemlər və həlləri
7. Əsl səbəb: API və 403
8. Yekun nəticə
9. Müdafiə tərəfi üçün dərslər
10. Növbəti addımlar
11. Özünüzü yoxlayın

---

## 1. Sual: Cloudflare səhifə 2-də niyə tutdu?

```
Səhifə 1  →  Cloudflare: "keç"            ✅
Səhifə 2  →  Cloudflare: "dayan"          ❌
```

**Cavab:** Cloudflare hər sorğuya **bot balı** (1–99) verir. Bal tək bir sorğuya görə yox, **sessiya boyu yığılan əlamətlərə** görə hesablanır.
- Səhifə 1-də əlamət azdır, Cloudflare JS yoxlamasından sonra `cf_clearance` **biletini** verir.
- Səhifə 2-də artıq "hekayə" yaranıb: siçan yox, scroll yox, klik yox, `webdriver = true`, maşın ritmi. Bal düşür və yoxlama və ya blok gəlir.

> ⚠️ Cloudflare-in dəqiq qaydaları gizlidir. Burada yazılanlar ümumi qəbul olunmuş prinsiplərdir və bizim müşahidələrimizə əsaslanır.

---

## 2. Davranış analizi necə işləyir?

**Əsas fikir:** insanı və botu **nə olduqlarına** (UA, header) yox, **necə hərəkət etdiklərinə** görə ayırmaq.

### Məlumatın iki mənbəyi
| Mənbə | Nəyə baxır |
|---|---|
| **Brauzer tərəfi** (səhifəyə yerləşdirilən JS) | siçan, klik, scroll, klaviatura, fokus, vaxt |
| **Server tərəfi** (bütün sorğular Cloudflare-dən keçir) | ritm, naviqasiya ardıcıllığı, Referer, sessiya tarixçəsi, IP reputasiyası |

### Brauzer tərəfi
| Əlamət | İnsan | Bot |
|---|---|---|
| Siçan | əyri, titrəyən, sürəti dəyişən | düz xətt və ya heç yoxdur |
| Klik | mərkəzə yaxın, amma dəqiq deyil; basıb-buraxma 50–150 ms | dəqiq mərkəz, 0 ms |
| Scroll | hissə-hissə, geri qayıdır | yoxdur və ya bir hərəkətlə |
| Klaviatura | qeyri-bərabər ritm, səhvlər | bərabər və ya birdən |
| Vaxt | ilk hərəkətdən əvvəl bir neçə yüz ms | dərhal |

### Server tərəfi
```
İnsan ritmi:  |──2s──|────15s────|─4s─|──────40s──────|
Bot ritmi:    |──3s──|──3s──|──3s──|──3s──|

İnsan yolu:   ana → kateqoriya → məhsul A → geri → məhsul B
Bot yolu:     axtarış → page=2 → page=3 → page=4 ...
```

### Hamısını nə birləşdirir? Maşın öyrənməsi (ML)
Əlamətlər əl ilə yazılmış qaydalarla yox, milyardlarla sorğu üzərində öyrədilmiş **ML modeli** ilə qiymətləndirilir. **Tək bir əlamət qərar vermir, birləşmə qərar verir.**

### Bizim botun cədvəli
| Əlamət | Bot | |
|---|---|---|
| Siçan / scroll | yox | 🚩 |
| Klik | yox (`goto`) | 🚩 |
| `webdriver` | `true` | 🚩 |
| Ritm, naviqasiya | sistemli | 🚩 |
| JS işlətmək, resursları yükləmək | bacardı | ✅ |

---

## 3. Siçan hərəkətini saxtalaşdırmaq olarmı?

**Qismən olar, amma bu, silahlanma yarışıdır:**
```
Bot: düz xətt   → Qoruma tutur
Bot: əyri xətt  → Qoruma "riyazi cəhətdən çox mükəmməl" olduğunu tutur
Bot: səs-küy    → Qoruma statistikanı tutur ...
```
**Niyə yenə tutulur?**
1. **Statistika:** minlərlə hərəkətin paylanması real insanlarınkından fərqlənir.
2. **Uyğunluq:** siçan insan kimidir, amma scroll, naviqasiya və barmaq izi robot kimidir.
3. **`isTrusted`:** JS ilə yaradılmış hadisələr `false` olur.
4. **Qoruma da öyrənir:** saxta hərəkətlərlə modelini yenidən öyrədir.

**Müdafiəçi üçün nəticə:** məqsəd botu 100% dayandırmaq deyil, onu **sərfəsiz** etməkdir.

---

## 4. Fikirlər: incognito tab və dinamik IP. Niyə yox?

### "Hər səhifəni yeni gizli tabda açaq"
| Problem | İzah |
|---|---|
| Bilet itir | Təmiz tabda `cf_clearance` yoxdur, hər dəfə yoxlama sıfırdan başlayır |
| IP eynidir | "Bir IP-dən dəqiqədə 5 **yeni** brauzer, hər biri 1 səhifə" daha şübhəlidir |
| Barmaq izi eynidir | Cookie olmadan da tanınır |

**Dərs:** **iz olmaması da bir izdir.**

### "IP-ni dinamik edək" (IP rotasiyası)
| Problem | İzah |
|---|---|
| Bilet IP-yə bağlıdır | IP dəyişəndə bilet etibarsız olur |
| Barmaq izi eynidir | "Eyni brauzer bir dəqiqədə 5 şəhərdən" mümkün deyil |
| Proxy reputasiyası | Datacenter IP-lər şübhəlidir. Residential proxy-lər çox vaxt xəbərsiz insanların cihazlarından gəlir, bu da **etik problemdir** |
| Qanun | Başqasının saytında qorumanı qəsdən yan keçmək bir çox ölkədə cinayətdir |

### Düzgün yol: sayt sahibi kimi icazə vermək
Cloudflare → **Security → WAF → Custom rules**
```
Field:   IP Source Address   equals   <öz IP-niz>
Action:  Skip
```
Google, Bing və monitorinq xidmətləri saytlara belə daxil olur: **allowlist** ilə, gizlənərək yox.

---

## 5. Klik ilə səhifələmə (Üsul 2)

**Fikir:** ünvanı birbaşa yazmaq (`goto`) əvəzinə "2" linkinə **klikləmək**, insan kimi.

| | `goto("...&page=2")` | Klik |
|---|---|---|
| İnsan belə edir? | nadir hallarda | ✅ |
| `Referer` | yox | ✅ |
| `Sec-Fetch-User: ?1` | yox | ✅ |

### Linki tapmaq: 3 yol
```ts
const secim = { name: String(sehife), exact: true };
const link = page
  .getByRole("link", secim)                                // üzərində "2" yazılan <a>
  .or(page.getByRole("button", secim))                     // üzərində "2" yazılan <button>
  .or(page.locator(`a[href*="${PAGE_PARAM}=${sehife}"]`)); // href-də "page=2" olan <a>
```
| Selektor | Mənası |
|---|---|
| `getByRole("link", { name })` | linki **əlçatanlıq adına** görə tapır (insanın gördüyü yazı və ya `aria-label`) |
| `.or(...)` | "bu, **və ya** o" |
| `a[href*="page=2"]` | `href`-in içində `page=2` olan `<a>`. `*=` "içində var" deməkdir |

**Niyə 3 yol?** Əvvəlcə yalnız `getByRole("link")` var idi və "linki yoxdur" dedi. Rəqəmin HTML-də necə yazıldığını bilmədiyimiz üçün axtarışı genişləndirdik.

### Klikdən sonra ardıcıllıq
```
1. link.click()               → Playwright linki özü ekrana gətirir (scroll)
2. waitForURL(page=N)         → ünvan dəyişənə qədər gözlə
3. cfGozle()                  → Cloudflare yoxlaması varsa gözlə
4. waitForFunction(ad dəyişdi)→ köhnə kartlar getdi, yenilər gəldi
5. oxu
```

### Niyə "ad dəyişənə qədər" gözləmək lazımdır?
Klikdən sonra **köhnə kartlar** bir müddət ekranda qalır. Sadəcə "kart görünür?" deyə yoxlasaq, səhifə 1-i ikinci dəfə oxuyarıq.
```ts
await page.waitForFunction(
  ([sel, kohne]) => {
    const e = document.querySelector(sel);
    return !!e && (e.textContent ?? "").trim() !== kohne;
  },
  [`.${CLASS_ADI} .${TITLE_CLASS}`, evvelkiIlkAd] as const,
  { timeout: KART_TIMEOUT },
);
```
| Hissə | İzah |
|---|---|
| `.kart .ad` | boşluq = "kartın **içindəki** ad" (CSS-də nəsil selektoru) |
| `[sel, kohne]` | iki dəyəri massiv kimi brauzerə ötürürük |
| `!!e` | elementi `true`/`false`-a çevirir: "element var?" |
| `as const` | TypeScript-ə "bu, dəqiq 2 elementli massivdir" deyir |

### `waitForURL`, ünvanın dəyişməsini gözləmək
```ts
await page.waitForURL(
  (u) => u.searchParams.get(PAGE_PARAM) === String(sehife),
  { timeout: KART_TIMEOUT, waitUntil: "domcontentloaded" },
);
```
`u` URL obyektidir, funksiya `true` qaytaranda gözləmə bitir.

---

## 6. Problemlər və həlləri

| # | Simptom | Səbəb | Həll |
|---|---|---|---|
| 1 | `"2" linki yoxdur` | Rəqəm `getByRole("link")` ilə tapılmadı | `.or(button)` və `.or(href*="page=2")` əlavə etdik |
| 2 | `məzmun dəyişmədi` | Klikdən **dərhal sonra** yoxlayırdıq, köhnə səhifə hələ yerində idi | `waitForURL` əlavə etdik |
| 3 | `məzmun dəyişmədi`, başlıq `""` | Səhifə gözlənilməz vəziyyətdə idi | Diaqnostika üçün başlığı və **HTML-in ilk 300 simvolunu** çap etdik |
| 4 | Ekranda `Error. An unexpected error occurred.` | `headless: false` ilə **öz gözümüzlə** gördük | F12 → Network ilə səbəbi axtardıq |

**Dərs:** problem tapmağın ən güclü alətləri:
1. **Yaxşı xəta mesajı:** "nə oldu" yox, "**niyə** oldu".
2. **`headless: false`:** botun gördüyünü görmək.
3. **F12 → Network:** pərdə arxasındakı sorğuları görmək.

---

## 7. Əsl səbəb: API və 403

**Network tabında gördük:** API sorğusu → **403**.

```
"2"-yə klik
   │
   ▼
Sayt səhifəni sıfırdan YÜKLƏMİR,
məhsulları arxa planda API-dən istəyir
   │
   ▼
Cloudflare API sorğusunu tutur → 403 ❌
   │
   ▼
Saytın JS-i məhsul gözləyirdi, xəta aldı → çökdü
   │
   ▼
"Error. An unexpected error occurred."  (başlıq: "")
```

### Müasir sayt iki qatdan ibarətdir
| Qat | Nə verir | Cloudflare qoruyur? |
|---|---|---|
| **Səhifə** (HTML) | dizayn, struktur | ✅ |
| **API** (JSON) | **məlumat** (məhsullar, qiymətlər) | ✅ |

Cloudflare səhifəni buraxdı, amma **məlumat qapısında** botu tutdu.

---

## 8. Yekun nəticə

### Bütün dərslər üzrə cədvəl
| Bot növü | Nəticə | Harada tutuldu |
|---|---|---|
| Sadə `fetch` | ❌ | ilk sorğuda (403, JS yoxlaması) |
| Saxta UA | ❌ | ilk sorğuda (TLS, JS) |
| Headless, 1 səhifə | ✅ | — |
| Headless + `goto` ilə səhifə 2 | ❌ | səhifə yoxlaması (`Just a moment...`) |
| Headless + **klik** ilə səhifə 2 | ❌ | **API 403** |

**Nəticə:** naviqasiya növünü dəyişmək (klik) kifayət etmədi. Cloudflare botu yenə səhifə 2-də tutdu, sadəcə **başqa qapıda**.

---

## 9. Müdafiə tərəfi üçün dərslər 🛡️

1. **Ağıllı qoruma "kimsən?" yox, "necə hərəkət edirsən?" soruşur.**
2. **Sessiyaya baxır:** şübhə yığılır, bir sorğuya görə qərar verilmir.
3. **Bal sistemi:** "bot/insan" ikiliyi yox, ehtimal.
4. **API-ni də qoruyun:** məlumat oradadır, scraper-lər ora gedir.
5. **İz olmaması da izdir:** tamamilə "təmiz" gələn şübhəlidir.
6. **Saytınız üçün tapıntı:** API `403` qaytaranda frontend **çökür**. Daha yaxşı UX: "Yenidən cəhd edin" mesajı göstərmək. Real istifadəçi də bəzən yoxlamaya düşə bilər.
7. **Gizlilik:** davranışı izləmək həssasdır. **Nə** yazdığını yox, **necə** yazdığını ölçmək lazımdır (GDPR).
8. **Öz botunuza icazə:** gizlətmək yox, **allowlist**.

---

## 10. Növbəti addımlar

| Variant | Nə öyrədir |
|---|---|
| **B)** Cloudflare-də IP allowlist qaydası | Sayt sahibinin öz botunu düzgün buraxması. Bot bütün səhifələri toplayacaq |
| "Daha çox göstər" düyməsi | 3-cü səhifələmə növü |
| `gun-2/` tapşırıqları | Cloudflare-in sadə versiyasını **özümüz** yazmaq |

---

## 10.1 Əlavə: suallar və cavablar (qısa)

### Mən linki açanda niyə açılır, bot açanda açılmır?
Cloudflare **linkə yox, linki açan brauzerə** baxır. **Link eynidir, "pasport" fərqlidir.**

| | Siz (Chrome) | Bot (Playwright) |
|---|---|---|
| `navigator.webdriver` | `false` | `true` 🚩 |
| Siçan, scroll | var | yox 🚩 |
| Barmaq izi | normal | headless izləri 🚩 |
| Bot balı | yüksək → ✅ | aşağı → API `403` ❌ |

### `navigator.webdriver` niyə `true` olur?
**W3C WebDriver standartı** belə tələb edir: avtomatlaşdırılmış brauzer özünü elan etməlidir. Playwright Chromium-u "avtomatlaşdırma rejimində" açır və brauzer **özü** `true` qoyur. Bu, səhv deyil, qəsdən edilib.

### Onu `false` etmək olarmı?
Texniki cəhətdən olar ("stealth" alətləri), amma:
1. Bu, **tək** əlamətdir. Qalanları (davranış, barmaq izi) yenə botu göstərir.
2. Dəyişiklik özü iz buraxır: yaxşı qoruma "**niyə** saxtalaşdırılıb?" sualına baxır.
3. Bizim saytda Cloudflare səhifə 1-i `true` ilə də buraxdı. Bizi **davranış** satdı.

### Stealth nədir?
Avtomatlaşdırılmış brauzeri adi brauzer kimi göstərməyə çalışan **kitabxanalar** (`npm`/`pip` paketləri).

| Növ | Necə işləyir | Nümunə |
|---|---|---|
| Plugin | səhifə açılmazdan əvvəl JS yerləşdirib dəyərləri dəyişir | `puppeteer-extra-plugin-stealth`, `playwright-extra`, `selenium-stealth` |
| Dəyişdirilmiş sürücü və ya brauzer | izlər brauzerin özündə silinir | `undetected-chromedriver`, Camoufox |
| Antidetect brauzer | hər profilə saxta barmaq izi verən hazır proqram | Multilogin, GoLogin |

**Müdafiəçi üçün:** bu alətlər açıq yayılıb, ona görə Cloudflare, Akamai və DataDome onları öz laboratoriyalarında sınayır və izlərini tanıyır. Ən populyar olanlar ən yaxşı tanınanlardır.

---

## 10.2 Təcrübə: hər səhifə yeni tabda (Üsul 3)

**Fikir:** səhifə 2-ni eyni brauzerdə **yeni tabda** açaq.
**Gözləntimiz:** işləməyəcək, çünki tablar cookie-ləri, IP-ni və barmaq izini paylaşır. Cloudflare üçün bu, **eyni adamdır**.

```ts
const YENI_TAB = true;   // true → yeni tab (Üsul 3), false → klik (Üsul 2)

let page = await context.newPage();   // let: yeni tab açanda dəyişəcək
...
const url = new URL(page.url());
url.searchParams.set(PAGE_PARAM, String(sehife));
const yeniTab = await context.newPage();
await page.close();
page = yeniTab;
await page.goto(url.toString());
await cfGozle();
```
| Yeni anlayış | İzah |
|---|---|
| `let page` (`const` yox) | dəyişənə yeni tab mənimsədirik |
| `page.url()` | indiki tabın ünvanı |
| `context.newPage()` | **eyni** profildə (eyni cookie-lərlə) yeni tab |
| `cfGozle` hələ də işləyir | funksiya `page` **dəyişəninə** baxır (*closure*), ona görə yeni tabı görür |

**Nəticə:** səhifə 2-də Cloudflare **Turnstile** ("Verify you are human" qutusu) göstərdi. ❌

---

## 10.3 Təcrübə: Turnstile-ı insan klikləsin

`headless: false` pəncərəsində Turnstile qutusuna **özümüz** kliklədik.

**Nəticə:**
```
klik → yoxla → yenə soruşdu → klik → yenə soruşdu → ... 🔁
```

**Niyə?** **Turnstile insanı yox, brauzeri yoxlayır.** Klik real idi, amma avtomatlaşdırılmış brauzerin içində edildi:
- `navigator.webdriver = true` 🚩
- avtomatlaşdırma və headless izləri 🚩
- sessiyanın şübhəli tarixçəsi 🚩

Turnstile-ın məntiqi: *"Kim klikləsə də, bu brauzer robotdur."*

**Dərs:** ən güclü qorumalar insan hərəkətinə yox, **mühitə** güvənir. Ona görə "CAPTCHA-nı insan həll etsin" üsulu da avtomatlaşdırılmış brauzerdə işləməyə bilər.

---

## 10.4 Yekun: bütün üsullar

| # | Üsul | Səhifə 1 | Səhifə 2 |
|---|---|---|---|
| 1 | `goto` (ünvanı dəyişmək) | ✅ | ❌ "Just a moment..." yoxlaması |
| 2 | Klik | ✅ | ❌ API `403` → sayt çökdü |
| 3 | Yeni tab | ✅ | ❌ Turnstile |
| 3+ | Yeni tab + **insan kliki** | ✅ | ❌ Turnstile dövrü 🔁 |

**Nəticə:** Cloudflare botu səhifə 2-yə **hansı yolla getməsindən asılı olmayaraq** tutdu. Saytınızın qoruması **çox yaxşı** işləyir.

**Öz saytınızda bütün səhifələri toplamağın düzgün yolu:** Cloudflare-də öz IP-nizə **allowlist** qaydası (Variant B).

---

## 10.5 Səhifələmədən imtina
Bütün üsullar səhifə 2-də tutuldu, ona görə:
```ts
const MAX_SEHIFE = 1;   // yalnız birinci səhifə
```
Səhifələmə kodu **silinmədi**. Rəqəmi artırsanız, yenə işləyər (məs. IP allowlist qaydası qurulandan sonra).

---

## 10.6 Sıralama: ən ucuz məhsul

Saytda ünvana parametr əlavə etmək məhsulları qiymətə görə sıralayır:
```
&product_list_order=price                         → ucuzdan bahaya (asc)
&product_list_order=price&product_list_dir=desc   → bahadan ucuza (desc)
```

### Kod
```ts
const SIRALA_PARAM = "product_list_order";
const SIRALA = "price";
const ISTIQAMET_PARAM = "product_list_dir";

const baslangic = new URL(TARGET_URL);
baslangic.searchParams.set(SIRALA_PARAM, SIRALA);
baslangic.searchParams.set(ISTIQAMET_PARAM, ISTIQAMET);
await page.goto(baslangic.toString());
```

### Saytın sıralamasını yoxlamaq: qiyməti ədədə çevirmək
```ts
// "1 234.50 ₼" → 1234.5
const ededeCevir = (s: string): number =>
  parseFloat(s.replace(/[^\d.,]/g, "").replace(/\s/g, "").replace(",", "."));
```
| Hissə | İzah |
|---|---|
| `/[^\d.,]/g` | rəqəm, nöqtə və vergül **olmayan** hər şeyi sil (`₼`, boşluq) |
| `.replace(",", ".")` | vergülü nöqtəyə çevir |
| `parseFloat` | mətni kəsr ədədə çevir |

```ts
const enUcuz = qiymetli.reduce((a, b) => ededeCevir(b.qiymet) < ededeCevir(a.qiymet) ? b : a);
```
`reduce` siyahını bir-bir gəzir və hər addımda "indiyə qədərki ən kiçiyi" saxlayır.

**Niyə iki nəticə (saytın sıralaması və bizim hesablamamız)?** Saytın sıralamasını **yoxlamaq** üçün. Bu, QA testidir.

### Tapıntı 🔍: stokda olmayanlar sona atılır
```
0–12:  1.99 → 7.99 → ... → 1519.99   ✅ stokda
13–15: 1.99, 1.99, 1.99               ❓ sonda
```
Brauzerdə yoxladıq: sondakılar **stokda yoxdur**. Sayt düzgün işləyir: stokda olmayanları sona atır.

---

## 10.7 Ən ucuz + ən baha: eyni işə salmada iki dəfə açmaq

**İlk cəhd:** bir brauzerdə `asc`, sonra eyni brauzerdə `desc`.
**Nəticə:** ikinci açılış ❌ Cloudflare tərəfindən bloklandı, eynilə səhifə 2 kimi.

**İkinci cəhd:** hər istiqamət üçün brauzeri **yenidən** açmaq (dövr).
```ts
let ISTIQAMET: "asc" | "desc" = "asc";   // const yox, let: dövr dəyişir

for (const dir of ["asc", "desc"] as const) {
  ISTIQAMET = dir;
  await testHeadless();   // brauzeri AÇIR → oxuyur → BAĞLAYIR
}
```

### Nəticəni yadda saxlamaq: `netice.json`
Hər dövr nəticəsini fayla yazır, ona görə proqram bağlansa da məlumat itmir:
```ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";

let yaddas = {};
if (ISTIQAMET === "desc" && existsSync(NETICE_FAYLI)) {
  yaddas = JSON.parse(readFileSync(NETICE_FAYLI, "utf8"));   // asc-nin nəticəsini oxu
}
yaddas[ISTIQAMET] = { ad: hamisi[0].ad, qiymet: hamisi[0].qiymet };
writeFileSync(NETICE_FAYLI, JSON.stringify(yaddas, null, 2));
```
| Funksiya | Nə edir |
|---|---|
| `existsSync` | fayl varmı? |
| `readFileSync(..., "utf8")` | faylı mətn kimi oxu |
| `JSON.parse` | mətni obyektə çevir |
| `JSON.stringify(obj, null, 2)` | obyekti 2 boşluq girinti ilə səliqəli mətnə çevir |
| `writeFileSync` | fayla yaz (köhnəni əvəz edir) |
| `asc` zamanı sıfırlamaq | keçən dəfənin nəticəsi qarışmasın |

**Aralıq variant:** əvvəlcə `npm run test:ts -- asc` kimi terminaldan arqument (`process.argv[2]`) və `&&` ilə iki əmri ardıcıl işlədən `npm` skripti yazdıq. Sonra bunu kodun içində dövrlə əvəz etdik.

### Nəticə ✅
```
===== YEKUN =====
🟢 ƏN UCUZ: Baseus Silica Case ...  → 1.99 ₼
🔴 ƏN BAHA: AirPods Max 2 Orange    → 1519.99 ₼
```
Hər dövr **təzə brauzerlə bir səhifə** açdığı üçün Cloudflare bloklamadı.

### Tapıntı 🔍: "ən baha" kimdir?
| Mənbə | Nəticə |
|---|---|
| Saytın sıralaması (1-ci) | 1519.99 ₼ (stokda) |
| Bizim hesablamamız | 1529.99 ₼ (**stokda yoxdur**, sondadır) |

Yekunda saytın sıralamasını götürdük, yəni **stokda olan** ən baha məhsulu. Alınmayan məhsulu "ən baha" saymaq mənasızdır.
**Növbəti təkmilləşdirmə:** kartda "stokda yoxdur" class-ını yoxlayıb belə məhsulları hesablamadan çıxarmaq.

### ⚖️ Etik sərhəd
İki ayrı ziyarət öz saytınızda normaldır. Amma eyni üsulla **yüzlərlə səhifəni** "hər dəfə təzə brauzer" ilə toplamaq Cloudflare-in sessiya izləməsini qəsdən aldatmaq olardı. Onu etmirik.

---

## 11. Özünüzü yoxlayın ✍️
1. `cf_clearance` nədir və IP dəyişəndə niyə etibarsız ola bilər?
2. "İz olmaması da bir izdir" nə deməkdir? Bir nümunə verin.
3. Klik ilə `goto` arasında hansı 3 fərq var?
4. Klikdən sonra niyə "kart görünür?" yox, "ad dəyişdi?" yoxlamasını edirik?
5. "Error. An unexpected error occurred" mesajının səbəbini necə tapdıq? Hansı alətlər kömək etdi?
6. Müasir saytın iki qatı hansılardır? Cloudflare bizi hansında tutdu?
7. Saytınızın frontend-ində hansı kiçik problemi tapdıq və necə düzəltmək olar?
8. Yeni tab niyə Cloudflare üçün "eyni adam"dır?
9. İnsan Turnstile-ı kliklədi, amma keçə bilmədi. Niyə?
10. "Stealth" alətləri niyə ən çox tutulan alətlərdən biridir?
11. `ededeCevir("1 519.99 ₼")` nə qaytarır? Addım-addım yazın.
12. Eyni brauzerdə ikinci açılış bloklandı, təzə brauzerdə isə yox. Niyə?
13. `netice.json`-u `asc` zamanı niyə sıfırlayırıq?
14. Bizim hesablamamız 1529.99 ₼ dedi, sayt isə 1519.99 ₼. Hansı doğrudur və niyə?
