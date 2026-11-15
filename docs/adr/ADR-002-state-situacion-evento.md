# ADR-002 — State para la situación del evento

- **Estado:** Aceptado — implementado
- **Fecha:** 26/10/2026 (propuesto) · 15/11/2026 (implementado)

## Contexto
El `Evento` (entidad central) puede estar **Normal**, **Suspendido**, **Reprogramado** o **Cancelado**. Las reglas de qué cambio se permite en cada situación estaban repartidas en varios `if` dentro de `ServicioEventos`, `ServicioReintegros` y `ServicioVentas`. Agregar una situación nueva obligaba a tocarlos todos, y era fácil olvidarse de uno.

## Decisión
- Interfaz sellada `SituacionEvento` con una clase por estado: `Normal`, `Suspendido`, `Reprogramado`, `Cancelado`.
- Cada estado sobrescribe solo las transiciones que permite; las demás lanzan `TransicionInvalida`.
- El `Evento` delega en su estado (`suspender`, `reprogramar`, `cancelar`, `admiteVentas`). En la base se sigue guardando el enum, así que el esquema no cambió.
- `ManejadorErrores` traduce `TransicionInvalida` a **409 Conflict** con Problem Details (RFC 9457).

```
NORMAL ──suspender──▶ SUSPENDIDO ──reprogramar──▶ REPROGRAMADO ──suspender──▶ SUSPENDIDO
NORMAL ──reprogramar──▶ REPROGRAMADO ──reprogramar──▶ REPROGRAMADO
NORMAL / SUSPENDIDO / REPROGRAMADO ──cancelar──▶ CANCELADO (estado final)
```

Respuesta real ante una transición inválida (reprogramar un evento cancelado):

```json
{
  "type": "https://ticketpass.com/problemas/cambio-no-permitido",
  "title": "Cambio no permitido",
  "status": 409,
  "detail": "No se puede reprogramar \"Noche de Jazz\": está cancelado.",
  "instance": "/api/v1/admin/eventos/14/reprogramacion",
  "situacion": "CANCELADO",
  "accion": "reprogramar"
}
```

## Consecuencias
- (+) Una situación nueva = una clase nueva; no se tocan los servicios.
- (+) Las reglas se prueban completas: la tabla estado × acción tiene 12 casos.
- (−) Más clases (cuatro estados y una excepción).

## Alternativas descartadas
- Seguir con `if`/`switch` sobre el enum: cada regla nueva toca varios archivos.
- Una librería de máquinas de estado (Spring Statemachine): demasiado pesada para cuatro estados.

## Dónde verlo
- Código: `data/entity/SituacionEvento.java`, `data/entity/TransicionInvalida.java`, `data/entity/Evento.java`, `presentacion/ManejadorErrores.java`.
- Tests: `SituacionEventoTest` (todas las transiciones, unitario) y `CambiosDeEventoIntegrationTest` (la API responde 409).
