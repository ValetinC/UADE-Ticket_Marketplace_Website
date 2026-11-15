# ADR-001 — Controlador y Experto (GRASP) para la compra

- **Estado:** Aceptado — implementado
- **Fecha:** 08/10/2026

## Contexto
Comprar entradas implica validar el evento (situación, fecha), el cupo del sector, calcular el precio, cobrar, guardar la venta y avisar. Si esa lógica queda en el controller REST o en el front, se duplica y no se puede testear sola.

## Decisión
- `VentaController` (capa de presentación) solo recibe el pedido HTTP, valida el formato y delega.
- `ServicioVentas` es el **Controlador** del caso de uso "comprar": coordina los pasos dentro de una transacción.
- Cada regla vive en su **Experto**: el `Evento` sabe si admite ventas, el `SectorEvento` sabe su cupo y `CalculadoraPrecio` calcula el total.

## Consecuencias
- (+) La lógica está en un solo lugar y se prueba sin levantar HTTP (`CalculadoraPrecioTest`, `ServicioSectoresTest`).
- (+) El precio se calcula en el servidor: el front no puede mandar un precio inventado.
- (−) Un servicio más por caso de uso.

## Alternativas descartadas
- Lógica en el controller: queda una clase enorme y mezclada con HTTP.
- Calcular el precio en el front: inseguro.

## Dónde verlo
`presentacion/VentaController.java`, `business/services/ServicioVentas.java`, `business/pricing/CalculadoraPrecio.java`.
