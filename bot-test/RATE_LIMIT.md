# Rate limit: sorğu sayına görə qoruma

> Bu fayl Dərs 4-dəki tapıntının davamıdır: "təzə brauzer" üsulu sessiya yoxlamasını keçdi, çünki saytda **rate limit yox idi**.

## 1. Rate limit nədir?

**Bir mənbədən müəyyən müddətdə gələ biləcək sorğuların maksimum sayı.**

```
Qayda: bir IP → 1 dəqiqədə ən çox 5 axtarış

IP 1.2.3.4:  sorğu 1 ✅  2 ✅  3 ✅  4 ✅  5 ✅  6 ❌ (yoxlama / blok)
             └──────────── 1 dəqiqə ─────────────┘
```

### Bənzətmə 🚪
Mağazanın qapısında sayğac var: "bir nəfər 1 dəqiqədə ən çox 5 dəfə girə bilər". Kostyumunu dəyişsən də (təzə brauzer), **üzün eynidir** (IP), sayğac səni tanıyır.

### Niyə bizim botu tutar?
| Yoxlama | Nəyə baxır | Təzə brauzer onu sıfırlayırmı? |
|---|---|---|
| Sessiya yoxlaması (Dərs 3) | cookie, tarixçə | ✅ bəli, sıfırlayır |
| **Rate limit** | **IP + sorğu sayı** | ❌ **xeyr**, IP eyni qalır |

---

## 2. Rate limit necə sayır? (alqoritmlər)

### a) Sabit pəncərə (fixed window), ən sadəsi
```
dəqiqə 1: [■■■■■]  5/5 → 6-cı ❌
dəqiqə 2: [□□□□□]  sayğac sıfırlanır
```
**Zəif yeri:** pəncərənin sonunda 5, yenisinin əvvəlində 5 sorğu göndərsən, **2 saniyədə 10 sorğu** keçir.

### b) Sürüşən pəncərə (sliding window)
Hər sorğuda "**son 60 saniyədə** neçə sorğu olub?" sualına baxır. Sərhəddə aldatmaq olmur.

### c) Token vedrəsi (token bucket)
```
vedrə: 🪙🪙🪙🪙🪙  (5 token, hər 12 san 1 token əlavə olur)
hər sorğu 1 token yeyir, vedrə boşdursa → ❌
```
Qısa partlayışlara icazə verir, amma uzunmüddətli sürəti məhdudlaşdırır. İnsan davranışına ən uyğunudur.

> Gün 2 Task 4-də **sabit pəncərəni** özünüz yazacaqsınız.

---

## 3. Cloudflare-də rate limit qaydasının hissələri

Cloudflare → **Security → WAF → Rate limiting rules → Create rule**

| Sahə | Mənası | Bizim üçün nümunə |
|---|---|---|
| **Rule name** | qaydanın adı | `axtaris-limit` |
| **If incoming requests match** | hansı sorğular sayılsın | `URI Path` `equals` `/search` |
| **With the same characteristics** | sayğac nəyə görə ayrılsın | `IP` |
| **When rate exceeds** | limit: N sorğu / müddət | `5` sorğu / `10` saniyə |
| **Then take action** | limit keçiləndə nə etsin | `Managed Challenge` və ya `Block` |
| **For duration** | cəza nə qədər davam etsin | `10` saniyə |

> ⚠️ Pulsuz planda seçimlər məhduddur: adətən **1 qayda**, müddət və cəza **10 saniyə**, sayğac **IP-yə görə**. Pullu planlarda daha çox seçim var. Paneldə nə göstərilirsə, ona baxın.

### Action seçimləri
| Action | Nə edir | Nə vaxt |
|---|---|---|
| **Block** | birbaşa `429`/blok səhifəsi | sərt qoruma |
| **Managed Challenge** | Cloudflare özü seçir: görünməz yoxlama və ya Turnstile | ⭐ tövsiyə: real insan keçir, bot ilişir |
| **JS Challenge** | "Just a moment..." | headless brauzer çox vaxt keçir |
| **Log** | heç nə etmir, sadəcə qeyd edir | **əvvəlcə test üçün** ideal |

---

## 4. Limiti necə seçmək olar?

### İnsan neçə axtarış edir?
İnsan axtarır, nəticələrə baxır, məhsula girir, geri qayıdır. **10 saniyədə 5 axtarış** insan üçün artıq çoxdur.

### Bizim bot neçə edir?
```
6 səhifə × (~2–3 san açılış + 3–4.5 san fasilə) ≈ 6 sorğu / ~40 saniyə
```

| Limit | Bot | Real istifadəçi |
|---|---|---|
| 5 / 10 san | ✅ keçə bilər (10 saniyəyə 1–2 sorğu düşür) | ✅ |
| 3 / 10 san | ✅ keçə bilər | ✅ |
| 10 / 60 san (pullu plan) | ✅ (6 < 10) | ✅ |
| 4 / 60 san (pullu plan) | ❌ 5-ci səhifədə | ⚠️ tələsən insan da tutula bilər |

**Vacib nəticə:** bizim bot **yavaş** gedir (fasilələrlə). Qısa pəncərəli (10 san) limit onu tutmaya bilər. Yavaş botları tutmaq üçün **uzun pəncərə** (1 dəqiqə və daha çox) lazımdır, bu da çox vaxt pullu plandadır.

**Bu, müdafiənin əsas dilemmasıdır:**
```
limit aşağı  → botlar tutulur, amma real insanlar da əziyyət çəkir
limit yüksək → insanlar rahatdır, amma yavaş botlar keçir
```

---

## 5. Diqqət ediləcək tələlər ⚠️

| Tələ | İzah | Həll |
|---|---|---|
| **Bir səhifə = bir neçə sorğu** | Dərs 3-də gördük: məhsullar **API** ilə gəlir. Bir səhifə açılışı `/search` + API sorğuları ola bilər | Qaydanın hansı yolu saydığını dəqiq seçin (məs. yalnız API yolu) |
| **Ofis/universitet IP-si** | 50 nəfər eyni IP-dən girir, hamısı birlikdə sayılır | limiti çox aşağı qoymayın |
| **Mobil operatorlar** | minlərlə istifadəçi az sayda IP paylaşır (CGNAT) | eyni |
| **Statik fayllar** | CSS, JS, şəkillər də sorğudur | qaydanı yalnız `/search`-ə tətbiq edin |
| **IP rotasiyası** | Bot hər sorğunu fərqli IP-dən göndərsə, rate limit **gücsüzdür** | bot balı, barmaq izi kimi digər təbəqələrlə birləşdirmək |

**Dərs:** rate limit **tək başına** kifayət etmir, amma digər qatlarla birlikdə güclüdür.

---

## 6. Düzgün iş ardıcıllığı (müdafiəçi kimi)

```
1. QUR       → Action: Log  (heç kimi bloklamır, sadəcə sayır)
2. MÜŞAHİDƏ  → 1–2 gün Security → Events: real istifadəçilər neçə sorğu edir?
3. TƏNZİMLƏ  → limiti real istifadəçilərdən bir az yuxarı qoy
4. YANDIR    → Action: Managed Challenge
5. TEST ET   → bot_test.ts ilə yoxla: neçənci səhifədə tutulur?
6. İZLƏ      → Events-də "yanlış tutulan" real istifadəçi varmı?
```
**Log rejimi ilə başlamaq** peşəkar vərdişdir: real istifadəçiləri təsadüfən bloklamamaq üçün.

---

## 7. Test planı

1. Qaydanı qurun (məs. `/search`, IP, 5 / 10 san, Managed Challenge).
2. `bot_test.ts`-də fasiləni **azaldın** ki, limit işə düşsün:
   ```ts
   const FASILE_MIN = 500;
   const FASILE_MAX = 1000;
   ```
3. `npm run test:ts` işlədin.
4. Gözlənilən nəticə:
   ```
   səhifə 1–N: ✅
   səhifə N+1: 🛡️ Cloudflare yoxlaması → ❌ dayandı
   ```
5. **Security → Events**-də qaydanın adını (`axtaris-limit`) axtarın: tutulan sorğu orada görünməlidir.
6. Fasiləni geri artırın (3000–4500) və yenidən test edin: yavaş bot keçirmi?

**Bu testin dərsi:** qaydanın **harada** işlədiyini və **harada** işləmədiyini öz gözünüzlə görəcəksiniz.

---

## 8. Xülasə
| Sual | Cavab |
|---|---|
| Rate limit nəyə baxır? | IP (və ya başqa xüsusiyyət) + müəyyən müddətdəki sorğu sayı |
| Təzə brauzer onu keçirmi? | ❌ Xeyr, IP eyni qalır |
| Yavaş bot keçirmi? | Limitdən və pəncərənin uzunluğundan asılıdır |
| Tək başına kifayətdirmi? | ❌ Xeyr, digər qatlarla birlikdə |
| Necə başlamaq lazımdır? | **Log** rejimi → müşahidə → tənzimləmə → yandırma |

## Özünüzü yoxlayın ✍️
1. Sabit pəncərənin zəif yeri nədir? Nümunə ilə izah edin.
2. Niyə rate limit təzə brauzer üsulunu tuta bilər, sessiya yoxlaması isə tuta bilmədi?
3. Bizim yavaş bot (hər 6–7 saniyədə 1 sorğu) "5 / 10 san" qaydasını keçərmi? Niyə?
4. Ofis IP-si niyə rate limit üçün problemdir?
5. Qaydanı niyə əvvəlcə **Log** rejimində qurmaq lazımdır?
