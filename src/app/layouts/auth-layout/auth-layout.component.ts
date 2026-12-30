import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink],
  template: ` <main class="entry">
    <section class="poster">
      <a routerLink="/login" class="brandlink"><img alt="" src="assets/loop.svg" width="42" />ChatLoop</a>
      <h1>Good company.<br />Anywhere.</h1>
      <div class="example"><span>M</span>Meet at the lake at five?</div>
      <div class="answer">I’ll bring the camera!</div>
    </section>
    <section class="formwrap">
      <div>
        <a routerLink="/login" class="brandlink small"
          ><img alt="" src="assets/loop.svg" width="36" />ChatLoop</a
        ><router-outlet />
      </div>
    </section>
  </main>`,
})
export class AuthLayoutComponent {}
