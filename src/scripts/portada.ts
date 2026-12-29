import { GRUPOS, IDIOMAS, TES, aCodigo, deCodigo, frase, type Idioma } from "../lib/pedido.ts";
import { copiar, guardarPedido, leerPedido } from "./guardado.ts";
import { crearEscena } from "./escena.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const bebida = $("bebida");
const nombre = $("nombre");
const texto = $("frase");
const quieto = matchMedia("(prefers-reduced-motion: reduce)");
const vertical = matchMedia("(orientation: portrait)");
let { pedido, idioma } = leerPedido();
const escena = crearEscena();

const foto = (te: number) => `/f/${TES[te].id}${vertical.matches ? "-v" : ""}.webp`;
const vuelta = (i: number, n: number) => ((i % n) + n) % n;

function guardar(): void {
  guardarPedido(pedido, idioma);
}
function escribirFrase(): void {
  texto.textContent = frase(pedido, idioma);
  texto.lang = idioma;
  $<HTMLInputElement>(`idioma-${idioma}`).checked = true;
}
function escribirNombre(): void {
  TES[pedido[0]].titulo.forEach((linea, i) => (nombre.children[i].textContent = linea));
}

// ── El té: el siguiente entra por un lado siguiendo al dedo ─────────────────
let [visible, entrante] = [$("fondo-a"), $("fondo-b")];
let cruce: { lado: 1 | -1; te: number; avance: number } | null = null;
let ocupado = false;

function ponerFoto(capa: HTMLElement, te: number): void {
  capa.querySelector("source")!.srcset = `/f/${TES[te].id}-v.webp`;
  const img = capa.querySelector("img")!;
  if (!img.src.endsWith(`/f/${TES[te].id}.webp`)) img.src = `/f/${TES[te].id}.webp`;
}
const precargadas = new Set<string>();
function precargar(te: number): void {
  const url = foto(vuelta(te, TES.length));
  if (precargadas.has(url)) return;
  precargadas.add(url);
  new Image().src = url;
}

/** Recorta la capa que entra con un frente de ola. `avance` va de 0 a 1. */
function pintarCruce(): void {
  const { lado, avance } = cruce!;
  const ancho = bebida.clientWidth;
  const alto = bebida.clientHeight;
  const ola = Math.sin(Math.PI * avance) * Math.min(90, ancho * 0.12);
  const frente = lado === 1 ? ancho * (1 - avance) : ancho * avance;
  const puntos = Array.from({ length: 25 }, (_, i) => {
    const y = (i / 24) * alto;
    return `${(frente + Math.sin(i * 0.52 + avance * 7) * ola + Math.sin(i * 0.23 - avance * 4) * ola * 0.7).toFixed(1)}px ${y.toFixed(1)}px`;
  });
  const borde = lado === 1 ? ancho + 2 : -2;
  entrante.style.clipPath = `polygon(${borde}px 0px, ${puntos.join(", ")}, ${borde}px ${alto}px)`;
  nombre.style.translate = `${-lado * avance * ancho * 0.35}px 0`;
  nombre.style.opacity = String(Math.max(0, 1 - avance * 2.2));
}
function empezarCruce(lado: 1 | -1): void {
  const te = vuelta(pedido[0] + lado, TES.length);
  cruce = { lado, te, avance: 0 };
  ponerFoto(entrante, te);
  entrante.hidden = false;
  pintarCruce();
}
function acabarCruce(seguir: boolean): void {
  const c = cruce!;
  ocupado = true;
  const desde = c.avance;
  const hasta = seguir ? 1 : 0;
  const dura = quieto.matches ? 1 : 180 + Math.abs(hasta - desde) * 420;
  if (seguir) escena.empujar(-c.lado * 13);
  let inicio = 0;
  const cuadro = (t: number) => {
    inicio ||= t;
    const p = Math.min(1, (t - inicio) / dura);
    c.avance = desde + (hasta - desde) * (1 - (1 - p) ** 3);
    pintarCruce();
    if (p < 1) return void requestAnimationFrame(cuadro);
    entrante.style.clipPath = "";
    if (seguir) {
      [visible, entrante] = [entrante, visible];
      pedido[0] = c.te;
      bebida.dataset.te = TES[c.te].id;
      escribirNombre();
      escribirFrase();
      guardar();
      $("pista").classList.add("vista");
    }
    entrante.hidden = true;
    nombre.style.translate = "";
    nombre.style.opacity = "";
    if (seguir && !quieto.matches) {
      nombre.animate([{ translate: `${c.lado * 60}px 0`, opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    escena.medir();
    cruce = null;
    ocupado = false;
    precargar(pedido[0] + 1);
    precargar(pedido[0] - 1);
  };
  requestAnimationFrame(cuadro);
}
function cambiarTe(lado: 1 | -1): void {
  if (ocupado || cruce) return;
  empezarCruce(lado);
  acabarCruce(true);
}
$("antes").addEventListener("click", () => cambiarTe(-1));
$("despues").addEventListener("click", () => cambiarTe(1));
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).matches("input")) return;
  if (scrollY > innerHeight * 0.6) return;
  if (e.key === "ArrowLeft") cambiarTe(-1);
  if (e.key === "ArrowRight") cambiarTe(1);
});

// ── Dedo o ratón: coger una perla, deslizar el té o darle un toque ───────────
let gesto: { id: number; x: number; y: number; t: number; modo: "nada" | "perla" | "deslizar" } | null = null;
const punto = (e: { clientX: number; clientY: number }) => {
  const caja = bebida.getBoundingClientRect();
  return { x: e.clientX - caja.left, y: e.clientY - caja.top };
};
const enControl = (e: Event) => (e.target as HTMLElement).closest("button, a, label, .pedido") !== null;

bebida.addEventListener("pointerdown", (e) => {
  if (enControl(e) || gesto || e.button !== 0) return;
  const { x, y } = punto(e);
  gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, modo: escena.coger(x, y) ? "perla" : "nada" };
  bebida.setPointerCapture(e.pointerId);
});
// Con una perla en el dedo, la página no se desplaza.
bebida.addEventListener("touchstart", (e) => {
  if (enControl(e)) return;
  const { x, y } = punto(e.touches[0]);
  if (escena.hayPerla(x, y)) e.preventDefault();
}, { passive: false });
bebida.addEventListener("pointermove", (e) => {
  if (e.pointerId !== gesto?.id) return;
  const { x, y } = punto(e);
  if (gesto.modo === "perla") return escena.llevar(x, y);
  const dx = e.clientX - gesto.x;
  if (gesto.modo === "nada") {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - gesto.y) || ocupado) return;
    gesto.modo = "deslizar";
    empezarCruce(dx < 0 ? 1 : -1);
  }
  if (Math.sign(-dx) !== cruce!.lado && Math.abs(dx) > 8) empezarCruce(dx < 0 ? 1 : -1);
  cruce!.avance = Math.min(1, Math.abs(dx) / (bebida.clientWidth * 0.85));
  pintarCruce();
});
function soltar(e: PointerEvent): void {
  if (e.pointerId !== gesto?.id) return;
  const { modo, x, t, y } = gesto;
  gesto = null;
  if (modo === "perla") return escena.soltar();
  if (modo === "deslizar") {
    const rapido = Math.abs(e.clientX - x) / Math.max(1, e.timeStamp - t) > 0.45;
    return acabarCruce(e.type === "pointerup" && (cruce!.avance > 0.28 || rapido));
  }
  if (e.type === "pointerup" && Math.hypot(e.clientX - x, e.clientY - y) < 8) {
    const p = punto(e);
    escena.salpicar(p.x, p.y);
  }
}
bebida.addEventListener("pointerup", soltar);
bebida.addEventListener("pointercancel", soltar);

// ── Lo demás: cada toque pasa a la medida siguiente ──────────────────────────
const medidas = [...document.querySelectorAll<HTMLButtonElement>(".medidas button")];
function escribirMedida(boton: HTMLButtonElement): void {
  const g = Number(boton.dataset.grupo);
  const opcion = GRUPOS[g].opciones[pedido[g]].nombre;
  boton.firstElementChild!.textContent = opcion;
  boton.setAttribute("aria-label", `${GRUPOS[g].titulo}: ${opcion}. Cambiar`);
}
function echar(grupo: number): void {
  if (grupo === 1) escena.echar(GRUPOS[1].opciones[pedido[1]].id);
  if (grupo === 2) {
    const sirope = $("sirope") as unknown as SVGElement;
    sirope.dataset.medida = GRUPOS[2].opciones[pedido[2]].id;
    sirope.classList.remove("cae");
    void sirope.getBoundingClientRect();
    sirope.classList.add("cae");
  }
  if (grupo === 3) $("hielos").dataset.cuantos = String([0, 1, 3][pedido[3]]);
}
for (const boton of medidas) {
  boton.addEventListener("click", () => {
    const g = Number(boton.dataset.grupo);
    pedido[g] = vuelta(pedido[g] + 1, GRUPOS[g].opciones.length);
    escribirMedida(boton);
    if (!quieto.matches) boton.firstElementChild!.animate([{ translate: "0 70%", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 200, easing: "ease-out" });
    escribirFrase();
    guardar();
    echar(g);
    escena.medir();
  });
}

// ── Pajita: mientras aprietas, sorbe ─────────────────────────────────────────
const pajita = $("pajita");
const sorbe = $("sorbe");
let parar = 0;
function sorber(): void {
  clearTimeout(parar);
  if (escena.vacia()) {
    if (pedido[1] === 3) {
      sorbe.textContent = "Solo té";
      parar = window.setTimeout(() => (sorbe.textContent = "Sorbe"), 1400);
      return;
    }
    sorbe.textContent = "Sorbe";
    return escena.echar(GRUPOS[1].opciones[pedido[1]].id);
  }
  pajita.classList.add("dentro");
  escena.sorber(true);
}
function dejar(espera: number): void {
  clearTimeout(parar);
  if (!pajita.classList.contains("dentro")) return;
  parar = window.setTimeout(() => {
    pajita.classList.remove("dentro");
    escena.sorber(false);
    if (escena.vacia()) sorbe.textContent = "Ponme otro";
  }, espera);
}
pajita.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  pajita.setPointerCapture(e.pointerId);
  sorber();
});
pajita.addEventListener("pointerup", () => dejar(900));
pajita.addEventListener("pointercancel", () => dejar(0));
pajita.addEventListener("contextmenu", (e) => e.preventDefault());
pajita.addEventListener("click", (e) => {
  if (e.detail !== 0) return; // con el teclado no hay pointerdown
  sorber();
  dejar(1400);
});

// ── La frase ─────────────────────────────────────────────────────────────────
$("idiomas").addEventListener("change", (e) => {
  idioma = IDIOMAS.find((i) => i === (e.target as HTMLInputElement).value) as Idioma;
  escribirFrase();
  guardar();
  escena.medir();
});
$("copiar").addEventListener("click", () => void copiar(texto.textContent!, $("copiar").querySelector("span")!, texto));
$("compartir").addEventListener("click", async () => {
  const url = `${location.origin}/#${aCodigo(pedido)}`;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    await navigator.share({ title: "Mi bubble tea", text: frase(pedido, idioma), url }).catch(() => {});
  } else {
    await copiar(url, $("compartir").querySelector("span")!);
  }
});

function ponerTodo(): void {
  bebida.dataset.te = TES[pedido[0]].id;
  ponerFoto(visible, pedido[0]);
  escribirNombre();
  medidas.forEach(escribirMedida);
  escribirFrase();
  $("hielos").dataset.cuantos = String([0, 1, 3][pedido[3]]);
}
addEventListener("hashchange", () => {
  const nuevo = deCodigo(location.hash.slice(1));
  if (!nuevo) return;
  pedido = nuevo;
  ponerTodo();
  escena.medir();
  escena.echar(GRUPOS[1].opciones[pedido[1]].id);
});

ponerTodo();
void document.fonts.load('900 80px "Outfit Variable"').then(() => {
  escena.medir();
  escena.echar(GRUPOS[1].opciones[pedido[1]].id, true);
});
addEventListener("load", () => {
  precargar(pedido[0] + 1);
  precargar(pedido[0] - 1);
});
