import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const isWindows = process.platform === "win32";
const children = new Set();
let stopping = false;

function run(command, args, cwd) {
  if (!isWindows) return spawn(command, args, { cwd, stdio: "inherit" });

  const commandLine = [command, ...args].join(" ");
  return spawn(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", commandLine], {
    cwd,
    stdio: "inherit",
  });
}

function stop(code) {
  if (stopping) return;
  stopping = true;
  const active = [...children].filter((child) => child.exitCode === null);
  if (active.length === 0) {
    process.exitCode = code;
    return;
  }

  import("tree-kill")
    .then(({ default: killTree }) =>
      Promise.all(active.map((child) => new Promise((resolve) => {
        killTree(child.pid, "SIGTERM", (error) => {
          if (error && error.code !== "ESRCH") {
            console.error(`No se pudo detener el proceso ${child.pid}: ${error.message}`);
          }
          resolve();
        });
      }))),
    )
    .catch((error) => {
      console.error(`No se pudo cerrar el arbol de procesos: ${error.message}`);
      for (const child of active) child.kill();
    })
    .finally(() => {
      process.exitCode = code;
    });
}

function start(label, command, args, cwd) {
  const child = run(command, args, cwd);
  children.add(child);
  child.once("error", (error) => {
    console.error(`No se pudo iniciar ${label}: ${error.message}`);
    stop(1);
  });
  child.once("exit", (code, signal) => {
    if (!stopping) {
      if (code !== 0) {
        console.error(`${label} finalizó con código ${code ?? signal}.`);
      }
      stop(code ?? 1);
    }
  });
  return child;
}

/** true si hay algo escuchando en el puerto (por ejemplo, Artemis de docker compose en 61616). */
function puertoAbierto(puerto, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = net.connect({ port: puerto, host });
    const terminar = (abierto) => { socket.destroy(); resolve(abierto); };
    socket.setTimeout(1000, () => terminar(false));
    socket.once("connect", () => terminar(true));
    socket.once("error", () => terminar(false));
  });
}

async function launchServices() {
  // Broker: si Artemis de Docker esta prendido se usa ese; si no, el embebido dentro del backend
  if (!process.env.ARTEMIS_MODE && (await puertoAbierto(61616))) process.env.ARTEMIS_MODE = "native";
  // Con el broker de Docker no hace falta el embebido (si no, Spring Boot lo levanta igual)
  if (process.env.ARTEMIS_MODE === "native" && !process.env.ARTEMIS_EMBEDDED) process.env.ARTEMIS_EMBEDDED = "false";
  console.log(process.env.ARTEMIS_MODE === "native"
    ? "Broker: Artemis de Docker (tcp://localhost:61616)"
    : "Broker: embebido en el backend (para usar el de Docker: docker compose up -d artemis)");
  console.log("Iniciando backend (http://localhost:8080)...");
  start("backend", "mvn", ["spring-boot:run"], path.join(root, "Back"));
  console.log("Iniciando frontend (http://localhost:8443)...");
  start("frontend", "npm", ["run", "dev"], root);
}

if (!existsSync(path.join(root, "node_modules", "vite"))) {
  console.log("Instalando dependencias del frontend...");
  const install = run("npm", ["ci"], root);
  children.add(install);
  install.once("error", (error) => {
    console.error(`No se pudieron instalar las dependencias: ${error.message}`);
    process.exitCode = 1;
  });
  install.once("exit", (code) => {
    children.delete(install);
    if (code !== 0) {
      console.error("Falló la instalación de dependencias del frontend.");
      process.exitCode = code ?? 1;
      return;
    }
    launchServices();
  });
} else {
  launchServices();
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
