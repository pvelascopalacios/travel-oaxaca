import { Component, OnInit, RESPONSE_INIT, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { ApiLugares, EntradaResenaLugar, FotoDeResena, MiResenaLugar } from '../../core/api-lugares';
import { ErrorApi, leerError } from '../../core/cuenta';
import { esNoEncontrado } from '../../core/ficha';
import { hoyMx } from '../../core/filtros';
import { I18n } from '../../core/i18n';
import { LugarPublico } from '../../core/modelos';
import { Seo } from '../../core/seo';
import { Sesion } from '../../core/sesion';
import { NoExiste } from '../../shared/no-existe';
import { SelectorFotos } from '../../shared/selector-fotos';

const MAX_FOTOS = 3;
const TEXTO_MINIMO = 20;

interface Nueva {
  archivo: File;
  previa: string;
}

/** Escribir, editar o borrar la reseña propia de un lugar, con hasta 3 fotos. Todo se revisa antes de publicarse. */
@Component({
  selector: 'app-resenar-lugar',
  imports: [FormsModule, RouterLink, NoExiste, SelectorFotos],
  templateUrl: './resenar-lugar.html',
  styleUrls: ['../resenar/resenar.scss', './resenar-lugar.scss'],
})
export class ResenarLugar implements OnInit {
  protected readonly i18n = inject(I18n);
  protected readonly sesion = inject(Sesion);
  private readonly api = inject(Api);
  private readonly apiL = inject(ApiLugares);
  private readonly seo = inject(Seo);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly respuesta = inject(RESPONSE_INIT, { optional: true });

  protected readonly lugar = signal<LugarPublico | null>(null);
  protected readonly noExiste = signal(false);
  protected readonly mia = signal<MiResenaLugar | null>(null);
  protected readonly cargando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly progreso = signal<string | null>(null);
  protected readonly error = signal<ErrorApi>({ general: null, campos: {} });
  protected readonly aviso = signal<string | null>(null);
  protected readonly confirmarBorrar = signal(false);
  protected readonly hecho = signal(false);
  protected readonly nuevas = signal<Nueva[]>([]);
  protected readonly guardadas = signal<FotoDeResena[]>([]);
  protected readonly hoy = hoyMx();
  protected readonly maxFotos = MAX_FOTOS;

  protected calificacion = 0;
  protected titulo = '';
  protected texto = '';
  protected fecha = '';
  protected readonly estrellas = [1, 2, 3, 4, 5];
  private slug = '';

  constructor() {
    effect(() => {
      if (!this.sesion.listo() || !this.lugar()) return;
      if (!this.sesion.autenticado()) {
        untracked(() => void this.router.navigate(['/', this.i18n.lang(), 'ingresar'], { queryParams: { volver: this.router.url } }));
        return;
      }
      untracked(() => this.buscarMia());
    });
  }

  ngOnInit(): void {
    this.slug = this.ruta.snapshot.paramMap.get('slug') ?? '';
    this.api.lugar(this.slug).subscribe({
      next: (l) => {
        this.lugar.set(l);
        this.seo.pagina(this.i18n.tf('resenarSeo', { nombre: l.nombre }), this.i18n.t('resenarTexto'), `lugar/${l.slug}/resena`, { noIndexar: true });
      },
      error: (e) => {
        this.cargando.set(false);
        if (esNoEncontrado(e)) {
          this.noExiste.set(true);
          if (this.respuesta) this.respuesta.status = 404;
        } else this.error.set(leerError(e, this.i18n.t('errorCarga')));
      },
    });
  }

  private buscarMia(): void {
    const l = this.lugar();
    if (!l) return;
    this.cargando.set(true);
    this.apiL.miResena(l.id).subscribe({
      next: (r) => { this.llenar(r); this.cargando.set(false); },
      error: (e) => {
        if (!(e instanceof HttpErrorResponse && e.status === 404)) this.error.set(leerError(e, this.i18n.t('errorCarga')));
        this.cargando.set(false);
      },
    });
  }

  private llenar(r: MiResenaLugar | null): void {
    this.mia.set(r);
    this.calificacion = r?.calificacion ?? 0;
    this.titulo = r?.titulo ?? '';
    this.texto = r?.texto ?? '';
    this.fecha = r?.fechaVisita ?? '';
    this.guardadas.set(r?.fotos ?? []);
  }

  protected campo(n: string): string | null {
    return this.error().campos[n] ?? null;
  }

  protected lugaresLibres(): number {
    return Math.max(0, MAX_FOTOS - this.guardadas().length - this.nuevas().length);
  }

  protected agregar(archivos: File[]): void {
    const libres = this.lugaresLibres();
    const tomar = archivos.slice(0, libres).map((archivo) => ({ archivo, previa: URL.createObjectURL(archivo) }));
    this.nuevas.update((l) => [...l, ...tomar]);
  }

  protected quitarNueva(n: Nueva): void {
    URL.revokeObjectURL(n.previa);
    this.nuevas.update((l) => l.filter((x) => x !== n));
  }

  protected quitarGuardada(f: FotoDeResena): void {
    const m = this.mia();
    if (!m) return;
    this.apiL.quitarFotoDeResena(m.id, f.medioId).subscribe({
      next: () => this.guardadas.update((l) => l.filter((x) => x.medioId !== f.medioId)),
      error: (e) => this.error.set(leerError(e, this.i18n.t('errorCarga'))),
    });
  }

  protected enviar(): void {
    const l = this.lugar();
    if (!l || this.enviando()) return;
    this.error.set({ general: null, campos: {} });
    this.aviso.set(null);
    const campos: Record<string, string> = {};
    if (this.calificacion < 1) campos['calificacion'] = this.i18n.t('eligeCalificacion');
    if (this.texto.trim().length < TEXTO_MINIMO) campos['texto'] = this.i18n.tf('resenaMinimo', { n: TEXTO_MINIMO });
    if (Object.keys(campos).length) { this.error.set({ general: null, campos }); return; }

    this.enviando.set(true);
    const cuerpo: EntradaResenaLugar = {
      calificacion: this.calificacion,
      titulo: this.titulo.trim() || null,
      texto: this.texto.trim(),
      fechaVisita: this.fecha || null,
      idioma: this.i18n.lang(),
    };
    const previa = this.mia();
    (previa ? this.apiL.editarResena(previa.id, cuerpo) : this.apiL.crearResena(l.id, cuerpo)).subscribe({
      next: (r) => {
        this.mia.set(r.datos);
        const mensaje = r.mensajes?.[0] ?? this.i18n.t('resenaGracias');
        this.subirPendientes(r.datos.id, mensaje);
      },
      error: (e) => { this.enviando.set(false); this.error.set(leerError(e, this.i18n.t('errorCarga'))); },
    });
  }

  /** Sube las fotos nuevas una por una y las liga a la reseña. Si una falla, las demás se intentan y se avisa cuál no. */
  private subirPendientes(resenaId: string, mensaje: string): void {
    const cola = [...this.nuevas()];
    let fallidas = 0;
    const siguiente = (i: number): void => {
      if (i >= cola.length) {
        this.enviando.set(false);
        this.progreso.set(null);
        this.nuevas.set(cola.filter((c) => (c as Nueva & { fallo?: boolean }).fallo));
        this.hecho.set(true);
        this.aviso.set(fallidas ? this.i18n.tf('fotosFallaron', { n: fallidas }) : mensaje);
        this.apiL.miResena(this.lugar()!.id).subscribe({ next: (r) => this.llenar(r), error: () => undefined });
        return;
      }
      this.progreso.set(this.i18n.tf('subiendoFotoN', { i: i + 1, n: cola.length }));
      let medioId: string | null = null;
      const marcarFallo = () => { (cola[i] as Nueva & { fallo?: boolean }).fallo = true; fallidas++; siguiente(i + 1); };
      this.apiL.subirArchivo(cola[i].archivo).subscribe({
        next: (p) => { if (p.medioId) medioId = p.medioId; },
        error: marcarFallo,
        complete: () => {
          if (!medioId) return marcarFallo();
          this.apiL.agregarFotoAResena(resenaId, medioId).subscribe({
            next: () => { URL.revokeObjectURL(cola[i].previa); siguiente(i + 1); },
            error: marcarFallo,
          });
        },
      });
    };
    siguiente(0);
  }

  protected borrar(): void {
    const previa = this.mia();
    if (!previa) return;
    this.enviando.set(true);
    this.apiL.borrarResena(previa.id).subscribe({
      next: () => {
        this.enviando.set(false);
        this.confirmarBorrar.set(false);
        this.llenar(null);
        this.hecho.set(false);
        this.aviso.set(this.i18n.t('resenaBorrada'));
      },
      error: (e) => { this.enviando.set(false); this.error.set(leerError(e, this.i18n.t('errorCarga'))); },
    });
  }

  protected estadoTexto(e: string | null): string {
    return e ? this.i18n.tDinamico('estadoResena', e) : '';
  }
  protected estadoFoto(e: string | null): string {
    return e ? this.i18n.tDinamico('moderacionFoto', e) : '';
  }
}
