package com.ticketpass.presentacion;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.repository.EventoRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** Patron State visto desde la API: los cambios que el estado no admite responden 409 con Problem Details. */
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:ticketpass-estado-test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.h2.console.enabled=false",
    "spring.artemis.embedded.persistent=false",
    "spring.artemis.embedded.data-directory=target/test-artemis-estado",
    "logging.level.org.springframework.security=WARN"
})
@AutoConfigureMockMvc
class CambiosDeEventoIntegrationTest {
    private static final String MOTIVO = "{\"motivo\":\"Prueba\"}";
    private static final String FECHA_NUEVA = "{\"fecha\":\"" + LocalDate.now().plusMonths(2) + "\",\"hora\":\"21:00\"}";

    @Autowired MockMvc mockMvc;
    @Autowired EventoRepository eventos;

    @Test
    void suspenderReprogramarYCancelarEnOrdenValido() throws Exception {
        long id = eventoNuevo();
        cambio(id, "suspension", MOTIVO).andExpect(status().isOk()).andExpect(jsonPath("$.situacion").value("SUSPENDIDO"));
        cambio(id, "reprogramacion", FECHA_NUEVA).andExpect(status().isOk()).andExpect(jsonPath("$.situacion").value("REPROGRAMADO"));
        cambio(id, "cancelacion", MOTIVO).andExpect(status().isAccepted()).andExpect(jsonPath("$.situacion").value("CANCELADO"));
    }

    @Test
    void suspenderDosVecesResponde409() throws Exception {
        long id = eventoNuevo();
        cambio(id, "suspension", MOTIVO).andExpect(status().isOk());
        conflicto(cambio(id, "suspension", MOTIVO), "suspender", "SUSPENDIDO");
    }

    @Test
    void unEventoCanceladoNoAdmiteNingunCambio() throws Exception {
        long id = eventoNuevo();
        cambio(id, "cancelacion", MOTIVO).andExpect(status().isAccepted());
        conflicto(cambio(id, "cancelacion", MOTIVO), "cancelar", "CANCELADO");
        conflicto(cambio(id, "suspension", MOTIVO), "suspender", "CANCELADO");
        conflicto(cambio(id, "reprogramacion", FECHA_NUEVA), "reprogramar", "CANCELADO");
    }

    private void conflicto(org.springframework.test.web.servlet.ResultActions respuesta, String accion, String situacion) throws Exception {
        respuesta.andExpect(status().isConflict())
            .andExpect(content().contentType("application/problem+json"))
            .andExpect(jsonPath("$.type").value("https://ticketpass.com/problemas/cambio-no-permitido"))
            .andExpect(jsonPath("$.accion").value(accion))
            .andExpect(jsonPath("$.situacion").value(situacion));
    }

    private org.springframework.test.web.servlet.ResultActions cambio(long id, String recurso, String cuerpo) throws Exception {
        return mockMvc.perform(post("/api/v1/admin/eventos/" + id + "/" + recurso).with(admin())
            .contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private long eventoNuevo() {
        return eventos.save(new Evento("Evento de prueba State", "Artista", "Estadio", "CABA", LocalDate.now().plusMonths(1), "21:00",
            "Recitales", new BigDecimal("50000"), 100, null, null, BigDecimal.ZERO, 0)).getId();
    }

    private static RequestPostProcessor admin() { return user("admin@ticketpass.com").roles("ADMIN"); }
}
