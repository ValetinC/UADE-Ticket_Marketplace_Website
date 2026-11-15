# ADR-003 — Publish/Subscribe con Transactional Outbox

- **Estado:** Aceptado — implementado
- **Fecha:** 05/10/2026

## Contexto
Una compra dispara cuatro cosas: el correo con el QR, la notificación SOAP, el registro de auditoría y la notificación de la campanita. Hacerlas dentro de la compra la vuelve lenta, y si el correo falla, falla la compra entera. Además, si se publica en el broker y después falla la base (o al revés), se pierden avisos.

## Decisión
- El evento de negocio (`CompraRealizada`, `AvisoCambioEvento`, etc.) se guarda en la tabla **outbox** en la **misma transacción** que la compra.
- `OutboxRelay` lo publica en el tópico `ticketpass.eventos` de **Apache ActiveMQ Artemis**.
- Cuatro suscripciones independientes lo consumen: `notificaciones` (SOAP), `auditoria`, `correos` y `bandeja`.
- Los reintegros van por una cola punto a punto (`ticketpass.reintegros`) con consumidor idempotente.
- Reintentos: 5 intentos con espera creciente; después el mensaje va a la **DLQ**, que se ve y se reintenta desde el panel.

## Consecuencias
- (+) La compra responde rápido y no se pierden avisos aunque el broker esté caído (quedan en el outbox).
- (+) Agregar un consumidor nuevo no toca la compra.
- (−) El correo llega unos segundos después de la compra (consistencia eventual).

## Alternativas descartadas
- Enviar el correo dentro de la compra: acopla la compra a la disponibilidad del servidor de correo.
- Publicar directo en el broker sin outbox: riesgo de perder eventos si falla entre la base y el broker.

## Dónde verlo
`messaging/EventPublisher.java`, `messaging/OutboxRelay.java`, `messaging/MessagingConfig.java`, `messaging/*Worker.java`; panel **Administración → Mensajería**.
