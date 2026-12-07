import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, timeout } from 'rxjs';
import { API_URL } from './config';
import { AccionLugar, ItemLugarComunidad, rutaAccionLugar } from './comunidad-lugares';
import { Pagina, Respuesta } from './modelos';

/** Moderación de reseñas y fotos de lugares. Servicio aparte para no tocar core/api.ts. */
@Injectable({ providedIn: 'root' })
export class ApiLugares {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  colaLugares(f: { tipo?: string | null; pagina?: number; tamano?: number } = {}): Observable<Pagina<ItemLugarComunidad>> {
    const q = new URLSearchParams();
    if (f.tipo) q.set('tipo', f.tipo);
    q.set('pagina', String(f.pagina ?? 0));
    q.set('tamano', String(f.tamano ?? 10));
    return this.http.get<Respuesta<Pagina<ItemLugarComunidad>>>(this.base + '/revision/lugares/cola?' + q.toString()).pipe(timeout(15000), map((r) => r.datos));
  }

  accionLugares(tipo: string, id: string, accion: AccionLugar, motivo?: string): Observable<Respuesta<null>> {
    return this.http.request<Respuesta<null>>('POST', this.base + rutaAccionLugar(tipo, id, accion), { body: motivo === undefined ? undefined : { motivo } }).pipe(timeout(15000));
  }
}
