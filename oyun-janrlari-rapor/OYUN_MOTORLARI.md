# Dikey casual mobil oyunlar üçün hansı motor kifayətdir?

> Kontekst: sort/jam puzzle, match-3, block puzzle, hybrid-casual, idle, runner, survivor-like.
> Bu oyunlar texniki cəhətdən **ağır deyil**. Güclü 3D qrafika lazım deyil, əsas olan: kiçik ölçü, sürətli açılma, zəif telefonda işləmək, reklam/IAP inteqrasiyası.

---

## 1. Qısa cavab

| Motor | Uyğunluq | Nə vaxt seçilir |
|---|---|---|
| **Unity** | ⭐ Sənaye standartı | Casual mobil oyunların böyük əksəriyyəti bundadır. Reklam SDK-ları (AppLovin, AdMob, ironSource/Unity LevelPlay), analitika, IAP hazırdır |
| **Godot** | ✅ Tam kifayətdir | Pulsuz, açıq mənbə, yüngül. 2D üçün çox yaxşı. Reklam/IAP plaginləri Unity qədər hazır deyil |
| **Cocos Creator** | ✅ Çox uyğun | Asiyada (Çin) populyar. Həm mobil, həm **web/Telegram/WeChat mini-oyun** üçün güclü |
| **Defold** | ✅ Uyğun | Çox kiçik build ölçüsü, 2D, pulsuz. HTML5 export yaxşıdır |
| **Phaser / PixiJS** (JavaScript) | ✅ Web üçün | Brauzer, Telegram, Poki/CrazyGames oyunları. Native mobil üçün əlavə qatla (Capacitor) |
| **Three.js** (JavaScript) | ⚠️ Web 3D üçün, amma "motor" deyil | 3D render kitabxanasıdır. Fizika, səs, UI, səhnə redaktoru, reklam SDK yoxdur: hamısını özün yazırsan. Sadə 3D web oyunu (Telegram, brauzer) üçün olar; tam oyun üçün **Babylon.js** və ya **PlayCanvas** daha rahatdır |
| **Unreal Engine** | ❌ Lazımsızdır | Çox ağır, build böyük. AAA 3D və shooter üçündür, casual puzzle üçün yox |
| **Flutter (Flame)** | ⚠️ Mümkündür | Sadə oyunlar üçün; oyun sənayesində az istifadə olunur |

**Nəticə:** Real şirkətlərdə bu janr üçün demək olar ki, həmişə **Unity**. Web/Telegram oyunlarında **Cocos Creator** və ya **Phaser**. Kiçik indie komanda üçün **Godot** və ya **Defold** tam kifayətdir.

---

## 2. Niyə Unreal lazım deyil?

- Bu oyunlarda qrafika sadədir (2D və ya low-poly 3D).
- Unreal build-ı 100 MB+ olur; casual oyunda istifadəçi böyük yükləməni sevmir.
- Zəif Android telefonlarda (bazarın böyük hissəsi) ağır işləyir.

---

## 3. Tester üçün bu niyə vacibdir?

Motoru bilmək test zamanı haradan bug gözləyəcəyini göstərir:

| Motor | Tipik problem sahələri |
|---|---|
| **Unity** | Böyük APK ölçüsü, zəif cihazlarda ilk açılış uzun, reklam SDK konfliktləri, arxa plandan qayıdanda (OnApplicationPause) proqres itməsi |
| **Godot** | Reklam/IAP plaginlərinin köhnəlməsi, bəzi Android cihazlarda render problemləri |
| **Cocos / Phaser (web)** | Müxtəlif brauzerlərdə fərqli davranış, səs avtomatik oynamır (autoplay qadağası), zəif internetdə resurs yüklənməsi |
| **Hamısında** | Ekran nisbəti (notch, 20:9), toxunma (touch) dəqiqliyi, FPS düşməsi, batareya/istilik |

---

## 4. Müsahibədə nümunə cavab

> "Dikey casual oyunlar üçün güclü motor lazım deyil. Sənayedə əsasən Unity istifadə olunur, çünki reklam və analitika SDK-ları hazırdır. Web və Telegram oyunlarında Cocos və ya Phaser istifadə olunur. Unreal bu janr üçün artıqdır. Tester kimi motoru bilmək mənə kömək edir: məsələn, Unity oyununda arxa plandan qayıdanda proqresi və reklam SDK-nın davranışını, web oyununda isə brauzer uyğunluğunu və səsin işləməsini xüsusi yoxlayıram."

**Niyə yaxşı cavabdır:** motoru sadəcə adlandırmırsan, onu **test riskləri ilə əlaqələndirirsən**.
