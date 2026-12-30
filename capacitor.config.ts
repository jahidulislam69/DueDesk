import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'bd.edu.wub.duedesk',
  appName: 'DueDesk',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_duedesk',
      iconColor: '#4F46E5',
    },
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
