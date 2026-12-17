# XÜLASƏ — Bütün dərslərin yekunu (Gün 1 → Dərs 4)

> Hədəf: **öz saytımız** ([DOMEN]): Cloudflare arxasında sadə məhsul saytı, login yoxdur.
> Məqsəd: hücum etmək yox, **müdafiənin harada işlədiyini və harada boşluq olduğunu ölçmək**.

---

## 1. Nə etdik? (addım-addım)

| # | Test | Necə | Nəticə |
|---|------|------|--------|
| 1 | **Sadə fetch** | Node `fetch`, heç bir başlıq yoxdur | ❌ **403**. Cloudflare dərhal tutdu |
| 2 | **UA spoof** | Saxta `User-Agent` + brauzer başlıqları | ❌ **403**. Başlıqlar kifayət etmədi |
| 3 | **Proxy** | `ProxyAgent` (PROXY = null, test edilmədi) | — |
| 4 | **Headless brauzer (Playwright)** | Real Chromium, JS işləyir | ✅ **1-ci səhifə keçdi** |
| 5 | **Eyni sessiyada 2-ci səhifə** | URL ilə (`&page=2`) və klik ilə | ❌ **Tutuldu**: "Just a moment...", API 403, Turnstile |
| 6 | **Yeni tab, eyni brauzer** | `YENI_TAB = true` | ❌ Turnstile, hətta insan klikləyəndə də keçmədi |
| 7 | **Sıralama (ucuz / baha)** | `product_list_order=price`, asc + desc, hər biri **təzə brauzerdə** | ✅ İkisi də keçdi, `netice.json`-a yazıldı |
| 8 | **Hər səhifə üçün təzə brauzer** | 1–6 səhifə, hər biri ayrıca brauzerdə, 3–4.5 san fasilə | ✅ **6/6 keçdi, 86 məhsul**, heç biri tutulmadı |
| 9 | **Terminaldan axtarış sözü** | `readline` → `?q=...` | ✅ İşlədi |

---

## 2. Nəyi "aşdıq"? (və niyə)

Düzgün sözlə desək, biz **heç nəyi sındırmadıq**. Biz **qaydalardakı boşluğu ölçdük**.

### ✅ 2.1 Sadə bot yoxlamasını keçdik (Test 4)
- `fetch` JavaScript işlətmir və Cloudflare-in JS yoxlamasına cavab verə bilmir. Ona görə 403 alır.
- Playwright **real brauzerdir**: JS işlədir, cookie saxlayır, `cf_clearance` alır.
- **Dərs:** Cloudflare-in ilk qatı "JS işlədə bilirsənmi?" sualıdır. Headless brauzer bu suala "bəli" deyir.

### ✅ 2.2 Sessiya əsaslı tutulmanı keçdik (Test 7, 8)
- Cloudflare **bir sessiyanı** izləyir: cookie, davranış, sorğu ardıcıllığı. 2-ci səhifədə "bu sessiya şübhəlidir" qərarına gəldi.
- Biz hər səhifəni **təzə brauzerdə** açdıq. Cloudflare hər dəfə "yeni ziyarətçi, 1-ci baxış" gördü.
- **Dərs:** müdafiə **sessiyaya** baxırdı, **IP-yə** baxmırdı. IP eyni idi, amma limit qoyulmamışdı.

### ✅ 2.3 Saytın saxta pagination rəqəmini aşkar etdik
- Pagination **74** göstərirdi, amma real olaraq **6 səhifə** var idi.
- Kod `MUTLEQ_MAX` və "0 məhsul = dayan" şərti ilə özünü qorudu.

### ✅ 2.4 Kiçik "biznes" tapıntısı
- Ucuzdan bahaya sıralayanda **stokda olmayan məhsullar sona düşür**. Bu, saytın öz məntiqidir.

---

## 3. Nəyi aşa BİLMƏDİK?

| Maneə | Niyə keçə bilmədik |
|-------|--------------------|
| **Eyni sessiyada 2-ci səhifə** | Cloudflare davranış analizi bot olduğumuzu anladı. Səbəblər: `navigator.webdriver = true`, sürət, siçan hərəkəti yox idi |
| **Turnstile** | İnsan klikləsə də keçmədi, çünki brauzerin özü artıq "bot" kimi işarələnmişdi |
| **API 403** | Səhifə açıldı, amma arxadakı məhsul API-si 403 qaytardı. Nəticədə "An unexpected error occurred" çıxdı |
| **Sadə fetch / UA spoof** | JS challenge-i həll edə bilmədi |

**Bilərəkdən ETMƏDİKLƏRİMİZ** (etik sərhəd):
- stealth (`webdriver=false` saxtalaşdırma);
- IP rotasiyası;
- CAPTCHA / Turnstile-i avtomatik həll etmək.

Bunlar artıq **ölçmə** deyil, **yayınma**dır. Ağ papaqlı hacker bunları yalnız yazılı icazə ilə, pentest çərçivəsində edir.

---

## 4. Nəyi aşa bilərik? (nəzəri, ETMİRİK)

Bunu bilmək lazımdır ki, **müdafiəni** düzgün qura biləsən:

| Üsul | Nə edir | Müdafiə necə tutur |
|------|---------|--------------------|
| **Stealth plaginləri** | `webdriver` və digər bot izlərini gizlədir | Cloudflare Bot Management (pullu), fingerprint analizi |
| **IP rotasiyası / residential proxy** | Hər sorğu fərqli IP-dən gəlir | ASN reputasiyası, JA3/JA4 TLS fingerprint |
| **CAPTCHA həll servisləri** | İnsan və ya AI challenge-i həll edir | Turnstile-in davranış yoxlaması, rate limit |
| **Yavaş, "insan kimi" bot** | Uzun fasilələr, təsadüfi hərəkətlər | Uzun pəncərəli rate limit, gündəlik limit |

**Nəticə:** heç bir müdafiə 100% deyil. Məqsəd botun **qiymətini artırmaqdır**: daha yavaş, daha baha, daha çətin.

---

## 5. Əsas tapıntı (bir cümlə ilə)

> **Saytın Cloudflare qorunması SESSİYA əsaslıdır, IP əsaslı rate limit YOXDUR.**
> Buna görə hər səhifəni təzə brauzerdə açan bot bütün məhsulları (86) maneəsiz yığa bildi.

- Bu **Cloudflare-in boşluğu deyil**. Bu **bizim konfiqurasiya boşluğumuzdur**, yəni bug bounty mövzusu deyil.
- **Həll yolu:** [RATE_LIMIT.md](RATE_LIMIT.md). `/search` üçün IP əsaslı rate limit qaydası qurmaq: əvvəlcə Log rejimində, sonra fasiləni azaldıb yenidən test etmək.

---

## 6. Bu prosesdə nə öyrəndik? (bacarıqlar)

- **Playwright:** brauzer, context, page, locator, `waitFor`, `waitForURL`, `evaluate`
- **Gözləmə strategiyası:** "hazırdır?" (readiness) və "nəzakətli ol" (politeness) fərqi
- **Cloudflare-in qatları:** JS challenge → sessiya / davranış → Turnstile → API qoruması → (rate limit)
- **DevTools Network tab ilə debug:** API 403-ü belə tapdıq
- **Məlumatı saxlamaq:** `netice.json`, xülasə cədvəlləri
- **Etika:** öz saytın, limit, ilk blokda dayan, domeni gizlət

---

## 7. Ağ papaqlı hesabat formatında (nümunə)

```
Başlıq:     /search səhifəsində IP əsaslı rate limit yoxdur
Ciddilik:   Aşağı / Orta (açıq məhsul məlumatı, login yoxdur)
Addımlar:   1) Hər səhifəni yeni headless brauzer sessiyasında aç
            2) 3–4.5 san fasilə ilə 1→6 səhifələri keç
Nəticə:     86/86 məhsul yığıldı, heç bir challenge çıxmadı
Gözlənilən: N sorğudan sonra Managed Challenge
Tövsiyə:    WAF → Rate limiting rule (/search, IP, Managed Challenge)
```

---

## 8. Növbəti addımlar (sən seçirsən)

1. Cloudflare-də rate limit qaydası qur, sonra yenidən test et.
2. Öz IP-n üçün allowlist / skip qaydası qur.
3. Gün 2 server taskları: müdafiəni server tərəfdən yazmaq.
