import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.arcada.cychats',
  appName: 'CY-CHATS',
  webDir: 'dist',
  server: {
    // Serve local bundled assets under the real HTTPS origin so /api/* passthrough
    // in MainActivity.java preserves same-origin Origin headers and HttpOnly session cookies.
    hostname: 'cy-chats-xxax.arcada.app',
    androidScheme: 'https',
    allowNavigation: ['cy-chats-xxax.arcada.app'],
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#1D5743',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#1D5743',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: '#F5F5ED',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
