(() => {
  "use strict";

  const app = window.BlockMakerApp;
  const status = document.getElementById("levelEntryStatus");
  const statusText = document.getElementById("levelEntryStatusText");
  const params = new URLSearchParams(window.location.search);
  let gameStarted = false;

  if (!app) {
    throw new Error("BlockMakerApp must be loaded before level-entry.js");
  }

  const requestedLevel = params.get("level") || 1;
  const unlockedLevel = app.clampLevel(app.getUnlockedLevel());
  const level = Math.min(app.clampLevel(requestedLevel), unlockedLevel);
  const entry = params.get("entry") === "retry" ? "retry" : "new";

  function applyLanguage() {
    if (statusText) {
      statusText.textContent = app.t("ads.preparingLevel");
    }
  }

  function startGame() {
    if (
      gameStarted ||
      window.__blockMakerGameScriptRequested === true
    ) {
      return;
    }

    gameStarted = true;
    window.__blockMakerGameScriptRequested = true;

    if (status) {
      status.hidden = true;
    }

    const script = document.createElement("script");
    script.src = "./js/game.js";
    script.async = false;
    script.dataset.blockMakerGame = "true";
    document.body.appendChild(script);
  }

  async function enterLevel() {
    const ads = window.BlockMakerAds;

    if (ads && typeof ads.beforeLevel === "function") {
      try {
        await ads.beforeLevel({ level, entry });
      } catch (error) {
        console.warn("Level ad was skipped:", error);
      }
    }

    startGame();
  }

  applyLanguage();
  document.addEventListener("blockmaker:languagechange", applyLanguage);
  void enterLevel();
})();
