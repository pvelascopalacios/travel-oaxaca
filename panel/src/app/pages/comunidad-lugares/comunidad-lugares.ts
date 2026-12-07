import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of, catchError } from 'rxjs';
import { ApiLugares } from '../../core/api-lugares';
import { AccionLugar, ItemLugarComunidad, MOTIVO_LUGAR_MAX, TIPOS_COLA_LUGAR, errorDeMotivoLugar, estadoLugarTexto, estrellas } from '../../core/comunidad-lugares';
import { ErrorApi, esperaTexto, fechaHora, leerError } from '../../core/panel';
import { VacioEstado } from '../../shared/vacio';

/** Cola de moderación de reseñas y fotos que los visitantes dejan en los lugares. */
@Component({
  selector: 'app-comunidad-lugares',
  imports: [FormsModule, RouterLink, VacioEstado],
  templateUrl: './comunidad-lugares.html',
  styleUrl: './comunidad-lugares.scss',
})
export class ComunidadLugares {
  /** /comunidad/lugares?tipo=foto_lugar&pagina=2 */
  readonly tipo = input<string>();
  readonly pagina = input<string>();

  private readonly api = inject(ApiLugares);

  protected readonly tipos = TIPOS_COLA_LUGAR;
  protected readonly items = signal<ItemLugarComunidad[]>([]);
  protected readonly total = signal(0);
  protected readonly tamano = 10;
  protected readonly conteos = signal<Record<string, number>>({});
  protected readonly cargando = signal(true);
  protected readonly fallo = signal<ErrorApi | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly trabajando = signal<string | null>(null);
  protected readonly errorItem = signal<{ id: string; texto: string } | null>(null);
  /** Elemento cuyo rechazo espera confirmación (reseñas) o motivo (fotos). */
  protected readonly rechazando = signal<string | null>(null);
  protected motivo = '';
  protected readonly errorMotivo = signal<string | null>(null);
  protected readonly motivoMax = MOTIVO_LUGAR_MAX;

  protected readonly estrellas = estrellas;
  protected readonly estadoTexto = estadoLugarTexto;
  protected readonly hora = fechaHora;
  protected readonly nPagina = computed(() => Math.max(0, (Number(this.pagina()) || 1) - 1));
  protected readonly tipoActual = computed(() => (this.tipos.some((t) => t.clave === this.tipo()) ? this.tipo()! : ''));
  protected readonly totalGeneral = computed(() => Object.values(this.conteos()).reduce((a, b) => a + b, 0));
  protected readonly hayAnterior = computed(() => this.nPagina() > 0);
  protected readonly haySiguiente = computed(() => (this.nPagina() + 1) * this.tamano < this.total());

  constructor() {
    effect(() => {
      this.tipo();
      this.pagina();
      this.rechazando.set(null);
      this.cargar();
    });
    effect(() => {
      this.tipo();
      this.contar();
    });
  }

  protected consulta(extra: Record<string, string | null>): Record<string, string | null> {
    return { tipo: this.tipoActual() || null, pagina: null, ...extra };
  }

  protected espera(i: ItemLugarComunidad): string {
    return esperaTexto((Date.now() - new Date(i.creadoEn).getTime()) / 3600000);
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(null);
    this.api.colaLugares({ tipo: this.tipoActual() || null, pagina: this.nPagina(), tamano: this.tamano }).subscribe({
      next: (p) => {
        this.items.set(p.elementos);
        this.total.set(p.total);
        this.cargando.set(false);
      },
      error: (e) => {
        this.fallo.set(leerError(e, 'No pudimos cargar la cola. Inténtalo de nuevo.'));
        this.cargando.set(false);
      },
    });
  }

  private contar(): void {
    forkJoin(this.tipos.map((t) => this.api.colaLugares({ tipo: t.clave, tamano: 1 }).pipe(catchError(() => of(null))))).subscribe((r) => {
      const c: Record<string, number> = {};
      this.tipos.forEach((t, i) => { if (r[i]) c[t.clave] = r[i]!.total; });
      this.conteos.set(c);
    });
  }

  protected accion(i: ItemLugarComunidad, a: AccionLugar): void {
    if (this.trabajando()) return;
    this.aviso.set(null);
    this.errorItem.set(null);
    if (a === 'rechazar') {
      // Rechazar no se deshace: primero se pide confirmar (reseña) o escribir el motivo (foto).
      this.rechazando.set(this.rechazando() === i.id ? null : i.id);
      this.motivo = '';
      this.errorMotivo.set(null);
      return;
    }
    this.enviar(i, a);
  }

  protected confirmarRechazo(i: ItemLugarComunidad): void {
    if (i.tipo === 'foto_lugar') {
      const e = errorDeMotivoLugar(this.motivo);
      this.errorMotivo.set(e);
      if (e) return;
      this.enviar(i, 'rechazar', this.motivo.trim());
    } else {
      this.enviar(i, 'rechazar');
    }
  }

  private enviar(i: ItemLugarComunidad, accion: AccionLugar, motivo?: string): void {
    this.trabajando.set(i.id);
    this.api.accionLugares(i.tipo, i.id, accion, motivo).subscribe({
      next: () => {
        this.trabajando.set(null);
        this.rechazando.set(null);
        this.aviso.set(accion === 'publicar' ? 'Reseña publicada.' : accion === 'aprobar' ? 'Foto aprobada.' : accion === 'ocultar' ? 'Reseña oculta.' : 'Rechazado.');
        this.cargar();
        this.contar();
      },
      error: (e) => {
        this.trabajando.set(null);
        const er = leerError(e);
        this.errorItem.set({ id: i.id, texto: er.campos['motivo'] ?? er.general ?? 'No se pudo completar.' });
        if (e?.status === 409 || e?.status === 404) { this.cargar(); this.contar(); }
      },
    });
  }
}
