import type { APIRoute } from "astro";
import { CIUDADES, REVISADO } from "../lib/locales.ts";

export const GET: APIRoute = ({ site }) => {
  const rutas = ["/", "/como-pedir/", "/locales/", ...CIUDADES.map((c) => `/locales/${c.id}/`)];
  const urls = rutas.map((r) => `<url><loc>${new URL(r, site)}</loc><lastmod>${REVISADO}</lastmod></url>`).join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { "Content-Type": "application/xml" } }
  );
};
