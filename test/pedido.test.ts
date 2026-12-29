import test from "node:test";
import assert from "node:assert/strict";
import { GRUPOS, IDIOMAS, INICIAL, aCodigo, alAzar, deCodigo, frase, type Pedido } from "../src/lib/pedido.ts";
import { asentar, avanzar, crearCampo, llover, type Mundo } from "../src/lib/fisica.ts";

test("todas las combinaciones van y vuelven por el enlace", () => {
  const todos = GRUPOS.reduce<number[][]>((acc, g) => acc.flatMap((p) => g.opciones.map((_, i) => [...p, i])), [[]]);
  assert.equal(todos.length, 288);
  for (const p of todos) assert.deepEqual(deCodigo(aCodigo(p as Pedido)), p);
  assert.equal(new Set(todos.map((p) => frase(p as Pedido))).size, 288);
  for (const malo of ["", "taro", "taro-coco-30-7", "<b>-x-0-0", null]) assert.equal(deCodigo(malo), null);
});

test("la frase suena bien en los cuatro idiomas", () => {
  const p: Pedido = [1, 3, 2, 0];
  assert.deepEqual(IDIOMAS.map((i) => frase(p, i)), [
    "¿Me pones un té con leche de taro, sin perlas, la mitad de azúcar y sin hielo?",
    "Pódesme poñer un té con leite de taro, sen perlas, a metade de azucre e sen xeo?",
    "Em poses un te amb llet de taro, sense perles, la meitat de sucre i sense gel?",
    "Could I get a taro milk tea with no toppings, half sugar and no ice, please?",
  ]);
});

test("al azar nunca repite lo que ya hay", () => {
  const serie = [0, 0, 0.3, 0.9, 0.5, 0.5, 0.5, 0.5];
  const nuevo = alAzar(INICIAL, () => serie.shift()!);
  assert.notDeepEqual(nuevo, INICIAL);
});

// Una barra de 200 × 60 px en (100, 200), como si fuera una letra.
const ANCHO = 100;
const ALTO = 60;
const tinta = new Uint8ClampedArray(ANCHO * ALTO);
for (let y = 15; y < 30; y++) for (let x = 25; x < 75; x++) tinta[y * ANCHO + x] = 255;
const letras = crearCampo(tinta, ANCHO, ALTO, 4, 0, 140);

test("el campo de distancias acierta fuera y dentro de la letra", () => {
  const en = (x: number, y: number) => letras.datos[y * ANCHO + x];
  assert.equal(en(50, 10), 5 * 4);
  assert.equal(en(20, 20), 5 * 4);
  assert.ok(en(50, 22) < -25, "por dentro es negativo");
});

test("las perlas chocan con las letras, no pisan los botones y acaban quietas", () => {
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const boton = { x: 40, y: 420, ancho: 90, alto: 40 };
  const mundo: Mundo = { ancho: 400, suelo: 640, fondo: 470, cajas: [boton], letras, angulo: 0 };
  const bolas = llover(16, 5, 26, 400, 3, azar);
  for (let i = 0; i < 500; i++) {
    mundo.angulo = i < 300 ? Math.sin(i / 20) * 50 : 0;
    avanzar(bolas, 1 / 60, mundo);
    for (const b of bolas) assert.ok(Number.isFinite(b.x) && b.x >= 0 && b.x <= 400 && b.y <= 640, `cuadro ${i}: ${b.x}, ${b.y}`);
  }
  asentar(bolas, mundo);
  assert.ok(bolas.every((b) => !b.cae));
  assert.ok(bolas.filter((b) => b.y > 470).length >= 11, "la mayoría llega al fondo");
  assert.ok(avanzar(bolas, 1 / 60, mundo) < 0.3, "descansan");
  for (const b of bolas) {
    const dentroLetra = b.x > 104 && b.x < 296 && b.y > 204 && b.y < 256;
    const dentroBoton = b.x > boton.x && b.x < boton.x + boton.ancho && b.y > boton.y && b.y < boton.y + boton.alto;
    assert.ok(!dentroLetra && !dentroBoton, `${b.x}, ${b.y}`);
  }
});
