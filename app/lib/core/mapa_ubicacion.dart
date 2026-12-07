import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import 'tema.dart';

/// Mapa pequeño con un pin en la ubicación de un negocio o lugar.
/// No se mueve con el dedo (para no pelear con el scroll de la ficha): tiene botones + y −,
/// y un toque en el mapa llama a [alTocar] (abrir "cómo llegar").
class MapaUbicacion extends StatefulWidget {
  const MapaUbicacion({super.key, required this.latitud, required this.longitud, this.alTocar, this.alto = 170});

  final double latitud;
  final double longitud;
  final VoidCallback? alTocar;
  final double alto;

  @override
  State<MapaUbicacion> createState() => _MapaUbicacionState();
}

class _MapaUbicacionState extends State<MapaUbicacion> {
  final MapController _mapa = MapController();
  double _zoom = 15;

  void _cambiar(double d) {
    final z = (_zoom + d).clamp(5.0, 18.0);
    if (z == _zoom) return;
    setState(() => _zoom = z);
    _mapa.move(LatLng(widget.latitud, widget.longitud), z);
  }

  @override
  void dispose() {
    _mapa.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final punto = LatLng(widget.latitud, widget.longitud);
    return Semantics(
      label: 'Mapa con la ubicación. Toca para abrir cómo llegar.',
      child: ClipRRect(
        borderRadius: BorderRadius.circular(22),
        child: Container(
          height: widget.alto,
          decoration: BoxDecoration(border: Border.all(color: Colores.linea), borderRadius: BorderRadius.circular(22)),
          child: Stack(
            children: [
              Positioned.fill(
                child: FlutterMap(
                  mapController: _mapa,
                  options: MapOptions(
                    initialCenter: punto,
                    initialZoom: _zoom,
                    minZoom: 5,
                    maxZoom: 18,
                    interactionOptions: const InteractionOptions(flags: InteractiveFlag.none),
                    onTap: widget.alTocar == null ? null : (_, __) => widget.alTocar!(),
                  ),
                  children: [
                    TileLayer(
                      urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                      userAgentPackageName: 'mx.com.traveloaxaca.travel_oaxaca_app',
                      maxNativeZoom: 19,
                    ),
                    MarkerLayer(
                      markers: [
                        Marker(
                          point: punto,
                          width: 44,
                          height: 44,
                          alignment: Alignment.topCenter,
                          child: const Icon(Icons.location_on, size: 44, color: Colores.grana),
                        ),
                      ],
                    ),
                    const SimpleAttributionWidget(
                      source: Text('© OpenStreetMap'),
                      backgroundColor: Color(0xCCFFFFFF),
                    ),
                  ],
                ),
              ),
              Positioned(
                right: 8,
                top: 8,
                child: Column(
                  children: [
                    _Boton(icono: Icons.add, etiqueta: 'Acercar', alTocar: () => _cambiar(1)),
                    const SizedBox(height: 4),
                    _Boton(icono: Icons.remove, etiqueta: 'Alejar', alTocar: () => _cambiar(-1)),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Boton extends StatelessWidget {
  const _Boton({required this.icono, required this.etiqueta, required this.alTocar});
  final IconData icono;
  final String etiqueta;
  final VoidCallback alTocar;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      elevation: 1.5,
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: alTocar,
        child: SizedBox(width: 38, height: 38, child: Tooltip(message: etiqueta, child: Icon(icono, size: 20, color: Colores.tinta))),
      ),
    );
  }
}
