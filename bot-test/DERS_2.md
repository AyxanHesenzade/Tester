# Dərs 2: Botla məlumat toplamaq, səhifələmə və Cloudflare-in davranış yoxlaması

> **Qeyd:** bu dərsdə `bot_test.ts`-in **Test 4** hissəsini (headless brauzer) inkişaf etdirdik.
> `gun-2/` qovluğundakı server tapşırıqları **növbəti** dərsdir.
> Domen və class adları bu faylda **saxta** nümunələrlə göstərilib.

## Mövzular
1. Kiçik dəyişikliklər (screenshot, test 1–3)
2. `navigator.webdriver` nədir?
3. Class adı ilə elementə çatmaq
4. Bütün məhsulları toplamaq (kartın içində axtarış)
5. Səhifələmə (`&page=2`)
6. Gözləmə strategiyası: `waitFor` + təsadüfi fasilə
7. Problem 1: birinci səhifədə `page` parametri olmur
8. Problem 2: Cloudflare yoxlaması, `cfGozle()`
9. Problem 3: xəta olanda toplanan məlumat itirdi
10. Yekun nəticə və öyrəndiklərimiz
11. Müdafiə tərəfi: bundan nə öyrəndik?
12. Növbəti dərs

---

## 1. Kiçik dəyişikliklər

### Screenshot silindi
```ts
// silindi:
await page.screenshot({ path: "headless_netice.png", fullPage: true });
```
**Niyə:** şəkil lazım deyildi. Botun nə gördüyünü artıq terminal çıxışından bilirik.

### Test 1–3 söndürüldü (silinmədi!)
```ts
// Test 1-3 müvəqqəti söndürülüb (nəticələri artıq bilirik: 403)
// for (const t of [testSade, testUaSpoof, testProxy, testHeadless]) {
for (const t of [testHeadless]) {
```
**Niyə:** onların nəticəsini Dərs 1-dən bilirik (Cloudflare bloklayır). Hər dəfə boşuna işləməsinlər.
**Dərs:** kodu **silmək** əvəzinə **şərhə çevirmək** onu geri qaytarmağı asanlaşdırır.

### `browser.close()` nə bağlayır?
| Kod | Bağlayır |
|---|---|
| `page.close()` | yalnız tabı |
| `context.close()` | profili və onun tablarını |
| `browser.close()` | **hər şeyi**, Chromium prosesi də bitir |

⚠️ Xəta olsa, `close()`-a çatılmaya bilər. Peşəkar həll `try { ... } finally { await browser.close(); }`-dur.

---

## 2. `navigator.webdriver` nədir?

Brauzerin içindəki "bayraq": **"Bu brauzeri kod idarə edir?"**

| Kim açıb | Dəyər |
|---|---|
| İnsan, adi Chrome | `false` |
| Playwright / Selenium / Puppeteer | `true` |

- **Niyə `true`?** W3C WebDriver standartı belə tələb edir: avtomatlaşdırılmış brauzer özünü elan etməlidir.
- **Sayt bunu necə oxuyur?** `if (navigator.webdriver) { /* bot */ }`
- **`false` olsaydı?** Ən sadə testdən keçərdi, amma digər əlamətlər (plugin, WebGL, davranış) yenə botu göstərərdi.
- **Bizim saytda:** `true` idi, amma Cloudflare **buna baxmadı**.

---

## 3. Class adı ilə elementə çatmaq

**Sual:** "Class adını bilirəm. O class-ın ilk elementini götürə bilərəmmi?"

```ts
const CLASS_ADI = "mehsul-kart";   // nöqtəsiz

const el = page.locator(`.${CLASS_ADI}`).first();
console.log(await el.innerText());
```

| Kod | Mənası |
|---|---|
| `` `.${CLASS_ADI}` `` | CSS selektoru: `.` = class → `.mehsul-kart` |
| `page.locator(...)` | Uyğun elementləri göstərir (hələ axtarmır) |
| `.first()` | ilkini götürür |
| `.count()` | neçə dənə var |
| `.innerText()` | görünən mətn |
| `.evaluate(e => e.outerHTML)` | elementin HTML-i |

**Öyrəndik:** brauzerə gələn hər şey (HTML, class-lar, CSS dəyişənləri) **ictimaidir**. `F12` ilə də, botla da görünür.

---

## 4. Bütün məhsulları toplamaq

**Sual:** "Hər məhsulun adını və qiymətini görmək istəyirəm."

### Bənzətmə 🛒
Rəfdə qutular (kartlar) var. Hər qutunun üstündə iki etiket var: **ad** və **qiymət**. Bot qutuları bir-bir götürür və etiketləri oxuyur.

### Ayarlar
```ts
const CLASS_ADI   = "mehsul-kart";        // bütün kart
const TITLE_CLASS = "mehsul-kart__ad";    // kartın içində ad
const PRICE_CLASS = "mehsul-kart__qiymet";// kartın içində qiymət
```

### Kod
```ts
const kartlar = page.locator(`.${CLASS_ADI}`);
const say = await kartlar.count();

for (let i = 0; i < say; i++) {
  const kart = kartlar.nth(i);                          // i-ci kart
  const adEl  = kart.locator(`.${TITLE_CLASS}`).first();// KARTIN İÇİNDƏ
  const qiyEl = kart.locator(`.${PRICE_CLASS}`).first();

  const ad     = (await adEl.count())  ? (await adEl.innerText()).trim()  : "—";
  const qiymet = (await qiyEl.count()) ? (await qiyEl.innerText()).trim() : "—";

  mehsullar.push({ ad, qiymet });
}
console.table(mehsullar);
```

### Vacib anlayışlar
| Kod | Niyə |
|---|---|
| `kartlar.nth(i)` | `i`-ci kartı götürür (0-dan başlayır) |
| `kart.locator(...)` (və **`page.locator`** yox) | Axtarış yalnız **həmin kartın içində** gedir. Belə olmasa, bir məhsulda qiymət yoxdursa, siyahılar sürüşər və ad başqa qiymətə yapışardı |
| `count() ? ... : "—"` | Element yoxdursa xəta vermir, `—` yazır |
| `.trim()` | Əvvəldəki və sondakı boşluqları silir |
| `console.table` | Terminalda səliqəli cədvəl çəkir |

---

## 5. Səhifələmə (`&page=2`)

### Saytlar məhsulları 3 cür göstərir
| Növ | Bot nə edir |
|---|---|
| Səhifələmə `1 2 3 4 5` ⭐ bizimki | ünvanı dəyişib hər səhifəyə gedir |
| "Daha çox göstər" düyməsi | düyməyə təkrar klikləyir |
| Sonsuz scroll | aşağı scroll edir, say artmayana qədər |

### Ünvanı necə tapdıq?
"2"-yə klikləyib ünvan sətrinə baxdıq: `&page=2` əlavə olundu.
`&` deməkdir ki, ünvanda artıq başqa parametr də var (məs. axtarış sözü):
```
https://[DOMEN]/axtaris?q=soz&page=2
                       └ ? ┘ └ & ┘
```

### `searchParams`, ünvanı təhlükəsiz dəyişmək
```ts
const url = new URL(TARGET_URL);
url.searchParams.set(PAGE_PARAM, String(sehife));
```
- Digər parametrlərə **toxunmur**, yalnız `page`-i dəyişir və ya əlavə edir.
- Əl ilə `TARGET_URL + "?page=2"` yazsaq, ünvan pozulardı (`?q=soz?page=2`).
- `String(2)` → `"2"`: URL-də hər şey mətndir.

### Təhlükəsizlik kəmərləri
| Ayar | Niyə |
|---|---|
| `MAX_SEHIFE = 20` | Bot sonsuza qədər getməsin |
| `if (ad === evvelkiIlkAd)` | Bəzi saytlar mövcud olmayan səhifədə **son səhifəni təkrar** göstərir. İlk məhsul eynidirsə → dayan |

---

## 6. Gözləmə strategiyası

**Sual:** "1500 və 3000 rəqəmləri təsadüfidir?"
**Cavab:** dəqiq hesablanmayıb, təcrübəyə əsaslanan təxmindir (*rule of thumb*). Amma **sabit gözləmə kor gözləmədir**:
```
İnternet sürətli → boşuna gözləyirik
İnternet yavaş   → səhifə yüklənməmiş oxuyuruq → 0 məhsul ❌
```

### Həll: iki **fərqli** gözləmə
| Gözləmə | Sualı | Üsul |
|---|---|---|
| **Hazırlıq** | "Səhifə hazırdır?" | `waitFor`: şərtə görə, mümkün qədər **qısa** |
| **Nəzakət** | "Sayta nə qədər fasilə verim?" | **təsadüfi** rəqəm, qəsdən gözləmə |

```ts
// Hazırlıq: kart görünənə qədər
await page.locator(`.${CLASS_ADI}`).first().waitFor({ timeout: KART_TIMEOUT });

// Nəzakət: 3000–4500 ms təsadüfi
await page.waitForTimeout(tesadufi(FASILE_MIN, FASILE_MAX));
```

### Təsadüfi ədəd
```ts
function tesadufi(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min));
}
```
`Math.random()` = 0–1 → `3000 + 0.37 × 1500 = 3555` → `Math.floor` kəsri atır.

### Niyə təsadüfi?
```
Sabit:     ──2.0──2.0──2.0──   ← maşın ritmi, asan tutulur
Təsadüfi:  ──3.1──4.2──3.6──   ← insana bənzəyir
```

### Səhifə dəyişməsini ayrıca gözləməliyikmi?
**Bizim halda xeyr:** `goto` yeni səhifəni sıfırdan açır, köhnə kartlar qalmır.
**Klik ilə olsaydı**, köhnə kartlar ekranda qalardı və `waitFor` dərhal "tapdım" deyərdi. Onda "ilk məhsulun adı dəyişənə qədər gözlə" kimi şərt lazım olardı.

---

## 7. Problem 1: birinci səhifədə `page` olmur

**Simptom:** `səhifə 1: kart görünmədi`
**Səbəb:** sayt `page` parametrini yalnız 2-ci səhifədən istifadə edir. `&page=1` gözlənilməz nəticə verdi.

```ts
if (sehife === 1) {
  url.searchParams.delete(PAGE_PARAM);              // 1-ci səhifə: parametrsiz
} else {
  url.searchParams.set(PAGE_PARAM, String(sehife)); // 2, 3, 4...
}
```
**Dərs:** botu yazmazdan əvvəl saytın **real ünvanlarına** brauzerdə baxın.

---

## 8. Problem 2: Cloudflare yoxlaması

**Simptom:**
```
səhifə 1: kart görünmədi → bitdi
(səhifənin başlığı: "Just a moment...")
```
Problemi tapmaq üçün kart görünməyəndə **səhifə başlığını** çap etdik. Yaxşı xəta mesajı "**niyə**" sualına cavab verməlidir.

**Səbəb:** birinci səhifəni **iki dəfə** açırdıq (dövrdən əvvəl və dövrün içində). Təkrar sorğuda Cloudflare yenə yoxlama göstərdi, biz isə gözləmədik.

### Həll 1: birinci səhifəni təkrar açmırıq
```ts
if (sehife > 1) {
  await page.goto(url.toString(), { timeout: 30_000 });
  await cfGozle();
}
```

### Həll 2: `cfGozle()`, yoxlamanı şərtə görə gözləmək
```ts
async function cfGozle(): Promise<void> {
  if ((await page.title()) !== CF_BASLIQ) return;   // yoxlama yoxdur
  console.log("   🛡️ Cloudflare yoxlaması... gözlənilir");
  await page.waitForFunction(
    (b) => document.title !== b,   // brauzerin içində işləyir
    CF_BASLIQ,                     // dəyəri brauzerə ötürürük
    { timeout: CF_TIMEOUT },
  );
  console.log("   ✅ yoxlama keçdi");
}
```
| Hissə | İzah |
|---|---|
| `page.title()` | tabdakı başlıq |
| `waitForFunction` | funksiyanı **brauzerdə** təkrar yoxlayır, `true` olana qədər |
| `CF_BASLIQ` 2-ci parametr | Funksiya brauzerdə işləyir və Node-dakı dəyişənləri **görmür**, dəyəri ayrıca göndərmək lazımdır |
| `testHeadless`-in **içində** | `page`-i görməsi üçün (*closure*) |

Bu, köhnə `waitForTimeout(3000)`-ü əvəz etdi.

---

## 9. Problem 3: xəta olanda məlumat itirdi

**Simptom:**
```
səhifə 1: 16 məhsul
⏳ 3172 ms fasilə
🛡️ Cloudflare yoxlaması... gözlənilir
[testHeadless] XƏTA: page.waitForFunction: Timeout 20000ms exceeded.
```
Birinci səhifənin 16 məhsulu **cədvəldə göstərilmədi**, çünki xəta bütün funksiyanı dayandırdı.

**Həll:** xətanı yerində tutub dövrü dayandırmaq:
```ts
try {
  await cfGozle();
} catch {
  console.log(`   ❌ səhifə ${sehife}: Cloudflare yoxlaması keçilmədi → dayandıq`);
  break;   // topladıqlarımız qalır
}
```
**Dərs:** `try/catch`-i **mümkün qədər xətaya yaxın** yerə qoyun ki, yalnız lazım olan hissə dayansın.

---

## 10. Yekun nəticə

```
navigator.webdriver = true
səhifə 1: 16 məhsul                                   ✅
⏳ 3172 ms fasilə
🛡️ Cloudflare yoxlaması... gözlənilir
❌ səhifə 2: Cloudflare yoxlaması keçilmədi → dayandıq
```

### Dərs 1 + Dərs 2, ümumi cədvəl
| Bot növü | Sizin Cloudflare |
|---|---|
| Sadə bot (`fetch`) | ❌ dərhal tutdu |
| Saxta UA | ❌ dərhal tutdu |
| Headless, 1 səhifə | ✅ buraxdı |
| Headless, səhifə-səhifə gəzmək (3–4.5 san fasilə ilə) | ❌ **davranışa görə** tutdu |

---

## 11. Müdafiə tərəfi: bundan nə öyrəndik? 🛡️

1. **Cloudflare yalnız ilk girişi yoxlamır.** Davranışı izləyir və lazım olanda yenidən yoxlayır.
2. **Qoruma qat-qat işləyir:** header → TLS → JS → davranış → interaktiv yoxlama (Turnstile).
3. **Heç bir əlamət tək başına kifayət etmir:** `webdriver = true` idi, amma Cloudflare onu buraxdı. Sonra davranışa görə tutdu.
4. **Status kodu yalan danışa bilər:** yoxlama səhifəsi də `200` qaytara bilər. Məzmuna və başlığa baxmaq lazımdır.
5. **Brauzerə gedən hər şey ictimaidir:** HTML-də heç vaxt şifrə, açar və daxili qeyd saxlamayın.

### Etik yol: öz botunuzu necə buraxmaq olar?
| Yol | Qiymətləndirmə |
|---|---|
| ❌ Botu daha çox gizlətmək (stealth, CAPTCHA xidmətləri) | Başqasının saytında **qanunsuz**, öz saytınızda lazımsız |
| ✅ Sayt sahibi kimi icazə vermək | Real şirkətlər belə edir |

Cloudflare → **Security → WAF → Custom rules**:
```
Şərt:   IP Source Address equals <öz IP-niz>
Action: Skip
```
Test bitəndən sonra qaydanı **söndürün**.

---

## 12. Növbəti dərs: Dərs 3 = `gun-2/` tapşırıqları

İndi bilirik ki, Cloudflare nə edir. Növbəti dərsdə onun **sadə versiyasını özümüz yazacağıq**:

| Task | Bu dərsdə gördüyümüz |
|---|---|
| [Task 1](gun-2/TASK_1_server.md): Express server | — |
| [Task 2](gun-2/TASK_2_header.md): header yoxlaması | Test 1, 2-nin tutulması |
| [Task 3](gun-2/TASK_3_js.md): JS yoxlaması | "Just a moment..." və `navigator.webdriver` |
| [Task 4](gun-2/TASK_4_rate_limit.md): rate limit | səhifə 2-də davranışa görə tutulma |
| [Task 5](gun-2/TASK_5_test.md): botu öz serverinə qarşı işlətmək | hamısı birlikdə |

---

## Özünüzü yoxlayın ✍️
1. `page.locator(".ad")` ilə `kart.locator(".ad")` arasında fərq nədir? İkincisi niyə daha etibarlıdır?
2. `searchParams.set` əvəzinə `TARGET_URL + "&page=2"` yazsaq, nə vaxt problem çıxar?
3. "Hazırlıq gözləməsi" ilə "nəzakət gözləməsi" arasında fərq nədir?
4. `waitForFunction`-a `CF_BASLIQ`-ı niyə ayrıca parametr kimi göndərdik?
5. Cloudflare səhifə 1-i buraxdı, səhifə 2-ni yox. Sizcə hansı əlamətlərə baxdı?
