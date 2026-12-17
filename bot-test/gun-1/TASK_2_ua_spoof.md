# Task 2: UA saxtalaşdırma, header-lərlə oynamaq

## Məqsəd
`FAKE_HEADERS`-i addım-addım dəyişərək bu sualın cavabını tapmaq: **header-ləri real brauzerə nə qədər oxşatsaq da, Test 2 niyə yenə bloklanır?**

## Addımlar

### 1. Real Chrome header-lərini götürün
1. Chrome-da saytınızı açın → `F12` → **Network** → `F5`
2. Ən yuxarıdakı sorğuya (sənəd) klikləyin → **Headers** → **Request Headers**
3. **Raw** düyməsini yandırın və hamısını kopyalayın

### 2. `FAKE_HEADERS`-i genişləndirin
Sətir 20–26-dakı obyektə Chrome-dan götürdüyünüz header-ləri əlavə edin. Nümunə:
```ts
const FAKE_HEADERS: Record<string, string> = {
  "User-Agent": FAKE_UA,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "az-AZ,az;q=0.9,en;q=0.8",
  "Sec-Ch-Ua": '"Chromium";v="131", "Not_A Brand";v="24"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  "Upgrade-Insecure-Requests": "1",
};
```
> **Diqqət:** `Cookie` header-ini **kopyalamayın**. Orada Cloudflare-in sizə verdiyi `cf_clearance` ola bilər, bu da yoxlamanı "aldatmaq" olardı. Biz təmiz header-lərin təsirini ölçürük.

> `'"Chromium"...'`: tək dırnaq içində cüt dırnaq. Dəyərin özündə `"` var, ona görə xarici dırnaq `'` olmalıdır.

### 3. İşə salın və Test 2-yə baxın
```powershell
npm run test:ts
```

## Gözlənilən nəticə
Test 2 **yenə** `403` alacaq.

## Niyə? 🤔
Cloudflare header-lərdən **daha dərinə** baxır:

| Yoxlama | İzah | Header ilə düzələrmi? |
|---|---|---|
| **TLS barmaq izi (JA3/JA4)** | HTTPS bağlantısı qurulanda Node və Chrome **fərqli** şifrələmə siyahısı təqdim edir | ❌ Xeyr, header-dən əvvəl baş verir |
| **HTTP/2 barmaq izi** | Chrome HTTP/2 ayarlarını müəyyən sırada göndərir | ❌ Xeyr |
| **JS challenge** | "Just a moment..." JS işlətməyi tələb edir | ❌ `fetch` JS işlətmir |

**Nəticə:** header-lər yalnız **ilk qatdır**. Ona görə Gün 1-də headless brauzer (əsl Chrome) keçdi, `fetch` isə keçə bilmədi.

## Təcrübə 🧪
Bu dəfə əksini edin: `FAKE_HEADERS`-i **kiçildin**, yalnız `"User-Agent": "Ayxan-Bot/1.0"` saxlayın. Status kodu dəyişirmi? Cavabın ilk 100 simvolu dəyişirmi?

## Cavab yaz ✍️
1. Bütün Chrome header-ləri ilə Test 2-nin statusu: `___`
2. Yalnız `Ayxan-Bot/1.0` ilə statusu: `___`
3. Öz sözlərinizlə: **TLS barmaq izi** nədir və niyə header ilə dəyişdirilə bilmir?

---
✅ Bitirdikdən sonra `FAKE_HEADERS`-i orijinal halına qaytarın (və ya genişlənmiş versiyanı saxlayın, ikisi də olar).
