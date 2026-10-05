# TicketPass Backend

API Spring Boot 3 + JPA/JDBC SQL. En desarrollo usa H2 en archivo (`./data/ticketpass`); `application-dev.properties` puede cambiarse a MySQL sin tocar los servicios.

## Componentes desplegados

- Usuarios/autenticacion: `POST /api/auth/registro`, `POST /api/auth/login`.
- Eventos: `GET /api/eventos` y `GET /api/eventos/{id}`.
- Ventas: `POST /api/ventas` y `GET /api/ventas/mis-compras`.

## Arquitectura y patrones

Cada componente sigue Controller -> Service -> Repository -> Entity/DTO. Los repositorios son el patron DAO, `ServicioVentas` funciona como Facade, `PaymentStrategy` aplica Strategy y `NotificationFactory` aplica Factory. `CarritoComponent` es stateful por sesion y usa `@PostConstruct`/`@PreDestroy`; `ServicioNotificaciones` es stateless y tambien evidencia callbacks administrados por Spring.

La seguridad usa JWT stateless, BCrypt y autorizacion declarativa por rol: `/api/admin/**` requiere `ROLE_ADMIN`.

## SOAP y mensajeria

Flujo de una compra: `ServicioVentas` → `EventPublisher` (guarda `PagoAprobado` y `CompraRealizada` en la tabla `eventos_outbox`, misma transaccion que la venta) → `OutboxRelay` (cada 1s publica los pendientes en el topico `ticketpass.eventos`) → consumidores → `NotificationWorker` llama por SOAP a `NotificationService` → Email/SMS.

- **SOAP (Apache CXF):** `NotificationService.enviarNotificacion(destinatario, tipo, asunto, mensaje)` → `NotificacionResponse{estado, mensaje, idNotificacion}`. WSDL: `http://localhost:8080/services/NotificationService?wsdl`. Cada envio queda registrado en la tabla `notificaciones`.
- **Mensajeria (ActiveMQ Artemis embebido, persistente en `./data/artemis`):** el topico `ticketpass.eventos` tiene una cola durable por consumidor (`notificaciones`, `auditoria`). Agregar un consumidor = agregar una cola en `MessagingConfig` + un `@JmsListener`.
- **Fallas:** si la cola no esta disponible el evento queda `PENDIENTE` en el outbox y se reintenta. Si el SOAP no responde (timeout `app.soap.timeout-ms`) la compra no se revierte: Artemis reintenta el mensaje (5s, 10s, 20s, 40s) y tras 5 intentos lo mueve a la cola `DLQ`.

## Ejecucion

Requiere Java 17 y Maven 3.9+. Desde `Back/`: `mvn spring-boot:run`.
