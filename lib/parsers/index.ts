import type { Editor, TLShape } from "tldraw";
import { COLOR_MAP } from "../mappers/shared";

type Tab = "svg" | "html";

type ShapeUpdate = {
  id: TLShape["id"];
  type: TLShape["type"];
  x?: number;
  y?: number;
  rotation?: number;
  props?: Record<string, any>;
};

/**
 * Parse edited code and push updates to tldraw.
 * We rely on `data-id` attributes and a `data-origin-x/y` on the root
 * to recover absolute page coords.
 */
export function applyCodeToEditor(
  editor: Editor,
  code: string,
  tab: Tab
): { applied: number; skipped: number; error?: string } {
  const root = parseRoot(code, tab);
  if (!root) return { applied: 0, skipped: 0, error: "Could not parse root element" };

  const ox = num(root.getAttribute("data-origin-x"), 0);
  const oy = num(root.getAttribute("data-origin-y"), 0);

  const updates: ShapeUpdate[] = [];
  const nodes = root.querySelectorAll("[data-id]");
  let skipped = 0;

  nodes.forEach((el) => {
    const id = el.getAttribute("data-id");
    if (!id) {
      skipped++;
      return;
    }
    const shape = editor.getShape(id as TLShape["id"]);
    if (!shape) {
      skipped++;
      return;
    }

    const update =
      tab === "svg"
        ? parseSvg(el as Element, shape, ox, oy)
        : parseHtml(el as HTMLElement, shape, ox, oy);

    if (update) updates.push(update);
    else skipped++;
  });

  if (updates.length) {
    try {
      editor.updateShapes(updates as any);
    } catch (err) {
      return { applied: 0, skipped, error: String(err) };
    }
  }
  return { applied: updates.length, skipped };
}

// ---------- root parsing ----------

function parseRoot(code: string, tab: Tab): Element | null {
  const parser = new DOMParser();
  if (tab === "svg") {
    const doc = parser.parseFromString(code, "image/svg+xml");
    if (doc.querySelector("parsererror")) return null;
    return doc.querySelector("svg");
  }
  const doc = parser.parseFromString(code, "text/html");
  return doc.body.firstElementChild;
}

// ---------- SVG → shape update ----------

function parseSvg(el: Element, shape: TLShape, ox: number, oy: number): ShapeUpdate | null {
  const tag = el.tagName.toLowerCase();
  const rot = extractSvgRotation(el.getAttribute("transform"));

  if (tag === "rect") {
    const x = num(el.getAttribute("x"), 0);
    const y = num(el.getAttribute("y"), 0);
    const w = num(el.getAttribute("width"), 100);
    const h = num(el.getAttribute("height"), 100);
    return {
      id: shape.id,
      type: shape.type,
      x: x + ox,
      y: y + oy,
      rotation: degToRad(rot),
      props: { ...mergeFill(el), w, h },
    };
  }

  if (tag === "ellipse") {
    const cx = num(el.getAttribute("cx"), 0);
    const cy = num(el.getAttribute("cy"), 0);
    const rx = num(el.getAttribute("rx"), 50);
    const ry = num(el.getAttribute("ry"), 50);
    return {
      id: shape.id,
      type: shape.type,
      x: cx - rx + ox,
      y: cy - ry + oy,
      rotation: degToRad(rot),
      props: { ...mergeFill(el), w: rx * 2, h: ry * 2 },
    };
  }

  if (tag === "text") {
    const x = num(el.getAttribute("x"), 0);
    const fontPx = num(el.getAttribute("font-size"), 24);
    const y = num(el.getAttribute("y"), 0) - fontPx; // baseline → top
    return {
      id: shape.id,
      type: shape.type,
      x: x + ox,
      y: y + oy,
      rotation: degToRad(rot),
      props: { text: el.textContent ?? "" },
    };
  }

  return null;
}

function extractSvgRotation(transform: string | null): number {
  if (!transform) return 0;
  const m = transform.match(/rotate\(\s*(-?\d*\.?\d+)/);
  return m ? parseFloat(m[1]) : 0;
}

function mergeFill(el: Element): Record<string, any> {
  const out: Record<string, any> = {};
  const fill = el.getAttribute("fill");
  if (fill && fill !== "none") {
    const key = hexToColorKey(fill);
    if (key) out.color = key;
  }
  return out;
}

// ---------- HTML (Tailwind) → shape update ----------

function parseHtml(el: HTMLElement, shape: TLShape, ox: number, oy: number): ShapeUpdate | null {
  const style = el.style;
  const left = parseCssPx(style.left);
  const top = parseCssPx(style.top);
  const w = parseCssPx(style.width);
  const h = parseCssPx(style.height);
  const rot = extractCssRotation(style.transform);

  if (el.tagName.toLowerCase() === "p") {
    const fontPx = parseCssPx(style.fontSize) ?? 24;
    return {
      id: shape.id,
      type: shape.type,
      x: (left ?? 0) + ox,
      y: (top ?? 0) + oy,
      rotation: degToRad(rot),
      props: { text: el.textContent ?? "" },
    };
  }

  // div → geo (rect or ellipse). Keep shape.type/geo as-is.
  const update: ShapeUpdate = {
    id: shape.id,
    type: shape.type,
    rotation: degToRad(rot),
    props: {},
  };
  if (left != null) update.x = left + ox;
  if (top != null) update.y = top + oy;
  if (w != null) update.props!.w = w;
  if (h != null) update.props!.h = h;
  return update;
}

function extractCssRotation(transform: string): number {
  if (!transform) return 0;
  const m = transform.match(/rotate\(\s*(-?\d*\.?\d+)deg/);
  return m ? parseFloat(m[1]) : 0;
}

function parseCssPx(v: string | undefined): number | null {
  if (!v) return null;
  const m = v.match(/(-?\d*\.?\d+)/);
  return m ? parseFloat(m[1]) : null;
}

// ---------- helpers ----------

function num(v: string | null | undefined, fallback: number): number {
  if (v == null) return fallback;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

function degToRad(d: number): number {
  return (d * Math.PI) / 180;
}

function hexToColorKey(hex: string): string | null {
  const norm = hex.trim().toLowerCase();
  for (const [key, val] of Object.entries(COLOR_MAP)) {
    if (val.hex.toLowerCase() === norm) return key;
  }
  return null;
}
