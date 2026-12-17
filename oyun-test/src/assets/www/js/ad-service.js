(function createBlockMakerAdService(window) {
  "use strict";

  const document = window.document;
  const config = window.BlockMakerAdConfig || {};
  const GOOGLE_ANDROID_TEST_INTERSTITIAL_ID =
    "ca-app-pub-3940256099942544/1033173712";
  const STORAGE_KEYS = Object.freeze({
    consentUpdated: "blockMakerAdsConsentUpdated",
    opportunities: "blockMakerAdOpportunities",
    lastShownAt: "blockMakerAdLastShownAt",
  });

  let initializationPromise = null;
  let sdkStartPromise = null;
  let preloadPromise = null;
  let gatePromise = null;
  let interstitial = null;
  let inMemoryOpportunities = 0;
  let inMemoryLastShownAt = 0;

  const state = {
    status: "idle",
    sdkReady: false,
    loaded: false,
    privacyOptionsRequired: false,
    privacyOptionsStatus: "Unknown",
    lastReason: "",
  };

  function now() {
    return Date.now();
  }

  function delay(milliseconds) {
    const duration = Math.max(0, Number(milliseconds) || 0);
    if (duration === 0) {
      return Promise.resolve();
    }
    return new Promise(function (resolve) {
      window.setTimeout(resolve, duration);
    });
  }

  function withTimeout(promise, milliseconds, fallbackValue) {
    const duration = Math.max(0, Number(milliseconds) || 0);
    if (duration === 0) {
      return Promise.resolve(promise).catch(function () {
        return fallbackValue;
      });
    }

    return new Promise(function (resolve) {
      let settled = false;
      const timeoutId = window.setTimeout(function () {
        if (!settled) {
          settled = true;
          resolve(fallbackValue);
        }
      }, duration);

      Promise.resolve(promise).then(
        function (value) {
          if (!settled) {
            settled = true;
            window.clearTimeout(timeoutId);
            resolve(value);
          }
        },
        function () {
          if (!settled) {
            settled = true;
            window.clearTimeout(timeoutId);
            resolve(fallbackValue);
          }
        },
      );
    });
  }

  function makeEvent(name, detail) {
    if (typeof window.CustomEvent === "function") {
      return new window.CustomEvent(name, { detail: detail });
    }
    if (document && typeof document.createEvent === "function") {
      const event = document.createEvent("CustomEvent");
      event.initCustomEvent(name, false, false, detail);
      return event;
    }
    return null;
  }

  function dispatch(name, detail) {
    if (!document || typeof document.dispatchEvent !== "function") {
      return;
    }
    const event = makeEvent(name, detail);
    if (event) {
      document.dispatchEvent(event);
    }
  }

  function snapshot() {
    return Object.freeze({
      status: state.status,
      sdkReady: state.sdkReady,
      loaded: state.loaded,
      privacyOptionsRequired: state.privacyOptionsRequired,
      privacyOptionsStatus: state.privacyOptionsStatus,
      testMode: config.testMode === true,
      lastReason: state.lastReason,
    });
  }

  function setStatus(status, reason) {
    state.status = status;
    state.lastReason = reason || "";
    dispatch("blockmaker:adstatuschange", snapshot());
  }

  function readStorage(storage, key, fallbackValue) {
    try {
      if (!storage || typeof storage.getItem !== "function") {
        return fallbackValue;
      }
      const value = storage.getItem(key);
      return value === null ? fallbackValue : value;
    } catch (error) {
      return fallbackValue;
    }
  }

  function writeStorage(storage, key, value) {
    try {
      if (storage && typeof storage.setItem === "function") {
        storage.setItem(key, String(value));
        return true;
      }
    } catch (error) {
      // Storage is optional. The in-memory counters still protect this session.
    }
    return false;
  }

  function readOpportunityCount() {
    const stored = Number(
      readStorage(
        window.sessionStorage,
        STORAGE_KEYS.opportunities,
        inMemoryOpportunities,
      ),
    );
    return Number.isFinite(stored) && stored >= 0
      ? Math.floor(stored)
      : inMemoryOpportunities;
  }

  function setOpportunityCount(value) {
    const normalized = Math.max(0, Math.floor(Number(value) || 0));
    inMemoryOpportunities = normalized;
    writeStorage(
      window.sessionStorage,
      STORAGE_KEYS.opportunities,
      normalized,
    );
  }

  function registerOpportunity() {
    const threshold = Math.max(
      1,
      Math.floor(Number(config.opportunitiesPerAd) || 3),
    );
    const count = Math.min(threshold, readOpportunityCount() + 1);
    setOpportunityCount(count);
    return {
      count: count,
      threshold: threshold,
      due: count >= threshold,
    };
  }

  function readLastShownAt() {
    const stored = Number(
      readStorage(
        window.localStorage,
        STORAGE_KEYS.lastShownAt,
        inMemoryLastShownAt,
      ),
    );
    return Number.isFinite(stored) && stored > 0
      ? stored
      : inMemoryLastShownAt;
  }

  function markShown() {
    const shownAt = now();
    inMemoryLastShownAt = shownAt;
    writeStorage(window.localStorage, STORAGE_KEYS.lastShownAt, shownAt);
    setOpportunityCount(0);
  }

  function hasCooldownElapsed() {
    const minimumInterval = Math.max(
      0,
      Number(config.minimumIntervalMs) || 0,
    );
    return now() - readLastShownAt() >= minimumInterval;
  }

  function getInterstitialId() {
    const testMode = config.testMode === true;
    const configuredId = String(
      testMode
        ? config.testInterstitialId || config.interstitialId || ""
        : config.productionInterstitialId || config.interstitialId || "",
    ).trim();

    if (!configuredId) {
      return "";
    }
    if (!testMode && configuredId === GOOGLE_ANDROID_TEST_INTERSTITIAL_ID) {
      return "";
    }
    return configuredId;
  }

  function isCordovaRuntime() {
    return Boolean(window.cordova && document);
  }

  function waitForDeviceReady() {
    if (!isCordovaRuntime()) {
      return Promise.resolve(false);
    }
    return new Promise(function (resolve) {
      document.addEventListener(
        "deviceready",
        function () {
          resolve(true);
        },
        { once: true },
      );
    });
  }

  function getConsentPlugin() {
    return window.consent;
  }

  function getAdMobPlugin() {
    return window.admob;
  }

  function isPrivacyStatusRequired(status, plugin) {
    if (status === "Required") {
      return true;
    }

    const numericStatus = Number(status);
    if (
      status !== "" &&
      Number.isFinite(numericStatus)
    ) {
      // UMP Android 4.0 enum order is UNKNOWN=0, NOT_REQUIRED=1,
      // REQUIRED=2. The Cordova wrapper currently exposes the native
      // ordinal instead of a stable enum label.
      if (window.cordova?.platformId === "android") {
        return numericStatus === 2;
      }
      return numericStatus === 1;
    }

    return Boolean(
      plugin &&
        plugin.PrivacyOptionsRequirementStatus &&
        status === plugin.PrivacyOptionsRequirementStatus.Required,
    );
  }

  async function refreshPrivacyOptionsRequirement() {
    const plugin = getConsentPlugin();
    let status = "Unknown";
    if (
      plugin &&
      typeof plugin.privacyOptionsRequirementStatus === "function"
    ) {
      try {
        status = await plugin.privacyOptionsRequirementStatus();
      } catch (error) {
        status = "Unknown";
      }
    }

    state.privacyOptionsStatus = String(status);
    state.privacyOptionsRequired = isPrivacyStatusRequired(status, plugin);
    dispatch("blockmaker:privacyoptionschange", {
      required: state.privacyOptionsRequired,
      status: state.privacyOptionsStatus,
    });
    return state.privacyOptionsRequired;
  }

  async function updateConsent() {
    const plugin = getConsentPlugin();
    if (
      !plugin ||
      typeof plugin.requestInfoUpdate !== "function" ||
      typeof plugin.loadAndShowIfRequired !== "function" ||
      typeof plugin.canRequestAds !== "function"
    ) {
      setStatus("unavailable", "consent-plugin-missing");
      return false;
    }

    setStatus("requesting-consent");
    const updatedThisSession =
      readStorage(
        window.sessionStorage,
        STORAGE_KEYS.consentUpdated,
        "false",
      ) === "true";

    if (!updatedThisSession) {
      try {
        await plugin.requestInfoUpdate();
        await plugin.loadAndShowIfRequired();
        writeStorage(
          window.sessionStorage,
          STORAGE_KEYS.consentUpdated,
          "true",
        );
      } catch (error) {
        setStatus("consent-error", "consent-update-failed");
      }
    }

    await refreshPrivacyOptionsRequirement();

    try {
      const canRequestAds = await plugin.canRequestAds();
      if (!canRequestAds) {
        setStatus("consent-blocked", "cannot-request-ads");
      }
      return Boolean(canRequestAds);
    } catch (error) {
      setStatus("consent-error", "consent-status-failed");
      return false;
    }
  }

  async function startSdk() {
    if (state.sdkReady && interstitial) {
      return true;
    }
    if (sdkStartPromise) {
      return sdkStartPromise;
    }

    sdkStartPromise = (async function () {
      const plugin = getAdMobPlugin();
      const adUnitId = getInterstitialId();
      if (
        !plugin ||
        typeof plugin.start !== "function" ||
        typeof plugin.InterstitialAd !== "function"
      ) {
        setStatus("unavailable", "admob-plugin-missing");
        return false;
      }
      if (!adUnitId) {
        setStatus("unavailable", "interstitial-id-missing");
        return false;
      }

      setStatus("starting");
      try {
        await plugin.start();
        interstitial = new plugin.InterstitialAd({
          id: String(
            config.interstitialInstanceId || "level-transition",
          ),
          adUnitId: adUnitId,
        });
        state.sdkReady = true;
        setStatus("ready");
        dispatch("blockmaker:adsready", snapshot());
        return true;
      } catch (error) {
        interstitial = null;
        state.sdkReady = false;
        setStatus("error", "admob-start-failed");
        return false;
      }
    })().finally(function () {
      sdkStartPromise = null;
    });

    return sdkStartPromise;
  }

  function initialize() {
    if (initializationPromise) {
      return initializationPromise;
    }

    initializationPromise = (async function () {
      if (!isCordovaRuntime()) {
        setStatus("unavailable", "not-cordova");
        return false;
      }

      setStatus("waiting-device");
      const deviceReady = await waitForDeviceReady();
      if (!deviceReady) {
        setStatus("unavailable", "device-not-ready");
        return false;
      }

      const canRequestAds = await updateConsent();
      if (!canRequestAds) {
        return false;
      }

      const started = await startSdk();
      if (started) {
        void preload();
      }
      return started;
    })().catch(function () {
      setStatus("error", "initialization-failed");
      return false;
    });

    return initializationPromise;
  }

  function preload() {
    if (preloadPromise) {
      return preloadPromise;
    }

    preloadPromise = (async function () {
      if (!state.sdkReady || !interstitial) {
        return false;
      }

      try {
        const alreadyLoaded = await withTimeout(
          interstitial.isLoaded(),
          config.nativeCallTimeoutMs,
          false,
        );
        if (alreadyLoaded) {
          state.loaded = true;
          setStatus("loaded");
          return true;
        }

        state.loaded = false;
        setStatus("loading");
        await interstitial.load();
        state.loaded = true;
        setStatus("loaded");
        return true;
      } catch (error) {
        state.loaded = false;
        setStatus("load-failed", "ad-not-filled");
        return false;
      }
    })().finally(function () {
      preloadPromise = null;
    });

    return preloadPromise;
  }

  function waitForDismissal() {
    return new Promise(function (resolve) {
      let settled = false;
      let markedAsShown = false;
      const removers = [];
      const dismissalTimeout = Math.max(
        1000,
        Number(config.dismissalTimeoutMs) || 120000,
      );
      const timeoutId = window.setTimeout(function () {
        finish({
          shown: markedAsShown,
          reason: "dismiss-timeout",
        });
      }, dismissalTimeout);

      function cleanup() {
        window.clearTimeout(timeoutId);
        removers.forEach(function (remove) {
          try {
            remove();
          } catch (error) {
            // The plugin listener may already have been removed.
          }
        });
      }

      function markAdAsShown() {
        if (!markedAsShown) {
          markedAsShown = true;
          state.loaded = false;
          markShown();
          setStatus("showing");
        }
      }

      function finish(result) {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        resolve(result);
      }

      try {
        removers.push(
          interstitial.on("show", function () {
            markAdAsShown();
          }),
        );
        removers.push(
          interstitial.on("dismiss", function () {
            markAdAsShown();
            setStatus("dismissed");
            finish({ shown: true, reason: "dismissed" });
          }),
        );
        removers.push(
          interstitial.on("showfail", function () {
            state.loaded = false;
            setStatus("show-failed", "native-show-failed");
            finish({
              shown: markedAsShown,
              reason: "show-failed",
            });
          }),
        );
      } catch (error) {
        finish({ shown: false, reason: "event-listener-failed" });
        return;
      }

      Promise.resolve(interstitial.show()).then(
        function () {
          // `show()` only confirms that native presentation was requested.
          // Impression pacing starts after the plugin emits `show`/`dismiss`.
        },
        function () {
          state.loaded = false;
          setStatus("show-failed", "show-rejected");
          finish({ shown: false, reason: "show-rejected" });
        },
      );
    });
  }

  function skipResult(reason) {
    return Object.freeze({ shown: false, reason: reason });
  }

  function getEntrySkipReason(context) {
    const entry = String((context && context.entry) || "new").toLowerCase();
    const level = Math.max(1, Math.floor(Number(context && context.level) || 1));
    const minimumLevel = Math.max(
      1,
      Math.floor(Number(config.minimumLevel) || 2),
    );

    if (entry === "retry") {
      return "retry";
    }
    if (entry !== "new") {
      return "non-level-entry";
    }
    if (level < minimumLevel) {
      return "first-level";
    }
    return "";
  }

  function beforeLevel(context) {
    const skipReason = getEntrySkipReason(context);
    if (skipReason) {
      return Promise.resolve(skipResult(skipReason));
    }
    if (gatePromise) {
      return gatePromise;
    }

    gatePromise = (async function () {
      const opportunity = registerOpportunity();
      if (!opportunity.due) {
        return skipResult("frequency-cap");
      }
      if (!hasCooldownElapsed()) {
        return skipResult("cooldown");
      }

      const ready = await withTimeout(
        initialize(),
        config.initializationTimeoutMs,
        false,
      );
      if (!ready || !state.sdkReady || !interstitial) {
        return skipResult("not-ready");
      }

      const isLoaded = await withTimeout(
        interstitial.isLoaded(),
        config.nativeCallTimeoutMs,
        false,
      );
      state.loaded = Boolean(isLoaded);
      if (!isLoaded) {
        void preload();
        return skipResult("not-preloaded");
      }

      await delay(config.transitionDelayMs);
      const stillLoaded = await withTimeout(
        interstitial.isLoaded(),
        config.nativeCallTimeoutMs,
        false,
      );
      state.loaded = Boolean(stillLoaded);
      if (!stillLoaded) {
        void preload();
        return skipResult("no-longer-loaded");
      }

      const result = await waitForDismissal();
      void preload();
      return Object.freeze(result);
    })()
      .catch(function () {
        state.loaded = false;
        setStatus("error", "level-gate-failed");
        void preload();
        return skipResult("gate-error");
      })
      .finally(function () {
        gatePromise = null;
      });

    return gatePromise;
  }

  async function showPrivacyOptions() {
    await withTimeout(
      initialize(),
      config.initializationTimeoutMs,
      false,
    );
    const plugin = getConsentPlugin();
    if (
      !isCordovaRuntime() ||
      !plugin ||
      typeof plugin.showPrivacyOptionsForm !== "function"
    ) {
      return skipResult("privacy-options-unavailable");
    }

    const required = await refreshPrivacyOptionsRequirement();
    if (!required) {
      return skipResult("privacy-options-not-required");
    }

    try {
      await plugin.showPrivacyOptionsForm();
      const canRequestAds = Boolean(await plugin.canRequestAds());
      await refreshPrivacyOptionsRequirement();
      if (canRequestAds && !state.sdkReady) {
        const started = await startSdk();
        if (started) {
          void preload();
        }
      }
      return Object.freeze({
        shown: true,
        reason: "privacy-options-closed",
      });
    } catch (error) {
      return skipResult("privacy-options-failed");
    }
  }

  window.BlockMakerAds = Object.freeze({
    initialize: initialize,
    preload: preload,
    beforeLevel: beforeLevel,
    getStatus: snapshot,
    isPrivacyOptionsRequired: function () {
      return state.privacyOptionsRequired;
    },
    refreshPrivacyOptions: refreshPrivacyOptionsRequirement,
    showPrivacyOptions: showPrivacyOptions,
  });

  void initialize();
})(window);
