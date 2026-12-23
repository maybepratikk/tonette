/**
 * What the playground's objects are made of. The interface around them keeps
 * to the tokens; these are the paint, paper and plastic of things, and this is
 * the only place that has them.
 */
export const paint = {
  ink: "#1b1b1c",
  paper: "#ece6da",
  cream: "#e2d6bd",
  clay: "#c4603c",
  rust: "#8e3b26",
  ochre: "#d9a441",
  moss: "#5f7257",
  pine: "#24403a",
  sea: "#2f5d73",
  night: "#1d2a3f",
  sky: "#9db8c4",
  rose: "#cf9b92",
  stone: "#8b867c",
} as const;

/** Polished steel, from its brightest to its darkest. */
export const steel = {
  light: "#f4f5f6",
  bright: "#c9ccd0",
  mid: "#8d9196",
  low: "#54575c",
  dark: "#26282b",
} as const;

export const timber = {
  light: "#d8a873",
  mid: "#b98350",
  low: "#8a5a33",
  dark: "#5a3820",
} as const;
