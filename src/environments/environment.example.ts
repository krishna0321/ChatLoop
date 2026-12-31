// Copy your own project's public Firebase web app configuration to environment.ts.
export const environment = {
  emulate: false,
  firebase: {
    apiKey: 'YOUR_PUBLIC_WEB_API_KEY',
    authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_STORAGE_BUCKET',
    messagingSenderId: 'YOUR_SENDER_ID',
    appId: 'YOUR_WEB_APP_ID',
  },
};
