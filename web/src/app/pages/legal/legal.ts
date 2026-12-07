import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n';
import { Seo } from '../../core/seo';
import { Bloque, ClaveLegal, LEGAL, LEGAL_FECHA, LEGAL_VERSION, partesTexto } from '../../core/legal';

/** Aviso de privacidad y Términos de uso. La ruta indica cuál con `data: { doc: 'privacidad' | 'terminos' }`. */
@Component({
  selector: 'app-legal',
  imports: [RouterLink],
  templateUrl: './legal.html',
  styleUrl: './legal.scss',
})
export class Legal implements OnInit {
  protected readonly i18n = inject(I18n);
  private readonly seo = inject(Seo);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly clave: ClaveLegal = this.ruta.snapshot.data['doc'] === 'terminos' ? 'terminos' : 'privacidad';
  protected readonly doc = computed(() => LEGAL[this.i18n.lang()][this.clave]);
  protected readonly otra = computed<{ ruta: string; titulo: string }>(() => {
    const otraClave: ClaveLegal = this.clave === 'privacidad' ? 'terminos' : 'privacidad';
    return { ruta: otraClave, titulo: LEGAL[this.i18n.lang()][otraClave].titulo };
  });
  protected readonly fecha = computed(() => LEGAL_FECHA[this.i18n.lang()]);
  protected readonly version = LEGAL_VERSION;
  protected readonly partes = partesTexto;

  /** Reconocen cada tipo de bloque para que la plantilla sepa qué campos tiene. */
  protected esP = (b: Bloque): b is Extract<Bloque, { p: string }> => 'p' in b;
  protected esH3 = (b: Bloque): b is Extract<Bloque, { h3: string }> => 'h3' in b;
  protected esUl = (b: Bloque): b is Extract<Bloque, { ul: string[] }> => 'ul' in b;
  protected esTabla = (b: Bloque): b is Extract<Bloque, { tabla: [string, string][] }> => 'tabla' in b;

  protected readonly etiquetas = computed(() =>
    this.i18n.lang() === 'es'
      ? { actualizado: 'Última actualización', version: 'Versión', contenido: 'Contenido', tambien: 'También puedes leer', inicio: 'Volver al inicio' }
      : { actualizado: 'Last updated', version: 'Version', contenido: 'Contents', tambien: 'You may also read', inicio: 'Back to home' },
  );

  ngOnInit(): void {
    const d = this.doc();
    this.seo.pagina(d.titulo, d.descripcion, this.clave);
  }

  protected ir(id: string, ev: Event): void {
    ev.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
