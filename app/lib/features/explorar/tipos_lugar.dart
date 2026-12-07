/// Los tipos de lugar que acepta el API (tabla lugar, regla lugar_tipo_check).
class TipoLugar {
  const TipoLugar(this.clave, this.nombre, this.emoji);
  final String clave;
  final String nombre;
  final String emoji;
}

const List<TipoLugar> tiposLugar = [
  TipoLugar('pueblo_magico', 'Pueblo Mágico', '✨'),
  TipoLugar('arqueologico', 'Arqueológico', '🏛️'),
  TipoLugar('playa', 'Playa', '🏖️'),
  TipoLugar('cascada', 'Cascada', '💧'),
  TipoLugar('mirador', 'Mirador', '🌄'),
  TipoLugar('bosque', 'Bosque', '🌲'),
  TipoLugar('presa', 'Presa', '🌊'),
  TipoLugar('natural', 'Natural', '🌿'),
  TipoLugar('cultural', 'Cultural', '🎭'),
  TipoLugar('mercado', 'Mercado', '🧺'),
  TipoLugar('templo', 'Templo', '⛪'),
  TipoLugar('otro', 'Otro', '📍'),
];

/// Nombre para mostrar de un tipo ("arqueologico" -> "Arqueológico"). Null si no hay tipo.
String? etiquetaTipoLugar(String? clave) {
  final c = (clave ?? '').trim();
  if (c.isEmpty) return null;
  for (final t in tiposLugar) {
    if (t.clave == c.toLowerCase()) return t.nombre;
  }
  final legible = c.replaceAll(RegExp(r'[_\-]+'), ' ').trim();
  return legible[0].toUpperCase() + legible.substring(1);
}
