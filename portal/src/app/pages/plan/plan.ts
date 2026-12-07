import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Api } from '../../core/api';
import { CONTACTO_PLANES } from '../../core/config';
import {
  conceptoTexto, contactoEnlace, diasEntre, enlaceConMensaje, diasTexto, dinero, hoyIso, estadoPago, estadoSuscripcion, fechaLarga, metodoTexto, periodoPlanTexto, precioGeneral, usoPorcentaje,
} from '../../core/comercial';
import { Ficha, Pago, PlanNegocio, PlanPublico, Suscripcion } from '../../core/modelos';
import { ErrorApi, estadoInfo, leerError } from '../../core/portal';

/** Plan del negocio, lo que incluye cada plan, historial de suscripciones y pagos. Solo lectura: el equipo registra los cambios. */
@Component({
  selector: 'app-plan',
  templateUrl: './plan.html',
  styleUrl: './plan.scss',
})
export class Plan implements OnInit {
  readonly id = input.required<string>();
  private readonly api = inject(Api);
  // El contacto sale de la API (se edita en el panel); si no responde, vale lo que traiga config.json.
  private readonly contactoValor = signal(inject(CONTACTO_PLANES).valor);
  protected readonly contacto = computed(() => contactoEnlace(this.contactoValor()));

  /** Enlace para pedir un plan: WhatsApp con el mensaje ya escrito (negocio y plan). */
  protected pedirPlan(nombrePlan: string): string | null {
    const negocio = this.ficha()?.nombreComercial ?? 'mi negocio';
    return enlaceConMensaje(this.contacto()?.href, `Hola, quiero cambiar mi negocio «${negocio}» al plan ${nombrePlan}.`);
  }

  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly plan = signal<PlanNegocio | null>(null);
  protected readonly planes = signal<PlanPublico[] | null>(null);
  protected readonly suscripciones = signal<Suscripcion[] | null>(null);
  protected readonly pagos = signal<Pago[] | null>(null);
  protected readonly cargando = signal(true);
  protected readonly fallo = signal<ErrorApi | null>(null);
  protected readonly falloPlanes = signal(false);
  protected readonly falloHistorial = signal(false);
  protected readonly falloPagos = signal(false);
  protected readonly periodo = signal<'mensual' | 'anual'>('mensual');

  protected readonly estadoNegocio = estadoInfo;
  protected readonly estadoSus = estadoSuscripcion;
  protected readonly estadoPago = estadoPago;
  protected readonly fecha = fechaLarga;
  protected readonly dinero = dinero;
  protected readonly metodo = metodoTexto;
  protected readonly concepto = conceptoTexto;
  protected readonly periodoTexto = periodoPlanTexto;
  protected readonly dias = diasTexto;
  protected readonly pct = usoPorcentaje;

  /** Anillo de vigencia: cuánto lleva consumido, cuántos días quedan y si conviene avisar (vence pronto, gracia o vencida). */
  protected readonly vigencia = computed(() => {
    const p = this.plan();
    const s = p?.suscripcion;
    if (!p || p.gratuito || !s) return null;
    const total = Math.max(1, diasEntre(s.inicio, s.fin));
    const pasado = Math.min(total, Math.max(0, diasEntre(s.inicio, hoyIso())));
    const restan = p.diasRestantes ?? 0;
    const alerta = p.enGracia || s.estado === 'vencida' || (p.diasRestantes !== null && p.diasRestantes !== undefined && p.diasRestantes <= 15);
    return { pct: p.enGracia || s.estado === 'vencida' ? 100 : Math.round((100 * pasado) / total), restan: Math.max(0, restan), alerta };
  });

  /** El plan siguiente al actual en la lista; es el que se marca como recomendado. */
  protected readonly recomendado = computed(() => {
    const lista = this.planes() ?? [];
    const i = lista.findIndex((x) => x.clave === this.plan()?.plan.clave);
    return i >= 0 ? (lista[i + 1]?.clave ?? null) : null;
  });

  protected readonly totalPagado = computed(() => {
    const pagados = (this.pagos() ?? []).filter((g) => g.estado === 'pagado');
    return { monto: pagados.reduce((a, g) => a + Number(g.monto), 0), moneda: pagados[0]?.moneda ?? 'MXN', cuantos: pagados.length };
  });

  /** Hay algún plan con precio general vigente; si no, no se muestra el selector mensual/anual. */
  protected readonly hayPrecios = computed(() => (this.planes() ?? []).some((p) => precioGeneral(p, 'mensual') || precioGeneral(p, 'anual')));
  protected precio(p: PlanPublico): string | null {
    const x = precioGeneral(p, this.periodo());
    return x ? dinero(x.monto, x.moneda) : null;
  }

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(null);
    this.falloPlanes.set(false);
    this.falloHistorial.set(false);
    this.falloPagos.set(false);
    this.api.ficha(this.id()).subscribe({ next: (f) => this.ficha.set(f), error: () => undefined });
    this.api.plan(this.id()).subscribe({
      next: (p) => {
        this.plan.set(p);
        this.cargando.set(false);
      },
      error: (e) => {
        this.fallo.set(leerError(e, 'No pudimos cargar tu plan. Inténtalo de nuevo.'));
        this.cargando.set(false);
      },
    });
    // Cada sección falla por separado: un error en una no tapa a las demás.
    this.api.contactoPlanes().subscribe({ next: (c) => { if (c.valor?.trim()) this.contactoValor.set(c.valor.trim()); }, error: () => undefined });
    this.api.planesPublicos().subscribe({ next: (l) => this.planes.set(l), error: () => this.falloPlanes.set(true) });
    this.api.suscripciones(this.id()).subscribe({ next: (l) => this.suscripciones.set(l), error: () => this.falloHistorial.set(true) });
    this.api.pagos(this.id()).subscribe({ next: (l) => this.pagos.set(l), error: () => this.falloPagos.set(true) });
  }

  protected nombrePlan(clave: string): string {
    return this.planes()?.find((p) => p.clave === clave)?.nombre ?? clave;
  }
}
