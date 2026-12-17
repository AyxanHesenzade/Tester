(function configureBlockMakerAds(window) {
  "use strict";

  const GOOGLE_ANDROID_TEST_INTERSTITIAL_ID =
    "ca-app-pub-3940256099942544/1033173712";
  const PRODUCTION_ANDROID_INTERSTITIAL_ID =
    "ca-app-pub-6032944945774075/5284479205";

  const config = {
    testMode: false,
    testInterstitialId: GOOGLE_ANDROID_TEST_INTERSTITIAL_ID,
    productionInterstitialId: PRODUCTION_ANDROID_INTERSTITIAL_ID,
    interstitialId: PRODUCTION_ANDROID_INTERSTITIAL_ID,
    interstitialInstanceId: "level-transition",
    minimumLevel: 2,
    opportunitiesPerAd: 3,
    minimumIntervalMs: 120000,
    transitionDelayMs: 350,
    initializationTimeoutMs: 2500,
    nativeCallTimeoutMs: 1000,
    dismissalTimeoutMs: 120000,
  };

  window.BlockMakerAdConfig = Object.freeze(config);
})(window);
