"""Prepara las fotos de la portada: py -3 -X utf8 herramientas/piezas.py <carpeta con los PNG originales>

Fondos en horizontal y girados para el móvil, perlas recortadas en círculo, hielo y coco con el
negro convertido en transparencia y pajita sin el verde. Necesita Pillow y numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ORIGEN = Path(sys.argv[1])
SALIDA = Path(__file__).parent.parent / "public" / "f"
SALIDA.mkdir(parents=True, exist_ok=True)


def abrir(nombre):
    return Image.open(ORIGEN / f"{nombre}.png").convert("RGB")


def guardar(img, nombre, calidad=80, alfa=90):
    img.save(SALIDA / f"{nombre}.webp", quality=calidad, method=6, alpha_quality=alfa)


def caja_de(mascara, umbral=0.02):
    filas = np.where(mascara.mean(1) > umbral)[0]
    columnas = np.where(mascara.mean(0) > umbral)[0]
    return columnas[0], filas[0], columnas[-1] + 1, filas[-1] + 1


for te in ("leche", "taro", "matcha", "mango", "fresa", "limon"):
    foto = abrir(f"fondo-{te}")
    ancho = 1800
    guardar(foto.resize((ancho, round(ancho * foto.height / foto.width)), Image.LANCZOS), te, 72)
    pie = foto.transpose(Image.ROTATE_90)
    guardar(pie.resize((1000, round(1000 * pie.height / pie.width)), Image.LANCZOS), f"{te}-v", 70)

for nombre in ("perla-1", "perla-2", "perla-3", "fruta-1", "fruta-2"):
    foto = abrir(nombre)
    datos = np.asarray(foto).astype(int)
    x0, y0, x1, y1 = caja_de(datos.min(2) < 225)
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, min(x1 - x0, y1 - y0) / 2 * 0.985
    yy, xx = np.mgrid[: foto.height, : foto.width]
    borde = np.clip(r - np.hypot(xx - cx, yy - cy), 0, 3) / 3
    pieza = Image.fromarray(np.dstack([datos, borde * 255]).astype("uint8"), "RGBA")
    guardar(pieza.crop([round(v) for v in (cx - r, cy - r, cx + r, cy + r)]).resize((300, 300), Image.LANCZOS), nombre, 84)

for nombre, lado in (("hielo-1", 520), ("hielo-2", 520), ("hielo-3", 520), ("coco-1", 260), ("coco-2", 260)):
    datos = np.asarray(abrir(nombre)).astype(float)
    luz = np.clip((datos.max(2) - 10) / 245, 0, 1)
    color = np.clip(datos / np.maximum(luz[..., None], 0.02), 0, 255)
    pieza = Image.fromarray(np.dstack([color, luz * 255]).astype("uint8"), "RGBA")
    x0, y0, x1, y1 = caja_de(luz > 0.08)
    centro, medio = ((x0 + x1) / 2, (y0 + y1) / 2), max(x1 - x0, y1 - y0) / 2
    marco = [round(v) for v in (centro[0] - medio, centro[1] - medio, centro[0] + medio, centro[1] + medio)]
    pieza = pieza.crop(marco).resize((lado, lado), Image.LANCZOS)
    if nombre.startswith("hielo"):
        pieza.save(SALIDA / f"{nombre}.avif", quality=42, speed=2)
    guardar(pieza, nombre, 45, 45)

datos = np.asarray(abrir("pajita")).astype(float)
verde = datos[..., 1] - np.maximum(datos[..., 0], datos[..., 2])
alfa = 1 - np.clip((verde - 25) / 90, 0, 1)
datos[..., 1] = np.minimum(datos[..., 1], np.maximum(datos[..., 0], datos[..., 2]))
pieza = Image.fromarray(np.dstack([datos, alfa * 255]).astype("uint8"), "RGBA").crop(caja_de(alfa > 0.5))
# La punta queda como es y el tubo se alarga, para que llegue arriba en cualquier pantalla.
pieza = pieza.resize((90, round(90 * pieza.height / pieza.width)), Image.LANCZOS)
punta = 300
larga = Image.new("RGBA", (90, 5400))
larga.paste(pieza.crop((0, 0, 90, pieza.height - punta)).resize((90, 5400 - punta), Image.LANCZOS), (0, 0))
larga.paste(pieza.crop((0, pieza.height - punta, 90, pieza.height)), (0, 5400 - punta))
guardar(larga, "pajita", 84)

for archivo in sorted(SALIDA.iterdir()):
    print(archivo.name, Image.open(archivo).size, f"{archivo.stat().st_size // 1024} KB")
