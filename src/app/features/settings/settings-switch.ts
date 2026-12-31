import { Component, input, model } from '@angular/core';

let nextSwitchDescription = 0;

/** A native checkbox styled as a compact settings switch. Keyboard and
 * assistive-technology semantics are provided by the real input. */
@Component({
  selector: 'cl-settings-switch',
  template: `
    <label class="row">
      <span class="copy"><b>{{label()}}</b>@if(description()){<small [id]="descriptionId">{{description()}}</small>}</span>
      <input type="checkbox" [attr.aria-label]="label()" [attr.aria-describedby]="description() ? descriptionId : null" [checked]="checked()" [disabled]="disabled()" (change)="checked.set($any($event.target).checked)" />
      <i aria-hidden="true"></i>
    </label>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .row { position:relative; display:flex; min-height:48px; align-items:center; justify-content:space-between; gap:16px; padding:8px 2px; cursor:pointer; }
    .copy { flex:1; min-width:0; display:grid; gap:2px; }
    b { font-size:14px; font-weight:600; color:var(--text); overflow-wrap:anywhere; }
    small { font-size:12px; color:var(--muted); line-height:1.4; }
    input { position:absolute; right:0; width:44px; height:44px; opacity:0; margin:0; cursor:pointer; z-index:1; }
    i { pointer-events:none; width:40px; height:24px; display:block; position:relative; border-radius:999px; flex:none; background:color-mix(in srgb,var(--muted) 49%,var(--panel)); border:1px solid color-mix(in srgb,var(--muted) 67%,var(--panel)); transition:background-color var(--cl-motion,180ms); }
    i::after { content:''; position:absolute; top:2px; left:2px; width:18px; height:18px; border-radius:50%; background:white; box-shadow:0 2px 4px #0003; transition:transform var(--cl-motion,180ms); }
    input:checked+i { background:var(--brand); border-color:var(--brand); }
    input:checked+i::after { transform:translateX(16px); }
    input:focus-visible+i { outline:2px solid var(--brand-text); outline-offset:3px; }
    input:disabled+i { opacity:.5; }
    @media(prefers-reduced-motion:reduce){i,i::after{transition:none}}
  `],
})
export class SettingsSwitch {
  readonly descriptionId = 'setting-switch-description-' + ++nextSwitchDescription;
  label = input.required<string>();
  description = input('');
  disabled = input(false);
  checked = model(false);
}
