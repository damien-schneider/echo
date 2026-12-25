export const PITCH = 4;
/** Dots a column can light above, and below, the center line. */
export const REACH = 4;
export const HEIGHT = (REACH * 2 + 1) * PITCH;
const CENTER = HEIGHT / 2;
// Dashes of length 0 with round caps draw the dots; the overshoot keeps the last one.
export const DOTS =
  "fill-none [stroke-dasharray:0_4] [stroke-linecap:round] stroke-[2.8]";
const OVERSHOOT = 0.01;

export const columnPath = (column: number, reach: number) => {
  const x = column * PITCH + PITCH / 2;
  return `M${x} ${CENTER - reach * PITCH}V${CENTER + reach * PITCH + OVERSHOOT}`;
};

/** Every dot of the display, lit or not. */
export const matrixPath = (columns: number) =>
  Array.from({ length: columns }, (_, column) =>
    columnPath(column, REACH)
  ).join("");
