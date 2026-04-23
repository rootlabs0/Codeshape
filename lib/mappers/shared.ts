// tldraw color → { svg hex, tailwind class fragment }
export const COLOR_MAP: Record<string, { hex: string; tw: string }> = {
  black:      { hex: "#1d1d1d", tw: "slate-900" },
  grey:       { hex: "#9fa8b2", tw: "slate-400" },
  "light-violet": { hex: "#c4b5fd", tw: "violet-300" },
  violet:     { hex: "#8b5cf6", tw: "violet-500" },
  blue:       { hex: "#3b82f6", tw: "blue-500" },
  "light-blue": { hex: "#7dd3fc", tw: "sky-300" },
  yellow:     { hex: "#eab308", tw: "yellow-500" },
  orange:     { hex: "#f97316", tw: "orange-500" },
  green:      { hex: "#22c55e", tw: "green-500" },
  "light-green": { hex: "#86efac", tw: "green-300" },
  "light-red": { hex: "#fca5a5", tw: "red-300" },
  red:        { hex: "#ef4444", tw: "red-500" },
  white:      { hex: "#ffffff", tw: "white" },
};

export const resolveColor = (c?: string) =>
  COLOR_MAP[c ?? "black"] ?? COLOR_MAP.black;

// tldraw size → stroke width px
export const STROKE_MAP: Record<string, number> = {
  s: 2, m: 3.5, l: 5, xl: 7,
};

// tldraw font size → px
export const FONT_SIZE_MAP: Record<string, number> = {
  s: 18, m: 24, l: 36, xl: 56,
};

export const FONT_FAMILY_MAP: Record<string, string> = {
  draw: "Caveat, cursive",
  sans: "Inter, ui-sans-serif, system-ui",
  serif: "Georgia, serif",
  mono: "ui-monospace, Menlo, monospace",
};

export const radToDeg = (r: number) => (r * 180) / Math.PI;
