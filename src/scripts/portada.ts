import { GRUPOS, IDIOMAS, aCodigo, alAzar, deCodigo, frase, type Idioma, type Pedido } from "../lib/pedido.ts";
import { copiar, guardarPedido, leerPedido } from "./guardado.ts";
import { crearVaso } from "./vaso.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>("montar");
const texto = $("frase");
const vaso = crearVaso();
let { pedido, idioma } = leerPedido();

const radio = (nombre: string, i: number) => (form.elements.namedItem(nombre) as RadioNodeList)[i] as HTMLInputElement;

function mostrar(primera = false): void {
  GRUPOS.forEach((g, i) => (radio(g.id, pedido[i]).checked = true));
  $<HTMLInputElement>(`idioma-${idioma}`).checked = true;
  texto.textContent = frase(pedido, idioma);
  texto.lang = idioma;
  vaso.poner(pedido, primera);
  if (!primera) guardarPedido(pedido, idioma);
}

form.addEventListener("change", () => {
  pedido = GRUPOS.map((g) => Number(new FormData(form).get(g.id))) as Pedido;
  mostrar();
  sorboLleno();
});
$("idiomas").addEventListener("change", (e) => {
  idioma = IDIOMAS.find((i) => i === (e.target as HTMLInputElement).value) as Idioma;
  mostrar();
});
$("azar").addEventListener("click", () => {
  pedido = alAzar(pedido);
  mostrar();
  sorboLleno();
  vaso.agitar(0.6);
});

// ── Vaso ─────────────────────────────────────────────────────────────────────
const botonSorbo = $("sorbo").querySelector("span")!;
let vacio = false;
function sorboLleno(): void {
  if (vacio) botonSorbo.textContent = "Dale un sorbo";
  vacio = false;
}
$("sorbo").addEventListener("click", () => {
  if (vacio) {
    vaso.rellenar();
    return sorboLleno();
  }
  vacio = vaso.beber() === 0;
  if (vacio) botonSorbo.textContent = "Ponme otro";
});

let conMovil = false;
/** En el móvil, las perlas siguen la inclinación. iOS solo lo permite pidiéndolo tras un toque. */
async function escucharMovil(): Promise<void> {
  if (conMovil || !matchMedia("(pointer: coarse)").matches || !("DeviceOrientationEvent" in window)) return;
  conMovil = true;
  const pedir = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
  if (pedir && (await pedir.call(DeviceOrientationEvent).catch(() => "denied")) !== "granted") return;
  addEventListener("deviceorientation", (e) => vaso.inclinar(e.gamma ?? 0));
}
$("agitar").addEventListener("click", () => {
  vaso.agitar();
  void escucharMovil();
});

const dibujo = document.getElementById("vaso")!;
let desde: number | null = null;
let arrastrado = false;
dibujo.addEventListener("pointerdown", (e) => {
  desde = e.clientX;
  arrastrado = false;
  dibujo.setPointerCapture(e.pointerId);
});
dibujo.addEventListener("pointermove", (e) => {
  if (desde === null) return;
  const dx = e.clientX - desde;
  if (Math.abs(dx) > 5) arrastrado = true;
  if (arrastrado) vaso.arrastrar(dx * 0.28);
});
const soltar = () => {
  if (desde === null) return;
  desde = null;
  vaso.arrastrar(null);
  if (!arrastrado) vaso.agitar(0.8);
};
dibujo.addEventListener("pointerup", soltar);
dibujo.addEventListener("pointercancel", () => {
  desde = null;
  vaso.arrastrar(null);
});
if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  addEventListener("pointermove", (e) => vaso.mirar(e.clientX / innerWidth, e.clientY / innerHeight), { passive: true });
}

// ── Tique ────────────────────────────────────────────────────────────────────
$("copiar").addEventListener("click", () => void copiar(texto.textContent!, $("copiar").querySelector("span")!, texto));
$("compartir").addEventListener("click", async () => {
  const url = `${location.origin}/#${aCodigo(pedido)}`;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    await navigator.share({ title: "Mi bubble tea", text: frase(pedido, idioma), url }).catch(() => {});
  } else {
    await copiar(url, $("compartir").querySelector("span")!);
  }
});
addEventListener("hashchange", () => {
  const nuevo = deCodigo(location.hash.slice(1));
  if (nuevo) {
    pedido = nuevo;
    mostrar();
    sorboLleno();
  }
});

mostrar(true);
