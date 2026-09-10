package com.ticketpass.business.cart;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;
import org.springframework.web.context.annotation.SessionScope;

@Component
@SessionScope
public class CarritoComponent {
    private final List<Item> items = new ArrayList<>();
    @PostConstruct void inicializar() { items.clear(); }
    public void agregar(Long eventoId, int cantidad, BigDecimal precio) { items.add(new Item(eventoId, cantidad, precio)); }
    public List<Item> obtenerItems() { return List.copyOf(items); }
    public BigDecimal total() { return items.stream().map(i -> i.precio().multiply(BigDecimal.valueOf(i.cantidad()))).reduce(BigDecimal.ZERO, BigDecimal::add); }
    public void vaciar() { items.clear(); }
    @PreDestroy void destruir() { items.clear(); }
    public record Item(Long eventoId, int cantidad, BigDecimal precio) {}
}
