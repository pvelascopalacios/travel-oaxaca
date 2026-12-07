import 'package:flutter_test/flutter_test.dart';
import 'package:travel_oaxaca_app/features/detalle/modelos.dart';
import 'package:travel_oaxaca_app/features/resenas_lugar/repositorio_lugar.dart';

void main() {
  test('la foto de un visitante lee url y autor', () {
    final f = FotoVisitante.desdeJson({'medioId': 'a', 'url': 'https://x/f.jpg', 'autorNombre': 'Ana P.'});
    expect(f.url, 'https://x/f.jpg');
    expect(f.autorNombre, 'Ana P.');
  });

  test('las reseñas de un lugar tienen la misma forma que las de un negocio', () {
    final r = ResenasPublicas.desdeJson({
      'resenas': {
        'elementos': [
          {
            'id': '1',
            'calificacion': 5,
            'texto': 'Hermoso lugar para ver el amanecer',
            'autorNombre': 'Luis R.',
            'fotos': [
              {'medioId': 'm1', 'url': 'https://x/1.jpg', 'moderacion': 'aprobado'}
            ],
          }
        ],
        'total': 1,
      },
      'calificacion': {
        'promedio': 5.0,
        'total': 1,
        'distribucion': {'5': 1},
      },
    });
    expect(r.total, 1);
    expect(r.resenas.single.fotos.single.moderacion, 'aprobado');
    expect(r.distribucion[5], 1);
  });
}
