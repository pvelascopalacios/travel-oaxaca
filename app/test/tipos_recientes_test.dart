import 'package:flutter_test/flutter_test.dart';
import 'package:travel_oaxaca_app/core/busquedas_recientes.dart';
import 'package:travel_oaxaca_app/features/explorar/tipos_lugar.dart';

void main() {
  group('etiquetaTipoLugar', () {
    test('usa el nombre con acento', () {
      expect(etiquetaTipoLugar('arqueologico'), 'Arqueológico');
      expect(etiquetaTipoLugar('cascada'), 'Cascada');
    });
    test('un tipo desconocido se vuelve legible y vacío es nulo', () {
      expect(etiquetaTipoLugar('zona_nueva'), 'Zona nueva');
      expect(etiquetaTipoLugar(null), isNull);
      expect(etiquetaTipoLugar('  '), isNull);
    });
    test('los 11 tipos del API están', () {
      expect(tiposLugar.map((t) => t.clave).toSet(), {'arqueologico', 'natural', 'cultural', 'playa', 'mercado', 'templo', 'otro', 'bosque', 'mirador', 'cascada', 'presa', 'pueblo_magico'});
    });
  });

  group('agregarReciente', () {
    test('pone lo nuevo primero y no repite sin importar mayúsculas', () {
      expect(agregarReciente(['mezcal', 'playa'], 'Playa'), ['Playa', 'mezcal']);
    });
    test('ignora textos de menos de 2 letras', () {
      final base = ['mezcal'];
      expect(agregarReciente(base, ' a '), base);
    });
    test('guarda máximo 8', () {
      var l = <String>[];
      for (var i = 0; i < 12; i++) {
        l = agregarReciente(l, 'busqueda $i');
      }
      expect(l.length, 8);
      expect(l.first, 'busqueda 11');
    });
  });
}
