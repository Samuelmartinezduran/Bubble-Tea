import datos from "../../data/locales.json" with { type: "json" };

export interface Local {
  id: string;
  nombre: string;
  cadena: string | null;
  ciudad: string;
  barrio: string | null;
  direccion: string;
  cp: string | null;
  lat: number | null;
  lng: number | null;
  web: string | null;
  instagram: string | null;
  estado: "abierto" | "sin_confirmar" | "cerrado";
  fuente: { url: string; que_dice: string; fecha: string | null; consultada: string };
  precioDesde: number | null;
  precioFuente: string | null;
  /** Algo que quien va necesita saber hoy; se muestra en la ficha. */
  aviso?: string;
}

export const REVISADO: string = datos.revisado;
export const LOCALES = datos.locales as Local[];

const NOMBRES: Record<string, string> = { "a-coruna": "A Coruña", "santiago-de-compostela": "Santiago" };
export function nombreCiudad(id: string): string {
  return NOMBRES[id] ?? id.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join(" ");
}

const porNombre = (a: Local, b: Local) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
export function deCiudad(ciudad: string, estado: Local["estado"]): Local[] {
  return LOCALES.filter((l) => l.ciudad === ciudad && l.estado === estado).sort(porNombre);
}

/** Solo ciudades con algún local confirmado, de más a menos. */
export const CIUDADES = [...new Set(LOCALES.map((l) => l.ciudad))]
  .map((id) => ({ id, nombre: nombreCiudad(id), abiertos: deCiudad(id, "abierto").length }))
  .filter((c) => c.abiertos > 0)
  .sort((a, b) => b.abiertos - a.abiertos || a.nombre.localeCompare(b.nombre, "es"));

export function comoLlegar(l: Local): string {
  const destino = l.lat !== null && l.lng !== null ? `${l.nombre}, ${l.direccion}` : `${l.nombre}, ${nombreCiudad(l.ciudad)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destino)}`;
}

export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}
