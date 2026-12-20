// Palette. "Loud" cards keep one colour in both GitHub themes; neutral cards
// ship a -light and a -dark variant chosen with <picture>.
export const C = {
  ink: "#121212",
  ink2: "#1C1C1E",
  paper: "#F5F4EF",
  white: "#FFFFFF",
  lime: "#CDF564",
  blue: "#4100F5",
  violet: "#6E3BFF",
  orange: "#FF6A3D",
  pink: "#F27BA6",
  teal: "#2DD4BF",
  yellow: "#FFD23F",
};

export const MODES = {
  light: { bg: C.paper, fg: "#18181B", muted: "#6B6B73", line: "#E2E0D8", chip: "#FFFFFF", accent: C.blue, stroke: "#E7E5DD" },
  dark: { bg: "#17181C", fg: "#F2F1EC", muted: "#9A9AA3", line: "#2A2B31", chip: "#222329", accent: C.lime, stroke: "#26272D" },
};

// Accent rotation for project and repo tiles.
export const ACCENTS = [C.lime, C.pink, C.orange, C.teal, C.violet, C.yellow];

// Fallback colours for languages GitHub returns without one.
export const LANG_COLORS = {
  PHP: "#777BB4", JavaScript: "#F7DF1E", TypeScript: "#3178C6", Java: "#E76F00", Kotlin: "#A97BFF",
  Shell: "#89E051", Rust: "#DEA584", Python: "#3572A5", HTML: "#E34C26", CSS: "#663399",
  Blade: "#F7523F", Vue: "#41B883", Dart: "#00B4AB", Go: "#00ADD8", Swift: "#F05138",
};
