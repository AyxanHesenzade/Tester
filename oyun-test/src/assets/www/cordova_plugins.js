cordova.define('cordova/plugin_list', function(require, exports, module) {
  module.exports = [
    {
      "id": "cordova-admob-tomitank.AdMob",
      "file": "plugins/cordova-admob-tomitank/www/admob.js",
      "pluginId": "cordova-admob-tomitank",
      "clobbers": [
        "admob"
      ]
    },
    {
      "id": "cordova-plugin-consent.Consent",
      "file": "plugins/cordova-plugin-consent/www/consent.js",
      "pluginId": "cordova-plugin-consent",
      "clobbers": [
        "consent"
      ]
    }
  ];
  module.exports.metadata = {
    "cordova-admob-tomitank": "1.4.8",
    "cordova-plugin-consent": "3.0.0-alpha.9"
  };
});