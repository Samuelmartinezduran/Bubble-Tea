/**
 * Las perlas dentro del vaso. Verlet con choques entre círculos y contra las paredes, en las
 * coordenadas del vaso sin girar: girar el vaso es girar la gravedad. Sin DOM, para poder probarla.
 */
export interface Bola {
  x: number;
  y: number;
  px: number;
  py: number;
  r: number;
  giro: number;
}

/** Paredes por dentro: punto y normal hacia el interior. Salen del dibujo del vaso (Vaso.astro). */
const PAREDES = ([
  [156, 158, 183, 429],
  [183, 415, 214, 451],
  [204, 451, 356, 451],
  [346, 451, 377, 415],
  [377, 429, 404, 158],
  [404, 158, 156, 158],
] as const).map(([x1, y1, x2, y2]) => {
  const largo = Math.hypot(x2 - x1, y2 - y1);
  return { x: x1, y: y1, nx: (y2 - y1) / largo, ny: -(x2 - x1) / largo };
});
const GROSOR = 3;
const PASO = 1 / 120;
const GRAVEDAD = 1500;
/** El té frena: sin esto parecerían canicas. */
const FRENO = 0.972;

export interface Fuerza {
  /** Grados que está girado el vaso. */
  angulo: number;
  /** Empujón lateral, por agitar o arrastrar. */
  empuje: number;
}

export function crearBolas(cuantas: number, radio: number, azar: () => number = Math.random): Bola[] {
  return Array.from({ length: cuantas }, (_, i) => {
    const x = 205 + (i % 5) * 37 + azar() * 6;
    const y = 205 - Math.floor(i / 5) * 40 + azar() * 6;
    return { x, y, px: x, py: y, r: radio, giro: azar() * 360 };
  });
}

function paso(bolas: Bola[], { angulo, empuje }: Fuerza): void {
  const a = (angulo * Math.PI) / 180;
  const gx = (Math.sin(a) * GRAVEDAD + empuje) * PASO * PASO;
  const gy = Math.cos(a) * GRAVEDAD * PASO * PASO;
  for (const b of bolas) {
    const vx = (b.x - b.px) * FRENO;
    const vy = (b.y - b.py) * FRENO;
    b.px = b.x;
    b.py = b.y;
    b.x += vx + gx;
    b.y += vy + gy;
    b.giro += (vx / b.r) * 57;
  }
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    for (let i = 0; i < bolas.length; i++) {
      for (let j = i + 1; j < bolas.length; j++) {
        const p = bolas[i];
        const q = bolas[j];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const falta = p.r + q.r - d;
        if (falta <= 0) continue;
        const cx = (dx / d) * falta * 0.5;
        const cy = (dy / d) * falta * 0.5;
        p.x -= cx;
        p.y -= cy;
        q.x += cx;
        q.y += cy;
      }
    }
    for (const b of bolas) {
      for (const w of PAREDES) {
        const dentro = (b.x - w.x) * w.nx + (b.y - w.y) * w.ny - b.r - GROSOR;
        if (dentro < 0) {
          b.x -= w.nx * dentro;
          b.y -= w.ny * dentro;
        }
      }
    }
  }
}

/** Avanza `segundos` y devuelve lo que se ha movido la que más, para saber cuándo parar. */
export function avanzar(bolas: Bola[], segundos: number, fuerza: Fuerza): number {
  const pasos = Math.max(1, Math.min(8, Math.round(segundos / PASO)));
  const antes = bolas.map((b) => [b.x, b.y]);
  for (let i = 0; i < pasos; i++) paso(bolas, fuerza);
  return bolas.reduce((max, b, i) => Math.max(max, Math.hypot(b.x - antes[i][0], b.y - antes[i][1])), 0);
}

export function asentar(bolas: Bola[], angulo: number): void {
  for (let i = 0; i < 120; i++) avanzar(bolas, 1 / 15, { angulo, empuje: 0 });
}
