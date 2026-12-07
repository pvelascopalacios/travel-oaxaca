import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { APP_ANDROID_URL, CONTACTO_PUBLICO, Idioma, IDIOMAS, PORTAL_URL, REDES_PUBLICAS } from '../core/config';
import { GRUPOS } from '../core/grupos';
import { I18n } from '../core/i18n';
import { enlacePortal } from '../core/planes';
import { Sesion } from '../core/sesion';
import { Buscador } from '../shared/buscador';

/** Marco de todas las páginas: encabezado, grupos, barra inferior en móvil y pie. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Buscador],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly i18n = inject(I18n);
  protected readonly sesion = inject(Sesion);
  private readonly router = inject(Router);
  protected readonly grupos = GRUPOS;
  protected readonly idiomas = IDIOMAS;

  /** Pie: redes con dirección, contacto, app y año. Lo que esté vacío en config.ts no se muestra. */
  private readonly portal = inject(PORTAL_URL);
  protected readonly redes = REDES_PUBLICAS.filter((r) => r.url);
  protected readonly contacto = CONTACTO_PUBLICO;
  protected readonly urlAndroid = APP_ANDROID_URL;
  protected readonly registroNegocio = enlacePortal(this.portal, 'registro');
  protected readonly ingresoNegocio = enlacePortal(this.portal, 'ingreso');
  protected readonly anio = new Date().getFullYear();

  /** Columna abierta del pie en celular (acordeón); en ancho siempre se ven todas. */
  protected readonly abierta = signal<'explorar' | 'paraTi' | 'negocios' | null>(null);
  protected alternar(c: 'explorar' | 'paraTi' | 'negocios'): void {
    this.abierta.update((a) => (a === c ? null : c));
  }

  /** En el inicio el encabezado nace limpio y, al bajar, muestra el buscador y los grupos. */
  protected readonly bajado = signal(false);

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      const revisar = () => this.bajado.set(window.scrollY > 240);
      revisar();
      window.addEventListener('scroll', revisar, { passive: true });
      destruir.onDestroy(() => window.removeEventListener('scroll', revisar));
    });
  }

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  /** La misma página en el otro idioma: cambia solo el prefijo. */
  protected readonly enOtroIdioma = computed(() => {
    const resto = this.url().replace(/^\/(es|en)(?=\/|$|\?)/, '');
    return (lang: Idioma) => `/${lang}${resto}`;
  });

  protected readonly esInicio = computed(() => /^\/(es|en)\/?(\?.*)?$/.test(this.url()));

  /** Buscador y grupos visibles en el encabezado: siempre, salvo arriba del todo en el inicio. */
  protected readonly menusVisibles = computed(() => !this.esInicio() || this.bajado());


}
