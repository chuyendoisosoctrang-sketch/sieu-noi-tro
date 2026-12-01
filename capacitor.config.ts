import { CapacitorConfig } from '@capacitor/cli';

const serverUrl = process.env.CAPACITOR_SERVER_URL || 'http://192.168.1.15:3000';

const config: CapacitorConfig = {
  appId: 'com.sieunoitro.app',
  appName: 'Siêu Nội Trợ',
  webDir: 'public',
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith('http://'),
  },
};

export default config;
