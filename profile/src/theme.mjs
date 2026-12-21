// Palette. "Loud" cards keep one colour in both GitHub themes; neutral cards
// ship a -light and a -dark variant chosen with <picture>.
export const C = {
  ink: "#151312",
  ink2: "#1C1C1E",
  paper: "#F5F5F0",
  white: "#FFFFFF",
  lime: "#C5FF41",
  blue: "#4100F5",
  violet: "#6E3BFF",
  orange: "#F46C38",
  pink: "#F27BA6",
  teal: "#2DD4BF",
  yellow: "#FFD23F",
};

export const MODES = {
  light: { bg: C.paper, fg: "#151312", muted: "#7A7060", line: "#E0E0D0", chip: "#FFFFFF", accent: "#F46C38", stroke: "#E0E0D0" },
  dark: { bg: "#1E1C1A", fg: "#F0EDE8", muted: "#A39B8F", line: "#2E2B28", chip: "#252220", accent: C.lime, stroke: "#2E2B28" },
};

// Accent rotation for project and repo tiles.
export const ACCENTS = [C.lime, C.pink, C.orange, C.teal, C.violet, C.yellow];

// Fallback colours for languages GitHub returns without one.
export const LANG_COLORS = {
  PHP: "#777BB4", JavaScript: "#F7DF1E", TypeScript: "#3178C6", Java: "#E76F00", Kotlin: "#A97BFF",
  Shell: "#89E051", Rust: "#DEA584", Python: "#3572A5", HTML: "#E34C26", CSS: "#663399",
  Blade: "#F7523F", Vue: "#41B883", Dart: "#00B4AB", Go: "#00ADD8", Swift: "#F05138",
};
