# TicketPass Backend

API Spring Boot 3 + JPA/JDBC SQL. En desarrollo usa H2 en archivo (`./data/ticketpass`); `application-dev.properties` puede cambiarse a MySQL sin tocar los servicios.

## Componentes desplegados

- Usuarios/autenticacion: `POST /api/auth/registro`, `POST /api/auth/login`.
- Eventos: `GET /api/eventos` y `GET /api/eventos/{id}`.
- Ventas: `POST /api/ventas` y `GET /api/ventas/mis-compras`.

## Arquitectura y patrones

Cada componente sigue Controller -> Service -> Repository -> Entity/DTO. Los repositorios son el patron DAO, `ServicioVentas` funciona como Facade, `PaymentStrategy` aplica Strategy y `NotificationFactory` aplica Factory. `CarritoComponent` es stateful por sesion y usa `@PostConstruct`/`@PreDestroy`; `ServicioNotificaciones` es stateless y tambien evidencia callbacks administrados por Spring.

La seguridad usa JWT stateless, BCrypt y autorizacion declarativa por rol: `/api/admin/**` requiere `ROLE_ADMIN`.

## Ejecucion

Requiere Java 17 y Maven 3.9+. Desde `Back/`: `mvn spring-boot:run`.
