import { frase } from "../lib/pedido.ts";
import { copiar, leerPedido } from "./guardado.ts";

const { pedido, idioma, propio } = leerPedido();
const texto = document.getElementById("mini-frase")!;
if (propio) {
  texto.textContent = frase(pedido, idioma);
  texto.lang = idioma;
  document.getElementById("mini")!.hidden = false;
}
const boton = document.getElementById("mini-copiar")!;
boton.addEventListener("click", () => void copiar(texto.textContent!, boton.querySelector("span")!, texto));
