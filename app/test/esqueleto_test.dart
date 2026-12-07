import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:travel_oaxaca_app/core/esqueleto.dart';

void main() {
  testWidgets('Esqueleto dibuja su caja con el tamaño pedido', (t) async {
    await t.pumpWidget(const MaterialApp(home: Scaffold(body: Esqueleto(ancho: 120, alto: 20))));
    expect(t.getSize(find.byType(Esqueleto)), const Size(120, 20));
    await t.pump(const Duration(milliseconds: 700));
  });

  testWidgets('EsqFicha y EsqLista se arman sin error', (t) async {
    await t.pumpWidget(const MaterialApp(home: Scaffold(body: Column(children: [Expanded(child: EsqFicha()), Expanded(child: EsqLista(filas: 2))]))));
    await t.pump(const Duration(milliseconds: 300));
    expect(find.byType(Esqueleto), findsWidgets);
  });
}
