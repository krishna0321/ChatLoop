// Netlify preview is a fictional-demo-only build. Never include production Firebase config.
export const environment = {
  emulate: false,
  firebase: {
    projectId: 'demo-chatloop-preview',
    authDomain: 'demo-chatloop-preview.invalid',
    apiKey: 'demo-key',
    appId: 'demo-preview',
    storageBucket: 'demo-chatloop-preview.invalid',
  },
};
