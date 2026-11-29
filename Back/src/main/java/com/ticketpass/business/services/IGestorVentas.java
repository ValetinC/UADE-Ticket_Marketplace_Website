package com.ticketpass.business.services;

import com.ticketpass.data.entity.Venta;
import com.ticketpass.dto.CompraRequest;
import java.util.List;

public interface IGestorVentas {
    Venta comprar(String email, CompraRequest request);
    List<Venta> delUsuario(String email);
}
