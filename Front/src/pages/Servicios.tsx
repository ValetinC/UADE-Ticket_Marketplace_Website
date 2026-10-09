import type { Page } from "../types";

interface Props {
  onNavigate: (page: Page) => void;
}

type Capa = "presentacion" | "negocio" | "datos";

const capaConfig: Record<Capa, { label: string; color: string; bg: string; border: string; desc: string }> = {
  presentacion: {
    label: "Presentación",
    color: "#00522d",
    bg: "rgba(0,82,45,0.1)",
    border: "rgba(0,82,45,0.3)",
    desc: "Gestiona la interacción con el usuario final, notificaciones y publicación de contenido visible.",
  },
  negocio: {
    label: "Negocio",
    color: "#db3c8a",
    bg: "rgba(219,60,138,0.1)",
    border: "rgba(219,60,138,0.3)",
    desc: "Implementa las reglas y procesos centrales del dominio: ventas, pagos, devoluciones y logística.",
  },
  datos: {
    label: "Datos",
    color: "#db3c8a",
    bg: "rgba(219,60,138,0.1)",
    border: "rgba(219,60,138,0.3)",
    desc: "Gestiona la persistencia, catálogo e integridad de la información del sistema.",
  },
};

const services = [
  {
    id: "notificaciones",
    icon: "🔔",
    name: "ServicioNotificaciones",
    capa: "presentacion" as Capa,
    desc: "Envía alertas por mail, push o SMS sobre compras, pagos, envíos, cambios de estado, promociones o mensajes importantes para el usuario.",
    deps: ["ServicioUsuarios"],
    interfaces: ["enviarEmail(usuarioId, asunto, cuerpo)", "enviarPush(usuarioId, mensaje)", "enviarSMS(usuarioId, mensaje)", "registrarAlerta(usuarioId, tipo, contenido)", "marcarLeida(notificacionId)"],
    color: "#00522d",
  },
  {
    id: "resenas",
    icon: "⭐",
    name: "ServicioReseñas",
    capa: "presentacion" as Capa,
    desc: "Permite que los usuarios publiquen, editen, consulten y eliminen reseñas de productos comprados. Valida identidad y asocia reseñas a productos.",
    deps: ["ServicioUsuarios", "ServicioProductos"],
    interfaces: ["crearResena(usuarioId, productoId, ventaId, comentario, rating)", "editarResena(resenaId, usuarioId, comentario, rating)", "eliminarResena(resenaId, usuarioId)", "listarReseñas(productoId)", "reportarReseñas(resenaId, motivo)", "valorarReseñas(usuarioId, resenaId, valoración)"],
    color: "#00522d",
    page: "resenas" as Page,
  },
  {
    id: "ventas",
    icon: "🛒",
    name: "ServicioVentas",
    capa: "negocio" as Capa,
    desc: "Gestiona el carrito de compras, el checkout, la creación de órdenes, el estado de cada compra y el historial de ventas.",
    deps: ["ServicioUsuarios", "ServicioProductos"],
    interfaces: ["agregarAlCarrito(usuarioId, productoId, qty)", "checkout(usuarioId, carritoId)", "crearOrden(usuarioId, items)", "obtenerOrden(ordenId)", "historialVentas(usuarioId)"],
    color: "#db3c8a",
  },
  {
    id: "pagos",
    icon: "💳",
    name: "ServicioPagos",
    capa: "negocio" as Capa,
    desc: "Procesa los pagos, valida medios de pago, registra transacciones, confirma cobros, emite facturas y gestiona reintegros.",
    deps: ["ServicioVentas", "ServicioDevoluciones"],
    interfaces: ["procesarPago(ordenId, metodoPago)", "confirmarCobro(pagoId)", "emitirFactura(pagoId)", "reintegrar(devolucionId, monto)", "consultarTransaccion(pagoId)"],
    color: "#db3c8a",
  },
  {
    id: "devoluciones",
    icon: "↩️",
    name: "ServicioDevoluciones",
    capa: "negocio" as Capa,
    desc: "Gestiona solicitudes de devolución, validación de condiciones, estados y comunicación con ventas y envíos.",
    deps: ["ServicioUsuarios", "ServicioVentas"],
    interfaces: ["solicitarDevolucion(usuarioId, ventaId, productoId, motivo)", "metodoDevolucion(devolucionId, método)", "resolverDevolucion(devolucionId, motivo)", "consultarEstadoDevolucion(devolucionId)"],
    color: "#db3c8a",
    page: "devoluciones" as Page,
  },
  {
    id: "envios",
    icon: "📦",
    name: "ServicioEnvios",
    capa: "negocio" as Capa,
    desc: "Calcula costos de envío, genera etiquetas, administra la logística de entrega, seguimiento del paquete y confirmación de recepción.",
    deps: ["ServicioVentas", "ServicioDevoluciones"],
    interfaces: ["calcularCosto(origen, destino, peso)", "generarEtiqueta(ordenId)", "registrarEnvio(ordenId, datos)", "rastrearEnvio(envioId)", "confirmarRecepcion(envioId)"],
    color: "#db3c8a",
  },
  {
    id: "usuarios",
    icon: "👤",
    name: "ServicioUsuarios",
    capa: "datos" as Capa,
    desc: "Gestiona el registro, inicio de sesión, autenticación, perfiles de comprador y vendedor, permisos y datos básicos de cada usuario.",
    deps: [],
    interfaces: ["registrar(nombre, email, password, rol)", "login(email, password)", "obtenerPerfil(usuarioId)", "actualizarPerfil(usuarioId, datos)", "verificarPermisos(usuarioId, accion)"],
    color: "#db3c8a",
  },
  {
    id: "productos",
    icon: "🎫",
    name: "ServicioProductos",
    capa: "datos" as Capa,
    desc: "Administra el catálogo de productos, categorías, descripciones, imágenes, precios, stock y disponibilidad de eventos y entradas.",
    deps: [],
    interfaces: ["listarProductos(filtros)", "obtenerProducto(productoId)", "crearProducto(datos)", "actualizarStock(productoId, cantidad)", "buscarProductos(query)"],
    color: "#db3c8a",
  },
];

const depGraph: Record<string, string[]> = {
  ServicioReseñas: ["ServicioUsuarios", "ServicioProductos"],
  ServicioDevoluciones: ["ServicioUsuarios", "ServicioVentas"],
  ServicioPagos: ["ServicioVentas", "ServicioDevoluciones"],
  ServicioEnvios: ["ServicioVentas", "ServicioDevoluciones"],
  ServicioVentas: ["ServicioUsuarios", "ServicioProductos"],
  ServicioNotificaciones: ["ServicioUsuarios"],
};

const capas: Capa[] = ["presentacion", "negocio", "datos"];

export default function Servicios({ onNavigate }: Props) {
  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "#fff8f6" }}>
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-sm font-semibold mb-2" style={{ color: "#db3c8a" }}>Arquitectura del sistema</p>
        <h1 className="font-display mb-4" style={{ fontSize: "clamp(72px, 10vw, 160px)", lineHeight: 0.88, color: "#db3c8a" }}>Servicios</h1>
        <p className="text-base mb-14 max-w-2xl" style={{ color: "#2b6449" }}>
          TicketPass está construido sobre una arquitectura de tres capas. Cada servicio tiene responsabilidades claras, interfaces definidas y dependencias explícitas.
        </p>

        {/* 3-layer architecture diagram */}
        <div className="mb-14">
          <h2 className="font-semibold text-lg text-[#00522d] mb-6">Arquitectura en capas</h2>
          <div className="space-y-3">
            {capas.map((capa) => {
              const cfg = capaConfig[capa];
              const svcs = services.filter((s) => s.capa === capa);
              const layerNum = capa === "presentacion" ? "01" : capa === "negocio" ? "02" : "03";
              return (
                <div
                  key={capa}
                  className="rounded-2xl border overflow-hidden"
                  style={{ borderColor: cfg.border, background: cfg.bg }}
                >
                  <div className="px-6 py-4 border-b flex items-center gap-4" style={{ borderColor: cfg.border }}>
                    <span className="font-mono text-xs font-bold" style={{ color: cfg.color }}>CAPA {layerNum}</span>
                    <h3 className="font-display" style={{ fontSize: 40, lineHeight: 0.88, color: "#db3c8a" }}>Capa de {cfg.label}</h3>
                    <p className="text-xs ml-2 hidden md:block" style={{ color: "#2b6449" }}>{cfg.desc}</p>
                  </div>
                  <div className="p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {svcs.map((s) => (
                      <div
                        key={s.id}
                        className="p-4 rounded-xl border flex items-start gap-3"
                        style={{ background: "#fff8f6", borderColor: "#f2c6ba" }}
                      >
                        <span className="text-xl mt-0.5 flex-shrink-0">{s.icon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <p className="font-mono text-xs font-semibold" style={{ color: cfg.color }}>{s.name}</p>
                            <span
                              className="px-1.5 py-0.5 rounded text-xs font-semibold"
                              style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}
                            >
                              {cfg.label}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: "#4a7260" }}>{s.desc}</p>
                          {s.page && (
                            <button
                              onClick={() => onNavigate(s.page!)}
                              className="mt-2 text-xs font-semibold"
                              style={{ color: cfg.color }}
                            >
                              Abrir módulo →
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dependency map */}
        <div className="p-6 rounded-2xl border mb-12" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
          <h2 className="font-semibold text-[#00522d] mb-6">Mapa de dependencias entre servicios</h2>
          <div className="overflow-x-auto">
            <div className="min-w-[600px] space-y-3">
              {Object.entries(depGraph).map(([svc, deps]) => {
                const s = services.find((x) => x.name === svc);
                const scapa = s ? capaConfig[s.capa] : null;
                return (
                  <div key={svc} className="flex items-center gap-3">
                    <div className="w-56 flex-shrink-0">
                      <span
                        className="font-mono text-xs px-2 py-1.5 rounded-lg inline-flex items-center gap-1.5"
                        style={{ background: scapa ? scapa.bg : "#f2c6ba", color: scapa ? scapa.color : "#2b6449", border: `1px solid ${scapa ? scapa.border : "#f2c6ba"}` }}
                      >
                        {s?.icon} {svc}
                      </span>
                    </div>
                    <div className="flex items-center gap-1" style={{ color: "#f2c6ba" }}>
                      <div className="w-6 h-px" style={{ background: "#f2c6ba" }} />
                      <svg width="8" height="10" viewBox="0 0 8 10" fill="#f2c6ba"><path d="M0 0l8 5-8 5V0z" /></svg>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {deps.map((dep) => {
                        const ds = services.find((x) => x.name === dep);
                        const dcapa = ds ? capaConfig[ds.capa] : null;
                        return (
                          <span
                            key={dep}
                            className="font-mono text-xs px-2 py-1.5 rounded-lg inline-flex items-center gap-1"
                            style={{ background: dcapa ? dcapa.bg : "#f2c6ba", color: dcapa ? dcapa.color : "#2b6449", border: `1px solid ${dcapa ? dcapa.border : "#f2c6ba"}` }}
                          >
                            {ds?.icon} {dep}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Layer legend */}
          <div className="flex flex-wrap gap-4 mt-6 pt-5 border-t" style={{ borderColor: "#f2c6ba" }}>
            {capas.map((c) => {
              const cfg = capaConfig[c];
              return (
                <div key={c} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: cfg.color }} />
                  <span className="text-xs font-semibold" style={{ color: cfg.color }}>Capa de {cfg.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Full service cards grid — sorted by layer */}
        <h2 className="font-semibold text-lg text-[#00522d] mb-6">Detalle de interfaces por servicio</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map((s) => {
            const cfg = capaConfig[s.capa];
            return (
              <div
                key={s.id}
                className="p-6 rounded-2xl border"
                style={{ background: "#fce5df", borderColor: "#f2c6ba", borderLeft: `3px solid ${cfg.color}` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{s.icon}</span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-mono font-semibold text-sm" style={{ color: cfg.color }}>{s.name}</h3>
                        <span
                          className="px-2 py-0.5 rounded-full text-xs font-semibold"
                          style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}
                        >
                          Capa de {cfg.label}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed max-w-xs" style={{ color: "#2b6449" }}>{s.desc}</p>
                    </div>
                  </div>
                  {s.page && (
                    <button
                      onClick={() => onNavigate(s.page!)}
                      className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold ml-2"
                      style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}
                    >
                      Abrir →
                    </button>
                  )}
                </div>

                {s.deps.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold mb-2" style={{ color: "#4a7260" }}>Depende de:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {s.deps.map((d) => {
                        const ds = services.find((x) => x.name === d);
                        const dc = ds ? capaConfig[ds.capa] : null;
                        return (
                          <span key={d} className="font-mono text-xs px-2 py-0.5 rounded" style={{ background: dc ? dc.bg : "#f2c6ba40", color: dc ? dc.color : "#2b6449", border: `1px solid ${dc ? dc.border : "#f2c6ba"}` }}>
                            {ds?.icon} {d}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold mb-2" style={{ color: "#4a7260" }}>Interfaz:</p>
                  <div className="space-y-1">
                    {s.interfaces.map((m) => (
                      <p key={m} className="font-mono text-xs leading-relaxed" style={{ color: "#4a7260" }}>
                        <span style={{ color: cfg.color }}>·</span> {m}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
