(function (window) {
  "use strict";

  const TOTAL_LEVELS = 100;
  const ROUTES = Object.freeze({
    home: "index.html",
    levels: "levels.html",
    game: "game.html",
    settings: "settings.html",
    help: "how-to-play.html",
    privacy: "privacy-policy.html",
    gameOver: "game-over.html",
    levelComplete: "level-complete.html",
  });

  const KEYS = Object.freeze({
    bestScore: "blockMakerBestScore",
    unlockedLevel: "blockMakerUnlockedLevel",
    levelStars: "blockMakerLevelStars",
    levelScores: "blockMakerLevelScores",
    lastLevel: "blockMakerLastLevel",
    lastScore: "blockMakerLastScore",
    settings: "blockMakerSettings",
  });

  const SETTINGS_DEFAULTS = Object.freeze({
    sound: true,
    music: true,
    vibration: true,
    language: "ENG",
  });

  const SUPPORTED_LANGUAGES = Object.freeze(["ENG", "AZE", "RUS"]);
  const LANGUAGE_LOCALES = Object.freeze({
    ENG: "en-US",
    AZE: "az-AZ",
    RUS: "ru-RU",
  });
  const DOCUMENT_LANGUAGES = Object.freeze({
    ENG: "en",
    AZE: "az",
    RUS: "ru",
  });

  const TRANSLATIONS = Object.freeze({
    ENG: Object.freeze({
      "common.back": "← BACK",
      "common.level": "LEVEL",
      "common.score": "SCORE",
      "home.documentTitle": "BLOCK MATCH",
      "home.aria": "Block Match main menu",
      "home.play": "▶ PLAY",
      "home.settings": "⚙ SETTINGS",
      "home.help": "❓ HOW TO PLAY",
      "settings.documentTitle": "Block Maker — Settings",
      "settings.aria": "Game settings",
      "settings.title": "SETTINGS",
      "settings.sound": "🔊 Sound",
      "settings.music": "🎵 Music",
      "settings.vibration": "📳 Vibration",
      "settings.language": "🌐 Language",
      "settings.language.ENG": "ENG",
      "settings.language.AZE": "AZE",
      "settings.language.RUS": "RUS",
      "levels.documentTitle": "Block Maker — Levels",
      "levels.title": "LEVELS",
      "levels.aria": "Level selection",
      "help.documentTitle": "Block Maker — How to Play",
      "help.aria": "How to play Block Maker",
      "help.title": "HOW TO PLAY",
      "help.step1.title": "👆 Drag the block",
      "help.step1.body": "Move the piece onto the grid",
      "help.step2.title": "🟩 Place the block",
      "help.step2.body": "Match the empty spaces",
      "help.step3.title": "✨ Clear lines",
      "help.step3.body": "Complete rows and columns",
      "help.step4.title": "Get a high score",
      "help.step4.body": "Keep playing!",
      "game.documentTitle": "Block Maker — 100 Levels",
      "game.aria": "Block puzzle board, level {level}",
      "game.bossLevel": "BOSS LEVEL",
      "game.moves": "Moves: {count}",
      "game.clear": "Clear: {current}/{target}",
      "game.score": "Score: {score}",
      "game.target": "Clear {count} rows or columns",
      "game.moveLimit": "You have {count} moves",
      "game.lost": "YOU LOST!",
      "game.outOfMoves": "You are out of moves",
      "game.noMoves": "No piece can be placed",
      "game.openingLoss": "Opening Game Over...",
      "game.complete": "LEVEL COMPLETE!",
      "game.remainingMoves": "Moves left: {count}",
      "game.openingResult": "Opening results...",
      "ads.preparingLevel": "Preparing level…",
      "chapter.1": "Getting Started",
      "chapter.2": "Color Flow",
      "chapter.3": "Tight Paths",
      "chapter.4": "Crossroads",
      "chapter.5": "Crystal Zone",
      "chapter.6": "Narrow Field",
      "chapter.7": "Neon Trial",
      "chapter.8": "Master Blocks",
      "chapter.9": "Final Obstacle",
      "chapter.10": "Block Master",
      "gameOver.documentTitle": "Block Maker — Game Over",
      "gameOver.aria": "Game over results",
      "gameOver.title": "YOU LOST!",
      "gameOver.best": "Best score: {score}",
      "gameOver.retry": "PLAY AGAIN",
      "gameOver.levels": "LEVEL SELECT",
      "gameOver.starsAria": "No progress stars earned",
      "complete.documentTitle": "Block Maker — Level Complete",
      "complete.aria": "Level completion results",
      "complete.title": "LEVEL COMPLETE!",
      "complete.subtitle": "Great job! You are ready for the next level.",
      "complete.finalSubtitle": "Congratulations! You completed every level.",
      "complete.starsAria": "Earned stars",
      "complete.score": "SCORE",
      "complete.stars": "STARS",
      "complete.next": "NEXT LEVEL",
      "complete.retry": "PLAY AGAIN",
      "complete.levels": "LEVEL SELECT",
      "complete.returnToLevels": "RETURN TO LEVELS",
      "privacy.documentTitle": "Block Maker — Privacy Policy",
      "privacy.aria": "Privacy policy",
      "privacy.title": "PRIVACY POLICY",
      "privacy.manageAds": "MANAGE AD PRIVACY",
      "privacy.manageAdsUnavailable":
        "Ad privacy options are temporarily unavailable.",
      "privacy.lines": Object.freeze([
        "1. About this policy",
        "Block Maker is a game from",
        "Hevvart Industries MMC.",
        "",
        "2. Data stored by the game",
        "Progress, scores, language and",
        "settings are stored locally",
        "on your device.",
        "The game does not require an",
        "account or ask for your name,",
        "email or contact details.",
        "",
        "3. Google Mobile Ads",
        "Google Mobile Ads may process",
        "device and advertising IDs,",
        "IP address, ad interactions",
        "and diagnostic data to deliver,",
        "measure and protect ads.",
        "Google handles this data under",
        "its own privacy terms.",
        "",
        "4. Consent and choices",
        "Where required, a consent form",
        "is shown before ads are requested.",
        "Use “Manage ad privacy” below",
        "when Google requires this option",
        "to review or change your choices.",
        "",
        "5. Network and contact",
        "Ads and consent use a network",
        "connection to Google services.",
        "For questions, use the support",
        "channel on the app's store page.",
      ]),
    }),
    AZE: Object.freeze({
      "common.back": "← GERİ",
      "common.level": "SƏVİYYƏ",
      "common.score": "XAL",
      "home.documentTitle": "BLOCK MATCH",
      "home.aria": "Block Match ana menyusu",
      "home.play": "▶ OYNA",
      "home.settings": "⚙ AYARLAR",
      "home.help": "❓ NECƏ OYNANILIR",
      "settings.documentTitle": "Block Maker — Ayarlar",
      "settings.aria": "Oyun ayarları",
      "settings.title": "AYARLAR",
      "settings.sound": "🔊 Səs",
      "settings.music": "🎵 Musiqi",
      "settings.vibration": "📳 Vibrasiya",
      "settings.language": "🌐 Dil",
      "settings.language.ENG": "ENG",
      "settings.language.AZE": "AZE",
      "settings.language.RUS": "RUS",
      "levels.documentTitle": "Block Maker — Səviyyələr",
      "levels.title": "SƏVİYYƏLƏR",
      "levels.aria": "Səviyyə seçimi",
      "help.documentTitle": "Block Maker — Necə oynanılır",
      "help.aria": "Block Maker necə oynanılır",
      "help.title": "NECƏ OYNANILIR",
      "help.step1.title": "👆 Bloku sürüşdür",
      "help.step1.body": "Fiquru torun üzərinə apar",
      "help.step2.title": "🟩 Bloku yerləşdir",
      "help.step2.body": "Boş xanalara uyğunlaşdır",
      "help.step3.title": "✨ Xətləri təmizlə",
      "help.step3.body": "Sətir və sütunları tamamla",
      "help.step4.title": "Yüksək xal qazan",
      "help.step4.body": "Oynamağa davam et!",
      "game.documentTitle": "Block Maker — 100 Səviyyə",
      "game.aria": "Blok pazl toru, səviyyə {level}",
      "game.bossLevel": "BOSS SƏVİYYƏSİ",
      "game.moves": "Gedişlər: {count}",
      "game.clear": "Təmizlə: {current}/{target}",
      "game.score": "Xal: {score}",
      "game.target": "{count} sətir və ya sütun təmizlə",
      "game.moveLimit": "{count} gedişin var",
      "game.lost": "UDUZDUN!",
      "game.outOfMoves": "Gedişlərin bitdi",
      "game.noMoves": "Yerləşdirilə biləcək fiqur qalmadı",
      "game.openingLoss": "Məğlubiyyət səhifəsi açılır...",
      "game.complete": "SƏVİYYƏ TAMAMLANDI!",
      "game.remainingMoves": "Qalan gedişlər: {count}",
      "game.openingResult": "Nəticə səhifəsi açılır...",
      "ads.preparingLevel": "Səviyyə hazırlanır…",
      "chapter.1": "Başlanğıc",
      "chapter.2": "Rəng axını",
      "chapter.3": "Sıx yollar",
      "chapter.4": "Kəsişmələr",
      "chapter.5": "Kristal zona",
      "chapter.6": "Dar sahə",
      "chapter.7": "Neon sınağı",
      "chapter.8": "Usta bloklar",
      "chapter.9": "Son maneə",
      "chapter.10": "Blok ustası",
      "gameOver.documentTitle": "Block Maker — Oyun bitdi",
      "gameOver.aria": "Məğlubiyyət nəticələri",
      "gameOver.title": "UDUZDUN!",
      "gameOver.best": "Ən yaxşı xal: {score}",
      "gameOver.retry": "YENİDƏN OYNA",
      "gameOver.levels": "SƏVİYYƏ SEÇİMİ",
      "gameOver.starsAria": "İrəliləyiş ulduzu qazanılmadı",
      "complete.documentTitle": "Block Maker — Səviyyə tamamlandı",
      "complete.aria": "Səviyyə tamamlama nəticələri",
      "complete.title": "SƏVİYYƏ TAMAMLANDI!",
      "complete.subtitle": "Əla iş! Növbəti səviyyəyə hazırsan.",
      "complete.finalSubtitle": "Təbriklər! Bütün səviyyələri tamamladın.",
      "complete.starsAria": "Qazanılan ulduzlar",
      "complete.score": "XAL",
      "complete.stars": "ULDUZ",
      "complete.next": "NÖVBƏTİ SƏVİYYƏ",
      "complete.retry": "YENİDƏN OYNA",
      "complete.levels": "SƏVİYYƏ SEÇİMİ",
      "complete.returnToLevels": "SƏVİYYƏLƏRƏ QAYIT",
      "privacy.documentTitle": "Block Maker — Məxfilik siyasəti",
      "privacy.aria": "Məxfilik siyasəti",
      "privacy.title": "MƏXFİLİK SİYASƏTİ",
      "privacy.manageAds": "REKLAM MƏXFİLİYİNİ İDARƏ ET",
      "privacy.manageAdsUnavailable":
        "Reklam məxfilik seçimləri müvəqqəti əlçatan deyil.",
      "privacy.lines": Object.freeze([
        "1. Bu siyasət haqqında",
        "Block Maker — Hevvart",
        "Industries MMC-nin oyunudur.",
        "",
        "2. Oyunun saxladığı məlumatlar",
        "İrəliləyiş, xal, dil və ayarlar",
        "cihazınızda",
        "lokal saxlanılır.",
        "Oyun hesab tələb etmir; ad,",
        "e-poçt və əlaqə məlumatlarınızı",
        "istəmir.",
        "",
        "3. Google Mobil Reklamları",
        "Google Mobile Ads cihaz və",
        "reklam ID-lərini, IP ünvanını,",
        "reklamla qarşılıqlı əlaqə və",
        "diaqnostik məlumatı reklamların",
        "təqdim edilməsi, ölçülməsi və",
        "qorunması üçün emal edə bilər.",
        "Google məlumatı öz məxfilik",
        "qaydalarına uyğun emal edir.",
        "",
        "4. Razılıq və seçimlər",
        "Tələb olunan hallarda reklam",
        "sorğusundan əvvəl razılıq",
        "forması göstərilir.",
        "Google bu seçimi tələb etdikdə",
        "seçimlərinizə baxmaq və onları",
        "dəyişmək üçün aşağıdakı düymədən",
        "istifadə edin.",
        "",
        "5. Şəbəkə və əlaqə",
        "Reklam və razılıq Google",
        "xidmətlərinə şəbəkə bağlantısı",
        "istifadə edir.",
        "Suallar üçün tətbiqin mağaza",
        "səhifəsindəki dəstək kanalına",
        "yazın.",
      ]),
    }),
    RUS: Object.freeze({
      "common.back": "← НАЗАД",
      "common.level": "УРОВЕНЬ",
      "common.score": "СЧЁТ",
      "home.documentTitle": "BLOCK MATCH",
      "home.aria": "Главное меню Block Match",
      "home.play": "▶ ИГРАТЬ",
      "home.settings": "⚙ НАСТРОЙКИ",
      "home.help": "❓ КАК ИГРАТЬ",
      "settings.documentTitle": "Block Maker — Настройки",
      "settings.aria": "Настройки игры",
      "settings.title": "НАСТРОЙКИ",
      "settings.sound": "🔊 Звук",
      "settings.music": "🎵 Музыка",
      "settings.vibration": "📳 Вибрация",
      "settings.language": "🌐 Язык",
      "settings.language.ENG": "ENG",
      "settings.language.AZE": "AZE",
      "settings.language.RUS": "RUS",
      "levels.documentTitle": "Block Maker — Уровни",
      "levels.title": "УРОВНИ",
      "levels.aria": "Выбор уровня",
      "help.documentTitle": "Block Maker — Как играть",
      "help.aria": "Как играть в Block Maker",
      "help.title": "КАК ИГРАТЬ",
      "help.step1.title": "👆 Перетащи блок",
      "help.step1.body": "Перемести фигуру на поле",
      "help.step2.title": "🟩 Размести блок",
      "help.step2.body": "Заполни пустые клетки",
      "help.step3.title": "✨ Убирай линии",
      "help.step3.body": "Заполняй строки и столбцы",
      "help.step4.title": "Набери больше очков",
      "help.step4.body": "Продолжай играть!",
      "game.documentTitle": "Block Maker — 100 уровней",
      "game.aria": "Поле блочной головоломки, уровень {level}",
      "game.bossLevel": "БОСС-УРОВЕНЬ",
      "game.moves": "Ходы: {count}",
      "game.clear": "Очисти: {current}/{target}",
      "game.score": "Счёт: {score}",
      "game.target": "Очисти {count} строк или столбцов",
      "game.moveLimit": "У тебя {count} ходов",
      "game.lost": "ПОРАЖЕНИЕ!",
      "game.outOfMoves": "Ходы закончились",
      "game.noMoves": "Нет доступных фигур",
      "game.openingLoss": "Открывается экран поражения...",
      "game.complete": "УРОВЕНЬ ПРОЙДЕН!",
      "game.remainingMoves": "Осталось ходов: {count}",
      "game.openingResult": "Открываются результаты...",
      "ads.preparingLevel": "Подготовка уровня…",
      "chapter.1": "Начало",
      "chapter.2": "Поток цвета",
      "chapter.3": "Тесные пути",
      "chapter.4": "Перекрёстки",
      "chapter.5": "Кристальная зона",
      "chapter.6": "Узкое поле",
      "chapter.7": "Неоновое испытание",
      "chapter.8": "Мастер блоков",
      "chapter.9": "Последняя преграда",
      "chapter.10": "Блок-мастер",
      "gameOver.documentTitle": "Block Maker — Игра окончена",
      "gameOver.aria": "Результаты поражения",
      "gameOver.title": "ПОРАЖЕНИЕ!",
      "gameOver.best": "Лучший счёт: {score}",
      "gameOver.retry": "ИГРАТЬ СНОВА",
      "gameOver.levels": "ВЫБОР УРОВНЯ",
      "gameOver.starsAria": "Звёзды прогресса не получены",
      "complete.documentTitle": "Block Maker — Уровень пройден",
      "complete.aria": "Результаты прохождения уровня",
      "complete.title": "УРОВЕНЬ ПРОЙДЕН!",
      "complete.subtitle": "Отлично! Ты готов к следующему уровню.",
      "complete.finalSubtitle": "Поздравляем! Все уровни пройдены.",
      "complete.starsAria": "Полученные звёзды",
      "complete.score": "СЧЁТ",
      "complete.stars": "ЗВЁЗДЫ",
      "complete.next": "СЛЕДУЮЩИЙ УРОВЕНЬ",
      "complete.retry": "ИГРАТЬ СНОВА",
      "complete.levels": "ВЫБОР УРОВНЯ",
      "complete.returnToLevels": "ВЕРНУТЬСЯ К УРОВНЯМ",
      "privacy.documentTitle": "Block Maker — Политика конфиденциальности",
      "privacy.aria": "Политика конфиденциальности",
      "privacy.title": "ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ",
      "privacy.manageAds": "НАСТРОИТЬ КОНФИДЕНЦИАЛЬНОСТЬ РЕКЛАМЫ",
      "privacy.manageAdsUnavailable":
        "Настройки конфиденциальности рекламы временно недоступны.",
      "privacy.lines": Object.freeze([
        "1. Об этой политике",
        "Block Maker — игра от",
        "Hevvart Industries MMC.",
        "",
        "2. Данные, хранимые игрой",
        "Прогресс, очки, язык и",
        "настройки хранятся локально",
        "на вашем устройстве.",
        "Игра не требует учётной записи",
        "и не запрашивает имя, почту",
        "или контактные данные.",
        "",
        "3. Google Mobile Ads",
        "Google Mobile Ads может",
        "обрабатывать идентификаторы",
        "устройства и рекламы, IP-адрес,",
        "взаимодействия с рекламой и",
        "диагностические данные для",
        "показа, измерения и защиты",
        "рекламы.",
        "Google обрабатывает эти данные",
        "по своим правилам.",
        "",
        "4. Согласие и выбор",
        "Где это требуется, форма",
        "согласия показывается до",
        "запроса рекламы.",
        "Если Google требует эту опцию,",
        "используйте кнопку ниже, чтобы",
        "просмотреть или изменить выбор.",
        "",
        "5. Сеть и контакты",
        "Для рекламы и согласия нужно",
        "сетевое соединение с сервисами",
        "Google.",
        "Для вопросов используйте канал",
        "поддержки на странице игры",
        "в магазине приложений.",
      ]),
    }),
  });

  const TRANSLATION_KEYS = Object.freeze(Object.keys(TRANSLATIONS.ENG));
  SUPPORTED_LANGUAGES.forEach(function (language) {
    const dictionary = TRANSLATIONS[language];
    const missingKeys = TRANSLATION_KEYS.filter(function (key) {
      return !Object.prototype.hasOwnProperty.call(dictionary, key);
    });

    if (missingKeys.length > 0) {
      throw new Error(
        "Missing " + language + " translations: " + missingKeys.join(", "),
      );
    }
  });

  const memoryStorage = Object.create(null);

  function readText(key) {
    try {
      const value = window.localStorage.getItem(key);
      if (value !== null) return value;
    } catch (error) {
      console.warn("Yaddaş oxunmadı:", key, error);
    }

    return Object.prototype.hasOwnProperty.call(memoryStorage, key)
      ? memoryStorage[key]
      : null;
  }

  function writeText(key, value) {
    const text = String(value);
    memoryStorage[key] = text;

    try {
      window.localStorage.setItem(key, text);
      return true;
    } catch (error) {
      console.warn("Yaddaş yenilənmədi:", key, error);
      return false;
    }
  }

  function readJson(key, fallback) {
    const text = readText(key);
    if (text === null || text === "") return fallback;

    try {
      const value = JSON.parse(text);
      return value === null ? fallback : value;
    } catch (error) {
      console.warn("Yaddaş məlumatı etibarsızdır:", key, error);
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      return writeText(key, JSON.stringify(value));
    } catch (error) {
      console.warn("Məlumat JSON formatına çevrilmədi:", key, error);
      return false;
    }
  }

  function toInteger(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.floor(number) : fallback;
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function clampLevel(level) {
    return clamp(toInteger(level, 1), 1, TOTAL_LEVELS);
  }

  function normalizeScore(score) {
    return Math.max(0, toInteger(score, 0));
  }

  function normalizeStars(stars) {
    return clamp(toInteger(stars, 0), 0, 3);
  }

  function readNumberMap(key, maximum) {
    const source = readJson(key, {});
    const normalized = {};

    if (!source || typeof source !== "object" || Array.isArray(source)) {
      return normalized;
    }

    Object.keys(source).forEach(function (rawLevel) {
      const level = toInteger(rawLevel, 0);
      if (level < 1 || level > TOTAL_LEVELS) return;

      const value = Math.max(0, toInteger(source[rawLevel], 0));
      normalized[level] =
        typeof maximum === "number" ? Math.min(maximum, value) : value;
    });

    return normalized;
  }

  function getBestScore() {
    return normalizeScore(readText(KEYS.bestScore));
  }

  function saveBestScore(score) {
    const best = Math.max(getBestScore(), normalizeScore(score));
    writeText(KEYS.bestScore, best);
    return best;
  }

  function getUnlockedLevel() {
    return clampLevel(readText(KEYS.unlockedLevel));
  }

  function getLevelStars(level) {
    const stars = readNumberMap(KEYS.levelStars, 3);
    if (typeof level !== "undefined") {
      return stars[clampLevel(level)] || 0;
    }
    return stars;
  }

  function getLevelScores(level) {
    const scores = readNumberMap(KEYS.levelScores);
    if (typeof level !== "undefined") {
      return scores[clampLevel(level)] || 0;
    }
    return scores;
  }

  function getLastLevel() {
    return clampLevel(readText(KEYS.lastLevel));
  }

  function setLastLevel(level) {
    const normalizedLevel = clampLevel(level);
    writeText(KEYS.lastLevel, normalizedLevel);
    return normalizedLevel;
  }

  function recordWin(level, score, stars) {
    const normalizedLevel = setLastLevel(level);
    const normalizedScore = normalizeScore(score);
    const normalizedStars = normalizeStars(stars);
    const starsByLevel = getLevelStars();
    const scoresByLevel = getLevelScores();
    const nextLevel =
      normalizedLevel < TOTAL_LEVELS ? normalizedLevel + 1 : TOTAL_LEVELS;

    starsByLevel[normalizedLevel] = Math.max(
      starsByLevel[normalizedLevel] || 0,
      normalizedStars,
    );
    scoresByLevel[normalizedLevel] = Math.max(
      scoresByLevel[normalizedLevel] || 0,
      normalizedScore,
    );

    writeJson(KEYS.levelStars, starsByLevel);
    writeJson(KEYS.levelScores, scoresByLevel);
    writeText(
      KEYS.unlockedLevel,
      Math.max(getUnlockedLevel(), nextLevel),
    );
    writeText(KEYS.lastScore, normalizedScore);
    saveBestScore(normalizedScore);

    return {
      level: normalizedLevel,
      score: normalizedScore,
      stars: starsByLevel[normalizedLevel],
      unlockedLevel: getUnlockedLevel(),
      bestScore: getBestScore(),
    };
  }

  function recordLoss(level, score) {
    const normalizedLevel = setLastLevel(level);
    const normalizedScore = normalizeScore(score);

    writeText(KEYS.lastScore, normalizedScore);
    saveBestScore(normalizedScore);

    return {
      level: normalizedLevel,
      score: normalizedScore,
      bestScore: getBestScore(),
    };
  }

  function normalizeLanguage(value) {
    const language = String(value || "").trim().toUpperCase();
    if (language === "AZ" || language === "AZƏ" || language === "AZERBAIJANI") {
      return "AZE";
    }
    if (language === "EN" || language === "ENGLISH") {
      return "ENG";
    }
    if (language === "RU" || language === "RUSSIAN") {
      return "RUS";
    }
    return SUPPORTED_LANGUAGES.includes(language)
      ? language
      : SETTINGS_DEFAULTS.language;
  }

  function interpolate(value, parameters) {
    if (typeof value !== "string" || !parameters) return value;
    return value.replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(parameters, name)
        ? String(parameters[name])
        : match;
    });
  }

  function getLanguage() {
    return getSettings().language;
  }

  function getLocale(language) {
    return LANGUAGE_LOCALES[normalizeLanguage(language || getLanguage())];
  }

  function translate(key, parameters, language) {
    const selectedLanguage = normalizeLanguage(language || getLanguage());
    const selected = TRANSLATIONS[selectedLanguage];
    const fallback = TRANSLATIONS[SETTINGS_DEFAULTS.language];
    const value = Object.prototype.hasOwnProperty.call(selected, key)
      ? selected[key]
      : fallback[key];

    if (Array.isArray(value)) {
      return value.map(function (item) {
        return interpolate(item, parameters);
      });
    }

    return interpolate(
      typeof value === "undefined" ? String(key) : value,
      parameters,
    );
  }

  function formatNumber(value, language) {
    const number = Number(value);
    const normalized = Number.isFinite(number) ? number : 0;
    return normalized.toLocaleString(getLocale(language));
  }

  function applyDocumentLanguage(language) {
    const normalized = normalizeLanguage(language || getLanguage());
    if (window.document && window.document.documentElement) {
      window.document.documentElement.lang = DOCUMENT_LANGUAGES[normalized];
    }
    return normalized;
  }

  function getSettings() {
    const stored = readJson(KEYS.settings, {});
    const settings = {
      sound:
        stored && typeof stored.sound === "boolean"
          ? stored.sound
          : SETTINGS_DEFAULTS.sound,
      music:
        stored && typeof stored.music === "boolean"
          ? stored.music
          : SETTINGS_DEFAULTS.music,
      vibration:
        stored && typeof stored.vibration === "boolean"
          ? stored.vibration
          : SETTINGS_DEFAULTS.vibration,
      language: normalizeLanguage(stored && stored.language),
    };

    ["sound", "music", "vibration"].forEach(function (name) {
      const legacyValue = readText(name);
      if (legacyValue === "true" || legacyValue === "false") {
        settings[name] = legacyValue === "true";
      }
    });

    const legacyLanguage = readText("language");
    if (legacyLanguage !== null) {
      settings.language = normalizeLanguage(legacyLanguage);
    }

    return settings;
  }

  function setSetting(name, value) {
    const settings = getSettings();
    if (!Object.prototype.hasOwnProperty.call(SETTINGS_DEFAULTS, name)) {
      return settings;
    }

    settings[name] =
      name === "language" ? normalizeLanguage(value) : Boolean(value);

    writeJson(KEYS.settings, settings);
    writeText(name, settings[name]);

    if (name === "language") {
      applyDocumentLanguage(settings.language);
      if (
        window.document &&
        typeof window.document.dispatchEvent === "function" &&
        typeof window.CustomEvent === "function"
      ) {
        window.document.dispatchEvent(
          new window.CustomEvent("blockmaker:languagechange", {
            detail: { language: settings.language },
          }),
        );
      }
    }

    return settings;
  }

  function setLanguage(language) {
    return setSetting("language", language).language;
  }

  function buildUrl(routeName, parameters) {
    const route = ROUTES[routeName] || ROUTES.home;
    const url = new URL(route, window.location.href);

    if (parameters && typeof parameters === "object") {
      Object.keys(parameters).forEach(function (key) {
        const value = parameters[key];
        if (value !== null && typeof value !== "undefined") {
          url.searchParams.set(key, String(value));
        }
      });
    }

    return url.href;
  }

  function navigate(routeName, parameters) {
    const url = buildUrl(routeName, parameters);
    window.location.href = url;
    return url;
  }

  function setupBackButton() {
    if (
      !window.document ||
      window.__blockMakerBackButtonBound === true
    ) {
      return;
    }

    window.__blockMakerBackButtonBound = true;
    window.document.addEventListener(
      "backbutton",
      function (event) {
        const currentFile =
          window.location.pathname.split("/").pop() || ROUTES.home;

        if (currentFile === ROUTES.home) {
          if (
            window.navigator &&
            window.navigator.app &&
            typeof window.navigator.app.exitApp === "function"
          ) {
            event.preventDefault();
            window.navigator.app.exitApp();
          }
          return;
        }

        const returnToLevels = [
          ROUTES.game,
          ROUTES.gameOver,
          ROUTES.levelComplete,
        ].includes(currentFile);
        const returnToHome = [
          ROUTES.levels,
          ROUTES.settings,
          ROUTES.help,
          ROUTES.privacy,
        ].includes(currentFile);

        if (!returnToLevels && !returnToHome) return;

        event.preventDefault();
        navigate(returnToLevels ? "levels" : "home");
      },
      false,
    );
  }

  function migrateLegacyData() {
    const migratedBest = Math.max(
      normalizeScore(readText(KEYS.bestScore)),
      normalizeScore(readText("bestScore")),
    );
    writeText(KEYS.bestScore, migratedBest);

    const legacyLevels = readJson("levels", null);
    const starsByLevel = getLevelStars();
    const scoresByLevel = getLevelScores();
    let unlockedLevel = getUnlockedLevel();

    if (Array.isArray(legacyLevels)) {
      legacyLevels.forEach(function (entry, index) {
        if (!entry || typeof entry !== "object") return;

        const level = clampLevel(
          typeof entry.id === "undefined" ? index + 1 : entry.id,
        );
        const stars = normalizeStars(entry.stars);
        const score = Math.max(
          normalizeScore(entry.score),
          normalizeScore(entry.bestScore),
          normalizeScore(entry.highScore),
        );

        if (entry.unlocked === true) {
          unlockedLevel = Math.max(unlockedLevel, level);
        }
        if (stars > 0) {
          unlockedLevel = Math.max(
            unlockedLevel,
            Math.min(TOTAL_LEVELS, level + 1),
          );
          starsByLevel[level] = Math.max(starsByLevel[level] || 0, stars);
        }
        if (score > 0) {
          scoresByLevel[level] = Math.max(scoresByLevel[level] || 0, score);
        }
      });
    }

    writeText(KEYS.unlockedLevel, clampLevel(unlockedLevel));
    writeJson(KEYS.levelStars, starsByLevel);
    writeJson(KEYS.levelScores, scoresByLevel);

    const settings = getSettings();
    writeJson(KEYS.settings, settings);
    Object.keys(settings).forEach(function (name) {
      writeText(name, settings[name]);
    });
  }

  migrateLegacyData();
  applyDocumentLanguage();
  setupBackButton();

  window.BlockMakerApp = Object.freeze({
    TOTAL_LEVELS: TOTAL_LEVELS,
    ROUTES: ROUTES,
    SUPPORTED_LANGUAGES: SUPPORTED_LANGUAGES,
    clampLevel: clampLevel,
    buildUrl: buildUrl,
    navigate: navigate,
    getBestScore: getBestScore,
    getUnlockedLevel: getUnlockedLevel,
    getLevelStars: getLevelStars,
    getLevelScores: getLevelScores,
    getLastLevel: getLastLevel,
    setLastLevel: setLastLevel,
    recordWin: recordWin,
    recordLoss: recordLoss,
    getSettings: getSettings,
    setSetting: setSetting,
    getLanguage: getLanguage,
    setLanguage: setLanguage,
    getLocale: getLocale,
    formatNumber: formatNumber,
    t: translate,
  });
})(window);
