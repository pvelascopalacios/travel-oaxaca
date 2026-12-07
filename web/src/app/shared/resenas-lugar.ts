import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ApiLugares } from '../core/api-lugares';
import { leerError } from '../core/cuenta';
import { I18n } from '../core/i18n';
import { Resena, ResenasPublicas } from '../core/modelos';
import { irAIngresar } from './pedir-sesion';
import { SelectorFotos } from './selector-fotos';
import { Sesion } from '../core/sesion';

const TAMANO = 5;

/** Reseñas de visitantes de un lugar: calificación (con 3 o más), lista con fotos, y botones para reseñar o subir una foto. */
@Component({
  selector: 'app-resenas-lugar',
  imports: [RouterLink, SelectorFotos],
  template: `
    <section class="resenas" id="resenas" [attr.aria-label]="i18n.t('resenasTitulo')">
      <div class="cab">
        <h2>{{ i18n.t('resenasTitulo') }}</h2>
        <a class="boton secundario" [routerLink]="['/', i18n.lang(), 'lugar', slug(), 'resena']">{{ i18n.t('escribirResena') }}</a>
      </div>

      @if (resumen(); as r) {
        @if (r.calificacion.total >= 3 && r.calificacion.promedio != null) {
          <div class="resumen">
            <p class="nota"><strong>{{ r.calificacion.promedio.toFixed(1) }}</strong><span class="estrellas" aria-hidden="true">★</span></p>
            <p class="suave">{{ r.calificacion.total }} {{ i18n.t('resenas') }}</p>
            <ul class="barras">
              @for (n of [5, 4, 3, 2, 1]; track n) {
                <li>
                  <span>{{ n }}★</span>
                  <span class="barra"><span class="relleno" [style.width.%]="porcentaje(r, n)"></span></span>
                  <span class="cuenta">{{ r.calificacion.distribucion[n] ?? 0 }}</span>
                </li>
              }
            </ul>
          </div>
        } @else if (r.resenas.total === 0) {
          <p class="suave">{{ i18n.t('lugarResenasVacio') }}</p>
        } @else {
          <p class="suave">{{ i18n.t('resenasPocas') }}</p>
        }
      }

      <div class="subir-foto">
        <app-selector-fotos [etiqueta]="subiendo() ? i18n.t('subiendoFoto') : i18n.t('subirFoto')" [multiple]="false" [deshabilitado]="subiendo()" (elegidas)="subir($event[0])" />
        <p class="nota-foto">{{ i18n.t('subirFotoNota') }}</p>
      </div>
      @if (mensajeFoto(); as m) { <p class="estado-foto" role="status">{{ m }}</p> }

      @if (lista().length) {
        <ul class="lista">
          @for (x of lista(); track x.id) {
            <li class="resena">
              <p class="linea">
                <span class="estrellas" [attr.aria-label]="x.calificacion + ' / 5'">{{ '★'.repeat(x.calificacion) }}<span class="apagadas">{{ '★'.repeat(5 - x.calificacion) }}</span></span>
                <strong>{{ x.autorNombre || '—' }}</strong>
                <span class="suave">· {{ fecha(x) }}</span>
              </p>
              @if (x.titulo) { <h3>{{ x.titulo }}</h3> }
              @if (x.texto) { <p class="texto">{{ x.texto }}</p> }
              @if (x.fechaVisita) {
                <p class="suave chico">{{ i18n.tf('visitoEl', { fecha: i18n.fecha(x.fechaVisita, { day: 'numeric', month: 'long', year: 'numeric' }) }) }}</p>
              }
              @if (x.fotos?.length) {
                <ul class="fotos-resena">
                  @for (f of x.fotos; track f.url) {
                    <li><a [href]="f.url" target="_blank" rel="noopener noreferrer"><img [src]="f.url" [alt]="i18n.tf('fotoDeAutor', { nombre: x.autorNombre || '' })" loading="lazy" decoding="async" /></a></li>
                  }
                </ul>
              }
            </li>
          }
        </ul>
        @if (hayMas()) {
          <button type="button" class="boton secundario" [disabled]="cargando()" (click)="masResenas()">{{ i18n.t('verMasResenas') }}</button>
        }
      }
      @if (fallo()) { <p class="suave">{{ i18n.t('errorCarga') }}</p> }
    </section>
  `,
  styleUrls: ['./resenas.scss', './resenas-lugar.scss'],
})
export class ResenasLugar implements OnInit {
  protected readonly i18n = inject(I18n);
  private readonly api = inject(ApiLugares);
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);
  readonly slug = input.required<string>();
  readonly lugarId = input.required<string>();

  protected readonly resumen = signal<ResenasPublicas | null>(null);
  protected readonly lista = signal<Resena[]>([]);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  protected readonly subiendo = signal(false);
  protected readonly mensajeFoto = signal<string | null>(null);
  private pagina = 1;

  ngOnInit(): void {
    this.cargar(true);
  }

  protected hayMas(): boolean {
    const r = this.resumen();
    return !!r && this.lista().length < r.resenas.total;
  }
  protected porcentaje(r: ResenasPublicas, n: number): number {
    return Math.round(((r.calificacion.distribucion[n] ?? 0) / (r.calificacion.total || 1)) * 100);
  }
  protected fecha(x: Resena): string {
    return this.i18n.fecha(x.creadoEn.slice(0, 10), { month: 'short', year: 'numeric' });
  }
  protected masResenas(): void {
    this.cargar(false);
  }

  protected subir(archivo: File | undefined): void {
    if (!archivo) return;
    if (!this.sesion.autenticado()) return irAIngresar(this.router, this.i18n);
    this.subiendo.set(true);
    this.mensajeFoto.set(null);
    let medioId: string | null = null;
    this.api.subirArchivo(archivo).subscribe({
      next: (p) => { if (p.medioId) medioId = p.medioId; },
      error: (e) => { this.subiendo.set(false); this.mensajeFoto.set(leerError(e, this.i18n.t('errorCarga')).general); },
      complete: () => {
        if (!medioId) { this.subiendo.set(false); return; }
        this.api.subirFotoSuelta(this.lugarId(), medioId).subscribe({
          next: (r) => { this.subiendo.set(false); this.mensajeFoto.set(r.mensajes?.[0] ?? this.i18n.t('fotoEnRevision')); },
          error: (e) => { this.subiendo.set(false); this.mensajeFoto.set(leerError(e, this.i18n.t('errorCarga')).general); },
        });
      },
    });
  }

  private cargar(reiniciar: boolean): void {
    this.pagina = reiniciar ? 1 : this.pagina + 1;
    this.cargando.set(true);
    this.api
      .resenas(this.slug(), 'recientes', this.pagina, TAMANO)
      .pipe(catchError(() => { this.fallo.set(true); return of(null); }))
      .subscribe((r) => {
        this.cargando.set(false);
        if (!r) return;
        this.fallo.set(false);
        this.resumen.set(r);
        this.lista.set(reiniciar ? r.resenas.elementos : [...this.lista(), ...r.resenas.elementos]);
      });
  }
}
