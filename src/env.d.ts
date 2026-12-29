// `hidden` también se usa en partes del SVG (ver global.css), pero Astro no lo tiene en sus tipos.
declare namespace astroHTML.JSX {
  interface SVGAttributes {
    hidden?: boolean;
  }
}
