/** Centavos -> texto para inputs ("1234,56"). */
export function centsToInput(cents: number): string {
  return (Math.max(0, Math.round(cents)) / 100).toFixed(2).replace(".", ",");
}
