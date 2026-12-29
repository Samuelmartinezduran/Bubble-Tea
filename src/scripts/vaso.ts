import { asentar, avanzar, crearBolas, type Bola } from "../lib/fisica.ts";
import { PERLAS, TES, type Pedido } from "../lib/pedido.ts";

const REPOSO = -7;
const SORBOS = 6;
const SVG = "http://www.w3.org/2000/svg";
const POR_TIPO: Record<string, { cuantas: number; radio: number }> = {
  tapioca: { cuantas: 17, radio: 17 },
  fruta: { cuantas: 25, radio: 13.5 },
  coco: { cuantas: 22, radio: 14 },
  nada: { cuantas: 0, radio: 0 },
};

export function crearVaso() {
  const $ = <T extends Element = SVGElement>(id: string) => document.getElementById(id) as unknown as T;
  const cuerpo = $("cuerpo");
  const grupoBolas = $("bolas");
  const te = $("te");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  let bolas: Bola[] = [];
  let tipo = "";
  let azucar = 1;
  let sorbos = 0;
  let nivel = 0; // 0 lleno, 1 vacío; se acerca a sorbos / SORBOS
  let angulo = REPOSO;
  let giro = 0; // velocidad del vaso
  let arrastre: number | null = null; // ángulo al que lo lleva el dedo
  let inclinacion = 0; // la del móvil
  let empuje = 0;
  let antes = 0;
  let cuadro = 0;

  function pintar(): void {
    cuerpo.setAttribute("transform", `rotate(${angulo.toFixed(2)} 280 300)`);
    // La superficie del té se queda casi horizontal aunque el vaso se incline.
    te.setAttribute("transform", `translate(0 ${(nivel * 262).toFixed(1)}) rotate(${(-angulo * 0.8).toFixed(2)} 280 200)`);
    bolas.forEach((b, i) =>
      grupoBolas.children[i].setAttribute("transform", `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${tipo === "coco" ? b.giro.toFixed(0) : 0})`)
    );
  }

  function cuadroSiguiente(ahora: number): void {
    const dt = Math.min(0.05, (ahora - antes) / 1000 || 1 / 60);
    antes = ahora;
    const meta = arrastre ?? REPOSO;
    giro += ((meta - angulo) * (arrastre === null ? 130 : 260) - giro * (arrastre === null ? 7 : 22)) * dt;
    angulo += giro * dt;
    nivel += (sorbos / SORBOS - nivel) * Math.min(1, dt * 7);
    // Al girar el vaso, lo de dentro se queda atrás.
    const movido = avanzar(bolas, dt, { angulo: angulo + inclinacion, empuje: empuje - giro * 9 });
    empuje *= Math.max(0, 1 - dt * 6);
    pintar();
    const parado =
      movido < 0.12 && Math.abs(giro) < 0.4 && Math.abs(meta - angulo) < 0.1 && Math.abs(empuje) < 5 && Math.abs(sorbos / SORBOS - nivel) < 0.002;
    cuadro = parado && arrastre === null ? 0 : requestAnimationFrame(cuadroSiguiente);
  }

  /** En marcha solo mientras algo se mueve. */
  function despertar(): void {
    if (quieto.matches) {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
      angulo = REPOSO;
      nivel = sorbos / SORBOS;
      asentar(bolas, angulo);
      pintar();
    } else if (!cuadro) {
      antes = performance.now();
      cuadro = requestAnimationFrame(cuadroSiguiente);
    }
  }

  function boca(cual: string | number): void {
    for (const b of document.querySelectorAll("#bocas [data-boca]")) b.toggleAttribute("hidden", b.getAttribute("data-boca") !== String(cual));
  }

  function dibujarBola(): SVGElement {
    const uso = document.createElementNS(SVG, "use");
    uso.setAttribute("href", `#b-${tipo}`);
    return uso;
  }

  function llenar(): void {
    const { cuantas, radio } = POR_TIPO[tipo];
    bolas = crearBolas(cuantas, radio);
    grupoBolas.replaceChildren(...bolas.map(dibujarBola));
  }

  /** Una perla sube por la pajita y desaparece arriba. */
  function subir(retraso: number): void {
    if (quieto.matches || tipo === "nada") return;
    const perla = dibujarBola();
    perla.setAttribute("visibility", "hidden");
    $("subiendo").append(perla);
    let inicio = 0;
    const mover = (ahora: number) => {
      inicio ||= ahora + retraso;
      const t = (ahora - inicio) / 420;
      if (t >= 1) return perla.remove();
      if (t >= 0) {
        perla.setAttribute("visibility", "visible");
        const y = 400 - 372 * t;
        // La pajita se dobla en la tapa: dos tramos rectos.
        const x = y > 156 ? 276 + ((421 - y) / 265) * 43 : 318 + ((156 - y) / 126) * 53;
        perla.setAttribute("transform", `translate(${x} ${y}) scale(${tipo === "tapioca" ? 0.72 : 0.85})`);
      }
      requestAnimationFrame(mover);
    };
    requestAnimationFrame(mover);
  }

  return {
    poner([iTe, iPerlas, iAzucar, iHielo]: Pedido, primera = false): void {
      $("liquido").setAttribute("fill", TES[iTe].liquido);
      document.documentElement.style.setProperty("--fondo", TES[iTe].fondo);
      azucar = iAzucar;
      boca(azucar);
      $("chispas").toggleAttribute("hidden", azucar < 2);
      const nuevo = PERLAS[iPerlas].id;
      if (nuevo !== tipo) {
        tipo = nuevo;
        llenar();
        if (primera) asentar(bolas, REPOSO);
      }
      [...$("cubitos").children].forEach((c, i) => c.toggleAttribute("hidden", i >= [0, 1, 3][iHielo]));
      if (sorbos >= SORBOS) this.rellenar();
      if (primera) pintar();
      else despertar();
    },
    agitar(fuerza = 1): void {
      giro += (Math.random() < 0.5 ? -1 : 1) * 260 * fuerza;
      empuje += (Math.random() < 0.5 ? -1 : 1) * 5000 * fuerza;
      for (const b of bolas) b.py = b.y + Math.random() * 9 * fuerza;
      despertar();
    },
    /** Devuelve cuántos sorbos quedan. */
    beber(): number {
      if (sorbos >= SORBOS) return 0;
      sorbos++;
      const quedan = SORBOS - sorbos;
      const total = POR_TIPO[tipo].cuantas;
      const fuera = bolas.length - Math.round((total * quedan) / SORBOS);
      // Primero las que están más cerca de la punta de la pajita.
      const lejos = (b: Bola) => Math.hypot(b.x - 276, b.y - 421);
      bolas.sort((a, b) => lejos(b) - lejos(a)).splice(bolas.length - fuera, fuera);
      grupoBolas.replaceChildren(...bolas.map(dibujarBola));
      for (let i = 0; i < fuera; i++) subir(i * 110);
      boca("sorbo");
      setTimeout(() => boca(quedan ? azucar : 0), 650);
      despertar();
      return quedan;
    },
    rellenar(): void {
      sorbos = 0;
      llenar();
      boca(azucar);
      despertar();
    },
    arrastrar(grados: number | null): void {
      arrastre = grados === null ? null : Math.max(-34, Math.min(34, grados));
      despertar();
    },
    inclinar(grados: number): void {
      if (Math.abs(grados - inclinacion) < 1.5) return;
      inclinacion = Math.max(-50, Math.min(50, grados));
      if (!quieto.matches) despertar();
    },
    mirar(x: number, y: number): void {
      $("mirada").setAttribute("transform", `translate(${(x * 7 - 3).toFixed(1)} ${(y * 13 + 7).toFixed(1)})`);
    },
  };
}
