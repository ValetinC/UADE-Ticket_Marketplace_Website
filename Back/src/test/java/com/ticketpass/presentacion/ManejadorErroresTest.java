package com.ticketpass.presentacion;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ticketpass.business.ReglaNegocioException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

class ManejadorErroresTest {
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new ControladorDePrueba())
            .setControllerAdvice(new ManejadorErrores())
            .build();
    }

    @Test
    void solicitudInvalidaDevuelveProblemDetailsConEstado400() throws Exception {
        mockMvc.perform(get("/prueba/solicitud-invalida"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://ticketpass.com/problemas/solicitud-invalida"))
            .andExpect(jsonPath("$.title").value("Solicitud invalida"))
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(jsonPath("$.detail").value("El sector no existe"))
            .andExpect(jsonPath("$.instance").value("/prueba/solicitud-invalida"));
    }

    @Test
    void conflictoDeNegocioDevuelveProblemDetailsConEstado409() throws Exception {
        mockMvc.perform(get("/prueba/conflicto"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.type").value("https://ticketpass.com/problemas/estado-invalido"))
            .andExpect(jsonPath("$.status").value(409))
            .andExpect(jsonPath("$.detail").value("La transicion no esta permitida"));
    }

    @RestController
    static class ControladorDePrueba {
        @GetMapping("/prueba/solicitud-invalida")
        void solicitudInvalida() {
            throw new IllegalArgumentException("El sector no existe");
        }

        @GetMapping("/prueba/conflicto")
        void conflicto() {
            throw new ReglaNegocioException(
                HttpStatus.CONFLICT,
                "estado-invalido",
                "Estado invalido",
                "La transicion no esta permitida"
            );
        }
    }
}
