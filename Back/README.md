# TicketPass Backend

API Spring Boot 3 + JPA/JDBC SQL. En desarrollo usa H2 en archivo (`./data/ticketpass`); `application-dev.properties` puede cambiarse a MySQL sin tocar los servicios.

## Componentes desplegados

- Usuarios/autenticacion: `POST /api/v1/auth/registro`, `POST /api/v1/auth/login`.
- Eventos: `GET /api/v1/eventos` y `GET /api/v1/eventos/{id}`.
- Asientos: los eventos configurados con `asientosNumerados: true` exponen el mapa y su disponibilidad en `GET /api/v1/eventos/{id}/asientos`. La compra incluye `asientos` con un identificador único por entrada; la API bloquea el evento durante la reserva y rechaza asientos ya ocupados. Los eventos sin mapa (incluidos los festivales) continúan vendiendo por sector/área.
- Ventas: `POST /api/v1/ventas` y `GET /api/v1/ventas/mis-compras`. El precio lo calcula el servidor: precio base x multiplicador del sector (`campo-vip` 1,4; `campo-general` 1,0; `platea-baja` 1,2; `platea-alta` 0,8) + 8% de cargo por servicio.

## Arquitectura y patrones

Cada componente sigue Controller -> Service -> Repository -> Entity/DTO. Los repositorios son el patron DAO, `ServicioVentas` funciona como Facade, `PaymentStrategy` aplica Strategy y `NotificationFactory` aplica Factory. `CarritoComponent` es stateful por sesion y usa `@PostConstruct`/`@PreDestroy`; `ServicioNotificaciones` es stateless y tambien evidencia callbacks administrados por Spring.

La seguridad usa JWT stateless, BCrypt y autorizacion declarativa por rol: `/api/v1/admin/**` requiere `ROLE_ADMIN`.

## SOAP y mensajeria

Flujo de una compra: `ServicioVentas` → `EventPublisher` (guarda `PagoAprobado` y `CompraRealizada` en la tabla `eventos_outbox`, misma transaccion que la venta) → `OutboxRelay` (cada 1s publica los pendientes en el topico `ticketpass.eventos`) → consumidores → `NotificationWorker` llama por SOAP a `NotificationService` → Email/SMS.

- **SOAP (Apache CXF):** `NotificationService.enviarNotificacion(destinatario, tipo, asunto, mensaje)` → `NotificacionResponse{estado, mensaje, idNotificacion}`. WSDL: `http://localhost:8080/services/NotificationService?wsdl`. Cada envio queda registrado en la tabla `notificaciones`.
- **Mensajeria (ActiveMQ Artemis embebido, persistente en `./data/artemis`):** el topico `ticketpass.eventos` tiene una cola durable por consumidor (`notificaciones`, `auditoria`). Agregar un consumidor = agregar una cola en `MessagingConfig` + un `@JmsListener`.
- **Fallas:** si la cola no esta disponible el evento queda `PENDIENTE` en el outbox y se reintenta. Si el SOAP no responde (timeout `app.soap.timeout-ms`) la compra no se revierte: Artemis reintenta el mensaje (5s, 10s, 20s, 40s) y tras 5 intentos lo mueve a la cola `DLQ`.

## Ejecucion

Requiere Java 17 y Maven 3.9+. Inicia el backend en una terminal y mantenla abierta:

```powershell
cd Back
mvn spring-boot:run
```

Desde otra terminal, en la raiz del repositorio, inicia el frontend con npm:

```powershell
npm install
npm run dev
```

Abre `http://localhost:8443/`. El frontend consume `http://localhost:8080/api/v1`; por eso ambos servidores deben estar activos. Ejecuta el backend desde `Back/` para usar la base persistente `Back/data/ticketpass` y conservar usuarios y compras locales.
