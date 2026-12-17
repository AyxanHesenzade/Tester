"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const app = window.BlockMakerApp;
const privacyOptionsButton = document.getElementById(
  "privacy-options-button",
);
const privacyOptionsStatus = document.getElementById(
  "privacy-options-status",
);

let W;
let H;
let privacyTitle;
let privacyLines;
let backLabel;
let contentBottom = 980;
let privacyOptionsFailed = false;
let privacyRefreshToken = 0;
let scrollY = 0;

function applyLanguage() {
  document.title = app.t("privacy.documentTitle");
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", app.t("privacy.aria"));
  privacyTitle = app.t("privacy.title");
  privacyLines = app.t("privacy.lines");
  backLabel = app.t("common.back");
  privacyOptionsButton.textContent = app.t("privacy.manageAds");
  privacyOptionsButton.setAttribute(
    "aria-label",
    app.t("privacy.manageAds"),
  );
  privacyOptionsStatus.textContent = privacyOptionsFailed
    ? app.t("privacy.manageAdsUnavailable")
    : "";
}

applyLanguage();
document.addEventListener("blockmaker:languagechange", applyLanguage);

async function updatePrivacyOptions(options) {
  const refreshToken = ++privacyRefreshToken;
  const ads = window.BlockMakerAds;

  if (
    !ads ||
    typeof ads.isPrivacyOptionsRequired !== "function"
  ) {
    privacyOptionsButton.hidden = true;
    return;
  }

  if (
    options &&
    options.refresh === true &&
    typeof ads.refreshPrivacyOptions === "function"
  ) {
    try {
      await ads.refreshPrivacyOptions();
    } catch (error) {
      // The service remains fail-open when Cordova or UMP is unavailable.
    }
  }

  let required = false;
  try {
    required = Boolean(
      await Promise.resolve(ads.isPrivacyOptionsRequired()),
    );
  } catch (error) {
    required = false;
  }

  if (refreshToken !== privacyRefreshToken) return;
  privacyOptionsButton.hidden = !required;
  if (!required) {
    privacyOptionsButton.disabled = false;
    privacyOptionsFailed = false;
    privacyOptionsStatus.textContent = "";
  }
}

privacyOptionsButton.addEventListener("click", async function () {
  const ads = window.BlockMakerAds;
  if (!ads || typeof ads.showPrivacyOptions !== "function") {
    privacyOptionsFailed = true;
    privacyOptionsStatus.textContent = app.t(
      "privacy.manageAdsUnavailable",
    );
    return;
  }

  privacyOptionsButton.disabled = true;
  privacyOptionsFailed = false;
  privacyOptionsStatus.textContent = "";

  try {
    const result = await ads.showPrivacyOptions();
    if (!result || result.shown !== true) {
      privacyOptionsFailed = true;
      privacyOptionsStatus.textContent = app.t(
        "privacy.manageAdsUnavailable",
      );
    }
  } catch (error) {
    privacyOptionsFailed = true;
    privacyOptionsStatus.textContent = app.t(
      "privacy.manageAdsUnavailable",
    );
  } finally {
    privacyOptionsButton.disabled = false;
    await updatePrivacyOptions();
  }
});

document.addEventListener(
  "blockmaker:privacyoptionschange",
  function () {
    void updatePrivacyOptions();
  },
);
document.addEventListener("blockmaker:adstatuschange", function () {
  void updatePrivacyOptions();
});
window.addEventListener("pageshow", function () {
  applyLanguage();
  void updatePrivacyOptions({ refresh: true });
});

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
  scrollY = Math.min(scrollY, getMaximumScroll());
}

resize();
window.onresize = resize;

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawBackground();

  ctx.save();
  ctx.translate(0, -scrollY);
  drawContent();
  ctx.restore();

  drawBackButton();
  requestAnimationFrame(draw);
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#18182b");
  gradient.addColorStop(1, "#080810");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

function fitFont(lines, weight, maximum, minimum, maxWidth) {
  const textLines = lines.filter(Boolean);
  let size = maximum;

  while (size > minimum) {
    ctx.font = `${weight} ${size}px Arial`;
    if (
      textLines.every(function (text) {
        return ctx.measureText(text).width <= maxWidth;
      })
    ) {
      break;
    }
    size -= 1;
  }

  return `${weight} ${size}px Arial`;
}

function drawContent() {
  ctx.textAlign = "center";
  ctx.shadowColor = "#00d9ff";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "white";
  ctx.font = fitFont(
    [privacyTitle],
    "bold",
    30,
    12,
    Math.max(120, W - 40),
  );
  ctx.fillText(privacyTitle, W / 2, 90);
  ctx.shadowBlur = 0;

  const cardWidth = Math.min(360, W - 24);
  const cardLeft = (W - cardWidth) / 2;
  const lineHeight = 30;
  const cardHeight = Math.max(
    850,
    privacyLines.length * lineHeight + 100,
  );
  contentBottom = 130 + cardHeight;

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.roundRect(cardLeft, 130, cardWidth, cardHeight, 25);
  ctx.fill();

  const textInset = Math.min(30, cardWidth * 0.08);
  const x = cardLeft + textInset;
  const textWidth = cardWidth - textInset * 2;
  const headings = privacyLines.filter(function (text) {
    return /^\d+\./.test(text);
  });
  const paragraphs = privacyLines.filter(function (text) {
    return text && !/^\d+\./.test(text);
  });
  const headingFont = fitFont(headings, "bold", 18, 13, textWidth);
  const paragraphFont = fitFont(paragraphs, "normal", 16, 12, textWidth);

  ctx.textAlign = "left";
  let y = 180;

  privacyLines.forEach(function (text) {
    if (/^\d+\./.test(text)) {
      ctx.fillStyle = "white";
      ctx.font = headingFont;
    } else {
      ctx.fillStyle = "#bbb";
      ctx.font = paragraphFont;
    }

    ctx.fillText(text, x, y);
    y += lineHeight;
  });
}

function drawBackButton() {
  const y = H - 70;

  ctx.fillStyle = "#00d9ff";
  ctx.beginPath();
  ctx.roundRect(W / 2 - 120, y - 30, 240, 60, 18);
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.font = fitFont([backLabel], "bold", 22, 14, 210);
  ctx.fillText(backLabel, W / 2, y + 8);
}

canvas.addEventListener("pointermove", function (event) {
  if (event.buttons) {
    scrollY -= event.movementY;
    scrollY = Math.max(0, Math.min(scrollY, getMaximumScroll()));
  }
});

function getMaximumScroll() {
  const overlayTop = privacyOptionsButton.hidden ? H - 115 : H - 180;
  return Math.max(0, contentBottom - overlayTop + 24);
}

canvas.addEventListener("pointerdown", function (event) {
  const x = event.clientX;
  const y = event.clientY;

  if (
    x > W / 2 - 120 &&
    x < W / 2 + 120 &&
    y > H - 100
  ) {
    app.navigate("home");
  }
});

void updatePrivacyOptions();
draw();
