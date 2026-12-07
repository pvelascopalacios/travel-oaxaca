import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/cliente.dart';
import '../../core/api/respuesta.dart';
import '../detalle/modelos.dart';

/// Una foto de visitante ya aprobada, para la galería del lugar.
class FotoVisitante {
  const FotoVisitante({required this.url, this.autorNombre});
  final String url;
  final String? autorNombre;

  factory FotoVisitante.desdeJson(Map<String, dynamic> j) =>
      FotoVisitante(url: (j['url'] ?? '').toString(), autorNombre: j['autorNombre']?.toString());
}

/// Reseñas y fotos de visitantes de LUGARES. Aparte del repositorio de negocios para no tocarlo.
class RepositorioLugar {
  RepositorioLugar(this._dio);
  final Dio _dio;

  Future<dynamic> _datos(Response<dynamic> r, [String respaldo = 'Algo salió mal. Inténtalo de nuevo.']) async {
    final api = ApiRespuesta.desdeJson(r.data);
    if (!api.ok) throw ErrorApi(api.mensajes.isNotEmpty ? api.mensajes.first : respaldo, campos: api.errores);
    return api.datos;
  }

  Future<ResenasPublicas> resenas(String slug) async {
    final d = await _datos(await _dio.get('/publico/lugares/$slug/resenas', queryParameters: {'tamano': 5}));
    return ResenasPublicas.desdeJson(d);
  }

  Future<List<FotoVisitante>> fotosVisitantes(String slug) async {
    final d = await _datos(await _dio.get('/publico/lugares/$slug/fotos', queryParameters: {'tamano': 12}));
    final lista = d is Map && d['elementos'] is List ? d['elementos'] as List : const [];
    return lista
        .whereType<Map>()
        .map((e) => FotoVisitante.desdeJson(Map<String, dynamic>.from(e)))
        .where((f) => f.url.isNotEmpty)
        .toList();
  }

  /// Mi reseña de un lugar, o null si todavía no lo reseño.
  Future<ResenaPropia?> miResena(String lugarId) async {
    try {
      final d = await _datos(await _dio.get('/mi/lugares/$lugarId/resena'));
      return d is Map ? ResenaPropia.desdeJson(Map<String, dynamic>.from(d)) : null;
    } catch (e) {
      if (ErrorApi.desde(e).codigo == 404) return null;
      rethrow;
    }
  }

  Future<({String id, String mensaje})> guardarResena({
    required String lugarId,
    String? resenaId,
    required int calificacion,
    String? titulo,
    required String texto,
    DateTime? fechaVisita,
  }) async {
    final cuerpo = <String, dynamic>{
      'calificacion': calificacion,
      'titulo': (titulo ?? '').trim().isEmpty ? null : titulo!.trim(),
      'texto': texto.trim(),
      'fechaVisita': fechaVisita == null ? null : fechaVisita.toIso8601String().substring(0, 10),
      'idioma': 'es',
    };
    final r = resenaId == null
        ? await _dio.post('/mi/lugares/$lugarId/resena', data: cuerpo)
        : await _dio.put('/mi/lugares/resenas/$resenaId', data: cuerpo);
    final api = ApiRespuesta.desdeJson(r.data);
    if (!api.ok) {
      throw ErrorApi(api.mensajes.isNotEmpty ? api.mensajes.first : 'No pudimos guardar tu reseña.', campos: api.errores);
    }
    final id = api.datos is Map ? (api.datos as Map)['id']?.toString() : null;
    return (
      id: (id == null || id.isEmpty) ? (resenaId ?? '') : id,
      mensaje: api.mensajes.isNotEmpty ? api.mensajes.first : 'Listo, guardamos tu reseña.',
    );
  }

  Future<void> borrarResena(String resenaId) async {
    await _dio.delete('/mi/lugares/resenas/$resenaId');
  }

  Future<void> quitarFotoResena(String resenaId, String medioId) async {
    await _dio.delete('/mi/lugares/resenas/$resenaId/fotos/$medioId');
  }

  /// Sube una foto a una reseña propia del lugar. Devuelve el id de la foto.
  Future<String> subirFotoResena({
    required String resenaId,
    required Uint8List bytes,
    required String mime,
    void Function(double)? alProgreso,
  }) async {
    final medioId = await _subirMedio(bytes, mime, alProgreso);
    final r = ApiRespuesta.desdeJson((await _dio.post('/mi/lugares/resenas/$resenaId/fotos', data: {'medioId': medioId})).data);
    if (!r.ok) throw ErrorApi(r.mensajes.isNotEmpty ? r.mensajes.first : 'No pudimos agregar la foto a tu reseña.');
    return medioId;
  }

  /// Sube una foto suelta al lugar (sin reseña). Queda pendiente de revisión.
  Future<String> subirFotoSuelta({
    required String lugarId,
    required Uint8List bytes,
    required String mime,
    void Function(double)? alProgreso,
  }) async {
    final medioId = await _subirMedio(bytes, mime, alProgreso);
    final r = ApiRespuesta.desdeJson((await _dio.post('/mi/lugares/$lugarId/fotos', data: {'medioId': medioId})).data);
    if (!r.ok) throw ErrorApi(r.mensajes.isNotEmpty ? r.mensajes.first : 'No pudimos agregar la foto al lugar.');
    return r.mensajes.isNotEmpty ? r.mensajes.first : '¡Gracias! La foto se mostrará cuando el equipo la revise.';
  }

  /// Pide la URL firmada, sube directo al almacén y confirma. Devuelve el id del medio.
  Future<String> _subirMedio(Uint8List bytes, String mime, void Function(double)? alProgreso) async {
    final pedido = ApiRespuesta.desdeJson((await _dio.post('/mi/medios/subida', data: {'mime': mime, 'bytes': bytes.length})).data);
    if (!pedido.ok || pedido.datos is! Map) {
      throw ErrorApi(pedido.mensajes.isNotEmpty ? pedido.mensajes.first : 'No pudimos preparar la subida de la foto.', campos: pedido.errores);
    }
    final d = Map<String, dynamic>.from(pedido.datos as Map);
    final medioId = (d['medioId'] ?? '').toString();
    final url = (d['urlSubida'] ?? '').toString();
    final encabezados = <String, dynamic>{
      if (d['encabezados'] is Map) ...Map<String, dynamic>.from(d['encabezados'] as Map),
    };
    if (medioId.isEmpty || url.isEmpty) throw const ErrorApi('No pudimos preparar la subida de la foto.');

    // La URL firmada va a otro servidor: sin el token de la app ni la dirección base.
    try {
      await Dio().put(
        url,
        data: Stream<List<int>>.fromIterable([bytes]),
        options: Options(
          headers: {...encabezados, Headers.contentLengthHeader: bytes.length},
          contentType: (encabezados['Content-Type'] ?? encabezados['content-type'] ?? mime).toString(),
          responseType: ResponseType.plain,
          sendTimeout: const Duration(seconds: 60),
          receiveTimeout: const Duration(seconds: 30),
        ),
        onSendProgress: (enviado, total) {
          if (alProgreso != null && total > 0) alProgreso(enviado / total);
        },
      );
    } on DioException {
      throw const ErrorApi('No pudimos subir la foto. Revisa tu internet e inténtalo de nuevo.');
    }

    final confirmada = ApiRespuesta.desdeJson((await _dio.post('/mi/medios/$medioId/confirmar')).data);
    if (!confirmada.ok) {
      throw ErrorApi(confirmada.mensajes.isNotEmpty ? confirmada.mensajes.first : 'No pudimos confirmar la foto.');
    }
    return medioId;
  }
}

final repositorioLugarProvider = Provider<RepositorioLugar>((ref) => RepositorioLugar(ref.watch(dioProvider)));

final resenasLugarProvider =
    FutureProvider.family<ResenasPublicas, String>((ref, slug) => ref.watch(repositorioLugarProvider).resenas(slug));

final fotosVisitantesProvider =
    FutureProvider.family<List<FotoVisitante>, String>((ref, slug) => ref.watch(repositorioLugarProvider).fotosVisitantes(slug));
