// Signs release builds with the Play upload key when these environment variables are set (GitHub Actions secrets):
//   TARKEEB_KEYSTORE (path to the .jks), TARKEEB_KEYSTORE_PASSWORD, TARKEEB_KEY_ALIAS, TARKEEB_KEY_PASSWORD
// Without them (a local test build) release builds stay signed with the debug key.
const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, cfg => {
    let g = cfg.modResults.contents;
    if (g.includes('signingConfigs.upload')) return cfg;
    g = g.replace(/signingConfigs \{\n/, `signingConfigs {
        upload {
            if (System.getenv('TARKEEB_KEYSTORE')) {
                storeFile file(System.getenv('TARKEEB_KEYSTORE'))
                storePassword System.getenv('TARKEEB_KEYSTORE_PASSWORD')
                keyAlias System.getenv('TARKEEB_KEY_ALIAS')
                keyPassword System.getenv('TARKEEB_KEY_PASSWORD')
            }
        }
`);
    g = g.replace(/(release \{\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/,
      "$1signingConfig System.getenv('TARKEEB_KEYSTORE') ? signingConfigs.upload : signingConfigs.debug");
    cfg.modResults.contents = g;
    return cfg;
  });
};
