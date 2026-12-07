// Reseñas y fotos de visitantes en los lugares (moderación). Independiente de la cola de comunidad de negocios.

export interface ItemLugarComunidad {
  tipo: 'resena_lugar' | 'foto_lugar';
  id: string;
  estado: string;
  lugarId: string;
  lugarSlug: string;
  lugarNombre: string;
  autorNombre: string | null;
  calificacion: number | null;
  titulo: string | null;
  texto: string | null;
  imagenUrl: string | null;
  enResena: boolean;
  creadoEn: string;
}

export type AccionLugar = 'publicar' | 'ocultar' | 'rechazar' | 'aprobar';

export const TIPOS_COLA_LUGAR = [
  { clave: 'resena_lugar', plural: 'Reseñas' },
  { clave: 'foto_lugar', plural: 'Fotos' },
];

export const estadoLugarTexto = (e: string): string =>
  ({ pendiente: 'pendiente', oculta: 'oculta', publicada: 'publicada', aprobado: 'aprobada' } as Record<string, string>)[e] ?? e;

export function estrellas(n: number | null): string {
  const c = Math.max(0, Math.min(5, n ?? 0));
  return '★'.repeat(c) + '☆'.repeat(5 - c);
}

export function rutaAccionLugar(tipo: string, id: string, accion: AccionLugar): string {
  const base = '/revision/lugares';
  return tipo === 'foto_lugar' ? `${base}/fotos/${id}/${accion}` : `${base}/resenas/${id}/${accion}`;
}

export const MOTIVO_LUGAR_MIN = 5;
export const MOTIVO_LUGAR_MAX = 200;
export function errorDeMotivoLugar(m: string): string | null {
  const t = m.trim();
  if (!t) return 'Escribe el motivo.';
  if (t.length < MOTIVO_LUGAR_MIN || t.length > MOTIVO_LUGAR_MAX) return `El motivo debe tener entre ${MOTIVO_LUGAR_MIN} y ${MOTIVO_LUGAR_MAX} caracteres.`;
  return null;
}
