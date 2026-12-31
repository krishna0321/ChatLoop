// Only public web settings belong here. Optional integrations stay disabled until provisioned.
export const features: {
  storage: boolean;
  google: boolean;
  github: boolean;
  appCheck: string;
  vapid: string;
} = { storage: false, google: false, github: false, appCheck: '', vapid: '' };
