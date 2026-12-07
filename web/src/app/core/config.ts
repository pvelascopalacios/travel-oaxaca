import { InjectionToken } from '@angular/core';

/** Dirección de la API. En el navegador es la del mismo dominio de la web (proxy inverso o proxy de desarrollo). */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  // Con dirección completa (no relativa) para que el navegador reuse lo que ya descargó el servidor.
  factory: () => (typeof location !== 'undefined' ? location.origin : '') + '/api/v1',
});

/** Dirección pública de la web, para enlaces canónicos y hreflang. */
export const SITE_URL = new InjectionToken<string>('SITE_URL', {
  providedIn: 'root',
  factory: () => (typeof location !== 'undefined' ? location.origin : 'http://localhost:4000'),
});

/**
 * Dirección del portal del negocio, a donde mandan los botones de «Para negocios».
 * En desarrollo es localhost:4300. En producción CAMBIA `PORTAL_PRODUCCION` por el dominio real de tu portal
 * (o provee este token con otro valor al arrancar la app).
 */
export const PORTAL_PRODUCCION = 'https://portal.andanzaoaxaca.mx';
export const PORTAL_URL = new InjectionToken<string>('PORTAL_URL', {
  providedIn: 'root',
  factory: () =>
    typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname)
      ? 'http://localhost:4300'
      : PORTAL_PRODUCCION,
});

export const IDIOMAS = ['es', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];
/** Redes del pie. Pon la dirección completa; si la dejas vacía, ese ícono no aparece. */
export const REDES_PUBLICAS: {
  clave: 'facebook' | 'instagram' | 'tiktok';
  etiqueta: string;
  url: string;
}[] = [
  {
    clave: 'facebook',
    etiqueta: 'Facebook · Oaxaca Explora',
    url: 'https://www.facebook.com/exploraoaxacamexico',
  },
  { clave: 'instagram', etiqueta: 'Instagram', url: '' },
  { clave: 'tiktok', etiqueta: 'TikTok', url: '' },
];

/**
 * Contacto público del pie. El WhatsApp va solo con dígitos y con lada de país, sin «+» ni espacios
 * (ej. '529511234567'). Si dejas ambos vacíos, el bloque de contacto no se muestra.
 */
export const CONTACTO_PUBLICO = { correo: '', whatsapp: '' };

/** Dirección de la app en Google Play. Mientras esté vacía, el pie muestra «Pronto». */
export const APP_ANDROID_URL = '';
