// The chart colours, checked for colour-blind safety on the staff app's dark cards.
export const SERIES = ['#c4821f', '#3a9ad9', '#0f9d76', '#a86fd0'] as const;

export const number = (value: number) => value.toLocaleString('en-GB', { maximumFractionDigits: 2 });

/** A round number at or above the tallest point, for the scale. */
export function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 10].map((m) => m * step).find((m) => m >= value) ?? value;
}
