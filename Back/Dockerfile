# Backend TicketPass (Spring Boot). Se construye en dos etapas: Maven compila el .jar y la imagen final
# solo lleva el JRE y el .jar (sin Maven, sin codigo fuente ni credenciales).
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
# Primero solo el pom: las dependencias quedan en cache y no se bajan de nuevo si solo cambia el codigo
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests -Djacoco.skip=true -Dpit.skip=true

FROM eclipse-temurin:17-jre
WORKDIR /app
RUN useradd --system --uid 1001 ticketpass && mkdir -p /app/data && chown ticketpass /app/data
COPY --from=build /build/target/ticketpass-backend-*.jar app.jar
USER ticketpass
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
