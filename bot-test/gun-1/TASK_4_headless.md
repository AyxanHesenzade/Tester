# Task 4: Headless brauzer, gözlə görmək və barmaq izi

## Məqsəd
1. Botun brauzeri necə idarə etdiyini **canlı** görmək.
2. Headless brauzerin özünü hansı **əlamətlərlə** satdığını öyrənmək.

## Hissə A: Brauzeri görün

### Addımlar
Sətir 82:
```ts
    headless: false,                // brauzer pəncərəsi görünəcək
```
Sətir 93-də gözləməni artırın ki, nəyin baş verdiyini görməyə vaxtınız olsun:
```ts
  await page.waitForTimeout(10000);   // 10 saniyə
```
İşə salın:
```powershell
npm run test:ts
```

### Müşahidə edin 🔍
- Chromium pəncərəsi açıldı və saytınıza **özü** getdi.
- Cloudflare "Just a moment..." səhifəsi göründü? Neçə saniyə çəkdi?
- Ünvan sətrinin altında **"Chrome is being controlled by automated test software"** yazısı var. Bu, `navigator.webdriver = true`-nun vizual əlamətidir.

---

## Hissə B: Barmaq izi testi

### Addımlar
Sətir 10-u müvəqqəti dəyişin:
```ts
const TARGET_URL = "https://bot.sannysoft.com";
```
> Bu sayt **bot aşkarlama testləri** göstərmək üçün yaradılıb: yaşıl = insan kimi, qırmızı = bot kimi.

`headless: true`-ya qaytarın, sətir 93-də gözləməni `3000` edin, sonra işə salın. Qovluqda `headless_netice.png` yaranacaq. Onu açın.

### Gözlənilən nəticə
Bir neçə **qırmızı** sətir görəcəksiniz. Ən çox rast gəlinənlər:

| Test | Nə yoxlayır | Headless-də |
|---|---|---|
| `WebDriver` | `navigator.webdriver` | 🔴 `true` |
| `Chrome (New)` | `window.chrome` obyekti | bəzən 🔴 yoxdur |
| `Plugins Length` | `navigator.plugins.length` | 🔴 `0` ola bilər |
| `WebGL Vendor` | Qrafik kartın adı | 🔴 `SwiftShader` / `Google` (proqram renderi) |

### Təcrübə 🧪
Eyni saytı (`bot.sannysoft.com`) adi Chrome-da açın. Qırmızılar yoxa çıxdı?

---

## Hissə C: `evaluate` ilə özünüz yoxlayın

Sətir 95–96-nın altına əlavə edin:
```ts
  const iz = await page.evaluate(() => ({
    webdriver:  navigator.webdriver,
    plugins:    navigator.plugins.length,
    dil:        navigator.languages,
    ekran:      `${screen.width}x${screen.height}`,
    pencere:    `${window.outerWidth}x${window.outerHeight}`,
    cpu:        navigator.hardwareConcurrency,
  }));
  console.log("   Barmaq izi:", iz);
```
> `() => ({ ... })`: obyekti mötərizəyə almaq lazımdır. Yoxsa JS `{`-u funksiyanın gövdəsi sanar.

Gələcək dərs üçün bunu yadda saxlayın: **Gün 2 Task 3**-də bu əlamətlərin eynisini **server tərəfdə** yoxlayacağıq.

## Cavab yaz ✍️
| Əlamət | Headless | `headless: false` |
|---|---|---|
| webdriver | | |
| plugins | | |
| pencere | | |
| sannysoft-da qırmızı sayı | | — |

**Sual:** Saytınızın Cloudflare-i `webdriver = true` olduğu halda niyə buraxdı?

---
✅ Bitirdikdən sonra `TARGET_URL`-i, `headless: true`-nu və `3000`-i geri qaytarın.
