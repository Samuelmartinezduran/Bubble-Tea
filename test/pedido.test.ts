import test from "node:test";
import assert from "node:assert/strict";
import { GRUPOS, IDIOMAS, INICIAL, aCodigo, alAzar, deCodigo, frase, type Pedido } from "../src/lib/pedido.ts";
import { asentar, avanzar, crearBolas } from "../src/lib/fisica.ts";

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

test("las perlas no se salen del vaso, por mucho que se agite, y acaban quietas", () => {
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const bolas = crearBolas(17, 17, azar);
  for (let i = 0; i < 600; i++) {
    avanzar(bolas, 1 / 60, { angulo: Math.sin(i / 9) * 34, empuje: Math.sin(i / 5) * 9000 });
    for (const b of bolas) {
      assert.ok(Number.isFinite(b.x) && b.x > 150 && b.x < 410 && b.y > 140 && b.y < 455, `cuadro ${i}: ${b.x}, ${b.y}`);
    }
  }
  asentar(bolas, -7);
  assert.ok(avanzar(bolas, 1 / 60, { angulo: -7, empuje: 0 }) < 0.12);
  assert.ok(Math.min(...bolas.map((b) => b.y)) > 300, "descansan en el fondo");
});
