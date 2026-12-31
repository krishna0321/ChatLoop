import { Component, input, model } from '@angular/core';

/** Original, dependency-free segmented filter. Native button semantics and
 * stable labels work with keyboard and screen readers at any breakpoint. */
@Component({
  selector: 'cl-segmented',
  template: `
    <div class="segmented" role="group" [attr.aria-label]="label()"
         [style.--segments]="options().length" [style.--selected]="index">
      <span class="indicator" aria-hidden="true"></span>
      @for (option of options(); track option) {
        <button type="button" [attr.aria-pressed]="value() === option" (click)="value.set(option)">{{ option }}</button>
      }
    </div>`,
  styles: [`
    :host { display:block; min-width:0; }
    .segmented { display:grid; grid-template-columns:repeat(var(--segments),minmax(0,1fr)); position:relative; gap:0; padding:4px; border-radius:var(--cl-radius-md,12px); background:var(--bg); border:1px solid var(--cl-edge,var(--border)); isolation:isolate; overflow:hidden; }
    .indicator { position:absolute; top:4px; bottom:4px; left:4px; width:calc((100% - 8px)/var(--segments)); transform:translateX(calc(var(--selected)*100%)); background:var(--cl-raised,var(--panel)); box-shadow:0 1px 5px #101c3222; border-radius:var(--cl-radius-sm,9px); transition:transform var(--motion-duration,220ms) var(--cl-ease,cubic-bezier(.2,.7,.2,1)); pointer-events:none; }
    button { z-index:1; min-width:0; min-height:35px; background:transparent; color:var(--muted); font-family:inherit; line-height:1.2; font-weight:650; font-size:12px; border:none; border-radius:9px; padding:5px 2px; white-space:nowrap; cursor:pointer; }
    button[aria-pressed=true] { color:var(--brand-text); font-weight:780; }
    button:focus-visible { outline:2px solid var(--brand-text); outline-offset:-2px; }
    button:hover { color:var(--text); }
    @media(max-width:370px){button{font-size:11px}}
    @media(pointer:coarse),(max-width:820px){button{min-height:44px;}}
    @media(prefers-reduced-motion:reduce){.indicator{transition:none}}
  `],
})
export class Segmented {
  options = input.required<string[]>();
  value = model.required<string>();
  label = input('Choose filter');
  get index() { return Math.max(0, this.options().indexOf(this.value())); }
}
