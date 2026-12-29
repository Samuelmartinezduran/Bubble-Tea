# Boba Bounce

Prepara tu bubble tea a pantalla completa, juega con las perlas y llévate la frase para pedirlo en castellano, gallego, catalán o inglés. Después, busca un local que siga abierto.

- Web estática con Astro. Sin base de datos, cuentas, cookies ni analítica: el pedido se guarda solo en el navegador.
- Las perlas se mueven con una física propia (`src/lib/fisica.ts`): chocan con las letras del título y se pueden lanzar, inclinar con el móvil y sorber.
- Las fotos de `public/f/` están generadas con IA y salen de `herramientas/piezas.py`.
- Los locales están en `data/locales.json`. Cada uno enlaza la fuente que dice que sigue abierto; no hay notas ni rankings.

```bash
npm install
npm run dev
npm test && npm run check && npm run build
```

## Añadir o corregir un local

Edita `data/locales.json`. `estado` es `abierto`, `sin_confirmar` o `cerrado`, y `fuente` dice de dónde sale y cuándo se miró. `aviso` es opcional y se enseña en la ficha. No copies textos ni fotos de otras webs.
