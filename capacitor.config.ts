import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kitchenhero.app',
  appName: 'Kitchen Hero',
  webDir: 'public',
  server: {
    url: process.env.CAPACITOR_SERVER_URL,
    cleartext: true,
    androidScheme: 'https',
    iosScheme: 'https',
    allowNavigation: [
      'lightgreen-crab-324738.hostingersite.com',
      '*.hostingersite.com',
      '*.replit.dev',
      '*.replit.app',
      '*',
    ],
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: 'automatic',
    allowsLinkPreview: true,
    scrollEnabled: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: false,
      backgroundColor: '#2F855A',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: true,
      iosSpinnerStyle: 'small',
      spinnerColor: '#ffffff',
      splashFullScreen: true,
      splashImmersive: true,
    },
    Keyboard: {
      resizeOnFullScreen: true,
    },
    StatusBar: {
      style: 'light',
      backgroundColor: '#2F855A',
    },
  },
};

export default config;
