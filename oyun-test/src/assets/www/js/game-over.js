"use strict";

const app = window.BlockMakerApp;
const params = new URLSearchParams(window.location.search);

function toNonNegativeInteger(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return fallback;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(number));
}

const level = app.clampLevel(params.get("level") || 1);
const score = toNonNegativeInteger(params.get("score"));
const reason = params.get("reason") === "nomoves" ? "nomoves" : "moves";

app.setLastLevel(level);

function applyLanguage() {
  document.title = app.t("gameOver.documentTitle");
  document.getElementById("resultCard").setAttribute(
    "aria-label",
    app.t("gameOver.aria"),
  );
  document.getElementById("resultTitle").textContent =
    app.t("gameOver.title");
  document.getElementById("levelLabel").textContent = app.t("common.level");
  document.getElementById("scoreLabel").textContent = app.t("common.score");
  document.getElementById("level").textContent = app.formatNumber(level);
  document.getElementById("score").textContent = app.formatNumber(score);
  document.getElementById("reason").textContent = app.t(
    reason === "nomoves" ? "game.noMoves" : "game.outOfMoves",
  );
  document.getElementById("best").textContent = app.t("gameOver.best", {
    score: app.formatNumber(app.getBestScore()),
  });

  const starsElement = document.getElementById("stars");
  starsElement.textContent = "☆☆☆";
  starsElement.setAttribute("aria-label", app.t("gameOver.starsAria"));

  document.getElementById("retryButton").textContent =
    app.t("gameOver.retry");
  document.getElementById("levelsButton").textContent =
    app.t("gameOver.levels");
}

applyLanguage();
document.addEventListener("blockmaker:languagechange", applyLanguage);
window.addEventListener("pageshow", applyLanguage);

function restartLevel() {
  app.navigate("game", { level, entry: "retry" });
}

function openLevels() {
  app.navigate("levels");
}

document
  .getElementById("retryButton")
  .addEventListener("click", restartLevel);
document.getElementById("levelsButton").addEventListener("click", openLevels);
