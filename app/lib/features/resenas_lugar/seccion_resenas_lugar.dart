import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/respuesta.dart';
import '../../core/sesion/sesion.dart';
import '../../core/tema.dart';
import '../detalle/modelos.dart';
import '../../core/esqueleto.dart';
import '../detalle/widgets.dart';
import '../resenas/fotos_resena.dart';
import 'escribir_resena_lugar_pantalla.dart';
import 'repositorio_lugar.dart';

/// Comprueba que haya sesión y correo confirmado. Si no, avisa (y manda a Ingresar) y devuelve false.
Future<bool> _puedeParticipar(BuildContext context, WidgetRef ref, String queHacer) async {
  final mensajes = ScaffoldMessenger.of(context);
  final router = GoRouter.of(context);
  void aviso(String t) => mensajes
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(t)));
  var usuario = ref.read(sesionProvider).valueOrNull;
  if (usuario == null) {
    aviso('Ingresa para $queHacer.');
    router.push('/ingresar');
    return false;
  }
  if (!usuario.correoVerificado) {
    await ref.read(sesionProvider.notifier).refrescarPerfil();
    usuario = ref.read(sesionProvider).valueOrNull ?? usuario;
  }
  if (!usuario.correoVerificado) {
    aviso('Confirma tu correo para $queHacer. Abre el enlace que te enviamos.');
    return false;
  }
  return true;
}

/// Reseñas de visitantes de un lugar: calificación (con 3 o más), las últimas reseñas con sus fotos,
/// y los botones para reseñar o subir una foto.
class SeccionResenasLugar extends ConsumerStatefulWidget {
  const SeccionResenasLugar({super.key, required this.lugar});
  final LugarDetalle lugar;

  @override
  ConsumerState<SeccionResenasLugar> createState() => _EstadoSeccion();
}

class _EstadoSeccion extends ConsumerState<SeccionResenasLugar> {
  bool _subiendo = false;

  Future<void> _escribir() async {
    if (!await _puedeParticipar(context, ref, 'dejar tu reseña') || !mounted) return;
    final l = widget.lugar;
    final mensajes = ScaffoldMessenger.of(context);
    final router = GoRouter.of(context);
    try {
      final existente = await ref.read(repositorioLugarProvider).miResena(l.id);
      final cambio = await router.push<bool>(
        '/resena-lugar',
        extra: EscribirResenaLugarArgs(
          lugar: LugarParaResena(
            id: l.id,
            slug: l.slug,
            nombre: l.nombre,
            subtitulo: l.subtitulo,
            portadaUrl: l.fotos.isEmpty ? null : l.fotos.first.url,
          ),
          existente: existente,
        ),
      );
      if (cambio == true) {
        ref.invalidate(resenasLugarProvider(l.slug));
        ref.invalidate(fotosVisitantesProvider(l.slug));
      }
    } catch (e) {
      mensajes
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(ErrorApi.desde(e).general)));
    }
  }

  Future<void> _subirFoto() async {
    if (_subiendo || !await _puedeParticipar(context, ref, 'subir una foto') || !mounted) return;
    final mensajes = ScaffoldMessenger.of(context);
    void aviso(String t) => mensajes
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(t)));
    final fuente = await hojaFuenteFoto(context);
    if (fuente == null || !mounted) return;
    FotoElegida? foto;
    try {
      foto = await elegirFoto(fuente);
    } catch (_) {
      aviso('No pudimos abrir la cámara o la galería. Revisa los permisos de la app.');
      return;
    }
    if (foto == null || !mounted) return;
    setState(() => _subiendo = true);
    try {
      final mensaje = await ref.read(repositorioLugarProvider).subirFotoSuelta(lugarId: widget.lugar.id, bytes: foto.bytes, mime: foto.mime);
      aviso(mensaje);
    } catch (e) {
      aviso(ErrorApi.desde(e).general);
    } finally {
      if (mounted) setState(() => _subiendo = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final slug = widget.lugar.slug;
    final datos = ref.watch(resenasLugarProvider(slug));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TituloSeccion('Reseñas', accion: 'Escribir reseña', alAccion: _escribir),
        const SizedBox(height: 10),
        datos.when(
          loading: () => const Column(children: [Esqueleto(alto: 90, radio: 20), SizedBox(height: 10), Esqueleto(alto: 70, radio: 20)]),
          error: (_, __) => const Text('No pudimos cargar las reseñas.', style: TextStyle(color: Colores.suave)),
          data: (r) => _Contenido(resenas: r),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: _subiendo ? null : _subirFoto,
          icon: _subiendo
              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
              : const Icon(Icons.add_a_photo_outlined, size: 19),
          label: Text(_subiendo ? 'Subiendo…' : 'Subir una foto de este lugar'),
          style: OutlinedButton.styleFrom(
            foregroundColor: Colores.grana,
            side: const BorderSide(color: Colores.grana, width: 1.5),
            minimumSize: const Size(0, 44),
            shape: const StadiumBorder(),
          ),
        ),
        const Padding(
          padding: EdgeInsets.only(top: 6),
          child: Text('Solo fotos tuyas de este lugar. Las revisamos antes de publicarlas.', style: TextStyle(fontSize: 12, color: Colores.suave)),
        ),
      ],
    );
  }
}

class _Contenido extends StatelessWidget {
  const _Contenido({required this.resenas});
  final ResenasPublicas resenas;

  @override
  Widget build(BuildContext context) {
    final r = resenas;
    if (r.total == 0 && r.resenas.isEmpty) {
      return const TarjetaBlanca(
        hijo: Text('Todavía no hay reseñas. Sé la primera persona en contar cómo te fue.', style: TextStyle(height: 1.4)),
      );
    }
    final maxVal = r.distribucion.values.fold<int>(1, (a, b) => b > a ? b : a);
    return Column(
      children: [
        if (r.total >= 3)
          TarjetaBlanca(
            hijo: Row(
              children: [
                Column(
                  children: [
                    Text(r.promedio.toStringAsFixed(1), style: titulo(38)),
                    const Icon(Icons.star_rounded, color: Colores.maiz, size: 18),
                    Text('${r.total} reseñas', style: const TextStyle(fontSize: 12, color: Colores.suave)),
                  ],
                ),
                const SizedBox(width: 18),
                Expanded(
                  child: Column(
                    children: [
                      for (var e = 5; e >= 1; e--)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 3),
                          child: Row(
                            children: [
                              Text('$e', style: const TextStyle(fontSize: 12, color: Colores.suave)),
                              const SizedBox(width: 8),
                              Expanded(
                                child: ClipRRect(
                                  borderRadius: BorderRadius.circular(4),
                                  child: LinearProgressIndicator(
                                    value: (r.distribucion[e] ?? 0) / maxVal,
                                    minHeight: 7,
                                    backgroundColor: Colores.cantera,
                                    color: Colores.maiz,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          )
        else
          const TarjetaBlanca(hijo: Text('Aún hay pocas reseñas para mostrar una calificación.', style: TextStyle(height: 1.4, color: Colores.suave))),
        for (final x in r.resenas.take(3)) ...[
          const SizedBox(height: 10),
          TarjetaBlanca(
            hijo: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(child: Text(x.autorNombre, style: const TextStyle(fontWeight: FontWeight.w800))),
                    const SizedBox(width: 8),
                    Text('★' * x.calificacion.clamp(0, 5), style: const TextStyle(color: Colores.maiz, fontSize: 13)),
                  ],
                ),
                if ((x.titulo ?? '').isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(x.titulo!, style: const TextStyle(fontWeight: FontWeight.w700)),
                ],
                if ((x.texto ?? '').isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(x.texto!, style: const TextStyle(fontSize: 13.5, height: 1.45)),
                ],
                MiniaturasResena(urls: [for (final f in x.fotos) if (f.moderacion == 'aprobado') f.url]),
              ],
            ),
          ),
        ],
      ],
    );
  }
}
