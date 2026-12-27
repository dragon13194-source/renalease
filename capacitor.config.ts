import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.renalease.app',
  appName: 'RenalEase',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#f4f7f9',
  },
};

export default config;
