# TicketPass Backend

API Spring Boot 3 + JPA/JDBC SQL. En desarrollo usa H2 en archivo (`./data/ticketpass`); `application-dev.properties` puede cambiarse a MySQL sin tocar los servicios.

## Componentes desplegados

- Usuarios/autenticacion: `POST /api/v1/auth/registro`, `POST /api/v1/auth/login`.
- Eventos: `GET /api/v1/eventos` y `GET /api/v1/eventos/{id}`.
- Tipos de entrada: cada evento tiene los suyos (hasta 8), definidos por el admin en el formulario del evento: nombre, descripcion, precio, entradas a la venta y si es numerado (filas x asientos por fila). El precio "desde", el stock y si tiene asientos del evento salen de ahi. Un tipo con entradas vendidas no se puede borrar ni cambiar su distribucion de asientos (si el precio, que vale para las compras nuevas). Los eventos anteriores se migraron solos a los 4 sectores fijos de antes (Campo VIP, Campo General, Platea Baja, Platea Alta), con el mismo precio y el stock repartido.
- Asientos: los tipos de entrada numerados exponen el mapa y su disponibilidad en `GET /api/v1/eventos/{id}/asientos` (asientos `<codigo del tipo>-<fila>-<numero>`). La compra incluye `asientos` con un identificador unico por entrada; la API bloquea el evento durante la reserva y rechaza asientos ya ocupados. Los tipos no numerados se venden por cantidad.
- Ventas: `POST /api/v1/ventas` (con `sector` = codigo del tipo de entrada) y `GET /api/v1/ventas/mis-compras`. El precio lo calcula el servidor: precio del tipo de entrada + 8% de cargo por servicio. Un reintegro devuelve el cupo (y los asientos) a su tipo de entrada.

## Arquitectura y patrones

Cada componente sigue Controller -> Service -> Repository -> Entity/DTO. Los repositorios son el patron DAO, `ServicioVentas` funciona como Facade, `PaymentStrategy` aplica Strategy y `NotificationFactory` aplica Factory. `CarritoComponent` es stateful por sesion y usa `@PostConstruct`/`@PreDestroy`; `ServicioNotificaciones` es stateless y tambien evidencia callbacks administrados por Spring.

La seguridad usa JWT stateless, BCrypt y autorizacion declarativa por rol: `/api/v1/admin/**` requiere `ROLE_ADMIN`.

## SOAP y mensajeria

Flujo de una compra: `ServicioVentas` → `EventPublisher` (guarda `PagoAprobado` y `CompraRealizada` en la tabla `eventos_outbox`, misma transaccion que la venta) → `OutboxRelay` (cada 1s publica los pendientes en el topico `ticketpass.eventos`) → consumidores → `NotificationWorker` llama por SOAP a `NotificationService` → Email/SMS.

- **SOAP externo (Apache CXF):** el sistema legado corre en el contenedor `soap-service`. `NotificationService.enviarNotificacion(destinatario, tipo, asunto, mensaje)` → `NotificacionResponse{estado, mensaje, idNotificacion}`. WSDL: `http://localhost:8081/services/NotificationService?wsdl`. El backend consume el servicio por la red Docker y registra cada resultado exitoso en la tabla `notificaciones`.
- **Mensajeria (ActiveMQ Artemis embebido, persistente en `./data/artemis`):** el topico `ticketpass.eventos` tiene una cola durable por consumidor (`notificaciones`, `auditoria`, `correos`). `CorreoWorker` envia los mails de compra y de confirmacion de suscripcion sin demorar la respuesta al usuario. Agregar un consumidor = agregar una cola en `MessagingConfig` + un `@JmsListener`.
- **Fallas:** si la cola no esta disponible el evento queda `PENDIENTE` en el outbox y se reintenta. Si el SOAP no responde (timeout `app.soap.timeout-ms`) la compra no se revierte: Artemis reintenta el mensaje (5s, 10s, 20s, 40s) y tras 5 intentos lo mueve a la cola `DLQ`.

## Ejecucion

### Opcion A: todo en Docker (solo requiere Docker Desktop)

Desde la raiz del repositorio:

```bash
docker compose up -d --build
```

La primera vez tarda unos minutos (compila backend y frontend). Despues queda:

| Servicio | Direccion |
|---|---|
| Pagina | http://localhost:8443 |
| API | http://localhost:8080/api/v1 |
| Servicio SOAP | http://localhost:8081/services/NotificationService?wsdl |
| Bandeja de mails de prueba (Mailpit) | http://localhost:8025 |
| Consola del broker (Artemis) | http://localhost:8161 |

- La cuenta admin, el Gmail y la clave JWT se toman de `Back/admin.properties`, `Back/correo.properties` y `Back/secretos.properties` (se montan solo lectura; no entran en la imagen). Sin `correo.properties`, los mails van a Mailpit.
- La base de datos es la misma que usa `npm start` (`Back/data/`): las cuentas, eventos y compras son las mismas en los dos modos. Los mensajes del broker quedan en un volumen de Docker. `docker compose down` apaga todo sin borrar datos.
- No se puede usar a la vez que `npm start` (usan los mismos puertos 8080 y 8443).

### Opcion B: npm start (desarrollo)

Requiere Node.js/npm, Java 17 y Maven 3.9+. Desde la raiz del repositorio, ejecuta:

```bash
npm start
```

El comando inicia el backend en `http://localhost:8080` y el frontend en `http://localhost:8443`. Si faltan las dependencias de npm, las instala antes de iniciar. El backend usa H2; Mailpit es opcional y se inicia por separado con `docker compose up -d mailpit`. Para detener ambos procesos, usa `Ctrl+C`.

Los datos persistentes del backend se guardan en `Back/data/` porque el lanzador inicia Maven desde esa carpeta.

#### Broker de mensajeria (Artemis en Docker)

El broker puede correr en Docker (recomendado) o embebido dentro del backend. `npm start` elige solo: si encuentra Artemis en `localhost:61616` usa ese; si no, el embebido. Lo indica al arrancar (`Broker: Artemis de Docker` o `Broker: embebido`).

```bash
docker compose up -d artemis
npm start
```

- Con el de Docker, el backend crea al arrancar el topico `ticketpass.eventos`, sus 4 suscripciones, la cola `ticketpass.reintegros` y la regla de reintentos (5, 10, 20 y 40 s, luego DLQ). No hay que configurar nada a mano.
- Consola web de Artemis: `http://localhost:8161` (usuario y clave de desarrollo: `artemis` / `artemis`). El panel de administracion de TicketPass (seccion Mensajeria) muestra lo mismo.
- Los mensajes persisten en el volumen `artemis-datos` aunque se apague o se recree el contenedor.
- Para forzar un modo: `ARTEMIS_MODE=native` (Docker, junto con `ARTEMIS_EMBEDDED=false` para no levantar también el embebido) o `ARTEMIS_MODE=embedded`.

**Prueba de resiliencia (apagar el broker en la demo):**

1. Con todo andando, `docker compose stop artemis`.
2. Comprar una entrada: la compra se confirma igual y el evento queda guardado en el outbox (panel de Mensajeria: "pendientes" del outbox).
3. `docker compose start artemis`: en unos segundos el outbox lo publica solo, los consumidores se reconectan y llegan el correo y la notificacion. No se pierde ningun mensaje.

`BrokerExternoIntegrationTest` prueba lo mismo de forma automatica con un Artemis real levantado por Testcontainers (se saltea si la maquina no tiene Docker).

## Pruebas locales

Instala Chromium de Playwright una vez:

```bash
npx playwright install chromium
```

Luego ejecuta:

```bash
npm test
```

El comando ejecuta tests de integración y mutación del backend, tests unitarios frontend con cobertura, chequeo de tipos, build, pruebas E2E de navegador y auditoría de dependencias. Para correr solo una suite: `npm run test:backend`, `npm run test:frontend` o `npm run test:e2e`. Las pruebas E2E levantan ambos servidores en puertos 8080 y 8443 y usan una base efímera y credenciales de prueba; no utilizan la base persistente local.

La prueba de carga `npm run test:load` requiere k6 instalado y que la aplicación ya esté ejecutándose con `npm start`; simula 50 usuarios durante 5 minutos y verifica p95 < 500 ms y errores < 1 %. En GitHub Actions se corre manualmente con `workflow_dispatch` para no sumar cinco minutos a cada build.

## Correos

El backend envia el codigo de validacion del registro, el mail de cada compra (con el QR de las entradas) y las confirmaciones de suscripcion.

- **Por defecto (Mailpit):** los mails no salen a internet; se ven en `http://localhost:8025`. Levantarlo con `docker compose up -d mailpit` desde la raiz del repo.
- **Envio real con Gmail:** copiar `Back/correo.properties.example` como `Back/correo.properties` y completar la cuenta y su contrasena de aplicacion (pedirla al equipo por un canal privado, nunca por el repo). Ese archivo esta en `.gitignore`. Para volver a Mailpit, borrarlo o renombrarlo.

## Secretos

Ningun secreto se versiona. El backend los toma de variables de entorno o de archivos locales en `.gitignore`:

- **JWT:** `JWT_SECRET` o `Back/secretos.properties` (copiar `Back/secretos.properties.example`; minimo 32 caracteres). Si no hay ninguno, el backend genera uno al azar al arrancar y avisa en el log: funciona igual, pero las sesiones se cierran al reiniciar.
- **Gmail:** `Back/correo.properties` (ver arriba).
- **Administrador:** `Back/admin.properties`.
- **MySQL (perfil `dev`, opcional):** `DB_USERNAME` y `DB_PASSWORD`.

## Devoluciones

Las entradas no se devuelven, salvo que el evento se suspenda o se reprograme (`POST /api/v1/ventas/{id}/reintegro` -> 202: el pedido entra a la cola de reintegros) o se cancele (reintegro automatico). La compra pasa por `CONFIRMADA` -> `REINTEGRO_PENDIENTE` -> `REINTEGRADA`; las reintegradas liberan su stock y sus asientos si el evento sigue en pie.

## Resenas

Se guardan en la base (`resenas`, `valoraciones_resena`). Leerlas es publico: `GET /api/v1/eventos/{id}/resenas` y `GET /api/v1/resenas`. Solo los clientes escriben (`POST /api/v1/eventos/{id}/resenas` -> 201), editan o borran las propias (`PUT`/`DELETE /api/v1/resenas/{id}`), reportan (`POST /api/v1/resenas/{id}/reportes`) y votan si les sirvio (`PUT /api/v1/resenas/{id}/valoracion`, idempotente; `null` quita el voto).

## Administracion

Cuenta administradora: copiar `Back/admin.properties.example` como `Back/admin.properties` (fuera de Git) y completar email y contrasena; al arrancar se crea la cuenta (o se promueve una existente) y se le aplica la contrasena del archivo: para cambiarla, se edita ahi y se reinicia. Al iniciar sesion con ella, la barra superior lleva a las secciones del panel:

- **Resumen:** recaudacion del dia y del mes, usuarios, resenas sin responder y ocupacion de los proximos eventos (`GET /api/v1/admin/resumen`).
- **Eventos:** alta (`POST /api/v1/admin/eventos` -> 201 + Location), edicion (`PUT`), baja logica (`DELETE` -> 204: deja de venderse, las entradas vendidas siguen validas), reactivacion y eliminacion definitiva de un evento dado de baja (`DELETE ...?definitivo=true`; 409 si tiene entradas vendidas, para no dejar a nadie sin su entrada).
- **Suspender, reprogramar o cancelar** un evento con ventas (`POST /api/v1/admin/eventos/{id}/suspension`, `/reprogramacion`, `/cancelacion` -> 202). Cada compra recibe un aviso por mail (un mensaje por compra, asi cada mail se reintenta por separado). Al cancelar, cada compra entra a la **cola punto a punto `ticketpass.reintegros`**: `ReintegroWorker` devuelve el dinero por el mismo medio de pago (simulado), una sola vez (idempotente: si el mensaje llega dos veces, la segunda se ignora) y avisa por mail. Con `--app.pagos.reintegros-caidos=true` se simula que el proveedor de pagos no responde, para ver los reintentos y la DLQ.
- **Resenas:** responder en nombre de TicketPass (`PUT /api/v1/admin/resenas/{id}/respuesta`), ocultar o volver a mostrar y descartar reportes (`PATCH /api/v1/admin/resenas/{id}`).
- **Notificaciones (campanita):** cada usuario tiene las suyas (`GET /api/v1/usuarios/me/notificaciones`, `POST .../notificaciones/leidas`, `POST .../notificaciones/{id}/leida`). Las de compras, cambios de eventos, reintegros, suscripciones y correos del admin las crea `NotificacionesWorker`, una cuarta suscripcion del topico (`bandeja`); la clave es el id del outbox, asi una entrega repetida no la duplica. La bienvenida, la respuesta a una reseña y el aviso de reseña reportada (para los admins) se crean en el caso de uso. El front las vuelve a pedir cada 15 segundos.
- **Correos:** escribir un correo a una persona (cliente o cualquier direccion) o a los suscriptores de noticias, promociones y/o sorteos (`POST /api/v1/admin/correos`, responde 202). A los suscriptores solo les llega si validaron el correo, y una sola vez aunque esten en varios temas. No se envia en el request: se publica un `CorreoManual` por destinatario en el outbox y `CorreoWorker` los manda de a uno, con los mismos reintentos y DLQ que el resto. `GET /api/v1/admin/correos` devuelve los ultimos envios con cuantos ya salieron; `GET /api/v1/admin/correos/audiencia`, los suscriptores por tema y los clientes.
- **Mensajeria** (en vivo, cada 3 s): outbox, las tres suscripciones del topico, la DLQ con el motivo de cada fallo y el boton para reintentarlos, y las notificaciones del servicio SOAP. Reemplaza a la consola web, que el broker embebido no trae.
- **Ver como usuario:** el sitio publico tal como lo ve un cliente, en solo lectura (sin comprar ni escribir resenas).

Todo `/api/v1/admin/**` exige el rol ADMIN (`SecurityConfig` + `@PreAuthorize`). Una cuenta administradora no compra entradas.
