import { environment } from './environments/environment';
import { features } from './app/features-config';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

bootstrapApplication(AppComponent, appConfig).catch(() => {
  document.querySelector('app-root')?.replaceChildren('ChatLoop could not start. Reload to try again.');
});

if ('serviceWorker' in navigator && !environment.emulate && !features.authenticatedReview && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
