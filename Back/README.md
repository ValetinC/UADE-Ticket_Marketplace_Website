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
- **Mensajeria (ActiveMQ Artemis embebido, persistente en `./data/artemis`):** el topico `ticketpass.eventos` tiene una cola durable por consumidor (`notificaciones`, `auditoria`, `correos`). `CorreoWorker` envia los mails de compra y de confirmacion de suscripcion sin demorar la respuesta al usuario. Agregar un consumidor = agregar una cola en `MessagingConfig` + un `@JmsListener`.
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

## Correos

El backend envia el codigo de validacion del registro, el mail de cada compra (con el QR de las entradas) y las confirmaciones de suscripcion.

- **Por defecto (Mailpit):** los mails no salen a internet; se ven en `http://localhost:8025`. Levantarlo con `docker compose up -d mailpit` desde la raiz del repo.
- **Envio real con Gmail:** copiar `Back/correo.properties.example` como `Back/correo.properties` y completar la cuenta y su contrasena de aplicacion. Ese archivo esta en `.gitignore`: cada uno usa el suyo y las credenciales nunca se suben. Para volver a Mailpit, borrarlo o renombrarlo.

## Administracion

Cuenta administradora: copiar `Back/admin.properties.example` como `Back/admin.properties` (fuera de Git) y completar email y contrasena; al arrancar se crea la cuenta (o se promueve una existente) y se le aplica la contrasena del archivo: para cambiarla, se edita ahi y se reinicia. Al iniciar sesion con ella se abre el panel **Administracion**:

- **Resumen:** recaudacion del dia y del mes, usuarios y ocupacion de los proximos eventos (`GET /api/v1/admin/resumen`).
- **Integracion y mensajeria** (en vivo, cada 3 s): outbox, las tres suscripciones del topico con mensajes en cola, recibidos y consumidos, la DLQ con sus mensajes y el boton para reintentarlos, y las ultimas notificaciones del servicio SOAP (`GET /api/v1/admin/mensajeria`, `POST /api/v1/admin/mensajeria/dlq/reintentar`). Reemplaza a la consola web, que el broker embebido no trae.

Todo `/api/v1/admin/**` exige el rol ADMIN (`SecurityConfig` + `@PreAuthorize`). Una cuenta administradora no compra entradas.

