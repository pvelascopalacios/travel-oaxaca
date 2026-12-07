import { LEGAL, partesTexto } from '../../core/legal';

describe('textos legales', () => {
  it('español e inglés tienen las mismas secciones, en el mismo orden', () => {
    for (const doc of ['privacidad', 'terminos'] as const) {
      expect(LEGAL.en[doc].secciones.map((s) => s.id)).toEqual(LEGAL.es[doc].secciones.map((s) => s.id));
    }
  });

  it('los ids de sección no se repiten dentro de un documento', () => {
    for (const idioma of ['es', 'en'] as const) {
      for (const doc of ['privacidad', 'terminos'] as const) {
        const ids = LEGAL[idioma][doc].secciones.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });

  it('parte las negritas sin dejar asteriscos', () => {
    expect(partesTexto('Hola **mundo** feliz')).toEqual([
      { t: 'Hola ', b: false },
      { t: 'mundo', b: true },
      { t: ' feliz', b: false },
    ]);
  });
});
