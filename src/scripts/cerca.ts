/** Ordena por distancia. La posición no sale del navegador. */
const boton = document.getElementById("cerca");
const lista = document.getElementById("lista")!;

function metros(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180;
  const x = (bLng - aLng) * rad * Math.cos(((aLat + bLat) / 2) * rad);
  return Math.hypot(x, (bLat - aLat) * rad) * 6_371_000;
}

if (boton && "geolocation" in navigator) {
  boton.hidden = false;
  const texto = boton.querySelector("span")!;
  boton.addEventListener("click", () => {
    texto.textContent = "Buscando…";
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const filas = [...lista.children].map((li) => {
          const { lat, lng } = (li as HTMLElement).dataset;
          return { li, d: lat && lng ? metros(coords.latitude, coords.longitude, Number(lat), Number(lng)) : Infinity };
        });
        filas.sort((a, b) => a.d - b.d);
        for (const { li, d } of filas) {
          const lejos = li.querySelector<HTMLElement>(".lejos")!;
          lejos.hidden = d === Infinity;
          lejos.textContent = d < 950 ? `A ${Math.max(50, Math.round(d / 50) * 50)} m` : `A ${(d / 1000).toLocaleString("es-ES", { maximumFractionDigits: d < 10_000 ? 1 : 0 })} km`;
          lista.append(li);
        }
        texto.textContent = "Ordenados por cercanía";
      },
      () => (texto.textContent = "No sabemos dónde estás"),
      { timeout: 10_000, maximumAge: 300_000 }
    );
  });
}
