import { asentar, avanzar, crearCampo, llover, type Bola, type Mundo } from "../lib/fisica.ts";

const PIEZAS: Record<string, string[]> = {
  tapioca: ["perla-1", "perla-2", "perla-3"],
  fruta: ["fruta-1", "fruta-2"],
  coco: ["coco-1", "coco-2"],
  nada: [],
};
const CELDA = 4;
const dibujos = new Map<string, HTMLImageElement>();
function dibujo(nombre: string): HTMLImageElement {
  let img = dibujos.get(nombre);
  if (!img) {
    img = new Image();
    img.src = `/f/${nombre}.webp`;
    dibujos.set(nombre, img);
  }
  return img;
}

/** Las perlas sobre la portada: medidas, dibujo y bucle. Se para sola cuando todo está quieto. */
export function crearEscena() {
  const bebida = document.getElementById("bebida")!;
  const lienzo = document.getElementById("perlas") as HTMLCanvasElement;
  const pincel = lienzo.getContext("2d")!;
  const nombre = document.getElementById("nombre")!;
  const pajita = document.getElementById("pajita")!;
  const pedido = document.getElementById("pedido")!;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const mundo: Mundo = { ancho: 1, suelo: 1, fondo: 0, cajas: [], letras: null, angulo: 0 };
  let bolas: Bola[] = [];
  let tipo = "nada";
  let alto = 1;
  let marcha = 0;
  let antes = 0;
  let calma = 0;
  let sorbiendo = false;
  let turno = 0;
  let cogida: Bola | null = null;
  let visible = true;

  /** Las letras de verdad, pintadas en pequeño, dan el campo contra el que chocan las perlas. */
  function medirLetras(marco: DOMRect): void {
    const caja = nombre.getBoundingClientRect();
    const margen = 48;
    const x0 = caja.left - marco.left - margen;
    const y0 = caja.top - marco.top - margen;
    const ancho = Math.ceil((caja.width + margen * 2) / CELDA);
    const altura = Math.ceil((caja.height + margen * 2) / CELDA);
    const papel = document.createElement("canvas");
    papel.width = ancho;
    papel.height = altura;
    const c = papel.getContext("2d", { willReadFrequently: true })!;
    const estilo = getComputedStyle(nombre);
    c.scale(1 / CELDA, 1 / CELDA);
    c.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
    c.textBaseline = "alphabetic";
    const rango = document.createRange();
    for (const linea of nombre.children) {
      const nodo = linea.firstChild!;
      const letras = nodo.textContent!;
      for (let i = 0; i < letras.length; i++) {
        rango.setStart(nodo, i);
        rango.setEnd(nodo, i + 1);
        const r = rango.getBoundingClientRect();
        const m = c.measureText(letras[i]);
        // La caja del rango mide lo que ascendente y descendente de la letra.
        const base = r.top + (r.height * m.fontBoundingBoxAscent) / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
        c.fillText(letras[i], r.left - marco.left - x0, base - marco.top - y0);
      }
    }
    const pixeles = c.getImageData(0, 0, ancho, altura).data;
    const tinta = new Uint8ClampedArray(ancho * altura);
    for (let i = 0; i < tinta.length; i++) tinta[i] = pixeles[i * 4 + 3];
    mundo.letras = crearCampo(tinta, ancho, altura, CELDA, x0, y0);
  }

  function medir(): void {
    const marco = bebida.getBoundingClientRect();
    const radio = tamano();
    mundo.ancho = marco.width;
    // La primera fila asoma por encima de la franja del pedido, como en un vaso lleno.
    mundo.suelo = pedido.getBoundingClientRect().top - marco.top + radio * 0.55;
    alto = pedido.getBoundingClientRect().top - marco.top;
    mundo.cajas = [...bebida.querySelectorAll(".medidas button, .flecha, .pista:not(.vista), #sorbe")].map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.left - marco.left, y: r.top - marco.top, ancho: r.width, alto: r.height };
    });
    mundo.fondo = bebida.querySelector(".medidas")!.getBoundingClientRect().bottom - marco.top;
    medirLetras(marco);
    const densidad = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(marco.width * densidad);
    const h = Math.round(alto * densidad);
    if (lienzo.width !== w || lienzo.height !== h) {
      lienzo.width = w;
      lienzo.height = h;
      lienzo.style.height = `${alto}px`;
    }
    pincel.setTransform(densidad, 0, 0, densidad, 0, 0);
    if (quieto.matches) asentar(bolas, mundo, 3);
    arrancar();
  }

  const tamano = () => Math.max(21, Math.min(56, Math.sqrt(bebida.clientWidth * bebida.clientHeight) * 0.049));

  function pintar(): void {
    pincel.clearRect(0, 0, mundo.ancho, alto);
    for (const b of bolas) {
      const img = dibujo(PIEZAS[tipo][b.pieza % PIEZAS[tipo].length] ?? "perla-1");
      if (!img.complete || !img.naturalWidth) continue;
      pincel.save();
      pincel.translate(b.x, b.y);
      // El brillo viene de arriba: la perla solo se mece; el dado de coco sí rueda.
      pincel.rotate(tipo === "coco" ? b.giro : Math.sin(b.giro) * 0.35);
      const lado = b.r * (tipo === "coco" ? 2.3 : 2.04);
      pincel.drawImage(img, -lado / 2, -lado / 2, lado, lado);
      pincel.restore();
    }
  }

  function chupar(dt: number): void {
    const marco = bebida.getBoundingClientRect();
    const r = pajita.firstElementChild!.getBoundingClientRect();
    const boca = { x: r.left + r.width / 2 - marco.left, y: r.bottom - marco.top - r.width * 0.3 };
    turno -= dt;
    if (sorbiendo && turno <= 0) {
      const cerca = bolas.filter((b) => !b.sorbida && !b.cogida).sort((a, b) => Math.hypot(a.x - boca.x, a.y - boca.y) - Math.hypot(b.x - boca.x, b.y - boca.y))[0];
      if (cerca) cerca.sorbida = true;
      turno = 0.13;
    }
    for (const b of bolas) {
      if (!b.sorbida) continue;
      const k = 1 - Math.exp(-dt * 9);
      b.x += (boca.x - b.x) * k;
      b.y += (boca.y - b.y) * k;
      b.r += (r.width * 0.36 - b.r) * k * 0.8;
      if (Math.hypot(boca.x - b.x, boca.y - b.y) < 7) b.y = -1e4;
    }
    bolas = bolas.filter((b) => b.y !== -1e4);
  }

  function cuadro(t: number): void {
    const dt = Math.min(0.05, (t - (antes || t - 16)) / 1000);
    antes = t;
    const movido = avanzar(bolas, dt, mundo);
    chupar(dt);
    pintar();
    const activa = sorbiendo || cogida || bolas.some((b) => b.sorbida);
    calma = movido < 0.12 && !activa ? calma + 1 : 0;
    marcha = calma < 30 && visible ? requestAnimationFrame(cuadro) : 0;
  }
  function arrancar(): void {
    calma = 0;
    if (marcha || !visible) return;
    antes = 0;
    marcha = requestAnimationFrame(cuadro);
  }

  function echar(nuevo: string, primera = false): void {
    tipo = nuevo;
    const piezas = PIEZAS[tipo];
    const radio = tamano();
    // Lo justo para llenar el fondo sin tapar los botones, y unas pocas para las letras.
    const hueco = (alto - mundo.fondo + radio * 0.8) * mundo.ancho;
    const sueltas = mundo.ancho > 700 ? 6 : 4;
    const cuantas = piezas.length ? Math.round((hueco * 0.52) / (Math.PI * radio * radio * 1.18)) + sueltas : 0;
    bolas = llover(cuantas, sueltas, radio, mundo.ancho, Math.max(1, piezas.length));
    for (const p of piezas) dibujo(p).addEventListener("load", arrancar, { once: true });
    if (quieto.matches) asentar(bolas, mundo);
    else if (primera) asentar(bolas, mundo, 0.35);
    arrancar();
  }

  const en = (x: number, y: number) => bolas.find((b) => !b.sorbida && Math.hypot(b.x - x, b.y - y) < b.r * 1.1 + 4);

  new ResizeObserver(() => medir()).observe(bebida);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) arrancar();
  }).observe(lienzo);
  // iOS pide permiso para esto; sin él, el móvil simplemente no inclina las perlas.
  if (matchMedia("(pointer: coarse)").matches && !quieto.matches) {
    addEventListener("deviceorientation", (e) => {
      const nuevo = Math.max(-50, Math.min(50, e.gamma ?? 0));
      if (Math.abs(nuevo - mundo.angulo) < 2.5) return;
      mundo.angulo = nuevo;
      arrancar();
    });
  }

  return {
    medir,
    echar,
    vacia: () => bolas.length === 0,
    hayPerla: (x: number, y: number) => en(x, y) !== undefined,
    coger(x: number, y: number): boolean {
      cogida = en(x, y) ?? null;
      if (!cogida) return false;
      cogida.cogida = true;
      cogida.cae = false;
      arrancar();
      return true;
    },
    llevar(x: number, y: number): void {
      if (!cogida) return;
      cogida.px = cogida.x;
      cogida.py = cogida.y;
      cogida.x = x;
      cogida.y = Math.min(y, mundo.suelo - cogida.r);
      arrancar();
    },
    soltar(): void {
      if (cogida) cogida.cogida = false;
      cogida = null;
      arrancar();
    },
    /** Ola lateral, en píxeles por paso. */
    empujar(fuerza: number): void {
      for (const b of bolas) {
        b.px -= fuerza * (0.6 + Math.random() * 0.6);
        b.py += 6 + Math.random() * 8;
      }
      arrancar();
    },
    salpicar(x: number, y: number): void {
      const alcance = tamano() * 7;
      for (const b of bolas) {
        const d = Math.hypot(b.x - x, b.y - y) || 1;
        if (d > alcance) continue;
        const f = (1 - d / alcance) * 16;
        b.px -= ((b.x - x) / d) * f;
        b.py -= ((b.y - y) / d) * f - 5;
      }
      arrancar();
    },
    sorber(si: boolean): void {
      sorbiendo = si;
      turno = 0.18;
      arrancar();
    },
  };
}
