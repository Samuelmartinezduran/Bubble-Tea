# Boba Bounce

## Tres ideas

- **Montar y pedir.** La elegida. Entras con un vaso ya hecho. Cambias el té, las perlas, el azúcar o el hielo y lees cómo pedirlo. Quien empieza puede enseñar la frase. Quien tiene su pedido habitual puede agitar el vaso o probar «Al azar». Funciona incluso en una ciudad sin locales registrados.
- **Paseo con parada.** Elegir dos puntos en un plano y encontrar una parada de té por el camino. Requiere rutas peatonales fiables y suficiente cobertura por barrio.
- **Diccionario de texturas.** Comparar cómo se deforma la tapioca y cómo se rompe una perla de fruta al presionarlas. Buena lección breve, pero deja abierta la duda de cómo pedir la bebida completa.

## Nombres

**Boba Bounce** gana por el doble golpe de voz y el rebote de las perlas que se ve al tocar el vaso. **One More Sip** alude a probar una combinación más. **Pearl Please** pone la cortesía del pedido en el propio nombre.

## Recorrido estático

- Inicio en / con el vaso, cuatro elecciones y la frase en un tique recortado. «Cómo pedir» abre una explicación de las opciones. «Ver locales» permite elegir ciudad sin perder el pedido. La frase no implica que una tienda tenga esos ingredientes.
- /locales/ enlaza Madrid, Barcelona y Vigo. Cada ciudad tiene su página, por ejemplo /locales/vigo/. Nombre grande, índice de barrios y filas por orden alfabético con nombre, dirección y estado. En móvil se apilan los datos. Sin carruseles.
- /locales/vigo/slug/ muestra el nombre, dirección, barrio, coordenadas, enlace oficial si existe, fuente enlazada y fecha de comprobación. «Actividad confirmada el…» o «Sin confirmar». Nunca inferir que está abierto ahora.
- Si falta un barrio, «Aún no tenemos locales en este barrio» y «Ver toda la ciudad». Si falta una ciudad, «Aún no tenemos locales aquí» y «Elegir otra ciudad». Sin perlas, el fondo del vaso queda limpio y la frase lo indica.
- El prototipo reúne la ayuda y tres fichas ficticias en diálogos. Las rutas anteriores son para la versión publicada.

## Sistema visual

Cartel de barra partido en amarillo #FFDA46 y blanco #FFFFFF. Tinta #131936, acción #233EE4, selección #142DC4 sobre #E8EFFF con punto y borde doble, foco #AA1763. Vaso SVG de trazo grueso, pajita de rayas, perlas con reflejo y sonrisa. A 800 px o menos, el cartel pasa encima del pedido.

Arial 400 y 700 para texto y controles. Arial 1000 para titulares y marca, con espaciado de −0,045 em y marca inclinada −8°. Courier New 700 para numeración y tique. Fuentes locales con alternativas genéricas sans-serif y monospace.

El vaso reacciona al toque, arrastre horizontal, botón o cambio de opción. Oscilación amortiguada de 820 ms, sin bucles. Con movimiento reducido, cambios instantáneos y dos poses fijas al agitar. Radios nativos con flechas, foco visible, frase anunciada y diálogos que se cierran con Escape.

## Límites

Sin fotos, marcas ajenas, valoraciones, podios, reseñas ni supuestos beneficios. Sin prometer disponibilidad. Sin cuentas, rastreo, cookies, base de datos ni formularios de captación.
