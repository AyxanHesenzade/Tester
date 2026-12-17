"use strict";

const app = window.BlockMakerApp;
const params = new URLSearchParams(window.location.search);

function toNonNegativeInteger(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return fallback;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(number));
}

function toStarCount(value, fallback = 0) {
  return Math.max(0, Math.min(3, toNonNegativeInteger(value, fallback)));
}

const level = app.clampLevel(params.get("level") || 1);
const score = toNonNegativeInteger(params.get("score"));
const savedStars = app.getLevelStars(level);
const stars = params.has("stars")
  ? toStarCount(params.get("stars"), savedStars)
  : savedStars;
const isFinalLevel = level >= app.TOTAL_LEVELS;
const nextLevel = app.clampLevel(level + 1);

app.setLastLevel(level);

function applyLanguage() {
  document.title = app.t("complete.documentTitle");
  document.getElementById("resultCard").setAttribute(
    "aria-label",
    app.t("complete.aria"),
  );
  document.getElementById("level").textContent =
    app.t("common.level") + " " + app.formatNumber(level);
  document.getElementById("resultTitle").textContent =
    app.t("complete.title");
  document.getElementById("subtitle").textContent = app.t(
    isFinalLevel ? "complete.finalSubtitle" : "complete.subtitle",
  );
  document.getElementById("scoreLabel").textContent = app.t("complete.score");
  document.getElementById("starsLabel").textContent = app.t("complete.stars");
  document.getElementById("score").textContent = app.formatNumber(score);
  document.getElementById("starCount").textContent =
    app.formatNumber(stars) + "/" + app.formatNumber(3);

  const starsElement = document.getElementById("stars");
  starsElement.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
  starsElement.setAttribute("aria-label", app.t("complete.starsAria"));

  document.getElementById("nextButton").textContent = app.t(
    isFinalLevel ? "complete.returnToLevels" : "complete.next",
  );
  document.getElementById("retryButton").textContent =
    app.t("complete.retry");
  document.getElementById("levelsButton").textContent =
    app.t("complete.levels");
}

applyLanguage();
document.addEventListener("blockmaker:languagechange", applyLanguage);
window.addEventListener("pageshow", applyLanguage);

function openNext() {
  if (isFinalLevel) {
    app.navigate("levels");
    return;
  }

  app.navigate("game", { level: nextLevel, entry: "new" });
}

function retryLevel() {
  app.navigate("game", { level, entry: "retry" });
}

function openLevels() {
  app.navigate("levels");
}

document.getElementById("nextButton").addEventListener("click", openNext);
document.getElementById("retryButton").addEventListener("click", retryLevel);
document.getElementById("levelsButton").addEventListener("click", openLevels);
