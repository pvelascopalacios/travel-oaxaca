import { Component, computed, input, output, signal } from '@angular/core';
import { Municipio } from '../core/modelos';

const sinAcentos = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Buscador de municipio: se escribe (sin importar acentos), la lista sale agrupada por región y la elección
 * queda como una etiqueta con «Cambiar». Se usa en «Registrar un negocio» y en la ubicación de cada sucursal.
 * Es de un solo sentido: recibe `valor` (id) y avisa con `cambio` (id; vacío si la persona pulsa «Cambiar»).
 */
@Component({
  selector: 'app-selector-municipio',
  template: `
    <div class="campo" [class.error]="error()">
      <label class="et" [attr.for]="inputId()">Municipio <small class="suave">Escribe para buscar</small></label>
      <div class="combo" [class.abierto]="abierta()" [class.listo]="elegido()">
        <div class="combo-in">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input [id]="inputId()" type="text" role="combobox" autocomplete="off" placeholder="Ej. Teotitlán, Huatulco, Tlaxiaco"
            [attr.aria-controls]="inputId() + '-lista'" [attr.aria-expanded]="abierta()"
            [value]="filtro()" (input)="escribe($any($event.target).value)" (focus)="abrir()" (blur)="abierta.set(false)" (keydown)="tecla($event)" />
        </div>
        @if (elegido(); as e) {
          <div class="elegido">
            <span><b>{{ e.nombre }}</b>@if (e.regionNombre) { <span class="suave chico"> · {{ e.regionNombre }}</span> }</span>
            <button type="button" class="enlace" [disabled]="deshabilitado()" (click)="cambiar()">Cambiar</button>
          </div>
        }
        @if (abierta() && !elegido()) {
          <div class="lista-mun" [id]="inputId() + '-lista'" role="listbox">
            @for (g of grupos(); track g.region) {
              <div class="reg">{{ g.region }}</div>
              @for (x of g.items; track x.m.id) {
                @let p = partes(x.m.nombre);
                <div class="op" role="option" [attr.aria-selected]="activo() === x.i" (mousedown)="$event.preventDefault(); elegir(x.m)">
                  <span>{{ p[0] }}@if (p[1]) { <mark>{{ p[1] }}</mark> }{{ p[2] }}</span>
                </div>
              }
            } @empty {
              <div class="sin-res">@if (municipios().length) { No encontramos «{{ filtro() }}». Revisa la escritura o prueba con otra parte del nombre. } @else { Cargando municipios… }</div>
            }
          </div>
        }
      </div>
      <span class="suave chico">No importa si escribes sin acentos. Se agrupan por región de Oaxaca.</span>
      @if (error(); as m) { <span class="msg">{{ m }}</span> }
    </div>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .campo { display: grid; gap: 8px; min-width: 0; }
    .et { display: flex; justify-content: space-between; align-items: baseline; font-weight: 600; small { font-weight: 400; } }
    .combo { position: relative; }
    .combo-in {
      display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 12px; border: 1.5px solid var(--linea); border-radius: 12px; background: #fff;
      &:focus-within { border-color: var(--grana); outline: 3px solid rgb(165 23 79 / 25%); }
      svg { width: 18px; height: 18px; flex: none; fill: none; stroke: var(--suave); stroke-width: 2; }
      input { flex: 1; min-width: 0; min-height: 44px; border: 0; padding: 0; background: transparent; outline: 0; box-shadow: none; }
    }
    .campo.error .combo-in { border-color: var(--grana); }
    .combo.listo .combo-in { display: none; }
    .elegido { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 48px; padding: 0 12px; border: 1.5px solid var(--grana); background: var(--aviso); border-radius: 12px; }
    .lista-mun {
      position: absolute; left: 0; right: 0; top: calc(100% + 6px); z-index: 5; max-height: 320px; overflow: auto;
      background: #fff; border: 1px solid var(--linea); border-radius: 12px; box-shadow: 0 12px 32px rgb(0 0 0 / 18%); padding: 6px;
    }
    .reg { font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--suave); font-weight: 600; padding: 10px 10px 4px; }
    .op { display: flex; align-items: center; min-height: 44px; padding: 0 10px; border-radius: 8px; cursor: pointer; &[aria-selected='true'], &:hover { background: var(--aviso); } mark { background: #fbe3a6; color: inherit; border-radius: 3px; padding: 0 1px; } }
    .sin-res { padding: 18px 12px; color: var(--suave); }
    .msg { color: var(--grana); font-weight: 500; font-size: 0.84rem; }
  `,
})
export class SelectorMunicipio {
  readonly municipios = input.required<Municipio[]>();
  /** Id del municipio elegido ('' si no hay). */
  readonly valor = input('');
  readonly error = input<string | null>(null);
  readonly deshabilitado = input(false);
  readonly inputId = input('municipio');
  readonly cambio = output<string>();

  protected readonly filtro = signal('');
  protected readonly abierta = signal(false);
  protected readonly activo = signal(0);

  protected readonly elegido = computed(() => this.municipios().find((m) => m.id === this.valor()) ?? null);

  private readonly visibles = computed(() => {
    const f = sinAcentos(this.filtro().trim());
    const r = f ? this.municipios().filter((m) => sinAcentos(m.nombre).includes(f)) : this.municipios();
    return [...r].sort((a, b) => (a.regionNombre ?? '').localeCompare(b.regionNombre ?? '', 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  });

  /** Lo visible, partido por región; cada municipio guarda su posición para moverse con el teclado. */
  protected readonly grupos = computed(() => {
    const out: { region: string; items: { m: Municipio; i: number }[] }[] = [];
    this.visibles().forEach((m, i) => {
      const region = m.regionNombre || 'Oaxaca';
      let g = out[out.length - 1];
      if (!g || g.region !== region) {
        g = { region, items: [] };
        out.push(g);
      }
      g.items.push({ m, i });
    });
    return out;
  });

  protected abrir(): void {
    if (this.deshabilitado()) return;
    this.activo.set(0);
    this.abierta.set(true);
  }

  protected escribe(v: string): void {
    this.filtro.set(v);
    this.activo.set(0);
    if (!this.deshabilitado()) this.abierta.set(true);
  }

  protected elegir(m: Municipio): void {
    this.filtro.set('');
    this.abierta.set(false);
    this.cambio.emit(m.id);
  }

  protected cambiar(): void {
    this.filtro.set('');
    this.cambio.emit('');
    this.abrir();
  }

  protected tecla(e: KeyboardEvent): void {
    const n = this.visibles().length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.abierta.set(true);
      this.activo.update((i) => Math.min(i + 1, n - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.activo.update((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const m = this.visibles()[this.activo()];
      if (this.abierta() && m) this.elegir(m);
    } else if (e.key === 'Escape') this.abierta.set(false);
  }

  /** [antes, coincidencia, después] para resaltar lo que la persona escribió. */
  protected partes(nombre: string): [string, string, string] {
    const f = sinAcentos(this.filtro().trim());
    const p = f ? sinAcentos(nombre).indexOf(f) : -1;
    return p < 0 ? [nombre, '', ''] : [nombre.slice(0, p), nombre.slice(p, p + f.length), nombre.slice(p + f.length)];
  }
}
