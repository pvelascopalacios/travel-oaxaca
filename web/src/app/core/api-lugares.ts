import { HttpClient, HttpEvent, HttpEventType, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, filter, map, switchMap, timeout } from 'rxjs';
import { API_URL } from './config';
import { Pagina, Respuesta, ResenasPublicas } from './modelos';

export interface FotoVisitante {
  medioId: string;
  url: string;
  autorNombre: string | null;
  creadoEn: string;
}
export interface MiFotoLugar {
  medioId: string;
  url: string;
  moderacion: string;
  creadoEn: string;
}
export interface FotoDeResena {
  medioId: string;
  url: string;
  moderacion: string | null;
}
export interface MiResenaLugar {
  id: string;
  calificacion: number;
  titulo: string | null;
  texto: string | null;
  fechaVisita: string | null;
  estado: string | null;
  creadoEn: string;
  fotos: FotoDeResena[] | null;
}
export interface EntradaResenaLugar {
  calificacion: number;
  titulo: string | null;
  texto: string | null;
  fechaVisita: string | null;
  idioma: string;
}
interface Subida {
  medioId: string;
  urlSubida: string;
  metodo: string;
  encabezados: Record<string, string>;
}

/** Reseñas y fotos de visitantes de LUGARES. Servicio aparte: no toca core/api.ts. */
@Injectable({ providedIn: 'root' })
export class ApiLugares {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  resenas(slug: string, orden: string, pagina: number, tamano: number): Observable<ResenasPublicas> {
    const q = new URLSearchParams({ orden, pagina: String(pagina), tamano: String(tamano) });
    return this.leer(`/publico/lugares/${encodeURIComponent(slug)}/resenas?${q}`);
  }
  fotos(slug: string, pagina = 1, tamano = 12): Observable<Pagina<FotoVisitante>> {
    return this.leer(`/publico/lugares/${encodeURIComponent(slug)}/fotos?pagina=${pagina}&tamano=${tamano}`);
  }
  miResena(lugarId: string): Observable<MiResenaLugar> {
    return this.leer(`/mi/lugares/${lugarId}/resena`);
  }
  crearResena(lugarId: string, c: EntradaResenaLugar): Observable<Respuesta<MiResenaLugar>> {
    return this.http.post<Respuesta<MiResenaLugar>>(`${this.base}/mi/lugares/${lugarId}/resena`, c).pipe(timeout(15000));
  }
  editarResena(id: string, c: EntradaResenaLugar): Observable<Respuesta<MiResenaLugar>> {
    return this.http.put<Respuesta<MiResenaLugar>>(`${this.base}/mi/lugares/resenas/${id}`, c).pipe(timeout(15000));
  }
  borrarResena(id: string): Observable<Respuesta<unknown>> {
    return this.http.delete<Respuesta<unknown>>(`${this.base}/mi/lugares/resenas/${id}`).pipe(timeout(15000));
  }
  agregarFotoAResena(resenaId: string, medioId: string): Observable<Respuesta<MiResenaLugar>> {
    return this.http.post<Respuesta<MiResenaLugar>>(`${this.base}/mi/lugares/resenas/${resenaId}/fotos`, { medioId }).pipe(timeout(15000));
  }
  quitarFotoDeResena(resenaId: string, medioId: string): Observable<Respuesta<unknown>> {
    return this.http.delete<Respuesta<unknown>>(`${this.base}/mi/lugares/resenas/${resenaId}/fotos/${medioId}`).pipe(timeout(15000));
  }
  misFotos(lugarId: string): Observable<MiFotoLugar[]> {
    return this.leer(`/mi/lugares/${lugarId}/fotos`);
  }
  subirFotoSuelta(lugarId: string, medioId: string): Observable<Respuesta<MiFotoLugar[]>> {
    return this.http.post<Respuesta<MiFotoLugar[]>>(`${this.base}/mi/lugares/${lugarId}/fotos`, { medioId }).pipe(timeout(15000));
  }

  /** Pide URL firmada → sube directo al almacén → confirma. Emite el avance 0–100 y termina con el medioId. */
  subirArchivo(archivo: File): Observable<{ avance: number; medioId: string | null }> {
    return this.http.post<Respuesta<Subida>>(`${this.base}/mi/medios/subida`, { mime: archivo.type, bytes: archivo.size }).pipe(
      timeout(15000),
      switchMap((r) => {
        const s = r.datos;
        return this.http
          .request(s.metodo || 'PUT', s.urlSubida, { body: archivo, headers: new HttpHeaders(s.encabezados ?? {}), reportProgress: true, observe: 'events' })
          .pipe(
            filter((e: HttpEvent<unknown>) => e.type === HttpEventType.UploadProgress || e.type === HttpEventType.Response),
            switchMap((e) => {
              if (e.type === HttpEventType.UploadProgress) return [{ avance: Math.round((100 * e.loaded) / (e.total ?? archivo.size)), medioId: null }];
              return this.http.post<Respuesta<unknown>>(`${this.base}/mi/medios/${s.medioId}/confirmar`, {}).pipe(map(() => ({ avance: 100, medioId: s.medioId })));
            }),
          );
      }),
    );
  }

  private leer<T>(ruta: string): Observable<T> {
    return this.http.get<Respuesta<T>>(this.base + ruta).pipe(timeout(15000), map((r) => r.datos));
  }
}
