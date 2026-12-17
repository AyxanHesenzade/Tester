(() => {
    "use strict";

    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    const app = window.BlockMakerApp;

    if (!app) {
        throw new Error("BlockMakerApp must be loaded before levels.js");
    }

    const TOTAL_LEVELS = Math.max(1, Number(app.TOTAL_LEVELS) || 100);
    const TAP_DISTANCE = 9;
    const TAP_DURATION = 750;

    let W = 0;
    let H = 0;
    let pulse = 0;
    let scroll = 0;
    let maxScroll = 0;
    let levelData = [];
    let levelRects = [];
    let pointer = null;
    let currentLanguage = app.getLanguage();

    function uiText(key, parameters) {
        return app.t(key, parameters, currentLanguage);
    }

    function applyLanguage() {
        currentLanguage = app.getLanguage();
        document.title = uiText("levels.documentTitle");
        canvas.setAttribute("role", "application");
        canvas.setAttribute("aria-label", uiText("levels.aria"));
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function safeCall(method, ...args) {
        if (typeof method !== "function") {
            return undefined;
        }

        try {
            return method.apply(app, args);
        } catch (error) {
            console.warn("Could not read level progress:", error);
            return undefined;
        }
    }

    function valueForLevel(source, level) {
        if (Array.isArray(source)) {
            const index = source.length > TOTAL_LEVELS ? level : level - 1;
            return source[index];
        }

        if (source && typeof source === "object") {
            return source[level] ?? source[String(level)];
        }

        return undefined;
    }

    function readLevelValue(method, snapshot, level, fallback) {
        let value = valueForLevel(snapshot, level);

        const hasCollectionSnapshot = (
            Array.isArray(snapshot) ||
            (snapshot && typeof snapshot === "object")
        );

        if (
            value === undefined &&
            !hasCollectionSnapshot &&
            typeof method === "function" &&
            method.length > 0
        ) {
            value = safeCall(method, level);
        }

        const numericValue = Number(value);
        return Number.isFinite(numericValue) ? numericValue : fallback;
    }

    function syncLevelData() {
        const unlockedLevel = clamp(
            Math.floor(Number(safeCall(app.getUnlockedLevel)) || 1),
            1,
            TOTAL_LEVELS
        );
        const starsSnapshot = safeCall(app.getLevelStars);
        const scoresSnapshot = safeCall(app.getLevelScores);

        levelData = Array.from({ length: TOTAL_LEVELS }, (_, index) => {
            const id = index + 1;

            return {
                id,
                unlocked: id <= unlockedLevel,
                stars: clamp(
                    Math.floor(readLevelValue(app.getLevelStars, starsSnapshot, id, 0)),
                    0,
                    3
                ),
                score: Math.max(
                    0,
                    Math.floor(readLevelValue(app.getLevelScores, scoresSnapshot, id, 0))
                )
            };
        });

        updateLayout();
    }

    function resize() {
        W = Math.max(1, window.innerWidth);
        H = Math.max(1, window.innerHeight);

        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * pixelRatio);
        canvas.height = Math.round(H * pixelRatio);
        canvas.style.width = `${W}px`;
        canvas.style.height = `${H}px`;
        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        updateLayout();
    }

    function getGridLayout() {
        const columns = 3;
        const sidePadding = clamp(W * 0.055, 16, 32);
        const gap = clamp(W * 0.05, 14, 35);
        const availableWidth = W - sidePadding * 2 - gap * (columns - 1);
        const size = clamp(Math.floor(availableWidth / columns), 60, 100);
        const gridWidth = columns * size + (columns - 1) * gap;

        return {
            columns,
            gap,
            size,
            startX: (W - gridWidth) / 2,
            startY: 160,
            rowGap: clamp(size * 0.35, 30, 38)
        };
    }

    function getBackRect() {
        const width = Math.min(220, W - 32);

        return {
            x: (W - width) / 2,
            y: H - 85,
            width,
            height: 55,
            radius: 18
        };
    }

    function getContentViewportBottom() {
        return Math.max(0, getBackRect().y - 18);
    }

    function updateLayout() {
        if (!W || !H) {
            return;
        }

        const layout = getGridLayout();
        levelRects = levelData.map((level, index) => {
            const col = index % layout.columns;
            const row = Math.floor(index / layout.columns);

            return {
                level,
                x: layout.startX + col * (layout.size + layout.gap),
                y: layout.startY + row * (layout.size + layout.rowGap),
                width: layout.size,
                height: layout.size
            };
        });

        const finalRect = levelRects[levelRects.length - 1];
        const contentBottom = finalRect
            ? finalRect.y + finalRect.height + 28
            : layout.startY;
        const visibleContentBottom = Math.max(120, getContentViewportBottom());

        maxScroll = Math.max(0, contentBottom - visibleContentBottom);
        scroll = clamp(scroll, 0, maxScroll);
    }

    function drawBackground() {
        const gradient = ctx.createLinearGradient(0, 0, 0, H);
        gradient.addColorStop(0, "#171735");
        gradient.addColorStop(1, "#050508");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);
    }

    function drawTitle() {
        ctx.textAlign = "center";
        ctx.shadowColor = "#00d9ff";
        ctx.shadowBlur = 20 + Math.sin(pulse) * 5;
        ctx.fillStyle = "white";
        ctx.font = `bold ${clamp(W * 0.105, 34, 42)}px Arial`;
        ctx.fillText(uiText("levels.title"), W / 2, 90);
        ctx.shadowBlur = 0;
    }

    function drawStars(cx, cy, count, scale) {
        const positions = [-25, 0, 25];

        positions.forEach((offset, index) => {
            const filled = index < count;
            ctx.font = `${Math.round(20 * scale)}px Arial`;
            ctx.textAlign = "center";
            ctx.shadowColor = filled ? "#ffcc00" : "transparent";
            ctx.shadowBlur = filled ? 10 : 0;
            ctx.fillStyle = filled ? "#ffcc00" : "#555";
            ctx.fillText(filled ? "★" : "☆", cx + offset * scale, cy);
        });

        ctx.shadowBlur = 0;
    }

    function drawLevelCard(rect) {
        const { level, x, y, width: size } = rect;
        const scale = size / 100;
        const color = level.unlocked ? "#00d9ff" : "#333";
        const gradient = ctx.createLinearGradient(x, y, x + size, y + size);

        gradient.addColorStop(0, "#ffffff");
        gradient.addColorStop(0.3, color);
        gradient.addColorStop(1, "#111");
        ctx.fillStyle = level.unlocked ? gradient : "#222";

        if (level.unlocked) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 18 + Math.sin(pulse) * 5;
        }

        ctx.beginPath();
        ctx.roundRect(x, y, size, size, Math.max(13, 18 * scale));
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.textAlign = "center";
        ctx.fillStyle = "white";

        if (level.unlocked) {
            ctx.font = `bold ${Math.round(30 * scale)}px Arial`;
            ctx.fillText(
                app.formatNumber(level.id, currentLanguage),
                x + size / 2,
                y + size * 0.47
            );
        } else {
            ctx.font = `${Math.round(25 * scale)}px Arial`;
            ctx.fillText("🔒", x + size / 2, y + size * 0.5);
        }

        drawStars(
            x + size / 2,
            y + size * 0.82,
            level.unlocked ? level.stars : 0,
            scale
        );
    }

    function drawLevels() {
        const visibleTop = scroll;
        const visibleBottom = scroll + getContentViewportBottom();

        levelRects.forEach(rect => {
            if (
                rect.y + rect.height >= visibleTop &&
                rect.y <= visibleBottom
            ) {
                drawLevelCard(rect);
            }
        });
    }

    function drawScrollBar() {
        if (maxScroll <= 0) {
            return;
        }

        const top = 125;
        const bottom = getContentViewportBottom();
        const trackHeight = Math.max(40, bottom - top);
        const thumbHeight = Math.max(34, trackHeight * (H / (H + maxScroll)));
        const progress = scroll / maxScroll;
        const x = W - 7;

        ctx.fillStyle = "rgba(255,255,255,0.10)";
        ctx.fillRect(x, top, 3, trackHeight);
        ctx.fillStyle = "rgba(0,217,255,0.65)";
        ctx.fillRect(x, top + (trackHeight - thumbHeight) * progress, 3, thumbHeight);
    }

    function drawBack() {
        const rect = getBackRect();

        const fade = ctx.createLinearGradient(0, rect.y - 35, 0, H);
        fade.addColorStop(0, "rgba(5,5,8,0)");
        fade.addColorStop(0.42, "rgba(5,5,8,0.94)");
        ctx.fillStyle = fade;
        ctx.fillRect(0, rect.y - 35, W, H - rect.y + 35);

        ctx.shadowColor = "#00d9ff";
        ctx.shadowBlur = 15;
        ctx.fillStyle = "#00d9ff";
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.width, rect.height, rect.radius);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.font = "bold 22px Arial";
        ctx.fillText(
            uiText("common.back"),
            rect.x + rect.width / 2,
            rect.y + 36
        );
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        pulse += 0.04;

        drawBackground();

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, getContentViewportBottom());
        ctx.clip();
        ctx.translate(0, -scroll);
        drawTitle();
        drawLevels();
        ctx.restore();

        drawScrollBar();
        drawBack();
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

    function eventPoint(event) {
        const bounds = canvas.getBoundingClientRect();

        return {
            x: (event.clientX - bounds.left) * (W / bounds.width),
            y: (event.clientY - bounds.top) * (H / bounds.height)
        };
    }

    function levelAt(x, contentY) {
        return levelRects.find(rect => contains(rect, x, contentY)) || null;
    }

    function onPointerDown(event) {
        if (pointer || (event.button !== undefined && event.button !== 0)) {
            return;
        }

        const point = eventPoint(event);
        const backRect = getBackRect();
        const onBack = contains(backRect, point.x, point.y);
        const levelRect = (
            onBack || point.y > getContentViewportBottom()
                ? null
                : levelAt(point.x, point.y + scroll)
        );

        pointer = {
            id: event.pointerId,
            startX: point.x,
            startY: point.y,
            startScroll: scroll,
            startedAt: performance.now(),
            dragged: false,
            target: onBack ? { type: "back" } : (
                levelRect ? { type: "level", id: levelRect.level.id } : null
            )
        };

        canvas.setPointerCapture?.(event.pointerId);
    }

    function onPointerMove(event) {
        if (!pointer || pointer.id !== event.pointerId) {
            return;
        }

        const point = eventPoint(event);
        const distance = Math.hypot(
            point.x - pointer.startX,
            point.y - pointer.startY
        );

        if (distance > TAP_DISTANCE) {
            pointer.dragged = true;
        }

        if (pointer.dragged && pointer.target?.type !== "back") {
            scroll = clamp(
                pointer.startScroll + pointer.startY - point.y,
                0,
                maxScroll
            );
        }
    }

    function finishPointer(event, cancelled) {
        if (!pointer || pointer.id !== event.pointerId) {
            return;
        }

        const currentPointer = pointer;
        const point = eventPoint(event);
        pointer = null;

        if (canvas.hasPointerCapture?.(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
        }

        const isTap = (
            !cancelled &&
            !currentPointer.dragged &&
            performance.now() - currentPointer.startedAt <= TAP_DURATION
        );

        if (!isTap || !currentPointer.target) {
            return;
        }

        if (
            currentPointer.target.type === "back" &&
            contains(getBackRect(), point.x, point.y)
        ) {
            app.navigate("home");
            return;
        }

        if (currentPointer.target.type === "level") {
            const rect = point.y <= getContentViewportBottom()
                ? levelAt(point.x, point.y + scroll)
                : null;
            const level = levelData[currentPointer.target.id - 1];

            if (
                rect &&
                rect.level.id === currentPointer.target.id &&
                level?.unlocked
            ) {
                app.navigate("game", { level: level.id, entry: "new" });
            }
        }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", event => finishPointer(event, false));
    canvas.addEventListener("pointercancel", event => finishPointer(event, true));
    canvas.addEventListener("wheel", event => {
        scroll = clamp(scroll + event.deltaY, 0, maxScroll);
        event.preventDefault();
    }, { passive: false });

    window.addEventListener("resize", resize);
    window.addEventListener("pageshow", syncLevelData);
    window.addEventListener("focus", syncLevelData);
    document.addEventListener("blockmaker:languagechange", applyLanguage);
    window.addEventListener("keydown", event => {
        if (event.key === "Escape" || event.key === "Backspace") {
            event.preventDefault();
            app.navigate("home");
        }
    });
    applyLanguage();
    resize();
    syncLevelData();
    draw();
})();
