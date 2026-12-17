(function initializeStartupSplash(window) {
    "use strict";

    const document = window.document;
    const splash = document.getElementById("startup-splash");
    const splashImage = document.getElementById("startup-splash-image");

    if (!splash) {
        return;
    }

    const STORAGE_KEY = "blockMaker.startupSplashShown";
    const MINIMUM_VISIBLE_MS = 1800;
    const MAXIMUM_WAIT_MS = 7000;
    const FADE_DURATION_MS = 420;

    let wasAlreadyShown = false;

    try {
        wasAlreadyShown = window.sessionStorage.getItem(STORAGE_KEY) === "true";
    } catch {
        // Storage can be unavailable in restricted WebViews; the splash still works.
    }

    if (wasAlreadyShown) {
        splash.hidden = true;
        return;
    }

    try {
        window.sessionStorage.setItem(STORAGE_KEY, "true");
    } catch {
        // A storage failure must never prevent the app from starting.
    }

    let deviceIsReady = !window.cordova;
    let imageIsReady = false;
    let minimumTimeElapsed = false;
    let dismissed = false;
    let minimumTimer = null;
    let failSafeTimer = null;

    function clearStartupTimers() {
        if (minimumTimer !== null) {
            window.clearTimeout(minimumTimer);
            minimumTimer = null;
        }

        if (failSafeTimer !== null) {
            window.clearTimeout(failSafeTimer);
            failSafeTimer = null;
        }
    }

    function dismissSplash(skipAnimation) {
        if (dismissed) {
            return;
        }

        dismissed = true;
        clearStartupTimers();

        const reduceMotion =
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (skipAnimation || reduceMotion) {
            splash.hidden = true;
            return;
        }

        splash.classList.add("is-hiding");
        window.setTimeout(function finishSplashFade() {
            splash.hidden = true;
        }, FADE_DURATION_MS);
    }

    function dismissWhenReady() {
        if (deviceIsReady && imageIsReady && minimumTimeElapsed) {
            dismissSplash(false);
        }
    }

    if (deviceIsReady) {
        dismissWhenReady();
    } else {
        document.addEventListener("deviceready", function onDeviceReady() {
            deviceIsReady = true;
            dismissWhenReady();
        }, { once: true });
    }

    minimumTimer = window.setTimeout(function onMinimumTimeElapsed() {
        minimumTimer = null;
        minimumTimeElapsed = true;
        dismissWhenReady();
    }, MINIMUM_VISIBLE_MS);

    failSafeTimer = window.setTimeout(function onStartupTimeout() {
        failSafeTimer = null;
        dismissSplash(true);
    }, MAXIMUM_WAIT_MS);

    if (!splashImage) {
        dismissSplash(true);
    } else if (splashImage.complete) {
        if (splashImage.naturalWidth > 0) {
            imageIsReady = true;
            dismissWhenReady();
        } else {
            dismissSplash(true);
        }
    } else {
        splashImage.addEventListener("load", function onSplashImageLoad() {
            imageIsReady = true;
            dismissWhenReady();
        }, { once: true });

        splashImage.addEventListener("error", function onSplashImageError() {
            dismissSplash(true);
        }, { once: true });
    }
}(window));
