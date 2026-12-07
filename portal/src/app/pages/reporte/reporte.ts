import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../../core/api';
import { Ficha, ReporteMensual } from '../../core/modelos';
import { ORIGENES, ResumenReporte, cambio, cambioPuntos, fechaCorta, flecha, mesAnterior, nombreAccion, numero, resumirReporte } from '../../core/portal';

/** Reporte mensual de un negocio, pensado para imprimirse o guardarse como PDF desde el navegador. */
@Component({
  selector: 'app-reporte',
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './reporte.html',
  styleUrl: './reporte.scss',
})
export class Reporte implements OnInit {
  /** Viene de la dirección: /negocios/:id/reporte */
  readonly id = input.required<string>();
  private readonly api = inject(Api);

  protected readonly negocio = signal<Ficha | null>(null);
  protected readonly reportes = signal<ReporteMensual[]>([]);
  protected readonly elegido = signal<string | null>(null);
  protected readonly cargando = signal(true);
  protected readonly fallo = signal(false);
  /** La API responde 403 cuando el plan no incluye reportes (Gratis): no es una falla, es el plan. */
  protected readonly bloqueado = signal(false);

  protected readonly actual = computed(() => this.reportes().find((r) => r.id === this.elegido()) ?? null);
  protected readonly resumen = computed<ResumenReporte | null>(() => {
    const r = this.actual();
    return r ? resumirReporte(r) : null;
  });
  private readonly anterior = computed<ResumenReporte | null>(() => {
    const r = this.actual();
    const a = r ? mesAnterior(this.reportes(), r) : null;
    return a ? resumirReporte(a) : null;
  });
  protected readonly dVistas = computed(() => cambio(this.resumen()?.vistas ?? 0, this.anterior()?.vistas));
  protected readonly dContactos = computed(() => cambio(this.resumen()?.contactos ?? 0, this.anterior()?.contactos));
  protected readonly dTasa = computed(() => cambioPuntos(this.resumen()?.tasa, this.anterior()?.tasa));

  /** Lo que se pinta en la hoja: el reporte del mes elegido con su comparación. */
  protected readonly vistaActual = computed(() => {
    const r = this.resumen();
    return r ? { r, dv: this.dVistas(), dc: this.dContactos(), dt: this.dTasa(), ejemplo: false } : null;
  });

  /** Reporte de muestra (difuminado) que se ve con el plan Gratis, para que el dueño sepa qué recibiría. */
  protected readonly vistaEjemplo = (() => {
    const hoy = new Date();
    const m = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
    const r: ResumenReporte = {
      anio: m.getFullYear(), mes: m.getMonth() + 1, vistas: 1284, contactos: 187, tasa: 14.6,
      acciones: [{ tipo: 'toque_whatsapp', total: 96 }, { tipo: 'llamada', total: 41 }, { tipo: 'como_llegar', total: 33 }, { tipo: 'guardado', total: 17 }],
      origenes: [
        { clave: 'app', vistas: 720, contactos: 121, porcentaje: 65 },
        { clave: 'oaxaca_explora', vistas: 310, contactos: 38, porcentaje: 20 },
        { clave: 'enlace_directo', vistas: 150, contactos: 18, porcentaje: 10 },
        { clave: 'compartido', vistas: 104, contactos: 10, porcentaje: 5 },
      ],
      generadoEn: new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString(),
    };
    return { r, dv: 18, dc: 24, dt: 0.7, ejemplo: true };
  })();

  /** Días de este mes que van y los que tiene, para el calendario del primer reporte. */
  protected readonly mesEnCurso = (() => {
    const h = new Date();
    return { van: h.getDate(), total: new Date(h.getFullYear(), h.getMonth() + 1, 0).getDate() };
  })();
  protected readonly diasMes = Array.from({ length: this.mesEnCurso.total }, (_, i) => i < this.mesEnCurso.van);

  protected maxAccion(r: ResumenReporte): number {
    return Math.max(1, ...r.acciones.map((a) => a.total));
  }

  protected readonly numero = numero;
  protected readonly flecha = flecha;
  protected readonly nombreAccion = nombreAccion;
  protected readonly origenes = ORIGENES;

  ngOnInit(): void {
    this.api.ficha(this.id()).subscribe({ next: (f) => this.negocio.set(f), error: () => undefined });
    this.api.reportes(this.id()).subscribe({
      next: (l) => {
        const orden = [...l].sort((a, b) => b.anio - a.anio || b.mes - a.mes);
        this.reportes.set(orden);
        this.elegido.set(orden[0]?.id ?? null);
        this.cargando.set(false);
      },
      error: (e: { status?: number }) => {
        if (e?.status === 403) this.bloqueado.set(true);
        else this.fallo.set(true);
        this.cargando.set(false);
      },
    });
  }

  protected nombreMes(r: { anio: number; mes: number }): string {
    return fechaCorta(`${r.anio}-${String(r.mes).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' });
  }

  protected rango(r: ResumenReporte): string {
    const base = `${r.anio}-${String(r.mes).padStart(2, '0')}`;
    const ultimo = new Date(Date.UTC(r.anio, r.mes, 0)).getUTCDate();
    return `Del ${fechaCorta(base + '-01', { day: 'numeric' })} al ${fechaCorta(`${base}-${String(ultimo).padStart(2, '0')}`, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  }

  protected generado(r: ResumenReporte): string {
    return 'Generado el ' + fechaCorta(r.generadoEn.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }) + '.';
  }

  protected elegir(id: string): void {
    this.elegido.set(id);
  }

  protected imprimir(): void {
    window.print();
  }
}
