package com.ticketpass.data.entity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.ticketpass.data.entity.Evento.Situacion;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;

/**
 * Patron State: se prueba la tabla completa estado x accion. Cada combinacion termina en el estado esperado
 * o lanza TransicionInvalida (que la API responde como 409).
 */
class SituacionEventoTest {
    private static final LocalDate FECHA = LocalDate.of(2027, 3, 20);
    private static final LocalDate NUEVA_FECHA = LocalDate.of(2027, 4, 10);

    @ParameterizedTest(name = "{0} --{1}--> {2}")
    @CsvSource({
        // estado inicial, accion,      resultado (INVALIDA = 409)
        "NORMAL,       suspender,   SUSPENDIDO",
        "NORMAL,       reprogramar, REPROGRAMADO",
        "NORMAL,       cancelar,    CANCELADO",
        "SUSPENDIDO,   suspender,   INVALIDA",
        "SUSPENDIDO,   reprogramar, REPROGRAMADO",
        "SUSPENDIDO,   cancelar,    CANCELADO",
        "REPROGRAMADO, suspender,   SUSPENDIDO",
        "REPROGRAMADO, reprogramar, REPROGRAMADO",
        "REPROGRAMADO, cancelar,    CANCELADO",
        "CANCELADO,    suspender,   INVALIDA",
        "CANCELADO,    reprogramar, INVALIDA",
        "CANCELADO,    cancelar,    INVALIDA",
    })
    void tablaDeTransiciones(Situacion inicial, String accion, String esperado) {
        var evento = eventoEn(inicial);
        if (esperado.equals("INVALIDA")) {
            var error = assertThrows(TransicionInvalida.class, () -> aplicar(evento, accion));
            assertEquals(inicial, evento.getSituacion(), "una transicion invalida no cambia el estado");
            assertEquals(accion, error.getAccion());
            assertEquals(inicial, error.getSituacion());
            assertTrue(error.getMessage().startsWith("No se puede " + accion + " \"Show de prueba\""), error.getMessage());
        } else {
            aplicar(evento, accion);
            assertEquals(Situacion.valueOf(esperado), evento.getSituacion());
        }
    }

    @ParameterizedTest
    @CsvSource({ "NORMAL, true", "SUSPENDIDO, false", "REPROGRAMADO, true", "CANCELADO, false" })
    void soloSeVendeSiElEstadoLoPermite(Situacion situacion, boolean seVende) {
        assertEquals(seVende, eventoEn(situacion).admiteVentas());
    }

    @ParameterizedTest
    @CsvSource({ "NORMAL, false", "SUSPENDIDO, true", "REPROGRAMADO, true", "CANCELADO, false" })
    void elCompradorPidePorSuCuentaElReintegroSoloSiCambioLaFecha(Situacion situacion, boolean puede) {
        assertEquals(puede, SituacionEvento.de(situacion).admiteReintegroDelComprador());
    }

    @ParameterizedTest
    @CsvSource({ "NORMAL, true", "SUSPENDIDO, true", "REPROGRAMADO, true", "CANCELADO, false" })
    void losCanceladosNoSeMuestranEnLaCartelera(Situacion situacion, boolean visible) {
        assertEquals(visible, SituacionEvento.de(situacion).visibleEnCartelera());
    }

    @ParameterizedTest
    @CsvSource({ "NORMAL, a la venta", "SUSPENDIDO, suspendido", "REPROGRAMADO, reprogramado", "CANCELADO, cancelado" })
    void cadaEstadoSeDescribeEnLosMensajes(Situacion situacion, String descripcion) {
        assertEquals(descripcion, SituacionEvento.de(situacion).descripcion());
    }

    @ParameterizedTest
    @EnumSource(Situacion.class)
    void elEstadoSeReconstruyeDesdeLoQueSeGuardaEnLaBase(Situacion situacion) {
        assertEquals(situacion, SituacionEvento.de(situacion).nombre());
    }

    @Test
    void unEventoDadoDeBajaNoSeVendeAunqueSuEstadoLoPermita() {
        var evento = eventoEn(Situacion.NORMAL);
        evento.setActivo(false);
        assertEquals(false, evento.admiteVentas());
    }

    @Test
    void reprogramarDosVecesConservaLaFechaOriginal() {
        var evento = eventoEn(Situacion.NORMAL);
        evento.reprogramar(NUEVA_FECHA, "22:00");
        evento.reprogramar(NUEVA_FECHA.plusDays(7), "20:00");
        assertEquals(FECHA, evento.getFechaOriginal());
        assertEquals("21:00", evento.getHoraOriginal());
        assertEquals(NUEVA_FECHA.plusDays(7), evento.getFecha());
    }

    @Test
    void reprogramarUnSuspendidoBorraElMotivoDeLaSuspension() {
        var evento = eventoEn(Situacion.NORMAL);
        evento.suspender("Lluvia");
        assertNotNull(evento.getMotivoSituacion());
        evento.reprogramar(NUEVA_FECHA, "21:00");
        assertNull(evento.getMotivoSituacion());
    }

    @Test
    void unaReprogramacionInvalidaNoTocaLaFecha() {
        var evento = eventoEn(Situacion.CANCELADO);
        assertThrows(TransicionInvalida.class, () -> evento.reprogramar(NUEVA_FECHA, "22:00"));
        assertEquals(FECHA, evento.getFecha());
        assertNull(evento.getFechaOriginal());
    }

    private static void aplicar(Evento evento, String accion) {
        switch (accion) {
            case "suspender" -> evento.suspender("Motivo");
            case "reprogramar" -> evento.reprogramar(NUEVA_FECHA, "22:00");
            case "cancelar" -> evento.cancelar("Motivo");
            default -> throw new IllegalArgumentException(accion);
        }
    }

    /** Lleva un evento nuevo al estado pedido usando solo transiciones validas. */
    private static Evento eventoEn(Situacion situacion) {
        var evento = new Evento("Show de prueba", "Artista", "Estadio", "CABA", FECHA, "21:00", "Recitales",
            new BigDecimal("50000"), 100, null, null, BigDecimal.ZERO, 0);
        switch (situacion) {
            case NORMAL -> { }
            case SUSPENDIDO -> evento.suspender("Motivo");
            case REPROGRAMADO -> { evento.reprogramar(FECHA, "21:00"); }
            case CANCELADO -> evento.cancelar("Motivo");
        }
        assertEquals(situacion, evento.getSituacion());
        return evento;
    }
}
