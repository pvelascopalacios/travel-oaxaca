import 'package:flutter_test/flutter_test.dart';
import 'package:travel_oaxaca_app/features/detalle/modelos.dart';
import 'package:travel_oaxaca_app/features/resenas/fotos_resena.dart';

void main() {
  test('mimeDeArchivo acepta JPEG, PNG y WebP y usa JPEG por omisión', () {
    expect(mimeDeArchivo('/tmp/a.PNG'), 'image/png');
    expect(mimeDeArchivo('foto.webp'), 'image/webp');
    expect(mimeDeArchivo('foto.jpg'), 'image/jpeg');
    expect(mimeDeArchivo('image_picker_123'), 'image/jpeg');
  });

  test('etiquetaModeracion da el texto de cada estado', () {
    expect(etiquetaModeracion('pendiente')?.texto, 'En revisión');
    expect(etiquetaModeracion('aprobado')?.texto, 'Publicada');
    expect(etiquetaModeracion('rechazado')?.texto, 'No aprobada');
    expect(etiquetaModeracion(null), isNull);
  });

  test('Resena lee las fotos y se las salta si faltan o vienen mal', () {
    final r = Resena.desdeJson({
      'id': 'r1',
      'calificacion': 5,
      'autorNombre': 'Sandra B.',
      'fotos': [
        {'medioId': 'm1', 'url': '/medios/m1.jpg', 'moderacion': 'aprobado'},
        {'medioId': '', 'url': 'x'},
        'basura',
      ],
    });
    expect(r.fotos.length, 1);
    expect(r.fotos.first.url, '/medios/m1.jpg');
    expect(Resena.desdeJson({'id': 'r2', 'calificacion': 4}).fotos, isEmpty);
  });

  test('ResenaPropia conserva el estado de revisión de cada foto', () {
    final r = ResenaPropia.desdeJson({
      'id': 'r1',
      'calificacion': 5,
      'fotos': [
        {'medioId': 'a', 'url': '/a.jpg', 'moderacion': 'pendiente'},
        {'medioId': 'b', 'url': '/b.jpg', 'moderacion': 'rechazado'},
      ],
    });
    expect(r.fotos.map((f) => f.moderacion), ['pendiente', 'rechazado']);
  });
}
