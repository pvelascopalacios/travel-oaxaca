import 'package:flutter/material.dart';

import 'tema.dart';

/// Bloque gris con brillo que pasa de lado a lado: ocupa el lugar de lo que está por cargar.
/// Si el teléfono pide menos movimiento, queda fijo.
class Esqueleto extends StatefulWidget {
  const Esqueleto({super.key, this.ancho, this.alto = 14, this.radio = 10, this.circulo = false});

  final double? ancho;
  final double alto;
  final double radio;
  final bool circulo;

  @override
  State<Esqueleto> createState() => _EsqueletoState();
}

class _EsqueletoState extends State<Esqueleto> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400))..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  static const Color _base = Color(0xFFEADFCC);
  static const Color _brillo = Color(0xFFF6EFE0);

  @override
  Widget build(BuildContext context) {
    final quieto = MediaQuery.disableAnimationsOf(context);
    final forma = widget.circulo ? BoxShape.circle : BoxShape.rectangle;
    final radio = widget.circulo ? null : BorderRadius.circular(widget.radio);
    return ExcludeSemantics(
      child: AnimatedBuilder(
        animation: _c,
        builder: (_, __) {
          final t = quieto ? 0.5 : _c.value;
          return Container(
            width: widget.ancho,
            height: widget.alto,
            decoration: BoxDecoration(
              shape: forma,
              borderRadius: radio,
              gradient: LinearGradient(
                begin: Alignment(-2.0 + 4.0 * t, 0),
                end: Alignment(-1.0 + 4.0 * t, 0),
                colors: const [_base, _brillo, _base],
                stops: const [0.2, 0.5, 0.8],
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Tarjeta vertical de negocio (la de las carruseles de Explorar), todavía vacía.
class EsqTarjetaAlta extends StatelessWidget {
  const EsqTarjetaAlta({super.key});

  @override
  Widget build(BuildContext context) {
    return const SizedBox(
      width: 172,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Esqueleto(ancho: 172, alto: 210, radio: 22),
          SizedBox(height: 10),
          Esqueleto(ancho: 140, alto: 14),
          SizedBox(height: 8),
          Esqueleto(ancho: 96, alto: 12),
          SizedBox(height: 8),
          Esqueleto(ancho: 70, alto: 12),
        ],
      ),
    );
  }
}

/// Carrusel horizontal de tarjetas vacías con el mismo alto que el real.
class EsqCarrusel extends StatelessWidget {
  const EsqCarrusel({super.key, this.conTitulo = true});
  final bool conTitulo;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 26),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (conTitulo) ...const [
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [Esqueleto(ancho: 190, alto: 22), SizedBox(height: 8), Esqueleto(ancho: 130, alto: 12)],
              ),
            ),
            SizedBox(height: 14),
          ],
          SizedBox(
            height: 320,
            child: ListView(
              scrollDirection: Axis.horizontal,
              physics: const NeverScrollableScrollPhysics(),
              padding: const EdgeInsets.symmetric(horizontal: 18),
              children: const [EsqTarjetaAlta(), SizedBox(width: 12), EsqTarjetaAlta(), SizedBox(width: 12), EsqTarjetaAlta()],
            ),
          ),
        ],
      ),
    );
  }
}

/// Fila de lista (foto cuadrada + dos líneas), para resultados, favoritos y listas.
class EsqFila extends StatelessWidget {
  const EsqFila({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Colores.linea)),
      child: const Row(
        children: [
          Esqueleto(ancho: 78, alto: 78, radio: 16),
          SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [Esqueleto(alto: 15), SizedBox(height: 8), Esqueleto(ancho: 120, alto: 12), SizedBox(height: 8), Esqueleto(ancho: 80, alto: 12)],
            ),
          ),
        ],
      ),
    );
  }
}

/// Varias filas vacías en columna.
class EsqLista extends StatelessWidget {
  const EsqLista({super.key, this.filas = 6, this.relleno = const EdgeInsets.fromLTRB(18, 8, 18, 18)});
  final int filas;
  final EdgeInsets relleno;

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      physics: const NeverScrollableScrollPhysics(),
      padding: relleno,
      itemCount: filas,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (_, __) => const EsqFila(),
    );
  }
}

/// Ficha de negocio, lugar o evento mientras carga: foto, título, etiquetas, texto y un bloque de mapa.
class EsqFicha extends StatelessWidget {
  const EsqFicha({super.key});

  @override
  Widget build(BuildContext context) {
    return const SingleChildScrollView(
      physics: NeverScrollableScrollPhysics(),
      padding: EdgeInsets.fromLTRB(18, 0, 18, 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Esqueleto(alto: 230, radio: 26),
          SizedBox(height: 18),
          Esqueleto(ancho: 230, alto: 28),
          SizedBox(height: 10),
          Esqueleto(ancho: 150, alto: 13),
          SizedBox(height: 14),
          Row(children: [Esqueleto(ancho: 86, alto: 24, radio: 14), SizedBox(width: 8), Esqueleto(ancho: 110, alto: 24, radio: 14)]),
          SizedBox(height: 18),
          Esqueleto(alto: 13),
          SizedBox(height: 8),
          Esqueleto(alto: 13),
          SizedBox(height: 8),
          Esqueleto(ancho: 200, alto: 13),
          SizedBox(height: 28),
          Esqueleto(ancho: 120, alto: 20),
          SizedBox(height: 12),
          Esqueleto(alto: 160, radio: 22),
        ],
      ),
    );
  }
}
