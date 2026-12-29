# Boba Bounce

Monta tu bubble tea, agita el vaso y llévate la frase para pedirlo en castellano, gallego, catalán o inglés. Después, busca un local que siga abierto.

- Web estática con Astro. Sin base de datos, cuentas, cookies ni analítica: el pedido se guarda solo en el navegador.
- Las perlas se mueven con una física propia (`src/lib/fisica.ts`): se pueden agitar, arrastrar, inclinar con el móvil y sorber.
- Los locales están en `data/locales.json`. Cada uno enlaza la fuente que dice que sigue abierto; no hay notas ni rankings.

```bash
npm install
npm run dev
npm test && npm run check && npm run build
```

## Añadir o corregir un local

Edita `data/locales.json`. `estado` es `abierto`, `sin_confirmar` o `cerrado`, y `fuente` dice de dónde sale y cuándo se miró. `aviso` es opcional y se enseña en la ficha. No copies textos ni fotos de otras webs.
