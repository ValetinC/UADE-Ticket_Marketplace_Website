# ADR-005 — Despliegue en contenedores con broker externo

- **Estado:** Aceptado — implementado
- **Fecha:** 15/11/2026

## Contexto
Para correr el sistema hacía falta instalar Java, Maven y Node, y el broker corría embebido dentro del backend: si el backend se caía, se caía también el broker con sus mensajes.

## Decisión
- `docker-compose.yml` levanta los componentes en capas: **frontend** (nginx), **backend** (Spring Boot), **broker** (Artemis) y **bandeja de correo de prueba** (Mailpit).
- El backend usa el broker externo (`ARTEMIS_MODE=native`). Con `npm start` y sin Docker, usa un broker embebido como respaldo.
- Las credenciales no entran en las imágenes: se leen de archivos locales que están fuera de Git.

## Consecuencias
- (+) Todo el sistema arranca con `docker compose up -d --build`, solo con Docker instalado.
- (+) El broker sobrevive a reinicios del backend: con el broker apagado la compra igual se guarda y se publica cuando vuelve.
- (−) La primera construcción tarda unos minutos.

## Dónde verlo
`docker-compose.yml`, `Back/Dockerfile`, `Dockerfile.front`, `messaging/BrokerExterno.java`, `BrokerExternoIntegrationTest`.
