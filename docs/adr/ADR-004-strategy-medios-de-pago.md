# ADR-004 — Strategy para los medios de pago

- **Estado:** Aceptado — implementado
- **Fecha:** 26/09/2026

## Contexto
TicketPass acepta tarjeta, Mercado Pago, transferencia y créditos. Cada medio cobra y devuelve el dinero de forma distinta. Con un `switch` por medio de pago, sumar uno nuevo obliga a modificar el servicio de pagos y el de reintegros.

## Decisión
- Interfaz `PaymentStrategy` con `pagar(importe)` y `reintegrar(referencia, importe)`.
- Una clase por medio: `TarjetaStrategy`, `MercadoPagoStrategy`, `TransferenciaBancariaStrategy` y `CreditosStrategy`.
- `ServicioPagos` recibe todas las estrategias (Spring las inyecta en un mapa) y elige la del medio pedido.

## Consecuencias
- (+) Un medio nuevo = una clase nueva (principio Abierto/Cerrado).
- (+) El reintegro sale por el mismo medio con el que se pagó.
- (−) Un medio desconocido se detecta en ejecución (responde 400).

## Alternativas descartadas
- `switch` por medio de pago dentro de `ServicioPagos`.

## Dónde verlo
`business/payment/*Strategy.java`, `business/services/ServicioPagos.java`.
