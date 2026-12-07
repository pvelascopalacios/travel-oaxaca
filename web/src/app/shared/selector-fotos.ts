import { Component, inject, input, output, signal } from '@angular/core';
import { I18n } from '../core/i18n';

export const MIMES_FOTO = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_MB_FOTO = 10;

/** Botón para elegir fotos (jpg, png o webp). Valida tipo y peso y entrega los archivos buenos. */
@Component({
  selector: 'app-selector-fotos',
  template: `
    <label class="elegir" [class.apagado]="deshabilitado()">
      <input type="file" accept="image/jpeg,image/png,image/webp" [multiple]="multiple()" [disabled]="deshabilitado()" (change)="elegir($event)" />
      <span>{{ etiqueta() }}</span>
    </label>
    @if (problema(); as p) { <p class="problema" role="alert">{{ p }}</p> }
  `,
  styles: [
    `
      .elegir { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 18px; border-radius: 999px; border: 1.5px solid var(--tinta, #222); font-weight: 700; cursor: pointer; }
      .elegir.apagado { opacity: .5; cursor: not-allowed; }
      .elegir input { position: absolute; width: 1px; height: 1px; opacity: 0; }
      .elegir:focus-within { outline: 3px solid var(--acento, #c2410c); outline-offset: 2px; }
      .problema { margin: 6px 0 0; color: #b91c1c; font-size: .9rem; }
    `,
  ],
})
export class SelectorFotos {
  protected readonly i18n = inject(I18n);
  readonly etiqueta = input.required<string>();
  readonly multiple = input(true);
  readonly deshabilitado = input(false);
  readonly maximo = input(5);
  readonly elegidas = output<File[]>();
  protected readonly problema = signal<string | null>(null);

  protected elegir(ev: Event): void {
    const el = ev.target as HTMLInputElement;
    const buenas: File[] = [];
    let mensaje: string | null = null;
    for (const f of Array.from(el.files ?? [])) {
      if (!MIMES_FOTO.includes(f.type)) mensaje = this.i18n.t('fotoTipoNoValido');
      else if (f.size > MAX_MB_FOTO * 1048576) mensaje = this.i18n.tf('fotoMuyPesada', { n: MAX_MB_FOTO });
      else buenas.push(f);
    }
    if (buenas.length > this.maximo()) { buenas.length = this.maximo(); mensaje = this.i18n.tf('fotosMaximo', { n: this.maximo() }); }
    this.problema.set(mensaje);
    el.value = '';
    if (buenas.length) this.elegidas.emit(buenas);
  }
}
