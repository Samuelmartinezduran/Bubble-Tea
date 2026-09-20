# Architecture Decision Records

## Jerarquía de encabezados: `h5`→`h3` en HowItWorks y `h4`→`h2` en Footer
- **Decision:** Los tres títulos del footer (`Ciudades`, `Recursos`, `Contacto`) pasan de `h4` a `h2`. El título de cada paso en `HowItWorks` pasa de `h5` a `h3`.
- **Reason:** Lighthouse (`heading-order`) marcaba saltos de nivel. En el footer se descartó `h3`, que sería lo natural, porque el footer es global: en `/contacto`, `/cookies`, `/privacidad` y `/ciudades` el único encabezado previo es un `h1`, y un `h3` crearía un salto nuevo. `h2` es válido en todas las páginas (nunca salta desde `h1` ni desde `h2`).
- **Source:** User instruction

## Footer: tokens del design system en vez de `stone-*`
- **Decision:** El fondo del footer pasa de `bg-stone-100` a `bg-surface-container-low`; los textos de `text-stone-500` a `text-on-surface-variant`; los enlaces de `hover:text-lime-600` a `hover:text-primary`.
- **Reason:** `text-stone-500` sobre `stone-100` daba 4.38:1, por debajo del mínimo AA de 4.5:1, y `hover:text-lime-600` daba 2.78:1. Además `stone-*` es gris puro, prohibido por el design system ("Urban Tea Atelier"). `on-surface-variant` da 8.4:1 sobre el nuevo fondo.
- **Source:** User instruction

## `public/llms.txt` para descubrimiento por agentes IA
- **Decision:** Se añade `public/llms.txt` en Markdown, con `H1` y el mapa de URLs canónicas.
- **Reason:** El audit `llms-txt` de Lighthouse fallaba por ausencia del archivo, y era el único fallo con peso de la categoría "Agentic Browsing".
- **Source:** User instruction
