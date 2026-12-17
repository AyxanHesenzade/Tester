(() => {
    "use strict";

    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    const app = window.BlockMakerApp;
    const languageControls = document.getElementById("language-controls");
    const languageButtons = Array.from(
        languageControls.querySelectorAll("[data-language]")
    );

    if (!app) {
        throw new Error("BlockMakerApp must be loaded before settings.js");
    }

    const LAYOUT_WIDTH = 340;
    const LAYOUT_HEIGHT = 620;
    const LAYOUT_PADDING = 8;
    const LANGUAGES = app.SUPPORTED_LANGUAGES || ["ENG", "AZE", "RUS"];

    let W = 0;
    let H = 0;
    let layoutScale = 1;
    let layoutOffsetY = 0;
    let pulse = 0;

    const savedSettings = app.getSettings();
    let currentLanguage = app.getLanguage();
    let sound = savedSettings.sound;
    let music = savedSettings.music;
    let vibration = savedSettings.vibration;
    let language = currentLanguage;

    function uiText(key, parameters) {
        return app.t(key, parameters, currentLanguage);
    }

    function updateLayout() {
        const widthScale = (W - LAYOUT_PADDING * 2) / LAYOUT_WIDTH;
        const heightScale = (H - LAYOUT_PADDING * 2) / LAYOUT_HEIGHT;

        layoutScale = Math.max(
            0.1,
            Math.min(1, widthScale, heightScale)
        );

        const heightIsConstrained = (
            heightScale < 1 &&
            heightScale <= widthScale
        );

        layoutOffsetY = heightIsConstrained
            ? Math.max(
                LAYOUT_PADDING,
                (H - LAYOUT_HEIGHT * layoutScale) / 2
            )
            : 0;
    }

    function beginLayout() {
        ctx.save();
        ctx.translate(W / 2, layoutOffsetY);
        ctx.scale(layoutScale, layoutScale);
        ctx.translate(-W / 2, 0);
    }

    function getLayoutPoint(event) {
        return {
            x: W / 2 + (event.clientX - W / 2) / layoutScale,
            y: (event.clientY - layoutOffsetY) / layoutScale
        };
    }

    function resize() {
        W = canvas.width = window.innerWidth;
        H = canvas.height = window.innerHeight;
        updateLayout();
    }

    function applyLanguage() {
        currentLanguage = app.getLanguage();
        language = currentLanguage;
        document.title = uiText("settings.documentTitle");
        canvas.setAttribute("role", "application");
        canvas.setAttribute("aria-label", uiText("settings.aria"));
        languageControls.setAttribute(
            "aria-label",
            uiText("settings.language")
        );
        languageButtons.forEach(button => {
            const code = button.dataset.language;
            const label = uiText(`settings.language.${code}`);
            const selected = code === language;

            button.textContent = label;
            button.setAttribute("aria-label", label);
            button.setAttribute("aria-checked", String(selected));
            button.tabIndex = selected ? 0 : -1;
        });
    }

    function drawBackground() {
        const gradient = ctx.createLinearGradient(0, 0, 0, H);
        gradient.addColorStop(0, "#18182b");
        gradient.addColorStop(1, "#080810");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);
    }

    function drawToggle(y, title, state) {
        ctx.textAlign = "left";
        ctx.font = "20px Arial";
        ctx.fillStyle = "white";
        ctx.fillText(title, W / 2 - 130, y);

        ctx.fillStyle = state ? "#00ff88" : "#555";
        ctx.beginPath();
        ctx.roundRect(W / 2 + 55, y - 25, 65, 35, 18);
        ctx.fill();

        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(
            state ? W / 2 + 100 : W / 2 + 75,
            y - 8,
            13,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    function getLanguageRects() {
        const width = 82;
        const height = 48;
        const gap = 12;
        const totalWidth = LANGUAGES.length * width +
            (LANGUAGES.length - 1) * gap;
        const startX = W / 2 - totalWidth / 2;

        return LANGUAGES.map((code, index) => ({
            code,
            x: startX + index * (width + gap),
            y: 420,
            width,
            height
        }));
    }

    function drawLanguageOption(rect) {
        const selected = rect.code === language;

        ctx.fillStyle = selected
            ? "#9b59ff"
            : "rgba(255,255,255,0.10)";
        ctx.shadowColor = selected ? "#9b59ff" : "transparent";
        ctx.shadowBlur = selected ? 12 : 0;
        ctx.beginPath();
        ctx.roundRect(
            rect.x,
            rect.y,
            rect.width,
            rect.height,
            14
        );
        ctx.fill();
        ctx.shadowBlur = 0;

        if (selected) {
            ctx.strokeStyle = "rgba(255,255,255,0.75)";
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.font = "bold 18px Arial";
        ctx.fillText(
            uiText(`settings.language.${rect.code}`),
            rect.x + rect.width / 2,
            rect.y + 31
        );
    }

    function drawButton(x, y, width, height, text, color) {
        const gradient = ctx.createLinearGradient(
            x - width / 2,
            y - height / 2,
            x + width / 2,
            y + height / 2
        );
        gradient.addColorStop(0, "#fff");
        gradient.addColorStop(0.25, color);
        gradient.addColorStop(1, "#222");

        ctx.fillStyle = gradient;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(
            x - width / 2,
            y - height / 2,
            width,
            height,
            18
        );
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.font = "bold 20px Arial";
        ctx.fillText(text, x, y + 7);
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        drawBackground();
        beginLayout();
        pulse += 0.04;

        ctx.textAlign = "center";
        ctx.shadowColor = "#9b59ff";
        ctx.shadowBlur = 20 + Math.sin(pulse) * 5;
        ctx.fillStyle = "white";
        ctx.font = "bold 40px Arial";
        ctx.fillText(uiText("settings.title"), W / 2, 90);
        ctx.shadowBlur = 0;

        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.beginPath();
        ctx.roundRect(W / 2 - 160, 130, 320, 380, 25);
        ctx.fill();

        drawToggle(190, uiText("settings.sound"), sound);
        drawToggle(255, uiText("settings.music"), music);
        drawToggle(320, uiText("settings.vibration"), vibration);

        ctx.fillStyle = "#cfcfe8";
        ctx.textAlign = "center";
        ctx.font = "bold 19px Arial";
        ctx.fillText(uiText("settings.language"), W / 2, 390);
        getLanguageRects().forEach(drawLanguageOption);

        drawButton(
            W / 2,
            575,
            220,
            55,
            uiText("common.back"),
            "#00d9ff"
        );

        ctx.restore();
        requestAnimationFrame(draw);
    }

    function contains(rect, x, y) {
        return (
            x >= rect.x &&
            x <= rect.x + rect.width &&
            y >= rect.y &&
            y <= rect.y + rect.height
        );
    }

    function selectLanguage(code) {
        language = app.setLanguage(code);
        applyLanguage();
    }

    canvas.addEventListener("pointerdown", event => {
        const point = getLayoutPoint(event);
        const x = point.x;
        const y = point.y;

        if (y > 155 && y < 220) {
            sound = !sound;
            app.setSetting("sound", sound);
            return;
        }

        if (y > 220 && y < 285) {
            music = !music;
            app.setSetting("music", music);
            return;
        }

        if (y > 285 && y < 350) {
            vibration = !vibration;
            app.setSetting("vibration", vibration);
            return;
        }

        const selectedLanguage = getLanguageRects().find(rect =>
            contains(rect, x, y)
        );

        if (selectedLanguage) {
            selectLanguage(selectedLanguage.code);
            return;
        }

        if (
            x > W / 2 - 110 &&
            x < W / 2 + 110 &&
            y > 545 &&
            y < 605
        ) {
            app.navigate("home");
        }
    });

    languageButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectLanguage(button.dataset.language);
        });
        button.addEventListener("keydown", event => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
                event.key
            )) {
                return;
            }

            event.preventDefault();
            const direction = (
                event.key === "ArrowLeft" ||
                event.key === "ArrowUp"
            ) ? -1 : 1;
            const currentIndex = LANGUAGES.indexOf(button.dataset.language);
            const nextIndex = (
                currentIndex + direction + LANGUAGES.length
            ) % LANGUAGES.length;
            const nextButton = languageButtons.find(item =>
                item.dataset.language === LANGUAGES[nextIndex]
            );

            selectLanguage(LANGUAGES[nextIndex]);
            nextButton?.focus();
        });
    });

    document.addEventListener("blockmaker:languagechange", applyLanguage);
    window.addEventListener("pageshow", () => {
        const currentSettings = app.getSettings();
        sound = currentSettings.sound;
        music = currentSettings.music;
        vibration = currentSettings.vibration;
        applyLanguage();
    });
    window.addEventListener("resize", resize);

    resize();
    applyLanguage();
    draw();
})();
