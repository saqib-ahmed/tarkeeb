// app.json + the Play versionCode. GitHub Actions sets VERSION_CODE (it must grow with every upload to Play).
module.exports = ({ config }) => ({
  ...config,
  android: { ...config.android, versionCode: Number(process.env.VERSION_CODE || config.android.versionCode || 1) },
});
