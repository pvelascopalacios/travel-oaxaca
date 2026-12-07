import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/config.dart';
import '../../core/tema.dart';

/// En qué va una foto de la reseña.
enum EstadoFoto { enCola, subiendo, lista, error }

/// Una foto de la reseña: elegida en el teléfono (con sus bytes) o ya guardada en el servidor (con su url).
class FotoLocal {
  FotoLocal({
    required this.clave,
    this.bytes,
    this.mime = 'image/jpeg',
    this.url,
    this.medioId,
    this.moderacion,
    this.estado = EstadoFoto.enCola,
    this.progreso = 0,
    this.error,
  });

  final int clave;
  Uint8List? bytes;
  String mime;
  String? url;
  String? medioId;

  /// pendiente · aprobado · rechazado (solo de fotos ya guardadas).
  String? moderacion;
  EstadoFoto estado;
  double progreso;
  String? error;

  bool get esRemota => medioId != null;
}

/// El tipo de imagen que acepta el API (JPEG, PNG o WebP) según el nombre del archivo.
String mimeDeArchivo(String nombre) {
  final n = nombre.toLowerCase();
  if (n.endsWith('.png')) return 'image/png';
  if (n.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/// Texto y colores del estado de revisión de una foto.
({String texto, Color fondo, Color tinta})? etiquetaModeracion(String? moderacion) {
  switch (moderacion) {
    case 'pendiente':
      return (texto: 'En revisión', fondo: const Color(0xFFFDF3DC), tinta: const Color(0xFF8A5A00));
    case 'aprobado':
      return (texto: 'Publicada', fondo: Colores.okFondo, tinta: Colores.ok);
    case 'rechazado':
      return (texto: 'No aprobada', fondo: const Color(0xFFFDECEA), tinta: const Color(0xFFB3261E));
  }
  return null;
}

class FotoElegida {
  const FotoElegida(this.bytes, this.mime);
  final Uint8List bytes;
  final String mime;
}

/// Abre la cámara o la galería; la foto se reduce a 1600 px de lado para que pese poco.
Future<FotoElegida?> elegirFoto(ImageSource fuente) async {
  final x = await ImagePicker().pickImage(source: fuente, maxWidth: 1600, maxHeight: 1600, imageQuality: 82);
  if (x == null) return null;
  final bytes = await x.readAsBytes();
  return FotoElegida(bytes, mimeDeArchivo(x.path.isNotEmpty ? x.path : x.name));
}

/// Pregunta de dónde sacar la foto: cámara o galería.
Future<ImageSource?> hojaFuenteFoto(BuildContext context) {
  return showModalBottomSheet<ImageSource>(
    context: context,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    builder: (c) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 16, 18, 12),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Agregar foto', style: titulo(20)),
            const SizedBox(height: 8),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.photo_camera_outlined),
              title: const Text('Tomar una foto', style: TextStyle(fontWeight: FontWeight.w700)),
              onTap: () => Navigator.pop(c, ImageSource.camera),
            ),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Elegir de la galería', style: TextStyle(fontWeight: FontWeight.w700)),
              onTap: () => Navigator.pop(c, ImageSource.gallery),
            ),
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Cancelar', style: TextStyle(color: Colores.suave)),
              onTap: () => Navigator.pop(c),
            ),
          ],
        ),
      ),
    ),
  );
}

/// La imagen de una foto: la del teléfono si la hay, o la del servidor.
Widget imagenDeFoto(FotoLocal f) {
  if (f.bytes != null) return Image.memory(f.bytes!, fit: BoxFit.cover, width: double.infinity, height: double.infinity);
  final u = urlImagen(f.url);
  if (u == null) return const ColoredBox(color: Colores.cantera, child: Center(child: Icon(Icons.image_outlined, color: Colores.suave)));
  return Image.network(u, fit: BoxFit.cover, width: double.infinity, height: double.infinity,
      errorBuilder: (_, __, ___) => const ColoredBox(color: Colores.cantera, child: Center(child: Icon(Icons.broken_image_outlined, color: Colores.suave))));
}

/// "Fotos (opcional · 2 de 3)": las fotos de la reseña con su avance y estado, y el botón para agregar.
class SeccionFotosResena extends StatelessWidget {
  const SeccionFotosResena({
    super.key,
    required this.fotos,
    required this.maximo,
    required this.alAgregar,
    required this.alQuitar,
    required this.alReintentar,
    this.ocupado = false,
  });

  final List<FotoLocal> fotos;
  final int maximo;
  final VoidCallback alAgregar;
  final void Function(int indice) alQuitar;
  final void Function(int indice) alReintentar;
  final bool ocupado;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text.rich(
          TextSpan(
            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
            children: [
              const TextSpan(text: 'Fotos '),
              TextSpan(
                text: '(opcional · ${fotos.length} de $maximo)',
                style: const TextStyle(fontWeight: FontWeight.w500, color: Colores.suave, fontSize: 13),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        GridView.count(
          crossAxisCount: 3,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          children: [
            for (var i = 0; i < fotos.length; i++) _Mosaico(foto: fotos[i], ocupado: ocupado, alQuitar: () => alQuitar(i), alReintentar: () => alReintentar(i)),
            if (fotos.length < maximo)
              Semantics(
                button: true,
                label: 'Agregar foto',
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: ocupado ? null : alAgregar,
                  child: Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: Colores.linea, width: 2),
                    ),
                    child: const Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.add_a_photo_outlined, color: Colores.grana),
                        SizedBox(height: 4),
                        Text('Agregar', style: TextStyle(color: Colores.grana, fontWeight: FontWeight.w700, fontSize: 12)),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        const Text(
          'El equipo las revisa antes de mostrarlas. Máximo 3 fotos.',
          style: TextStyle(fontSize: 12, color: Colores.suave),
        ),
      ],
    );
  }
}

class _Mosaico extends StatelessWidget {
  const _Mosaico({required this.foto, required this.ocupado, required this.alQuitar, required this.alReintentar});
  final FotoLocal foto;
  final bool ocupado;
  final VoidCallback alQuitar;
  final VoidCallback alReintentar;

  @override
  Widget build(BuildContext context) {
    final etiqueta = foto.estado == EstadoFoto.lista ? etiquetaModeracion(foto.moderacion) : null;
    final subiendo = foto.estado == EstadoFoto.subiendo;
    return ClipRRect(
      borderRadius: BorderRadius.circular(14),
      child: Stack(
        fit: StackFit.expand,
        children: [
          imagenDeFoto(foto),
          if (subiendo)
            ColoredBox(
              color: const Color(0x73000000),
              child: Center(
                child: SizedBox(
                  width: 30,
                  height: 30,
                  child: CircularProgressIndicator(value: foto.progreso > 0 ? foto.progreso : null, strokeWidth: 3, color: Colors.white),
                ),
              ),
            ),
          if (foto.estado == EstadoFoto.error)
            Material(
              color: const Color(0xCCB3261E),
              child: InkWell(
                onTap: ocupado ? null : alReintentar,
                child: const Padding(
                  padding: EdgeInsets.all(6),
                  child: Center(
                    child: Text('No se subió.\nToca para reintentar',
                        textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 11)),
                  ),
                ),
              ),
            ),
          if (etiqueta != null)
            Positioned(
              left: 4,
              bottom: 4,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                decoration: BoxDecoration(color: etiqueta.fondo, borderRadius: BorderRadius.circular(10)),
                child: Text(etiqueta.texto, style: TextStyle(color: etiqueta.tinta, fontWeight: FontWeight.w800, fontSize: 10.5)),
              ),
            ),
          if (!subiendo && !ocupado)
            Positioned(
              top: 3,
              right: 3,
              child: Semantics(
                button: true,
                label: 'Quitar foto',
                child: InkWell(
                  onTap: alQuitar,
                  child: Container(
                    width: 28,
                    height: 28,
                    decoration: const BoxDecoration(color: Color(0x99000000), shape: BoxShape.circle),
                    child: const Icon(Icons.close, size: 15, color: Colors.white),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Miniaturas de las fotos de una reseña publicada; tocar una abre el visor.
class MiniaturasResena extends StatelessWidget {
  const MiniaturasResena({super.key, required this.urls});
  final List<String> urls;

  @override
  Widget build(BuildContext context) {
    if (urls.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Wrap(
        spacing: 6,
        runSpacing: 6,
        children: [
          for (var i = 0; i < urls.length; i++)
            Semantics(
              button: true,
              label: 'Ver foto ${i + 1} de ${urls.length}',
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () => abrirVisorFotos(context, urls, i),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: SizedBox(
                    width: 68,
                    height: 68,
                    child: imagenDeFoto(FotoLocal(clave: i, url: urls[i])),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Foto a pantalla completa; se desliza para ver las demás de la reseña y se amplía con dos dedos.
Future<void> abrirVisorFotos(BuildContext context, List<String> urls, int inicial) {
  return Navigator.of(context).push(MaterialPageRoute<void>(
    fullscreenDialog: true,
    builder: (_) => _VisorFotos(urls: urls, inicial: inicial),
  ));
}

class _VisorFotos extends StatefulWidget {
  const _VisorFotos({required this.urls, required this.inicial});
  final List<String> urls;
  final int inicial;

  @override
  State<_VisorFotos> createState() => _VisorFotosState();
}

class _VisorFotosState extends State<_VisorFotos> {
  late final PageController _pagina = PageController(initialPage: widget.inicial);
  late int _actual = widget.inicial;

  @override
  void dispose() {
    _pagina.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        title: Text('${_actual + 1} de ${widget.urls.length}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
        centerTitle: true,
      ),
      body: PageView.builder(
        controller: _pagina,
        itemCount: widget.urls.length,
        onPageChanged: (i) => setState(() => _actual = i),
        itemBuilder: (_, i) {
          final u = urlImagen(widget.urls[i]);
          return InteractiveViewer(
            minScale: 1,
            maxScale: 4,
            child: Center(
              child: u == null
                  ? const Icon(Icons.broken_image_outlined, color: Colors.white54, size: 48)
                  : Image.network(u, fit: BoxFit.contain, errorBuilder: (_, __, ___) => const Icon(Icons.broken_image_outlined, color: Colors.white54, size: 48)),
            ),
          );
        },
      ),
    );
  }
}
