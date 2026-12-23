// Capacitor configuration for building native Android (Google Play) & iOS (App Store) packages.
// Quick steps:
// 1. npm run build
// 2. npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
// 3. npx cap add android && npx cap add ios
// 4. npx cap sync && npx cap open android (or npx cap open ios)

const config = {
  appId: 'vn.lacviet.cotuong',
  appName: 'Cờ Tướng Lạc Việt',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#1a110c',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#1a110c',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#1a110c',
    preferredContentMode: 'mobile',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#1a110c',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1a110c',
    },
  },
};

export default config;
