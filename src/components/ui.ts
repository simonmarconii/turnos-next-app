// Clases compartidas para los elementos que se repiten en todas las pantallas (D018 en docs/DECISIONES.md).
// Pensadas para personas mayores: botones altos (48–56px), textos grandes y feedback al tocar.

// Transición de color + escala al presionar: confirma que el toque "se sintió".
// (`hover:` en Tailwind v4 ya aplica solo en dispositivos con mouse.)
const pressable =
  "motion-press transition-[color,background-color,border-color,box-shadow,scale] duration-150 ease-out-strong active:scale-[0.97] disabled:active:scale-100";

const buttonBase = `inline-flex h-14 items-center justify-center gap-2 rounded-full px-8 text-base font-bold disabled:cursor-not-allowed disabled:opacity-50 ${pressable}`;

export const buttonPrimary = `${buttonBase} bg-primary text-white shadow-soft hover:bg-primary-hover hover:shadow-lifted disabled:hover:bg-primary disabled:hover:shadow-soft`;

export const buttonSecondary = `${buttonBase} border-2 border-primary bg-surface text-primary hover:bg-soft disabled:hover:bg-surface`;

export const buttonDanger = `${buttonBase} border-2 border-danger bg-surface text-danger hover:bg-danger/5 disabled:hover:bg-surface`;

// Variante más baja para acciones dentro de tarjetas
export const buttonSmall = "h-12! px-5!";

// Botón de solo texto/ícono (Volver, cerrar, flechas)
export const buttonGhost = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-4 font-bold text-primary hover:bg-soft ${pressable}`;

export const card = "rounded-3xl border border-line/80 bg-surface p-6 shadow-soft";

// Tarjeta que se puede tocar entera (servicios, opciones): se eleva un poco con el mouse
// (escala de presión más sutil que la de los botones porque la superficie es grande)
export const cardInteractive =
  "motion-press rounded-3xl border-2 bg-surface p-5 text-left shadow-soft transition-[background-color,border-color,box-shadow,scale] duration-150 ease-out-strong hover:shadow-lifted active:scale-[0.99] sm:p-6";

export const input =
  "h-14 w-full rounded-2xl border-2 border-line bg-surface px-4 text-lg text-foreground transition-[border-color,box-shadow] duration-150 placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none";
