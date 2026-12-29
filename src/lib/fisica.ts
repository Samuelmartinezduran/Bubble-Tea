/**
 * Las perlas de la portada: Verlet con choques entre círculos, contra los bordes, contra cajas y
 * contra las letras, que son un campo de distancias. Sin DOM, para poder probarla.
 */
export interface Bola {
  x: number;
  y: number;
  px: number;
  py: number;
  r: number;
  giro: number;
  /** Pasos seguidos pisando un botón. */
  pisa?: number;
  /** Qué dibujo le toca. */
  pieza: number;
  /** La lleva la pajita: ya no choca con nada. */
  sorbida?: boolean;
  /** Va directa al fondo: pasa por delante de letras y botones hasta llegar. */
  cae?: boolean;
  /** Sigue al dedo. */
  cogida?: boolean;
}
export interface Caja {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}
/** Distancia con signo al borde de las letras, en píxeles; negativa por dentro. */
export interface Campo {
  datos: Float32Array;
  ancho: number;
  alto: number;
  /** Píxeles de pantalla por celda, y dónde empieza. */
  escala: number;
  x: number;
  y: number;
}
export interface Mundo {
  ancho: number;
  suelo: number;
  /** Altura a la que empieza el fondo, por debajo de los botones. */
  fondo: number;
  cajas: Caja[];
  letras: Campo | null;
  /** Grados que está inclinado el móvil. */
  angulo: number;
}

const PASO = 1 / 120;
const GRAVEDAD = 1500;
/** El té frena: sin esto parecerían canicas. */
const FRENO = 0.978;
const LEJOS = 1e9;

/** Distancia al cuadrado a la celda a cero más cercana, en una fila (Felzenszwalb y Huttenlocher). */
function fila(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array): void {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const p = v[k];
      s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p);
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}

function distancias(dentro: (i: number) => boolean, ancho: number, alto: number): Float64Array {
  const g = Float64Array.from({ length: ancho * alto }, (_, i) => (dentro(i) ? 0 : LEJOS));
  const n = Math.max(ancho, alto);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < ancho; x++) {
    for (let y = 0; y < alto; y++) f[y] = g[y * ancho + x];
    fila(f, alto, d, v, z);
    for (let y = 0; y < alto; y++) g[y * ancho + x] = d[y];
  }
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) f[x] = g[y * ancho + x];
    fila(f, ancho, d, v, z);
    for (let x = 0; x < ancho; x++) g[y * ancho + x] = Math.sqrt(d[x]);
  }
  return g;
}

/** `tinta` dice cuánta letra hay en cada celda, de 0 a 255. */
export function crearCampo(tinta: Uint8ClampedArray, ancho: number, alto: number, escala: number, x: number, y: number): Campo {
  const fuera = distancias((i) => tinta[i] > 127, ancho, alto);
  const dentro = distancias((i) => tinta[i] <= 127, ancho, alto);
  const datos = Float32Array.from(fuera, (d, i) => (d - dentro[i]) * escala);
  return { datos, ancho, alto, escala, x, y };
}

function distancia(c: Campo, x: number, y: number): number {
  const u = (x - c.x) / c.escala;
  const v = (y - c.y) / c.escala;
  if (u < 0 || v < 0 || u >= c.ancho - 1 || v >= c.alto - 1) return LEJOS;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const a = u - i;
  const b = v - j;
  const k = j * c.ancho + i;
  const d = c.datos;
  return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + c.ancho] * (1 - a) + d[k + c.ancho + 1] * a) * b;
}

function contraLetras(b: Bola, c: Campo): void {
  const d = distancia(c, b.x, b.y);
  if (d >= b.r) return;
  const e = c.escala;
  let nx = distancia(c, b.x + e, b.y) - distancia(c, b.x - e, b.y);
  let ny = distancia(c, b.x, b.y + e) - distancia(c, b.x, b.y - e);
  const largo = Math.hypot(nx, ny);
  if (!(largo > 0.001) || largo > 1e6) {
    nx = 0;
    ny = -1;
  } else {
    nx /= largo;
    ny /= largo;
  }
  // Poco a poco: si unas letras nuevas caen encima de una perla, sale rodando y no disparada.
  const falta = Math.min(b.r - d, b.r * 0.2);
  b.x += nx * falta;
  b.y += ny * falta;
}

function contraCaja(b: Bola, c: Caja): boolean {
  const cx = Math.max(c.x, Math.min(b.x, c.x + c.ancho));
  const cy = Math.max(c.y, Math.min(b.y, c.y + c.alto));
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= b.r) return false;
  if (d < 0.01) {
    b.y += b.y < c.y + c.alto / 2 ? -b.r * 0.2 : b.r * 0.2;
    return true;
  }
  const falta = Math.min(b.r - d, b.r * 0.2);
  b.x += (dx / d) * falta;
  b.y += (dy / d) * falta;
  return b.r - d > 2;
}

function paso(bolas: Bola[], m: Mundo): void {
  const a = (m.angulo * Math.PI) / 180;
  const gx = Math.sin(a) * GRAVEDAD * PASO * PASO;
  const gy = Math.cos(a) * GRAVEDAD * PASO * PASO;
  const vivas = bolas.filter((b) => !b.sorbida);
  for (const b of vivas) {
    if (b.cogida) continue;
    // Tope de velocidad: menos de medio radio por paso, para que nada atraviese una letra.
    const tope = b.r * 0.45;
    const vx = Math.max(-tope, Math.min(tope, (b.x - b.px) * FRENO));
    const vy = Math.max(-tope, Math.min(tope, (b.y - b.py) * FRENO));
    b.px = b.x;
    b.py = b.y;
    b.x += vx + gx;
    b.y += vy + gy;
    b.giro += vx / b.r;
  }
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    for (let i = 0; i < vivas.length; i++) {
      for (let j = i + 1; j < vivas.length; j++) {
        const p = vivas[i];
        const q = vivas[j];
        // Las que van al fondo no tropiezan con las que se han parado en las letras.
        if (!p.cae !== !q.cae && Math.min(p.y, q.y) < m.fondo - 2 * p.r - 2 * q.r) continue;
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const suma = p.r + q.r;
        if (Math.abs(dx) >= suma || Math.abs(dy) >= suma) continue;
        const d = Math.hypot(dx, dy) || 0.01;
        const falta = suma - d;
        if (falta <= 0) continue;
        const pesoP = p.cogida ? 0 : q.cogida ? 1 : q.r / suma;
        p.x -= (dx / d) * falta * pesoP;
        p.y -= (dy / d) * falta * pesoP;
        q.x += (dx / d) * falta * (1 - pesoP);
        q.y += (dy / d) * falta * (1 - pesoP);
      }
    }
    for (const b of vivas) {
      if (b.cogida) continue;
      // Al llegar, o si se queda parada sobre otras a la altura de un botón, vuelve a chocar con todo.
      if (b.cae && (b.y > m.fondo + b.r || (b.y > m.fondo - b.r * 4 && b.y - b.py < 0.15))) b.cae = false;
      if (!b.cae) {
        if (m.letras) contraLetras(b, m.letras);
        let pisa = false;
        for (const c of m.cajas) pisa = contraCaja(b, c) || pisa;
        // Encajada entre otras y un botón: encoge poco a poco hasta que cabe.
        b.pisa = pisa ? (b.pisa ?? 0) + 1 : 0;
        if (b.pisa > 300 && b.r > 12) b.r *= 0.999;
      }
      b.x = Math.max(b.r * 0.4, Math.min(m.ancho - b.r * 0.4, b.x));
      b.y = Math.min(m.suelo - b.r, b.y);
    }
  }
}

/** Avanza `segundos` y devuelve lo que se ha movido la que más, para saber cuándo parar. */
export function avanzar(bolas: Bola[], segundos: number, mundo: Mundo): number {
  const pasos = Math.max(1, Math.min(6, Math.round(segundos / PASO)));
  const antes = bolas.map((b) => [b.x, b.y]);
  for (let i = 0; i < pasos; i++) paso(bolas, mundo);
  return bolas.reduce((max, b, i) => Math.max(max, Math.hypot(b.x - antes[i][0], b.y - antes[i][1])), 0);
}

export function asentar(bolas: Bola[], mundo: Mundo, segundos = 8): void {
  for (let i = 0; i < segundos * 20; i++) avanzar(bolas, 1 / 20, mundo);
}

/** Una tanda que entra lloviendo desde arriba, con tamaños mezclados. Las `sueltas` se paran en las letras; el resto va al fondo. */
export function llover(cuantas: number, sueltas: number, radio: number, ancho: number, piezas: number, azar: () => number = Math.random): Bola[] {
  return Array.from({ length: cuantas }, (_, i) => {
    const cae = i % Math.ceil(cuantas / Math.max(1, sueltas)) !== 1;
    const r = radio * (cae ? 0.78 + azar() * 0.45 : 0.56 + azar() * 0.2);
    const x = ((i * 0.618 + azar() * 0.12) % 1) * (ancho - 2 * r) + r;
    const y = -r - (i / cuantas) * radio * 26 - azar() * radio;
    return { x, y, px: x, py: y - 4, r, giro: azar() * 6.28, pieza: Math.floor(azar() * piezas), cae };
  });
}
