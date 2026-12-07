import { describe, expect, it } from 'vitest';
import { errorDeMotivoLugar, estadoLugarTexto, estrellas, rutaAccionLugar } from './comunidad-lugares';

describe('moderación de lugares', () => {
  it('arma la ruta de cada acción', () => {
    expect(rutaAccionLugar('resena_lugar', 'x1', 'publicar')).toBe('/revision/lugares/resenas/x1/publicar');
    expect(rutaAccionLugar('foto_lugar', 'x2', 'aprobar')).toBe('/revision/lugares/fotos/x2/aprobar');
  });
  it('dibuja las estrellas', () => {
    expect(estrellas(4)).toBe('★★★★☆');
    expect(estrellas(null)).toBe('☆☆☆☆☆');
    expect(estrellas(9)).toBe('★★★★★');
  });
  it('valida el motivo del rechazo de una foto', () => {
    expect(errorDeMotivoLugar('')).toBe('Escribe el motivo.');
    expect(errorDeMotivoLugar('mal')).toContain('entre 5 y 200');
    expect(errorDeMotivoLugar('No es del lugar')).toBeNull();
  });
  it('traduce los estados', () => {
    expect(estadoLugarTexto('aprobado')).toBe('aprobada');
    expect(estadoLugarTexto('otro')).toBe('otro');
  });
});
