package com.ticketpass.security;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:ticketpass-security-test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.h2.console.enabled=false",
    "spring.artemis.embedded.persistent=false",
    "spring.artemis.embedded.data-directory=target/test-artemis",
    "app.jwt.secret=SECRETO-JWT-ELIMINADO-DEL-HISTORIAL-configurar-JWT_SECRET",
    "logging.level.org.springframework.security=WARN"
})
@AutoConfigureMockMvc
class ApiSecurityIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void catalogoPublicoRespondeYIncluyeHeadersDeSeguridad() throws Exception {
        mockMvc.perform(get("/api/v1/eventos"))
            .andExpect(status().isOk())
            .andExpect(content().contentTypeCompatibleWith("application/json"))
            .andExpect(jsonPath("$").isArray())
            .andExpect(jsonPath("$").isNotEmpty())
            .andExpect(header().string("X-Content-Type-Options", "nosniff"))
            .andExpect(header().string("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"))
            .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"));
    }

    @Test
    void endpointAdministrativoRequiereAutenticacionYDevuelveProblemDetails() throws Exception {
        mockMvc.perform(get("/api/v1/admin/resumen"))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentType("application/problem+json"))
            .andExpect(jsonPath("$.type").value("https://ticketpass.com/problemas/autenticacion-requerida"))
            .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void usuarioAutenticadoSinRolAdminRecibe403ProblemDetails() throws Exception {
        mockMvc.perform(get("/api/v1/admin/resumen").with(user("cliente").roles("CLIENTE")))
            .andExpect(status().isForbidden())
            .andExpect(content().contentType("application/problem+json"))
            .andExpect(jsonPath("$.type").value("https://ticketpass.com/problemas/acceso-denegado"))
            .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void jwtAlteradoNoPermiteAccederAlPerfil() throws Exception {
        mockMvc.perform(get("/api/v1/usuarios/me").header("Authorization", "Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiJhZG1pbiJ9."))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentType("application/problem+json"))
            .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void consolaH2NoQuedaPublicada() throws Exception {
        mockMvc.perform(get("/h2-console/"))
            .andExpect(status().isNotFound());
    }

    @Test
    void corsAceptaElOrigenConfiguradoYNoReflejaOrigenesArbitrarios() throws Exception {
        mockMvc.perform(options("/api/v1/eventos")
                .header("Origin", "http://localhost:8443")
                .header("Access-Control-Request-Method", "GET"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:8443"));

        mockMvc.perform(options("/api/v1/eventos")
                .header("Origin", "https://sitio-malicioso.example")
                .header("Access-Control-Request-Method", "GET"))
            .andExpect(status().isForbidden())
            .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void solicitudDeCompraSinAutenticacionDevuelve401ProblemDetails() throws Exception {
        mockMvc.perform(post("/api/v1/ventas")
                .contentType("application/json")
                .content("""
                    {"eventoId":1,"cantidad":1,"metodoPago":"tarjeta","sector":"campo-general"}
                    """))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentType("application/problem+json"))
            .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void emailInvalidoDevuelve400ProblemDetailsConErroresDeValidacion() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                .contentType("application/json")
                .content("""
                    {"email":"no-es-email","password":"clave-de-prueba"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(content().contentType("application/problem+json"))
            .andExpect(jsonPath("$.type").value("https://ticketpass.com/problemas/datos-invalidos"))
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(jsonPath("$.errores.email").exists());
    }

    @Test
    void decimoPrimerIntentoDeLoginDesdeLaMismaIpDevuelve429() throws Exception {
        RequestPostProcessor ip = request -> {
            request.setRemoteAddr("203.0.113.42");
            return request;
        };
        String body = """
            {"email":"inexistente@example.test","password":"clave-incorrecta"}
            """;

        for (int attempt = 0; attempt < 10; attempt++) {
            mockMvc.perform(post("/api/v1/auth/login").with(ip)
                    .contentType("application/json").content(body))
                .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/v1/auth/login").with(ip)
                .contentType("application/json").content(body))
            .andExpect(status().isTooManyRequests())
            .andExpect(header().exists("Retry-After"))
            .andExpect(content().contentType("application/problem+json"))
            .andExpect(jsonPath("$.type").value("https://ticketpass.com/problemas/limite-de-intentos"))
            .andExpect(jsonPath("$.status").value(429));
    }
}
