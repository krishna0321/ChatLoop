import { provideZoneChangeDetection, ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore, connectFirestoreEmulator } from '@angular/fire/firestore';
import { environment } from '../environments/environment';
import { provideAuth, getAuth, connectAuthEmulator } from '@angular/fire/auth';
import { provideStorage, getStorage, connectStorageEmulator } from '@angular/fire/storage';
import { routes } from './app.routes';
import { features } from './features-config';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes),
    provideFirebaseApp(() => {
      const app = initializeApp(environment.firebase);
      if (features.appCheck && !environment.emulate)
        initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(features.appCheck),
          isTokenAutoRefreshEnabled: true,
        });
      return app;
    }),
    provideAuth(() => {
      const a = getAuth();
      if (environment.emulate) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
      return a;
    }),
    provideFirestore(() => {
      const db = getFirestore();
      if (environment.emulate) connectFirestoreEmulator(db, '127.0.0.1', 8080);
      return db;
    }),
    provideStorage(() => {
      const store = getStorage();
      if (environment.emulate) connectStorageEmulator(store, '127.0.0.1', 9199);
      return store;
    }),
  ],
};
