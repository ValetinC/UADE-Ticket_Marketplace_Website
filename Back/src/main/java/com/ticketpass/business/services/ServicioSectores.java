package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.business.pricing.Sector;
import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.entity.SectorEvento;
import com.ticketpass.data.entity.Venta;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.dto.SectorDtos.SectorRequest;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.*;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tipos de entrada de cada evento: los define el admin (nombre, precio, cuantas hay, numerado o no). Reglas:
 * un tipo con entradas vendidas no se puede borrar ni cambiar su distribucion de asientos (se puede cambiar el
 * precio, que vale para las compras nuevas, y cuantas quedan a la venta).
 */
@Service
public class ServicioSectores {
    private static final Logger log = LoggerFactory.getLogger(ServicioSectores.class);
    public static final int MAXIMO_SECTORES = 8;

    private final VentaRepository ventas;
    private final EventoRepository eventos;

    public ServicioSectores(VentaRepository ventas, EventoRepository eventos) { this.ventas = ventas; this.eventos = eventos; }

    /** Reemplaza los tipos de entrada del evento por los pedidos (los que tienen id se actualizan, el resto se crea). */
    public void aplicar(Evento evento, List<SectorRequest> pedidos) {
        if (pedidos == null || pedidos.isEmpty()) throw invalido("El evento necesita al menos un tipo de entrada.");
        if (pedidos.size() > MAXIMO_SECTORES) throw invalido("Un evento puede tener hasta " + MAXIMO_SECTORES + " tipos de entrada.");
        var nombres = new HashSet<String>();
        for (var p : pedidos)
            if (!nombres.add(p.nombre().trim().toLowerCase(Locale.ROOT))) throw invalido("Hay dos tipos de entrada llamados \"" + p.nombre().trim() + "\".");

        Map<Long, Integer> vendidas = evento.getId() == null ? Map.of() : vendidasPorSector(evento.getId());
        Map<String, Set<String>> ocupados = evento.getId() == null ? Map.of() : asientosOcupados(evento);
        var actuales = evento.getSectores().stream().collect(Collectors.toMap(SectorEvento::getId, s -> s));

        // Los codigos de los que se borran tampoco se reusan: Hibernate inserta antes de borrar
        var codigos = evento.getSectores().stream().map(SectorEvento::getCodigo).collect(Collectors.toCollection(HashSet::new));
        // Los que ya no estan en el pedido se eliminan, salvo que tengan entradas vendidas
        var pedidosIds = pedidos.stream().map(SectorRequest::id).filter(Objects::nonNull).collect(Collectors.toSet());
        for (var s : List.copyOf(evento.getSectores())) {
            if (pedidosIds.contains(s.getId())) continue;
            if (vendidas.getOrDefault(s.getId(), 0) > 0)
                throw conflicto("\"" + s.getNombre() + "\" tiene entradas vendidas: no se puede borrar. Si no querés vender más, poné 0 disponibles.");
            evento.getSectores().remove(s);
        }

        int orden = 0;
        for (var p : pedidos) {
            boolean numerado = p.numerado();
            if (numerado && (p.filas() == null || p.asientosPorFila() == null))
                throw invalido("\"" + p.nombre().trim() + "\" es numerado: indicá cuántas filas y cuántos asientos por fila tiene.");
            if (!numerado && p.disponibles() == null)
                throw invalido("Indicá cuántas entradas hay de \"" + p.nombre().trim() + "\".");

            SectorEvento sector;
            if (p.id() != null) {
                sector = actuales.get(p.id());
                if (sector == null) throw invalido("El tipo de entrada " + p.id() + " no es de este evento.");
                boolean cambiaDistribucion = sector.isNumerado() != numerado
                    || (numerado && (!Objects.equals(sector.getFilas(), p.filas()) || !Objects.equals(sector.getAsientosPorFila(), p.asientosPorFila())));
                if (cambiaDistribucion && vendidas.getOrDefault(sector.getId(), 0) > 0)
                    throw conflicto("\"" + sector.getNombre() + "\" tiene entradas vendidas: no se puede cambiar si es numerado ni su cantidad de filas o asientos.");
            } else {
                sector = new SectorEvento(evento, codigoUnico(p.nombre(), codigos));
                evento.getSectores().add(sector);
            }
            sector.datos(p.nombre().trim(), p.descripcion() == null || p.descripcion().isBlank() ? null : p.descripcion().trim(), p.precio(), orden++);
            sector.distribucion(numerado, p.filas(), p.asientosPorFila());
            sector.setDisponibles(numerado ? sector.getCapacidadNumerada() - ocupados.getOrDefault(sector.getCodigo(), Set.of()).size() : p.disponibles());
        }
        evento.recalcularResumen();
    }

    /** Entradas vigentes (no reintegradas) de cada tipo de entrada del evento. */
    @Transactional(readOnly = true)
    public Map<Long, Integer> vendidasPorSector(Long eventoId) {
        return ventas.findByEventoId(eventoId).stream()
            .filter(v -> v.getEstado() != Venta.Estado.REINTEGRADA && v.getSectorId() != null)
            .collect(Collectors.groupingBy(Venta::getSectorId, Collectors.summingInt(Venta::getCantidad)));
    }

    /** Asientos ya comprados (en compras no reintegradas), agrupados por el codigo del sector. */
    public Map<String, Set<String>> asientosOcupados(Evento evento) {
        var codigos = evento.getSectores().stream().map(SectorEvento::getCodigo).toList();
        return ventas.findByEventoId(evento.getId()).stream()
            .filter(v -> v.getEstado() != Venta.Estado.REINTEGRADA)
            .flatMap(v -> v.getAsientos().stream())
            .collect(Collectors.groupingBy(a -> codigos.stream().filter(c -> MapaAsientos.perteneceASector(a, c)).findFirst().orElse(""), Collectors.toSet()));
    }

    /** Una compra reintegrada devuelve su cupo al tipo de entrada (si el evento sigue en pie). */
    public void devolverCupo(Venta venta) {
        var evento = venta.getEvento();
        var sector = venta.getSectorId() == null ? Optional.<SectorEvento>empty()
            : evento.getSectores().stream().filter(s -> s.getId().equals(venta.getSectorId())).findFirst();
        if (sector.isPresent()) {
            sector.get().setDisponibles(sector.get().getDisponibles() + venta.getCantidad());
            evento.recalcularResumen();
        } else {
            evento.setStock(evento.getStock() + venta.getCantidad());
        }
    }

    /**
     * Los eventos anteriores a los tipos de entrada por evento pasan a tener los que tenian todos: los 4 sectores con
     * el precio base por su multiplicador. Las entradas que quedaban se reparten entre ellos y las compras quedan
     * asociadas a su sector. Se aplica una sola vez por evento (solo a los que todavia no tienen tipos).
     */
    @Transactional
    public void migrarEventosSinSectores() {
        for (var evento : eventos.findAll()) {
            if (!evento.getSectores().isEmpty()) continue;
            var plantillas = evento.isAsientosNumerados() ? List.of(Sector.PLATEA_BAJA, Sector.PLATEA_ALTA)
                : List.of(Sector.CAMPO_VIP, Sector.CAMPO_GENERAL, Sector.PLATEA_BAJA, Sector.PLATEA_ALTA);
            // Reparto del stock que quedaba en los eventos por area: 15% VIP, 15% cada platea, el resto campo general
            int stock = evento.getStock(), vip = stock * 15 / 100, platea = stock * 15 / 100, general = stock - vip - 2 * platea;
            var ocupadosSinSector = evento.isAsientosNumerados() ? asientosOcupadosPorPrefijo(evento) : Map.<String, Integer>of();
            int orden = 0;
            for (var p : plantillas) {
                var s = new SectorEvento(evento, p.getId());
                var precio = evento.getPrecio().multiply(p.getMultiplicador()).setScale(0, RoundingMode.HALF_UP);
                String descripcion = evento.isAsientosNumerados() || p == Sector.CAMPO_VIP || p == Sector.CAMPO_GENERAL ? p.getDescripcion() : "Ubicación en platea, sin asiento asignado";
                s.datos(p.getNombre(), descripcion, precio, orden++);
                if (evento.isAsientosNumerados()) {
                    s.distribucion(true, 6, 8);
                    s.setDisponibles(48 - ocupadosSinSector.getOrDefault(p.getId(), 0));
                } else {
                    s.distribucion(false, null, null);
                    s.setDisponibles(p == Sector.CAMPO_VIP ? vip : p == Sector.CAMPO_GENERAL ? general : platea);
                }
                evento.getSectores().add(s);
            }
            evento.recalcularResumen();
            eventos.saveAndFlush(evento);
            // Las compras guardaban el nombre del sector: con eso se asocian al tipo de entrada nuevo
            for (var v : ventas.findByEventoId(evento.getId())) {
                if (v.getSectorId() != null || v.getSector() == null) continue;
                evento.getSectores().stream().filter(s -> s.getNombre().equalsIgnoreCase(v.getSector())).findFirst().ifPresent(s -> v.setSectorId(s.getId()));
            }
            log.info("Evento {}: se crearon sus tipos de entrada a partir de los sectores fijos", evento.getTitulo());
        }
    }

    private Map<String, Integer> asientosOcupadosPorPrefijo(Evento evento) {
        var conteo = new HashMap<String, Integer>();
        ventas.findByEventoId(evento.getId()).stream().filter(v -> v.getEstado() != Venta.Estado.REINTEGRADA).flatMap(v -> v.getAsientos().stream())
            .forEach(a -> { for (var p : Sector.values()) if (MapaAsientos.perteneceASector(a, p.getId())) conteo.merge(p.getId(), 1, Integer::sum); });
        return conteo;
    }

    /** "Platea Alta Norte" -> "platea-alta-norte"; si ya existe en el evento, "-2", "-3"... */
    static String codigoUnico(String nombre, Set<String> usados) {
        String base = Normalizer.normalize(nombre.trim().toLowerCase(Locale.ROOT), Normalizer.Form.NFD).replaceAll("\\p{M}", "")
            .replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (base.isEmpty()) base = "sector";
        if (base.length() > 30) base = base.substring(0, 30).replaceAll("-$", "");
        String codigo = base;
        for (int i = 2; usados.contains(codigo); i++) codigo = base + "-" + i;
        usados.add(codigo);
        return codigo;
    }

    private static ReglaNegocioException invalido(String detalle) {
        return new ReglaNegocioException(HttpStatus.BAD_REQUEST, "tipos-de-entrada-invalidos", "Tipos de entrada inválidos", detalle);
    }

    private static ReglaNegocioException conflicto(String detalle) {
        return new ReglaNegocioException(HttpStatus.CONFLICT, "sector-con-ventas", "Tipo de entrada con ventas", detalle);
    }
}
