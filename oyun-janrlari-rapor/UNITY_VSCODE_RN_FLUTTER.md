# Unity necə yazılır? VS Code olar? React Native / Flutter ilə oyun olar?

## 1. Unity necə yazılır?

- **Dil:** C# (C-sharp).
- **İki hissə var:**
  1. **Unity Editor**: səhnə, obyektlər, sprite, animasiya, UI. Vizual iş buradadır.
  2. **Kod redaktoru**: C# skriptlərini burada yazırsan (davranış, məntiq).
- Skript obyektə "komponent" kimi bağlanır.

Ən sadə nümunə: obyekti toxunanda yuxarı tullamaq.

```csharp
using UnityEngine;                         // Unity kitabxanasını qoşuruq

public class Jump : MonoBehaviour          // Skript obyektə bağlanan komponentdir
{
    public float force = 5f;               // Tullanma gücü (Editor-da dəyişmək olur)
    Rigidbody2D rb;                        // Fizika komponenti

    void Start()                           // Oyun başlayanda 1 dəfə işləyir
    {
        rb = GetComponent<Rigidbody2D>();  // Obyektdəki fizika komponentini götürürük
    }

    void Update()                          // Hər kadrda (frame) işləyir
    {
        if (Input.GetMouseButtonDown(0))   // Ekrana toxunma / klik
        {
            rb.velocity = Vector2.up * force; // Obyekti yuxarı itələyirik
        }
    }
}
```

## 2. VS Code ilə olar?

**Bəli.** Unity-də skript redaktoru seçilir:
- **VS Code** + "Unity" extension (Microsoft-un rəsmi extension-u, C# Dev Kit ilə).
- Unity-də: `Edit → Preferences → External Tools → External Script Editor → Visual Studio Code`.
- Alternativlər: Visual Studio (Windows-da ən rahat), JetBrains Rider.

Amma: **Unity Editor-un özü mütləq lazımdır**. Səhnə, build və test Editor-da olur. VS Code yalnız kod yazmaq üçündür.

## 3. React Native ilə oyun?

- **Mümkündür, amma tövsiyə olunmur.**
- RN tətbiq (app) üçün yaradılıb: formalar, siyahılar, düymələr.
- Sadə oyunlar (quiz, kart, söz oyunu, sadə puzzle) olar.
- Fizika, çoxlu animasiya, 60 FPS lazım olanda zəifdir.
- Kitabxanalar: `react-native-game-engine`, `react-native-skia`, `expo-gl` + Three.js.

## 4. Flutter ilə oyun?

- **Bəli, RN-dən yaxşıdır.**
- **Flame** adlı rəsmi dəstəklənən 2D oyun motoru var (Flutter üzərində).
- Google-un **Flutter Casual Games Toolkit** var: reklam (AdMob), IAP, Game Center/Play Games inteqrasiyası şablonları.
- Sort puzzle, match-3, block puzzle, runner kimi 2D casual oyunlar üçün kifayətdir.
- 3D üçün zəifdir.
- Dil: **Dart**.

## 5. Müqayisə

| | Unity | Flutter + Flame | React Native | Godot |
|---|---|---|---|---|
| Dil | C# | Dart | JavaScript/TS | GDScript / C# |
| 2D casual | ✅ Çox yaxşı | ✅ Yaxşı | ⚠️ Sadə oyunlar | ✅ Çox yaxşı |
| 3D | ✅ | ❌ | ❌ | ✅ |
| Reklam/IAP | ✅ Hazır | ✅ Toolkit var | ⚠️ Əl ilə | ⚠️ Plagin |
| VS Code | ✅ (kod üçün) | ✅ Tam | ✅ Tam | ✅ (extension) |
| Sənayedə | Standart | Az | Çox az | Artır |

## 6. Kim nəyi seçsin

- **İşə girmək / oyun sənayesi** → Unity (C#).
- **Artıq JS/TS bilirsən, sadə oyun istəyirsən** → Phaser (web) və ya RN ilə sadə oyun.
- **Artıq Flutter bilirsən** → Flutter + Flame.
- **Pulsuz, yüngül, öz oyunun** → Godot.

## 6.1. Sadə dikey oyun üçün Unity-yə girməyə dəyərmi?

**Unity-nin faydası:**
- Mobil build (APK / iOS) bir düymə ilə.
- Reklam, IAP, analitika hazır.
- Fizika, animasiya, partikl hazır.
- CV-də "Unity" oyun şirkətləri (QA daxil) üçün plusdur.

**Unity-nin çatışmazlığı:**
- Yeni dil (C#) + Editor öyrənmək: ilk oyun üçün 2–4 həftə.
- Ağır proqram (bir neçə GB), zəif kompüterdə yavaş.
- Kiçik oyun üçün belə APK ~20–40 MB.

**Tövsiyə:**
- Məqsəd **tez bir oyun çıxarmaq + Playwright ilə test etmək** → **Phaser (JS/TS)**: brauzerdə işləyir, VS Code kifayətdir, Playwright ilə avtomat test yazmaq asandır, sonra Capacitor ilə APK edilə bilər.
- Məqsəd **oyun şirkətində işləmək / Play Store-a ciddi oyun** → **Unity**.
- Ən yüngül, pulsuz yol → **Godot**.

## 6.2. Mənim biliklərimə görə seçim (Java BE + FE + Flutter + RN)

**Seçim: Flutter + Flame.**
- Flutter artıq bilinir → yeni dil öyrənmək yoxdur (Dart).
- Flame 2D casual (sort, match-3, block, runner) üçün hazırdır: game loop, sprite, toxunma, kolliziya.
- Google Casual Games Toolkit: AdMob reklam, IAP, leaderboard şablonları.
- Bir koddan Android + iOS + Web.
- Menyu, ayarlar, mağaza ekranları adi Flutter widget-ləri ilə → çox rahat.

**Java backend** → lazım olanda: leaderboard, hesab, cloud save, tədbirlər (Spring Boot REST API). İlk versiyada lazım deyil, oyun offline işləsin.

**RN** → oyun üçün yox. **Unity** → yalnız 3D və ya oyun şirkəti hədəfi olsa.

## 7. Tester üçün

- Unity oyunu → testlər çox vaxt **əl ilə** (manual) + Unity Test Framework (C#); avtomatlaşdırma üçün **AltTester / GameDriver** alətləri.
- Flutter oyunu → `flutter_test`, integration test.
- RN → Detox, Appium.
- Web oyun (Phaser, Three.js) → **Playwright** işləyir (canvas olduğu üçün koordinatla klik, screenshot müqayisəsi).
