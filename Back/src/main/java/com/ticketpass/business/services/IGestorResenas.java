package com.ticketpass.business.services;

import com.ticketpass.dto.ResenaDtos.ModeracionRequest;
import com.ticketpass.dto.ResenaDtos.ResenaRequest;
import com.ticketpass.dto.ResenaDtos.ResenaResponse;
import java.util.List;

public interface IGestorResenas {
    enum FiltroAdmin { TODAS, SIN_RESPUESTA, REPORTADAS, OCULTAS }

    List<ResenaResponse> listar(Long eventoId, String email);
    ResenaResponse crear(String email, Long eventoId, ResenaRequest pedido);
    ResenaResponse editar(String email, Long id, ResenaRequest pedido);
    void eliminar(String email, Long id);
    void reportar(String email, Long id, String motivo);
    ResenaResponse valorar(String email, Long id, String valor);
    List<ResenaResponse> listarAdmin(FiltroAdmin filtro);
    ResenaResponse responder(Long id, String texto);
    ResenaResponse borrarRespuesta(Long id);
    ResenaResponse moderar(Long id, ModeracionRequest pedido);
}
