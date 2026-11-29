package com.ticketpass.business.services;

import com.ticketpass.data.entity.Usuario;
import com.ticketpass.dto.RegistroRequest;
import java.util.List;
import java.util.Optional;

public interface IGestorUsuarios {
    record CodigoEmitido(Usuario usuario, String codigo) {}
    record CambioSuscripciones(Usuario usuario, List<String> nuevas) {}

    CodigoEmitido registrar(RegistroRequest request);
    Optional<CodigoEmitido> nuevoCodigo(String email);
    boolean enviarCodigo(CodigoEmitido emitido);
    Usuario verificar(String email, String codigo);
    Usuario actualizarNombre(String email, String nombre);
    CambioSuscripciones actualizarSuscripciones(String email, boolean noticias, boolean promociones, boolean sorteos);
    Usuario buscarPorEmail(String email);
}
