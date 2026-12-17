# Dərs 4: Hər səhifə təzə brauzerdə, "Cloudflare harada tutur?"

> Domen və class adları bu faylda **saxta** nümunələrlə göstərilib.

## Məqsəd
Dərs 3-də gördük:
- **eyni** brauzerdə səhifə 2 → ❌ tutuldu
- **təzə** brauzerdə ən ucuz + ən baha (2 ziyarət) → ✅ keçdi

**Sual:** hər səhifəni təzə brauzerdə açsaq, Cloudflare **neçənci səhifədə** şübhələnəcək?

Bu, **öz saytımızda**, **dərs üçün** edilən təcrübədir. Məhdudiyyətlər:
- ən çox **5 səhifə**,
- səhifələr arasında nəzakət fasiləsi,
- **ilk blokda dayanmaq**: məqsəd toplamaq deyil, ölçməkdir.

---

## 1. Ayarlar

```ts
const REJIM: "ucuz-baha" | "sehifeler" = "sehifeler";
const TEZE_MAX_SEHIFE = 5;   // ən çox 5 səhifə
let HEDEF_SEHIFE = 1;        // main() dövrü dəyişir
```

| Ayar | Mənası |
|---|---|
| `REJIM` | Hansı təcrübə işləsin. `"ucuz-baha"` köhnə rejimdir, `"sehifeler"` yenisidir |
| `"ucuz-baha" \| "sehifeler"` | TypeScript tipi: yalnız bu iki dəyər ola bilər. Səhv yazsanız (`"sehife"`), qırmızı xətt çıxacaq |
| `TEZE_MAX_SEHIFE` | **Təhlükəsizlik kəməri**: nə olursa olsun, 5-dən çox səhifəyə getmir |
| `let HEDEF_SEHIFE` | İndi hansı səhifəni açırıq. `let`-dir, çünki dövr onu 1, 2, 3... edir |

---

## 2. Böyük şəkil: iki dövr var

```
main()
 └─ XARİCİ DÖVR (səhifələr): s = 1, 2, 3, 4, 5
      │
      ├─ HEDEF_SEHIFE = s
      ├─ testHeadless()          ← brauzer AÇILIR
      │     ├─ ünvanı düzəlt (&page=s)
      │     ├─ goto
      │     ├─ Cloudflare yoxlaması? → gözlə (keçmədi → XƏTA)
      │     ├─ kartları oxu
      │     ├─ brauzer BAĞLANIR
      │     └─ return məhsul sayı
      │
      ├─ say === 0 ?  → DAYAN (tutuldu və ya son səhifə)
      └─ nəzakət fasiləsi → növbəti s
```

**Əsas fikir:** səhifələr arasında brauzer bağlanıb yenidən açılır. Hər açılışda cookie-lər, sessiya və tarixçə **sıfırdan** başlayır.

---

## 3. Xarici dövr: `main()`

```ts
if (REJIM === "sehifeler") {
  const xulase: { sehife: number; netice: string }[] = [];

  for (let s = 1; s <= TEZE_MAX_SEHIFE; s++) {
    HEDEF_SEHIFE = s;
    console.log(`\n========== səhifə ${s} (təzə brauzer) ==========`);

    let say = 0;
    try {
      say = await testHeadless();
    } catch (e) {
      console.log("   XƏTA:", gizlet((e as Error).message));
    }

    xulase.push({ sehife: s, netice: say > 0 ? `✅ ${say} məhsul` : "❌ tutuldu / boş" });
    if (say === 0) break;

    await new Promise((r) => setTimeout(r, tesadufi(FASILE_MIN, FASILE_MAX)));
  }

  console.log("\n========== XÜLASƏ ==========");
  console.table(xulase);
  return;
}
```

### Sətir-sətir

| Kod | İzah |
|---|---|
| `if (REJIM === "sehifeler")` | Yalnız bu rejim seçilibsə işlə |
| `xulase` | Hər səhifənin nəticəsini toplayan siyahı (sonda cədvəl üçün) |
| `for (let s = 1; s <= TEZE_MAX_SEHIFE; s++)` | `s` 1-dən başlayır, hər dəfə 1 artır, 5-i keçəndə dövr bitir |
| `HEDEF_SEHIFE = s` | `testHeadless`-ə "bu dəfə `s`-ci səhifəni aç" demək |
| `let say = 0` | Əvvəlcədən 0 qəbul edirik. Xəta olsa, 0 qalacaq |
| `try { say = await testHeadless(); }` | Brauzeri aç, oxu, bağla, məhsul sayını qaytar |
| `catch (e)` | Cloudflare keçilmədisə, `testHeadless` xəta atır. Proqram çökmür, sadəcə yazırıq |
| `say > 0 ? ... : ...` | ternar: məhsul varsa ✅, yoxdursa ❌ |
| `if (say === 0) break` | **Dayanma şərti** (aşağıda ətraflı) |
| `new Promise((r) => setTimeout(r, ...))` | Nəzakət fasiləsi. Brauzer bağlıdır, ona görə `page.waitForTimeout` işləmir, JS-in öz `setTimeout`-unu işlədirik |
| `return` | `main`-dən çıx. Aşağıdakı "ucuz-baha" kodu işləməsin |

### `new Promise((r) => setTimeout(r, ms))` nədir?
`setTimeout` "ms millisaniyədən sonra funksiyanı çağır" deməkdir, amma onu `await` ilə gözləmək olmur. Ona görə onu **Promise**-ə bükürük:
```
new Promise(...)   → "söz verirəm, sonra bitəcəm"
setTimeout(r, ms)  → ms keçəndə r()-i çağır, yəni "bitdim" de
await              → o söz yerinə yetirilənə qədər gözlə
```
Nəticədə **"ms qədər yat"** alınır.

---

## 4. İç hissə: `testHeadless()` necə dəyişdi?

### a) Ünvana səhifə nömrəsi
```ts
if (HEDEF_SEHIFE > 1) baslangic.searchParams.set(PAGE_PARAM, String(HEDEF_SEHIFE));
```
- Səhifə 1 → `page` əlavə olunmur (saytınızda 1-ci səhifədə `page` olmur, Dərs 2-də öyrəndik).
- Səhifə 3 → `...&page=3`.

### b) Nəticəni qaytarır
```ts
async function testHeadless(): Promise<number> {
  ...
  await browser.close();
  return hamisi.length;
}
```
| Hissə | İzah |
|---|---|
| `Promise<number>` | "Bu funksiya **sonra** bir **ədəd** qaytaracaq" |
| `return hamisi.length` | Neçə məhsul oxundu |

Əvvəl funksiya heç nə qaytarmırdı (`void`). İndi `main` onun nəticəsinə görə qərar verir: davam etsin, yoxsa dayansın.

---

## 5. Son səhifəni (və ya bloku) necə bilirik?

Bütün hallar **bir şərtə** gəlir: `say === 0`.

| Vəziyyət | Nə baş verir | `say` | Nəticə |
|---|---|---|---|
| Səhifə normal açıldı | kartlar oxundu | `16` | ✅ davam |
| **Cloudflare tutdu** | `cfGozle()` 20 san gözləyir → xəta → `catch` | `0` | ❌ dayan |
| **API 403 / sayt çökdü** | kart görünmür → `waitFor` 10 san → dövr `break` → `hamisi` boş | `0` | ❌ dayan |
| **Son səhifəni keçdik** (məs. `page=6`, amma 5 səhifə var) | sayt boş səhifə göstərir → kart yoxdur | `0` | ❌ dayan |
| 5 səhifə hamısı keçdi | `s <= 5` şərti pozulur | — | dövr özü bitir |

### Bloku son səhifədən necə ayırırıq?
Kod bunu **avtomatik** ayırmır, ikisində də `say = 0` olur. Amma loga baxaraq ayıra bilərik:

| Logda | Mənası |
|---|---|
| `🛡️ Cloudflare yoxlaması...` + `XƏTA: Timeout` | **Cloudflare tutdu** |
| `kart görünmədi` + `(başlıq: "Just a moment...")` | **Cloudflare tutdu** |
| `kart görünmədi` + normal başlıq | **son səhifə** və ya boş səhifə |

### ⚠️ Bir məhdudiyyət
Dərs 2-də "eyni səhifə təkrarlandı" yoxlaması yazmışdıq (bəzi saytlar `page=99`-da son səhifəni təkrar göstərir). Bu rejimdə o yoxlama **işləmir**, çünki hər dəfə təzə brauzer açılır və `evvelkiIlkAd` sıfırlanır. Sizin saytınızda belə hal olsa, 5 səhifə kəməri bizi qoruyur.

---

## 6. Niyə hər dəfə təzə brauzer işə yarayır (və ya yaramaya bilər)?

| Cloudflare-in baxdığı | Eyni brauzer | Təzə brauzer |
|---|---|---|
| Cookie (`cf_clearance`, sessiya) | eyni, şübhə **yığılır** | yox, hər dəfə təzə |
| Sessiya tarixçəsi | var | yox |
| **IP** | eyni | **eyni** ⚠️ |
| **Barmaq izi** (headless, `webdriver`) | eyni | **eyni** ⚠️ |

**Fərziyyə:** təzə brauzer sessiyanın tarixçəsini sıfırlayır, amma **IP və barmaq izi** eyni qalır. Cloudflare bir müddətdən sonra görəcək:
> "Bu IP-dən, bu barmaq izi ilə, qısa müddətdə N **yeni** brauzer gəldi və hər biri bir səhifə açdı."

**Sual:** N neçədir? Test bunu göstərəcək.

---

## 7. Etik qeyd ⚖️
Bu üsul Cloudflare-in **sessiya izləməsini** sıfırlayır. Biz bunu:
- yalnız **öz saytımızda**,
- **ölçmək** üçün (toplamaq üçün yox),
- **limitlə** (5 səhifə, fasilə, ilk blokda dayanmaq)

edirik. Başqasının saytında eyni şey qorumanı qəsdən yan keçmək sayılır.

Testdən sonra **Cloudflare → Security → Events** bölməsinə baxın. Cloudflare-in bu ziyarətləri **içəridən** necə gördüyünü orada görəcəksiniz. Bu, müdafiəçi üçün ən dəyərli hissədir.

---

## 8. Son səhifəni saytdan oxumaq (5 əvəzinə)

Sabit `5` əvəzinə son səhifə nömrəsini **pagination-dan** oxuduq. HTML belə idi:
```html
<a class="pagination__item" href="...&page=74">74</a>
<a class="pagination__item pagination__item--arrow" aria-label="Növbəti səhifə" ...>›</a>
```

### Kod (yalnız 1-ci səhifədə)
```ts
const PAGINATION_SELECTOR = ".pagination__item:not(.pagination__item--arrow)";
const MUTLEQ_MAX = 80;   // təhlükəsizlik kəməri

if (HEDEF_SEHIFE === 1) {
  const nomreler = await page.locator(PAGINATION_SELECTOR).allInnerTexts();
  const ededler = nomreler
    .map((t) => parseInt(t.trim(), 10))   // "74" → 74
    .filter((n) => !isNaN(n));            // rəqəm olmayanları at
  if (ededler.length > 0) {
    const sonSehife = Math.max(...ededler);
    TEZE_MAX_SEHIFE = Math.min(sonSehife, MUTLEQ_MAX);
  }
}
```
| Hissə | İzah |
|---|---|
| `:not(.pagination__item--arrow)` | CSS: ox düymələrini **istisna et** |
| `allInnerTexts()` | bütün uyğun elementlərin mətni, siyahı kimi |
| `parseInt(t, 10)` | mətni tam ədədə çevir (`10` = onluq say sistemi) |
| `Math.max(...ededler)` | `...` siyahını ayrı-ayrı ədədlərə "açır", ən böyüyü tapılır |
| `Math.min(son, 80)` | sayt səhvən 5000 desə də, 80-dən çox getmə |
| `let TEZE_MAX_SEHIFE` | `const` yox: səhifə 1-də dəyişir. `for` şərti hər dövrdə yenidən yoxlandığı üçün dövr yeni dəyəri görür |

**Niyə ən böyük rəqəm?** Pagination çox vaxt `1 2 3 ... 74` göstərir. Aradakılar yoxdur, amma ən böyüyü həmişə sonuncudur.

---

## 9. Test nəticəsi ✅

```
========== XÜLASƏ ==========
│ sehife │ netice       │
│ 1      │ ✅ 16 məhsul │
│ 2      │ ✅ 16 məhsul │
│ 3      │ ✅ 16 məhsul │
│ 4      │ ✅ 16 məhsul │
│ 5      │ ✅ 16 məhsul │
│ 6      │ ✅ 6 məhsul  │   ← son səhifə
CƏMİ: 86 məhsul
```

### Tapıntı 1: Cloudflare heç bir səhifəni tutmadı
| Üsul | Nəticə |
|---|---|
| Eyni brauzerdə səhifə 2 (Dərs 3) | ❌ tutuldu |
| Hər səhifə **təzə brauzerdə** | ✅ 6 səhifənin hamısı keçdi |

**Nəticə:** bu saytda Cloudflare əsasən **sessiyaya** baxır. Sessiya hər dəfə sıfırlananda IP və barmaq izi eyni qalsa da, 6 ziyarət şübhə yaratmağa kifayət etmədi.

**Fərziyyəmiz (bölmə 6):** "N neçədir?" Cavab: **6-dan çox**, ən azı bu sayt və bu ayarlarla.

### Tapıntı 2: pagination yalan danışır
| Pagination | Reallıq |
|---|---|
| son səhifə **74** | real son səhifə **6** (6-cıda cəmi 6 məhsul) |

Bot 74-ə getmədi, çünki **əsl dayanma şərti** `say === 0`-dır, `74` sadəcə tavandır.

**Ehtimal olunan səbəb:** sayt səhifə sayını **ümumi** məhsul sayına görə hesablayır, amma göstərəndə süzgəcdən keçirir (məs. stokda olmayanlar). Nəticədə istifadəçi "74"-ə klikləsə, boş səhifə görəcək.
**Saytınız üçün tapıntı:** pagination real nəticəyə uyğun olmalıdır.

---

## 10. Bu, Cloudflare-in zəifliyidirmi?

**Xeyr.** Bu, gözlənilən davranışdır:
- Cloudflare-in standart bot qoruması **tam qoruma vəd etmir**.
- 6 ziyarəti tutub-tutmamaq **sayt sahibinin ayarıdır**. Rate limit qaydası qurulmayıb, ona görə Cloudflare buraxdı.
- Yəni boşluq **bizim konfiqurasiyamızdadır**, Cloudflare-in kodunda yox. Cloudflare-ə yazmağa ehtiyac yoxdur.

**Cloudflare-ə nə vaxt yazmaq lazımdır?** Onların **öz sistemində** real zəiflik tapsanız (məs. Turnstile-ı tamamilə işləməz edən xəta). Bunun üçün Cloudflare-in rəsmi **bug bounty** proqramı var (HackerOne). Tapıntı qaydalara uyğun, **məsul şəkildə** bildirilir (*responsible disclosure*).

---

## 11. Müdafiə: boşluğu necə bağlamaq olar? 🛡️

**Problem:** eyni IP-dən qısa müddətdə 6 "yeni" headless brauzer gəldi və heç bir reaksiya olmadı.

**Həll:** Cloudflare → **Security → WAF → Rate limiting rules**
```
Şərt:    URI Path contains "/search"
Limit:   bir IP-dən 1 dəqiqədə N sorğudan çox
Action:  Managed Challenge (və ya Block)
```
Rate limit **sessiyaya yox, IP-yə** baxır. Ona görə təzə brauzer onu sıfırlaya bilmir.

Qaydanı qurduqdan sonra testi **təkrarlayın**: indi neçənci səhifədə tutulacaq?
Gün 2 Task 4-də rate limit-in sadə versiyasını **özünüz** yazacaqsınız.

**Cloudflare Events:** Security → Events-də bu 6 ziyarətin necə qeydə alındığına baxın.

---

## Özünüzü yoxlayın ✍️
1. `testHeadless` niyə `Promise<number>` qaytarır? Əvvəlki kimi `void` olsaydı, `main` nəyi bilməzdi?
2. Niyə burada `page.waitForTimeout` yox, `new Promise(setTimeout)` işlədirik?
3. `say === 0` hansı 3 fərqli vəziyyətdə ola bilər? Onları logdan necə ayırırsınız?
4. Təzə brauzer nəyi sıfırlayır, nəyi sıfırlamır?
5. "Eyni səhifə təkrarlandı" yoxlaması bu rejimdə niyə işləmir?
6. Pagination 74 dedi, bot isə 6-da dayandı. Hansı şərt onu dayandırdı?
7. `Math.max(...ededler)`-dəki `...` nə edir?
8. Bu tapıntı niyə Cloudflare-in yox, sayt konfiqurasiyasının boşluğudur?
9. Rate limit niyə təzə brauzer üsulunu tuta bilər, sessiya yoxlaması isə tuta bilmədi?
