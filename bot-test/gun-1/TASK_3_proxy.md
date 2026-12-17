# Task 3: Proxy, IP anlayışı (proxy almadan)

## Məqsəd
Proxy-nin **nə dəyişdiyini** və **nəyi dəyişmədiyini** başa düşmək. Pullu proxy almağa ehtiyac yoxdur.

## Nəzəriyyə
```
Proxy olmadan:   Siz ──────────────────────→ Sayt   (sayt sizin IP-ni görür)
Proxy ilə:       Siz ──→ Proxy server ──────→ Sayt   (sayt proxy-nin IP-sini görür)
```
Proxy **yalnız IP-ni** dəyişir. UA, header-lər, TLS barmaq izi və JS davranışı **olduğu kimi qalır**.

## Addımlar

### 1. IP-nizi görün
```powershell
curl.exe https://httpbin.org/ip
```
Nəticə: `{"origin": "XX.XX.XX.XX"}`. Bu, internetin sizi gördüyü IP-dir.

### 2. Kodu oxuyun, proxy necə qoşulur?
`bot_test.ts`-də aşağıdakı sətirləri tapın və hər birinin yanına öz sözlərinizlə şərh yazın:

| Sətir | Kod | Sizin şərhiniz |
|---|---|---|
| 63 | `if (!PROXY) return ...` | |
| 66 | `const u = new URL(PROXY.server);` | |
| 67–68 | `u.username = ...` | |
| 72 | `dispatcher: new ProxyAgent(...)` | |
| 83 | `proxy: PROXY ?? undefined` | |

### 3. Yalançı proxy ilə xətanı görün
Sətir 14-ü müvəqqəti dəyişin (**saxta** proxy, işləməyəcək):
```ts
const PROXY: { server: string; username: string; password: string } | null = {
  server: "http://127.0.0.1:9999",
  username: "test",
  password: "test",
};
```
İşə salın:
```powershell
npm run test:ts
```

## Gözlənilən nəticə
```
[testProxy] XƏTA: fetch failed
   SƏBƏB: ECONNREFUSED connect ECONNREFUSED 127.0.0.1:9999
[testHeadless] XƏTA: page.goto: net::ERR_PROXY_CONNECTION_FAILED ...
```
- `127.0.0.1` → **sizin öz kompüteriniz** (localhost)
- `9999` portunda heç bir proxy işləmir → bağlantı rədd edildi (`ECONNREFUSED`)
- Diqqət edin: proxy təyin olunanda **Test 4 də** proxy-dən keçməyə çalışır (sətir 83)

## Düşünün 🤔
1. Saytınızda IP limiti yoxdur. Onda proxy Test 2-ni keçirə bilərdimi? Niyə?
2. "Residential proxy" ilə "datacenter proxy" arasında fərq nədir? (İpucu: Cloudflare datacenter IP-lərini çox vaxt şübhəli sayır)
3. Proxy şifrəsini koda yazmaq niyə pisdir? Kod GitHub-a yüklənsə nə olar?

## Cavab yaz ✍️
1. Sizin IP: (yazmayın, sadəcə gördüyünüzü təsdiqləyin ✔️)
2. Saxta proxy ilə Test 3-ün xəta kodu: `___`
3. Sual 1-in cavabı:

---
✅ Bitirdikdən sonra sətir 14-ü **mütləq** `= null`-a qaytarın.
