import { INICIAL, IDIOMAS, aCodigo, deCodigo, type Idioma, type Pedido } from "../lib/pedido.ts";

const CLAVE = "boba-bounce";

/** El enlace manda; si no trae pedido, el último de este navegador. */
export function leerPedido(): { pedido: Pedido; idioma: Idioma; propio: boolean } {
  let pedido = deCodigo(location.hash.slice(1));
  let idioma: Idioma = "es";
  try {
    const [codigo, guardado] = (localStorage.getItem(CLAVE) ?? "").split("|");
    pedido ??= deCodigo(codigo);
    idioma = IDIOMAS.find((i) => i === guardado) ?? "es";
  } catch {
    // Navegación privada sin almacenamiento: se empieza de cero.
  }
  return { pedido: pedido ?? [...INICIAL], idioma, propio: pedido !== null };
}

export function guardarPedido(pedido: Pedido, idioma: Idioma): void {
  try {
    localStorage.setItem(CLAVE, `${aCodigo(pedido)}|${idioma}`);
  } catch {}
}

/** Copia y lo dice en el propio botón. Si el navegador no deja, selecciona el texto. */
export async function copiar(texto: string, aviso: HTMLElement, origen?: HTMLElement): Promise<void> {
  const antes = (aviso.dataset.texto ??= aviso.textContent ?? "");
  try {
    await navigator.clipboard.writeText(texto);
    aviso.textContent = "¡Copiado!";
  } catch {
    if (origen) getSelection()?.selectAllChildren(origen);
    aviso.textContent = origen ? "Seleccionado" : "No se pudo";
  }
  setTimeout(() => (aviso.textContent = antes), 2200);
}
