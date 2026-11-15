import http from "k6/http";
import { check } from "k6";

const baseUrl = __ENV.BASE_URL || "http://localhost:8080/api/v1";

export const options = {
  vus: 50,
  duration: "5m",
  thresholds: {
    http_req_duration: ["p(95)<500"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
  },
};

export function setup() {
  const response = http.get(`${baseUrl}/eventos`);
  if (response.status !== 200) {
    throw new Error(`El catalogo devolvio HTTP ${response.status}`);
  }
  const events = response.json();
  if (!Array.isArray(events) || events.length === 0) {
    throw new Error("La prueba de carga necesita al menos un evento cargado.");
  }
  return events.map(({ id }) => id);
}

export default function (eventIds) {
  const eventId = eventIds[(__VU - 1) % eventIds.length];
  const catalog = http.get(`${baseUrl}/eventos`);
  check(catalog, { "el catalogo responde 200": (response) => response.status === 200 });

  const event = http.get(`${baseUrl}/eventos/${eventId}`);
  check(event, { "el detalle responde 200": (response) => response.status === 200 });

  const reviews = http.get(`${baseUrl}/eventos/${eventId}/resenas`);
  check(reviews, { "las resenas responden 200": (response) => response.status === 200 });
}
