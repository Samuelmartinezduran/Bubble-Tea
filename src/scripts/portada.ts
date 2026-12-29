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
// Tres fotos a la vez: la que se ve y sus dos vecinas, ya pintadas fuera de la pantalla. Cambiar de
// té es solo mover una, que lo hace la gráfica aunque el resto de la página esté ocupado.
const [centro, izquierda, derecha] = ["fondo-a", "fondo-b", "fondo-c"].map($);
const capas = { [-1]: izquierda, 0: centro, 1: derecha };
let cruce: { lado: 1 | -1; avance: number } | null = null;
let rematar: (() => void) | null = null;

function ponerFoto(capa: HTMLElement, te: number): void {
  const { id } = TES[vuelta(te, TES.length)];
  if (capa.dataset.foto === id) return;
  capa.dataset.foto = id;
  capa.querySelector("source")!.srcset = `/f/${id}-v.webp`;
  const img = capa.querySelector("img")!;
  img.src = `/f/${id}.webp`;
  img.decode().catch(() => {});
}
/** Deja cada foto en su sitio: la elegida en el centro y las vecinas aparcadas a los lados. */
function aparcar(): void {
  for (const lado of [-1, 0, 1] as const) {
    capas[lado].style.transform = lado ? `translateX(${lado * 100}%)` : "";
    capas[lado].style.zIndex = lado ? "-1" : "-2";
  }
}
function ponerVecinas(): void {
  for (const lado of [-1, 1] as const) {
    ponerFoto(capas[lado], pedido[0] + lado);
    capas[lado].hidden = false;
  }
}
const lugar = (lado: number, avance: number) => `translateX(${lado * (1 - avance) * 92.4}%)`;
function pintarCruce(): void {
  const { lado, avance } = cruce!;
  capas[lado].style.transform = lugar(lado, avance);
  nombre.style.transform = `translateX(${-lado * avance * 35}%)`;
  nombre.style.opacity = String(Math.max(0, 1 - avance * 1.8));
}
function empezarCruce(lado: 1 | -1): void {
  if (cruce) capas[cruce.lado].style.transform = `translateX(${cruce.lado * 100}%)`;
  cruce = { lado, avance: 0 };
  ponerVecinas();
  pintarCruce();
}
function acabarCruce(seguir: boolean): void {
  const { lado, avance } = cruce!;
  const entra = capas[lado];
  const dura = quieto.matches ? 1 : 150 + Math.abs((seguir ? 1 : 0) - avance) * 270;
  const suave = "cubic-bezier(0.22, 0.8, 0.3, 1)";
  const ola = entra.animate([{ transform: lugar(lado, avance) }, { transform: lugar(lado, seguir ? 1 : 0) }], { duration: dura, easing: suave, fill: "forwards" });
  const { transform, opacity } = nombre.style;
  nombre.style.transform = nombre.style.opacity = "";
  if (seguir) {
    // El nombre no espera a la ola: entra con ella.
    pedido[0] = vuelta(pedido[0] + lado, TES.length);
    bebida.dataset.te = TES[pedido[0]].id;
    escribirNombre();
    escribirFrase();
    $("pista").classList.add("vista");
    escena.medir();
    escena.empujar(-lado * 13);
    nombre.animate([{ transform: `translateX(${lado * 45}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: dura * 0.85, easing: suave });
  } else {
    nombre.animate([{ transform, opacity }, { transform: "none", opacity: 1 }], { duration: dura, easing: suave });
  }
  let hecho = false;
  rematar = () => {
    if (hecho) return;
    hecho = true;
    rematar = null;
    cruce = null;
    if (seguir) {
      // La que ha entrado pasa al centro y la que sobra se recicla como nueva vecina.
      const sale = capas[0];
      const sobra = capas[-lado as 1 | -1];
      capas[0] = entra;
      capas[-lado as 1 | -1] = sale;
      capas[lado] = sobra;
    }
    aparcar();
    ola.cancel();
    if (seguir) {
      guardar();
      setTimeout(() => !cruce && ponerVecinas(), 60);
    }
  };
  ola.onfinish = rematar;
}
function cambiarTe(lado: 1 | -1): void {
  if (gesto) return;
  rematar?.();
  empezarCruce(lado);
  acabarCruce(true);
}
// Si el dedo empezó en la flecha pero deslizó, el té ya ha cambiado: ese clic sobra.
let deslizado = false;
$("antes").addEventListener("click", (e) => (deslizado && e.detail) || cambiarTe(-1));
$("despues").addEventListener("click", (e) => (deslizado && e.detail) || cambiarTe(1));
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
  // Las flechas están donde el dedo empieza a deslizar, así que también valen para eso.
  const flecha = (e.target as HTMLElement).closest<HTMLElement>(".flecha");
  if ((enControl(e) && !flecha) || gesto || e.button !== 0) return;
  deslizado = false;
  const { x, y } = punto(e);
  gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, modo: !flecha && escena.coger(x, y) ? "perla" : "nada" };
  (flecha ?? bebida).setPointerCapture(e.pointerId);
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
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - gesto.y) ) return;
    gesto.modo = "deslizar";
    deslizado = true;
    rematar?.();
    empezarCruce(dx < 0 ? 1 : -1);
  }
  if (Math.sign(-dx) !== cruce!.lado && Math.abs(dx) > 8) empezarCruce(dx < 0 ? 1 : -1);
  cruce!.avance = Math.min(1, Math.abs(dx) / bebida.clientWidth);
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
  if (e.type === "pointerup" && !enControl(e) && Math.hypot(e.clientX - x, e.clientY - y) < 8) {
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
  rematar?.();
  ponerFoto(capas[0], pedido[0]);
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
// Cuando la portada ya se ve, se piden las demás fotos: así ningún té hace esperar.
addEventListener("load", () => {
  aparcar();
  ponerVecinas();
  setTimeout(() => TES.forEach(({ id }) => (new Image().src = `/f/${id}${vertical.matches ? "-v" : ""}.webp`)), 400);
});
