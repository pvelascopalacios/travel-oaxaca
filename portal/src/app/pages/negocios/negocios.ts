import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SelectorMunicipio } from '../../shared/selector-municipio';
import { Sesion } from '../../core/sesion';
import { Api } from '../../core/api';
import { Categoria, Invitacion, Municipio, NegocioResumen } from '../../core/modelos';
import { fechaLarga } from '../../core/comercial';
import { ErrorApi, OpcionCategoria, categoriasElegibles, estadoInfo, inicial, leerError, nombreCategoria, rolTexto } from '../../core/portal';

/** Mis negocios: la lista de la persona y el formulario para registrar uno nuevo (nace en borrador). */
@Component({
  selector: 'app-negocios',
  imports: [FormsModule, RouterLink, SelectorMunicipio],
  templateUrl: './negocios.html',
  styleUrl: './negocios.scss',
})
export class Negocios implements OnInit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly sesion = inject(Sesion);

  protected readonly lista = signal<NegocioResumen[] | null>(null);
  protected readonly fallo = signal(false);
  protected readonly categorias = signal<OpcionCategoria[]>([]);
  protected readonly municipios = signal<Municipio[]>([]);
  protected readonly abierto = signal(false);
  protected readonly catalogoFallo = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal<ErrorApi>({ general: null, campos: {} });

  protected readonly invitaciones = signal<Invitacion[]>([]);
  protected readonly respondiendoId = signal<string | null>(null);
  protected readonly avisoInvitacion = signal<string | null>(null);
  protected readonly errorInvitacion = signal<string | null>(null);
  protected readonly fecha = fechaLarga;

  protected nombre = '';
  protected categoriaId = '';
  protected municipioId = '';

  // Categoría en dos pasos: primero el tipo (raíz) y luego la opción.
  protected readonly arbol = signal<Categoria[]>([]);
  protected readonly raizId = signal('');
  protected readonly raizActual = computed(() => this.arbol().find((c) => c.id === this.raizId()) ?? null);
  protected readonly categoriaElegida = signal<Categoria | null>(null);

  protected readonly municipioElegido = signal<Municipio | null>(null);

  protected readonly nombreEscrito = signal('');

  protected readonly vistaPrevia = computed(() => ({
    nombre: this.nombreEscrito().trim(),
    categoria: this.categoriaElegida() ? `${this.raizActual()?.nombre ?? ''} › ${this.categoriaElegida()!.nombre}` : '',
    municipio: this.municipioElegido() ? `${this.municipioElegido()!.nombre}${this.municipioElegido()!.regionNombre ? ', ' + this.municipioElegido()!.regionNombre : ''}` : '',
  }));

  protected readonly nombreUsuario = this.sesion.primerNombre;

  /** Una frase con lo pendiente: borradores por completar e invitaciones. */
  protected readonly resumenTexto = computed(() => {
    const borradores = (this.lista() ?? []).filter((n) => n.estado === 'borrador').length;
    const inv = this.invitaciones().length;
    const partes: string[] = [];
    if (borradores) partes.push(borradores === 1 ? '1 negocio por completar' : `${borradores} negocios por completar`);
    if (inv) partes.push(inv === 1 ? '1 invitación esperando' : `${inv} invitaciones esperando`);
    return partes.length ? `Tienes ${partes.join(' y ')}.` : 'Aquí administras la ficha, las fotos y las promociones de tus negocios.';
  });

  /** Texto del botón de cada tarjeta, según el estado del negocio. */
  protected accion(estado: string): string {
    return (
      { borrador: 'Seguir completando →', en_revision: 'Ver estado', publicada: 'Ver resultados', pausada: 'Reanudar', archivada: 'Ver' } as Record<string, string>
    )[estado] ?? 'Abrir';
  }

  /** Color de la portada cuando no hay foto (siempre el mismo para el mismo nombre). */
  protected tono(nombre: string): number {
    let h = 0;
    for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % 4;
    return h;
  }

  protected readonly estadoInfo = estadoInfo;
  protected readonly rolTexto = rolTexto;
  protected readonly inicial = inicial;

  ngOnInit(): void {
    this.cargar();
    this.cargarInvitaciones();
    this.api.categorias().subscribe({ next: (c) => {
        this.categorias.set(categoriasElegibles(c));
        this.arbol.set(c);
      }, error: () => this.catalogoFallo.set(true) });
  }

  protected cargar(): void {
    this.fallo.set(false);
    this.api.misNegocios().subscribe({
      next: (l) => this.lista.set(l),
      error: () => {
        this.fallo.set(true);
        this.lista.set([]);
      },
    });
  }

  /** Las invitaciones son un extra: si no cargan, la lista de negocios sigue igual. */
  private cargarInvitaciones(): void {
    this.api.misInvitaciones().subscribe({ next: (l) => this.invitaciones.set(l), error: () => undefined });
  }

  protected responder(i: Invitacion, acepta: boolean): void {
    if (this.respondiendoId()) return;
    this.errorInvitacion.set(null);
    this.avisoInvitacion.set(null);
    this.respondiendoId.set(i.id);
    this.api.responderInvitacion(i.id, acepta).subscribe({
      next: (r) => {
        this.respondiendoId.set(null);
        this.invitaciones.update((l) => l.filter((x) => x.id !== i.id));
        this.avisoInvitacion.set(acepta ? `Ahora eres parte del equipo de ${i.negocioNombre}.` : (r.mensajes?.[0] ?? 'Invitación rechazada.'));
        if (acepta) this.cargar();
      },
      error: (e) => {
        this.respondiendoId.set(null);
        this.errorInvitacion.set(leerError(e).general);
        this.cargarInvitaciones();
      },
    });
  }

  protected categoriaDe(n: NegocioResumen): string {
    return nombreCategoria(this.categorias(), n.categoriaClave);
  }

  protected abrir(): void {
    this.abierto.set(true);
    if (!this.municipios().length) {
      this.api.municipios().subscribe({ next: (m) => this.municipios.set([...m].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))), error: () => this.catalogoFallo.set(true) });
    }
  }

  protected cancelar(): void {
    this.abierto.set(false);
    this.error.set({ general: null, campos: {} });
    this.nombre = '';
    this.nombreEscrito.set('');
    this.raizId.set('');
    this.categoriaId = '';
    this.categoriaElegida.set(null);
    this.municipioId = '';
    this.municipioElegido.set(null);
  }

  protected campo(n: string): string | null {
    return this.error().campos[n] ?? null;
  }

  protected cambiaNombre(v: string): void {
    this.nombre = v;
    this.nombreEscrito.set(v);
  }

  protected icono(clave: string): string {
    return ICONOS[clave] ?? ICONOS['_'];
  }

  private quitarError(c: string): void {
    const { [c]: _, ...resto } = this.error().campos;
    this.error.update((e) => ({ ...e, campos: resto }));
  }

  protected elegirRaiz(c: Categoria): void {
    this.raizId.set(c.id);
    this.categoriaId = '';
    this.categoriaElegida.set(null);
    // Un tipo sin opciones dentro se elige directamente.
    if (!c.hijas?.length) this.elegirCategoria(c);
  }

  protected elegirCategoria(c: Categoria): void {
    this.categoriaId = c.id;
    this.categoriaElegida.set(c);
    this.quitarError('categoriaId');
  }

  protected alElegirMunicipio(id: string): void {
    this.municipioId = id;
    this.municipioElegido.set(this.municipios().find((m) => m.id === id) ?? null);
  }

  protected crear(): void {
    if (this.enviando()) return;
    this.error.set({ general: null, campos: {} });
    const campos: Record<string, string> = {};
    if (!this.nombre.trim()) campos['nombreComercial'] = 'Escribe el nombre del negocio.';
    if (!this.categoriaId) {
      const r = this.raizActual();
      campos['categoriaId'] = r ? `Elige una opción de ${r.nombre} para continuar.` : 'Elige el tipo de negocio.';
    }
    if (!this.municipioId) campos['municipioId'] = 'Elige el municipio.';
    if (Object.keys(campos).length) {
      this.error.set({ general: null, campos });
      return;
    }
    this.enviando.set(true);
    this.api.crearNegocio({ nombreComercial: this.nombre.trim(), categoriaId: this.categoriaId, municipioId: this.municipioId }).subscribe({
      next: (r) => {
        this.enviando.set(false);
        void this.router.navigate(['/negocios', r.datos.id]);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(leerError(e));
      },
    });
  }
}


/** Iconos (trazos SVG de 24x24) por clave de categoría raíz; `_` es el de respaldo. */
const ICONOS: Record<string, string> = {
  hospedaje: 'M3 19V7M3 13h18v6M21 13v-2a3 3 0 0 0-3-3h-7v5',
  comida: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3 4-3 8h3',
  tours: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  artesanias: 'M6 3h12l2 6a4 4 0 0 1-4 4h-1v8H9v-8H8a4 4 0 0 1-4-4z',
  _: 'M4 7h16v13H4zM9 7V4h6v3',
};
