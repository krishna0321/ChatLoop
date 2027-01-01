// Only public web settings belong here. Optional integrations stay disabled until provisioned.
export const features: {
  storage: boolean;
  google: boolean;
  github: boolean;
  appCheck: string;
  vapid: string;
  authenticatedReview: boolean;
  reviewUidSha256: string;
} = { storage: false, google: true, github: true, appCheck: '', vapid: '', authenticatedReview: false, reviewUidSha256: '' };
