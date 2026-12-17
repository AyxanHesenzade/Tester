# Task 1: Sadə bot, botun nə göndərdiyini görmək

## Məqsəd
Test 1-in (`testSade`) sayta **tam olaraq nə göndərdiyini** öz gözünüzlə görmək.

## Nəzəriyyə
Saytınız Test 1-i `403` ilə blokladı. Bəs Cloudflare nəyi gördü? Bunu bilmək üçün sorğunu **güzgüyə** göndəririk: `httpbin.org/headers` aldığı header-ləri olduğu kimi geri qaytarır.

## Addımlar

### 1. Ünvanı müvəqqəti dəyişin
`bot_test.ts`, sətir 10:
```ts
// const TARGET_URL = "https://SIZIN-SAYT/";          ← köhnəni şərhə çevirin
const TARGET_URL = "https://httpbin.org/headers";
```

### 2. Cavabın hamısını görmək üçün `testSade`-ni dəyişin
Sətir 48-in altına əlavə edin:
```ts
  console.log(await r.clone().text());
```
> `clone()` lazımdır, çünki cavabın gövdəsi **yalnız bir dəfə** oxuna bilir. Sətir 48 artıq `r.text()`-i oxuyur.

### 3. İşə salın
```powershell
npm run test:ts
```

## Gözlənilən nəticə
```json
{
  "headers": {
    "Accept": "*/*",
    "Accept-Encoding": "br, gzip, deflate",
    "Accept-Language": "*",
    "Host": "httpbin.org",
    "Sec-Fetch-Mode": "cors",
    "User-Agent": "undici"
  }
}
```

## Müşahidə edin 🔍
1. `User-Agent` nədir? Real brauzerdə nə olardı?
2. `Accept` dəyəri `*/*`-dır. Brauzer bunun əvəzinə nə göndərir? (DERS_1, sətir 22)
3. `Sec-Fetch-Mode: cors`. Brauzerdə səhifə açanda bu nə olur? (İpucu: `F12 → Network`)

## Təcrübə 🧪
Eyni şeyi brauzerdə edin: `https://httpbin.org/headers` səhifəsini Chrome-da açın. İki nəticəni yan-yana qoyub fərqləri sayın.

## Cavab yaz ✍️
| Header | Bot (undici) | Chrome |
|---|---|---|
| User-Agent | | |
| Accept | | |
| Accept-Language | | |
| Sec-Fetch-Mode | | |
| Chrome-da olub botda olmayan header-lər | — | |

**Sual:** Cloudflare sizcə bu fərqlərdən hansına görə Test 1-i blokladı?

---
✅ Bitirdikdən sonra `TARGET_URL`-i və sətir 48-in altını geri qaytarın.
