import test from "node:test";
import assert from "node:assert/strict";
import { CIUDADES, LOCALES, comoLlegar } from "../src/lib/locales.ts";

test("cada local tiene lo mínimo, una fuente enlazada y ningún dato repetido", () => {
  assert.equal(new Set(LOCALES.map((l) => l.id)).size, LOCALES.length);
  for (const l of LOCALES) {
    assert.match(l.id, /^[a-z0-9-]+$/, l.id);
    assert.ok(l.nombre && l.direccion && l.ciudad, l.id);
    assert.ok(["abierto", "sin_confirmar", "cerrado"].includes(l.estado), l.id);
    assert.match(l.fuente.url, /^https?:\/\//, l.id);
    assert.match(l.fuente.consultada, /^\d{4}-\d{2}-\d{2}$/, l.id);
    for (const url of [l.web, l.instagram, l.precioFuente]) assert.ok(url === null || /^https?:\/\//.test(url), `${l.id}: ${url}`);
    assert.equal(l.lat === null, l.lng === null, l.id);
    if (l.lat !== null) assert.ok(l.lat > 36 && l.lat < 44 && l.lng! > -9.5 && l.lng! < 3.4, l.id);
    assert.ok(comoLlegar(l).startsWith("https://www.google.com/maps/"));
  }
  assert.ok(CIUDADES.length >= 3);
});
