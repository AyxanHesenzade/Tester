# Task 5: Kod oxuma testi

## Məqsəd
DERS_1-in 10-cu bölməsini nə qədər başa düşdüyünüzü yoxlamaq. **Kodu işə salmadan** cavab verin, sonra işə salıb yoxlayın.

---

## A. Simvollar (qısa cavab)

1. `===` ilə `==` arasındakı fərq nədir?
2. `` `[${ad}]` `` ifadəsində `` ` `` və `${ }` nə edir?
3. `A ?? B` nə vaxt `B` qaytarır?
4. `resp?.status()`: `?.` olmasa və `resp` `null` olsa, nə baş verər?
5. `/\n/g`: `g` hərfi nə deməkdir?
6. `30_000` ilə `30000` arasında fərq varmı?
7. Niyə `"User-Agent"` dırnaqda yazılıb, `Accept` isə dırnaqsız?

---

## B. Kod nə edər? (proqnoz edin)

**8.** Bu kod ekrana nə yazar?
```ts
const DOMEN = "sayt.az";
console.log("a sayt.az b sayt.az".split(DOMEN).join("[X]"));
```

**9.** `netice("Test", 429, "salam")` çağırılsa, ekranda nə görünər?

**10.** Bu sətir silinsə nə olar?
```ts
main();
```

**11.** Sətir 109-dakı `await t();`-dən `await` silinsə nə dəyişər?
(İpucu: testlər hansı ardıcıllıqla bitər? `try/catch` xətanı tuta bilərmi?)

**12.** `testSade`-də `await r.text()` əvəzinə `r.text()` yazılsa, `netice`-yə nə gedər?

---

## C. Səhvi tapın 🐛
Hər kodda **bir** səhv var. Tapın və düzəldin.

**13.**
```ts
const TARGET_URL = "https://sayt.az";
TARGET_URL = "https://basqa.az";
```

**14.**
```ts
async function testX() {
  const r = fetch(TARGET_URL);
  console.log(r.status);
}
```

**15.**
```ts
const H = {
  User-Agent: "Mozilla/5.0",
};
```

**16.**
```ts
const iz = await page.evaluate(() => { webdriver: navigator.webdriver });
```

---

## D. Öz kodunuzu yazın ✍️

**17.** `testUaSpoof`-un nümunəsində `testMobil` adlı yeni test yazın:
- iPhone User-Agent işlətsin: `Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1`
- nəticəni `"5. Mobil"` adı ilə göstərsin
- `main`-dəki massivə əlavə olunsun

**18.** `netice` funksiyasını elə dəyişin ki, status `429` olanda `"LİMİT ⏱️"` yazsın.
(İpucu: ternarı ikiqat etmək olar: `a ? x : b ? y : z`)

---

## Cavablar
Cavablarınızı bu faylın altına yazın. Bitirdikdən sonra mənə göndərin, birlikdə yoxlayaq.

<!-- CAVABLARINIZ BURADAN AŞAĞIDA -->
