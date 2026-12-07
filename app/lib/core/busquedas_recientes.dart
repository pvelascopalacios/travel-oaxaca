import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

const int maxBusquedasRecientes = 8;

/// Pone [texto] al principio, sin repetir (sin importar mayúsculas) y con tope de [maximo].
/// Textos de menos de 2 letras no se guardan.
List<String> agregarReciente(List<String> actuales, String texto, {int maximo = maxBusquedasRecientes}) {
  final t = texto.trim();
  if (t.length < 2) return actuales;
  final clave = t.toLowerCase();
  final nueva = [t, ...actuales.where((e) => e.toLowerCase() != clave)];
  return nueva.length > maximo ? nueva.sublist(0, maximo) : nueva;
}

/// Las búsquedas recientes, guardadas en el teléfono (no se suben al servidor).
class BusquedasRecientes extends StateNotifier<List<String>> {
  BusquedasRecientes([FlutterSecureStorage? almacen])
      : _almacen = almacen ?? const FlutterSecureStorage(),
        super(const []) {
    _cargar();
  }

  final FlutterSecureStorage _almacen;
  static const _clave = 'busquedas_recientes';

  Future<void> _cargar() async {
    try {
      final crudo = await _almacen.read(key: _clave);
      if (crudo == null) return;
      final lista = (jsonDecode(crudo) as List).map((e) => e.toString()).toList();
      if (mounted) state = lista.take(maxBusquedasRecientes).toList();
    } catch (_) {
      // Si no se puede leer, se empieza vacío.
    }
  }

  Future<void> _guardar() async {
    try {
      await _almacen.write(key: _clave, value: jsonEncode(state));
    } catch (_) {}
  }

  Future<void> agregar(String texto) async {
    final nueva = agregarReciente(state, texto);
    if (identical(nueva, state)) return;
    state = nueva;
    await _guardar();
  }

  Future<void> quitar(String texto) async {
    state = state.where((e) => e != texto).toList();
    await _guardar();
  }

  Future<void> borrarTodo() async {
    state = const [];
    try {
      await _almacen.delete(key: _clave);
    } catch (_) {}
  }
}

final busquedasRecientesProvider = StateNotifierProvider<BusquedasRecientes, List<String>>((ref) => BusquedasRecientes());
