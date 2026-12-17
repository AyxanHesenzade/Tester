// ============================================================
//  ÖZ SAYTININ bot qorumasını yoxlamaq üçün test skripti
// ============================================================
import { chromium } from "playwright";
import { createInterface } from "node:readline/promises";   // terminaldan soruşmaq
import { existsSync, readFileSync, writeFileSync } from "node:fs";   // fayla yazmaq/oxumaq
import { fetch, ProxyAgent } from "undici"; // proxy dəstəkli fetch

// ------------------------------------------------------------
// 1) AYARLAR: bunları özün dəyişəcəksən
// ------------------------------------------------------------
const TARGET_URL = "https://kontakt.az/search"; // <-- ÖZ SAYTIN

// Proxy yoxdursa null saxla. Varsa aşağıdakı kimi doldur:
// { server: "http://111.222.333.444:8080", username: "PROXY_USER", password: "PROXY_PASS" }
const PROXY: { server: string; username: string; password: string } | null =
  null;

const FAKE_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const FAKE_HEADERS: Record<string, string> = {
  "User-Agent": FAKE_UA,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "az-AZ,az;q=0.9,en;q=0.8",
  Referer: "https://www.google.com/",
  Cookie: "session_id=SAXTA_SESSION_12345", // <-- SAXTA (login lazımdırsa)
};

// Class adları (nöqtəsiz yaz)
const CLASS_ADI = "product-card";      // <-- bütün məhsulu saxlayan kartın class-ı
const TITLE_CLASS = "product-card__title";     // <-- kartın içində adın class-ı
const PRICE_CLASS = "product-card__price";     // <-- kartın içində qiymətin class-ı

// Səhifələmə
const PAGE_PARAM = "page";   // ünvandakı parametrin adı (&page=2 → "page")
const MAX_SEHIFE = 1;  // 1 → yalnız birinci səhifə (Cloudflare 2-ci səhifəni bloklayır)
// Sıralama (boş "" yazsan sıralamasız açılır)
const SIRALA_PARAM = "product_list_order";
const SIRALA = "price";      // nəyə görə sıralansın
const ISTIQAMET_PARAM = "product_list_dir";
// main() dövrü bunu növbə ilə "asc", sonra "desc" edir
let ISTIQAMET: "asc" | "desc" = "asc";   // "asc" → ucuzdan bahaya, "desc" → bahadan ucuza
const HER_IKISI = false;
const NETICE_FAYLI = "netice.json";   // asc və desc nəticələri burada saxlanır

// Rejim: "ucuz-baha" → ən ucuz + ən baha | "sehifeler" → hər səhifə təzə brauzerdə
const REJIM: "ucuz-baha" | "sehifeler" = "sehifeler";
let TEZE_MAX_SEHIFE = 5;     // başlanğıc: ən çox 5 (saytdan oxunan son səhifə ilə əvəzlənir)
const MUTLEQ_MAX = 80;       // təhlükəsizlik kəməri: saytda nə yazsa da bundan çox getmə
const PAGINATION_SELECTOR = ".pagination__item:not(.pagination__item--arrow)";
let HEDEF_SEHIFE = 1;        // main() dövrü dəyişir

// Axtarış sözü: proqram başlayanda terminaldan soruşulur
const AXTARIS_PARAM = "q";   // ünvanda ?q=airpods
let AXTARIS = "";

const YENI_TAB = true;      // true → hər səhifə yeni tabda (Üsul 3), false → klik (Üsul 2)

// Gözləmələr (millisaniyə)
const KART_TIMEOUT = 10_000; // kart bu müddətdə görünməsə → son səhifə
const CF_TIMEOUT = 20_000;   // Cloudflare yoxlaması üçün maksimum gözləmə
const CF_BASLIQ = "Just a moment...";   // yoxlama səhifəsinin başlığı
const FASILE_MIN = 3000;     // səhifələr arası fasilə: minimum
const FASILE_MAX = 4500;     //                         maksimum

// min ilə max arasında təsadüfi tam ədəd
function tesadufi(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min));
}

// ------------------------------------------------------------
// Köməkçi: nəticəni ekrana yazır
// ------------------------------------------------------------
// Domeni logda gizlədir: "sayt.az" → "[DOMEN]"
const DOMEN = new URL(TARGET_URL).hostname;
function gizlet(s: string): string {
  return s.split(DOMEN).join("[DOMEN]");
}

function netice(ad: string, status: number, metn: string): void {
  const v = status === 200 ? "KEÇDİ ✅" : "BLOKLANDI ❌";
  console.log(`[${ad}] status=${status} → ${v}`);
  console.log(
    "   ilk 100 simvol:",
    gizlet(metn.slice(0, 100).replace(/\n/g, " ")),
    "\n",
  );
}

// ------------------------------------------------------------
// TEST 1: Sadə bot (Node default UA göndərir: "node" / "undici")
// ------------------------------------------------------------
async function testSade() {
  const r = await fetch(TARGET_URL);
  netice("1. Sadə bot", r.status, await r.text());
}

// ------------------------------------------------------------
// TEST 2: UA saxtalaşdırma (özünü Chrome kimi göstərir)
// ------------------------------------------------------------
async function testUaSpoof() {
  const r = await fetch(TARGET_URL, { headers: FAKE_HEADERS });
  netice("2. UA saxta", r.status, await r.text());
}

// ------------------------------------------------------------
// TEST 3: Proxy + saxta UA (başqa IP-dən sorğu)
// ------------------------------------------------------------
async function testProxy() {
  if (!PROXY) return console.log("[3. Proxy] PROXY yoxdur, keçildi\n");

  // undici login:şifrəni URL içində istəyir
  const u = new URL(PROXY.server);
  u.username = PROXY.username;
  u.password = PROXY.password;

  const r = await fetch(TARGET_URL, {
    headers: FAKE_HEADERS,
    dispatcher: new ProxyAgent(u.toString()),
  });
  netice("3. Proxy", r.status, await r.text());
}

// ------------------------------------------------------------
// TEST 4: Headless brauzer (əsl Chromium, JS işləyir, pəncərə yoxdur)
// ------------------------------------------------------------



async function testHeadless(): Promise<number> {   // neçə məhsul tapdığını qaytarır
  const browser = await chromium.launch({
    headless: false, // false etsən brauzeri görərsən
    proxy: PROXY ?? undefined,
  });
  const context = await browser.newContext({
    userAgent: FAKE_UA,
    locale: "az-AZ",
    viewport: { width: 1366, height: 768 },
  });
  let page = await context.newPage();   // let: yeni tab açanda dəyişəcək

  // Cloudflare yoxlaması ("Just a moment...") bitənə qədər gözlə
  async function cfGozle(): Promise<void> {
    if ((await page.title()) !== CF_BASLIQ) return;   // yoxlama yoxdur → davam
    console.log("   🛡️ Cloudflare yoxlaması... gözlənilir");
    await page.waitForFunction(
      (b) => document.title !== b,   // başlıq dəyişənə qədər (brauzerin içində işləyir)
      CF_BASLIQ,
      { timeout: CF_TIMEOUT },
    );
    console.log("   ✅ yoxlama keçdi");
  }

  // Sıralama: ünvana &product_list_order=price əlavə et (ucuzdan bahaya)
  const baslangic = new URL(TARGET_URL);
  if (SIRALA) baslangic.searchParams.set(SIRALA_PARAM, SIRALA);
  if (ISTIQAMET) baslangic.searchParams.set(ISTIQAMET_PARAM, ISTIQAMET);
  if (AXTARIS) baslangic.searchParams.set(AXTARIS_PARAM, AXTARIS);   // ?q=<sizin söz>
  if (HEDEF_SEHIFE > 1) baslangic.searchParams.set(PAGE_PARAM, String(HEDEF_SEHIFE));

  const resp = await page.goto(baslangic.toString(), { timeout: 30_000 });
  await cfGozle();

  const webdriver = await page.evaluate(() => navigator.webdriver);
  console.log("   navigator.webdriver =", webdriver, "(true → asan tanınır)");

  // ---- SƏHİFƏLƏMƏ: &page=1, &page=2, ... ----
  const hamisi: { sehife: number; ad: string; qiymet: string }[] = [];
  let evvelkiIlkAd = "";   // təkrarlanan səhifəni tutmaq üçün

  for (let sehife = 1; sehife <= MAX_SEHIFE; sehife++) {
    // 1) YENİ SƏHİFƏYƏ KEÇ: KLİK İLƏ (Üsul 2)
    //    1-ci səhifə artıq yuxarıda açılıb → klik lazım deyil
    if (sehife > 1 && YENI_TAB) {
      // ---- ÜSUL 3: hər səhifəni YENİ TABDA aç (eyni brauzer, eyni cookie-lər) ----
      const url = new URL(page.url());                  // indiki ünvan
      url.searchParams.set(PAGE_PARAM, String(sehife)); // page=N

      const yeniTab = await context.newPage();          // yeni tab
      await page.close();                               // köhnə tabı bağla
      page = yeniTab;
      console.log(`   🗂️ səhifə ${sehife} yeni tabda açılır`);

      await page.goto(url.toString(), { timeout: 30_000 });
      try {
        await cfGozle();
      } catch {
        console.log(`   ❌ səhifə ${sehife}: Cloudflare yoxlaması keçilmədi → dayandıq`);
        break;
      }
    } else if (sehife > 1) {
      // ---- ÜSUL 2: KLİK ----
      // Üzərində "2", "3"... yazılan linki tap (insan kimi: yazıya görə)
      // <a> link və ya <button> ola bilər → ikisini də axtar
      const secim = { name: String(sehife), exact: true };
      const link = page
        .getByRole("link", secim)
        .or(page.getByRole("button", secim))
        .or(page.locator(`a[href*="${PAGE_PARAM}=${sehife}"]`));   // href-də "page=2" olan link

      if ((await link.count()) === 0) {
        console.log(`   "${sehife}" linki yoxdur → son səhifə`);
        break;
      }

      await link.first().click();   // Playwright linki özü ekrana gətirir (scroll)
      // Ünvanda page=N görünənə qədər gözlə (klik → yeni səhifə)
      try {
        await page.waitForURL(
          (u) => u.searchParams.get(PAGE_PARAM) === String(sehife),
          { timeout: KART_TIMEOUT, waitUntil: "domcontentloaded" },
        );
      } catch {
        console.log(`   səhifə ${sehife}: ünvan dəyişmədi (klik işləmədi?)`);
        break;
      }

      try {
        await cfGozle();   // yoxlama çıxsa, bitənə qədər gözlə
      } catch {
        console.log(`   ❌ səhifə ${sehife}: Cloudflare yoxlaması keçilmədi → dayandıq`);
        break;
      }

      // Köhnə kartlar ekranda qala bilər → ilk məhsulun adı DƏYİŞƏNƏ qədər gözlə
      try {
        await page.waitForFunction(
          ([sel, kohne]) => {
            const e = document.querySelector(sel);
            return !!e && (e.textContent ?? "").trim() !== kohne;
          },
          [`.${CLASS_ADI} .${TITLE_CLASS}`, evvelkiIlkAd] as const,
          { timeout: KART_TIMEOUT },
        );
      } catch {
        console.log(`   səhifə ${sehife}: məzmun dəyişmədi → dayandıq`);
        console.log(`   (səhifənin başlığı: "${gizlet(await page.title())}")`);
        const html = (await page.content()).replace(/\s+/g, " ").slice(0, 300);
        console.log(`   (HTML-in başı: ${gizlet(html)})`);
        break;
      }
    }

    // 2) HAZIRLIQ: ilk kart görünənə qədər gözlə (ən çox KART_TIMEOUT)
    try {
      await page.locator(`.${CLASS_ADI}`).first().waitFor({ timeout: KART_TIMEOUT });
    } catch {
      console.log(`   səhifə ${sehife}: kart görünmədi → bitdi`);
      console.log(`   (səhifənin başlığı: "${gizlet(await page.title())}")`);
      break;   // son səhifəni keçdik
    }

    // Bu səhifədəki bütün kartlar
    const kartlar = page.locator(`.${CLASS_ADI}`);
    const say = await kartlar.count();
    console.log(`   səhifə ${sehife}: ${say} məhsul`);

    for (let i = 0; i < say; i++) {
      const kart = kartlar.nth(i);   // i-ci kart

      // Kartın İÇİNDƏ axtarırıq (bütün səhifədə yox)
      const adEl = kart.locator(`.${TITLE_CLASS}`).first();
      const qiyEl = kart.locator(`.${PRICE_CLASS}`).first();

      // Element yoxdursa "—" yaz, xəta vermə
      const ad = (await adEl.count()) ? (await adEl.innerText()).trim() : "—";
      const qiymet = (await qiyEl.count()) ? (await qiyEl.innerText()).trim() : "—";

      // Bəzi saytlar son səhifədən sonra yenə son səhifəni göstərir → dayan
      if (i === 0) {
        if (ad === evvelkiIlkAd) {
          console.log("   eyni səhifə təkrarlandı → bitdi");
          sehife = MAX_SEHIFE;   // xarici dövrü də bitir
          break;
        }
        evvelkiIlkAd = ad;
      }

      hamisi.push({ sehife, ad, qiymet });
    }

    // 3) NƏZAKƏT: növbəti səhifədən əvvəl təsadüfi fasilə (insan ritmi)
    if (sehife < MAX_SEHIFE) {
      const fasile = tesadufi(FASILE_MIN, FASILE_MAX);
      console.log(`   ⏳ ${fasile} ms fasilə`);
      await page.waitForTimeout(fasile);
    }
  }

  console.log(`\n   CƏMİ: ${hamisi.length} məhsul`);
  console.table(hamisi);   // cədvəl kimi göstər

  // ---- SON SƏHİFƏ NÖMRƏSİNİ OXU (yalnız 1-ci səhifədə) ----
  // Paginationdakı bütün rəqəmlərdən ən böyüyü = son səhifə
  if (HEDEF_SEHIFE === 1) {
    const nomreler = await page.locator(PAGINATION_SELECTOR).allInnerTexts();
    const ededler = nomreler
      .map((t) => parseInt(t.trim(), 10))     // "74" → 74
      .filter((n) => !isNaN(n));              // rəqəm olmayanları at
    if (ededler.length > 0) {
      const sonSehife = Math.max(...ededler);               // ən böyük = son
      TEZE_MAX_SEHIFE = Math.min(sonSehife, MUTLEQ_MAX);    // kəmərdən çox getmə
      console.log(`   📄 son səhifə: ${sonSehife} → gedəcəyik: ${TEZE_MAX_SEHIFE}`);
    }
  }

  // ---- ƏN UCUZ MƏHSUL ----
  // "1 234,50 AZN" → 1234.5  (rəqəm olmayanları at, vergülü nöqtəyə çevir)
  const ededeCevir = (s: string): number =>
    parseFloat(s.replace(/[^\d.,]/g, "").replace(/\s/g, "").replace(",", "."));

  const qiymetli = hamisi.filter((m) => !isNaN(ededeCevir(m.qiymet)));
  if (qiymetli.length > 0) {
    const enUcuz = qiymetli.reduce((a, b) =>
      ededeCevir(b.qiymet) < ededeCevir(a.qiymet) ? b : a,
    );
    const enBaha = qiymetli.reduce((a, b) =>
      ededeCevir(b.qiymet) > ededeCevir(a.qiymet) ? b : a,
    );
    console.log("\n   📋 SAYTIN SIRALAMASINA GÖRƏ 1-ci:", hamisi[0].ad, "→", hamisi[0].qiymet);
    console.log("   🟢 BİZİM HESABLAMAYA GÖRƏ ən ucuz:", enUcuz.ad, "→", enUcuz.qiymet);
    console.log("   🔴 BİZİM HESABLAMAYA GÖRƏ ən baha:", enBaha.ad, "→", enBaha.qiymet);
  }

  // ---- NƏTİCƏNİ YADDA SAXLA: netice.json (asc → ən ucuz, desc → ən baha) ----
  if (hamisi.length > 0) {
    let yaddas: Record<string, { ad: string; qiymet: string }> = {};
    // asc birinci işləyir → köhnə faylı sıfırla; desc → asc-nin nəticəsini oxu
    if (ISTIQAMET === "desc" && existsSync(NETICE_FAYLI)) {
      yaddas = JSON.parse(readFileSync(NETICE_FAYLI, "utf8"));
    }
    yaddas[ISTIQAMET] = { ad: hamisi[0].ad, qiymet: hamisi[0].qiymet };
    writeFileSync(NETICE_FAYLI, JSON.stringify(yaddas, null, 2));
    console.log(`\n   💾 ${ISTIQAMET} nəticəsi ${NETICE_FAYLI} faylına yazıldı`);

    // İkisi də varsa → birlikdə göstər
    if (yaddas.asc && yaddas.desc) {
      console.log("\n   ===== YEKUN =====");
      console.log(`   🟢 ƏN UCUZ: ${yaddas.asc.ad} → ${yaddas.asc.qiymet}`);
      console.log(`   🔴 ƏN BAHA: ${yaddas.desc.ad} → ${yaddas.desc.qiymet}`);
    }
  }

  // ---- EYNİ ANDA ƏN UCUZ + ƏN BAHA: iki sıralama ilə birinci məhsul ----
  if (HER_IKISI) {
    console.log("\n   ===== ƏN UCUZ və ƏN BAHA =====");
    for (const dir of ["asc", "desc"] as const) {
      const u = new URL(TARGET_URL);
      u.searchParams.set(SIRALA_PARAM, SIRALA);
      u.searchParams.set(ISTIQAMET_PARAM, dir);

      await page.waitForTimeout(tesadufi(FASILE_MIN, FASILE_MAX));   // nəzakət
      await page.goto(u.toString(), { timeout: 30_000 });
      try {
        await cfGozle();
        await page.locator(`.${CLASS_ADI}`).first().waitFor({ timeout: KART_TIMEOUT });
      } catch {
        console.log(`   ❌ ${dir}: açılmadı (başlıq: "${gizlet(await page.title())}")`);
        continue;
      }

      const kart = page.locator(`.${CLASS_ADI}`).first();   // birinci = ən ucuz / ən baha
      const ad = (await kart.locator(`.${TITLE_CLASS}`).first().innerText()).trim();
      const qiymet = (await kart.locator(`.${PRICE_CLASS}`).first().innerText()).trim();
      const etiket = dir === "asc" ? "🟢 ƏN UCUZ" : "🔴 ƏN BAHA";
      console.log(`   ${etiket}: ${ad} → ${qiymet}`);
    }
  }

  netice("4. Headless", resp?.status() ?? 0, await page.content());
  await browser.close();
  return hamisi.length;
}

// ------------------------------------------------------------
// Hamısını ardıcıl işə sal
// ------------------------------------------------------------
async function main() {
  // ---- Terminaldan axtarış sözünü soruş ----
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  AXTARIS = (await rl.question("🔎 Nə axtaraq? ")).trim();
  rl.close();
  if (!AXTARIS) {
    console.log("   Söz yazılmadı → çıxırıq");
    return;
  }
  console.log(`   axtarılır: "${AXTARIS}"`);

  // Test 1-3 müvəqqəti söndürülüb (nəticələri artıq bilirik: 403)
  // for (const t of [testSade, testUaSpoof, testProxy, testHeadless]) {
  // ---- REJİM "sehifeler": hər səhifə TƏZƏ brauzerdə, ilk blokda DAYAN ----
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
      if (say === 0) break;   // ilk blokda dayan → cavab: "harada tutdu?"
      await new Promise((r) => setTimeout(r, tesadufi(FASILE_MIN, FASILE_MAX)));   // nəzakət
    }
    console.log("\n========== XÜLASƏ ==========");
    console.table(xulase);
    return;
  }

  // ---- REJİM "ucuz-baha": əvvəl asc (ən ucuz), sonra desc (ən baha) ----
  // Hər dəfə testHeadless brauzeri YENİDƏN açır və sonda bağlayır.
  for (const dir of ["asc", "desc"] as const) {
    ISTIQAMET = dir;
    console.log(`\n========== ${dir === "asc" ? "ucuzdan bahaya" : "bahadan ucuza"} ==========`);
    const t = testHeadless;
    try {
      await t();
    } catch (e) {
      const err = e as Error & { cause?: { code?: string; message?: string } };
      console.log(`[${t.name}] XƏTA:`, gizlet(err.message));
      if (err.cause)
        console.log(
          "   SƏBƏB:",
          err.cause.code ?? "",
          gizlet(err.cause.message ?? ""),
        );
      console.log();
    }
  }
}
main();
