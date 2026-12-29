/** Lo que se puede montar y cómo se pide en cada idioma. Sin DOM: lo usan la web y las pruebas. */
export const IDIOMAS = ["es", "gl", "ca", "en"] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const NOMBRE_IDIOMA: Record<Idioma, string> = { es: "Castellano", gl: "Galego", ca: "Català", en: "English" };

type Frase = Record<Idioma, string>;
export interface Opcion {
  id: string;
  nombre: string;
  frase: Frase;
}

/** `titulo` son las dos líneas gigantes de la portada. */
export const TES: (Opcion & { titulo: [string, string] })[] = [
  { id: "leche", nombre: "Con leche", titulo: ["Té negro", "con leche"],
    frase: { es: "té negro con leche", gl: "té negro con leite", ca: "te negre amb llet", en: "black milk tea" } },
  { id: "taro", nombre: "Taro", titulo: ["Taro", "con leche"],
    frase: { es: "té con leche de taro", gl: "té con leite de taro", ca: "te amb llet de taro", en: "taro milk tea" } },
  { id: "matcha", nombre: "Matcha", titulo: ["Matcha", "con leche"],
    frase: { es: "matcha con leche", gl: "matcha con leite", ca: "matcha amb llet", en: "matcha latte" } },
  { id: "mango", nombre: "Mango", titulo: ["Té verde", "con mango"],
    frase: { es: "té verde con mango", gl: "té verde con mango", ca: "te verd amb mango", en: "mango green tea" } },
  { id: "fresa", nombre: "Fresa", titulo: ["Té verde", "con fresa"],
    frase: { es: "té verde con fresa", gl: "té verde con amorodo", ca: "te verd amb maduixa", en: "strawberry green tea" } },
  { id: "limon", nombre: "Limón", titulo: ["Té negro", "con limón"],
    frase: { es: "té negro con limón", gl: "té negro con limón", ca: "te negre amb llimona", en: "lemon black tea" } },
];

export const PERLAS: Opcion[] = [
  { id: "tapioca", nombre: "Tapioca",
    frase: { es: "con perlas de tapioca", gl: "con perlas de tapioca", ca: "amb perles de tapioca", en: "with tapioca pearls" } },
  { id: "fruta", nombre: "Fruta",
    frase: { es: "con perlas de fruta", gl: "con perlas de froita", ca: "amb perles de fruita", en: "with popping boba" } },
  { id: "coco", nombre: "Coco",
    frase: { es: "con gelatina de coco", gl: "con xelatina de coco", ca: "amb gelatina de coco", en: "with coconut jelly" } },
  { id: "nada", nombre: "Sin perlas",
    frase: { es: "sin perlas", gl: "sen perlas", ca: "sense perles", en: "with no toppings" } },
];

export const AZUCAR: Opcion[] = [
  { id: "0", nombre: "Sin azúcar", frase: { es: "sin azúcar", gl: "sen azucre", ca: "sense sucre", en: "no sugar" } },
  { id: "30", nombre: "Poco azúcar", frase: { es: "poco azúcar", gl: "pouco azucre", ca: "poc sucre", en: "light sugar" } },
  { id: "50", nombre: "Medio azúcar", frase: { es: "la mitad de azúcar", gl: "a metade de azucre", ca: "la meitat de sucre", en: "half sugar" } },
  { id: "100", nombre: "Azúcar normal", frase: { es: "el azúcar normal", gl: "o azucre normal", ca: "el sucre normal", en: "regular sugar" } },
];

export const HIELO: Opcion[] = [
  { id: "0", nombre: "Sin hielo", frase: { es: "sin hielo", gl: "sen xeo", ca: "sense gel", en: "no ice" } },
  { id: "50", nombre: "Poco hielo", frase: { es: "poco hielo", gl: "pouco xeo", ca: "poc gel", en: "light ice" } },
  { id: "100", nombre: "Hielo normal", frase: { es: "el hielo normal", gl: "o xeo normal", ca: "el gel normal", en: "regular ice" } },
];

export const GRUPOS = [
  { id: "te", titulo: "Té", opciones: TES as Opcion[] },
  { id: "perlas", titulo: "Lo que se mastica", opciones: PERLAS },
  { id: "azucar", titulo: "Azúcar", opciones: AZUCAR },
  { id: "hielo", titulo: "Hielo", opciones: HIELO },
] as const;

/** Posición elegida en cada grupo: [té, perlas, azúcar, hielo]. */
export type Pedido = [number, number, number, number];
export const INICIAL: Pedido = [0, 0, 1, 2];

export function frase(pedido: Pedido, idioma: Idioma = "es"): string {
  const [te, perlas, azucar, hielo] = GRUPOS.map((g, i) => g.opciones[pedido[i]].frase[idioma]);
  switch (idioma) {
    case "es": return `¿Me pones un ${te}, ${perlas}, ${azucar} y ${hielo}?`;
    case "gl": return `Pódesme poñer un ${te}, ${perlas}, ${azucar} e ${hielo}?`;
    case "ca": return `Em poses un ${te}, ${perlas}, ${azucar} i ${hielo}?`;
    case "en": return `Could I get a ${te} ${perlas}, ${azucar} and ${hielo}, please?`;
  }
}

/** «taro-coco-30-0»: cabe en un enlace y se entiende al leerlo. */
export function aCodigo(pedido: Pedido): string {
  return GRUPOS.map((g, i) => g.opciones[pedido[i]].id).join("-");
}

export function deCodigo(codigo: string | null | undefined): Pedido | null {
  const partes = (codigo ?? "").split("-");
  if (partes.length !== GRUPOS.length) return null;
  const pedido = GRUPOS.map((g, i) => g.opciones.findIndex((o) => o.id === partes[i]));
  return pedido.includes(-1) ? null : (pedido as Pedido);
}

export function alAzar(distintoDe: Pedido, azar: () => number = Math.random): Pedido {
  for (;;) {
    const nuevo = GRUPOS.map((g) => Math.floor(azar() * g.opciones.length)) as Pedido;
    if (aCodigo(nuevo) !== aCodigo(distintoDe)) return nuevo;
  }
}
