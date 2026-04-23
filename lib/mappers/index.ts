import type { TLShape } from "tldraw";
import {
  resolveColor,
  STROKE_MAP,
  FONT_SIZE_MAP,
  FONT_FAMILY_MAP,
  radToDeg,
} from "./shared";

export type GeneratedCode = { svg: string; html: string };

/**
 * Core engine: turn a list of tldraw shapes into SVG + Tailwind HTML.
 * Pure function — safe to call on every store change.
 */
export function generateCode(shapes: TLShape[]): GeneratedCode {
  if (!shapes.length) {
    return {
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"></svg>`,
      html: `<div class="relative w-[400px] h-[300px]"></div>`,
    };
  }

  // Compute bounding box for viewBox / container size.
  const bounds = getBounds(shapes);
  const { minX, minY, width, height } = bounds;

  const svgParts: string[] = [];
  const htmlParts: string[] = [];

  for (const shape of shapes) {
    const frag = mapShape(shape, minX, minY);
    if (!frag) continue;
    svgParts.push(frag.svg);
    htmlParts.push(frag.html);
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}" data-origin-x="${r(minX)}" data-origin-y="${r(minY)}">\n` +
    svgParts.map((s) => "  " + s).join("\n") +
    `\n</svg>`;

  const html =
    `<div class="relative" data-origin-x="${r(minX)}" data-origin-y="${r(minY)}" style="width:${r(width)}px;height:${r(height)}px">\n` +
    htmlParts.map((s) => "  " + s).join("\n") +
    `\n</div>`;

  return { svg, html };
}

// ---------- per-shape mapping ----------

function mapShape(shape: TLShape, ox: number, oy: number): { svg: string; html: string } | null {
  const x = shape.x - ox;
  const y = shape.y - oy;
  const rot = radToDeg(shape.rotation || 0);

  if (shape.type === "geo") {
    const p: any = shape.props;
    const m: any = shape.meta ?? {};
    const w = p.w ?? 100;
    const h = p.h ?? 100;
    const color = resolveColor(p.color);
    const stroke = STROKE_MAP[p.size ?? "m"] ?? 3.5;
    const filled = p.fill === "solid" || p.fill === "semi";
    const fillAttr = filled
      ? `fill="${color.hex}"${p.fill === "semi" ? ` fill-opacity="0.5"` : ""}`
      : `fill="none"`;
    const cornerRadius = Math.max(0, Number(m.cornerRadius) || 0);

    if (p.geo === "ellipse") {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rx = w / 2;
      const ry = h / 2;
      const svg = `<ellipse cx="${r(cx)}" cy="${r(cy)}" rx="${r(rx)}" ry="${r(ry)}" ${fillAttr} stroke="${color.hex}" stroke-width="${stroke}" transform="rotate(${r(rot)} ${r(cx)} ${r(cy)})" data-id="${shape.id}" />`;
      const html = `<div data-id="${shape.id}" class="absolute rounded-full ${filled ? `bg-${color.tw}${p.fill === "semi" ? "/50" : ""}` : ""} border-[${stroke}px] border-${color.tw}" style="left:${r(x)}px;top:${r(y)}px;width:${r(w)}px;height:${r(h)}px;transform:rotate(${r(rot)}deg)"></div>`;
      return { svg, html };
    }

    // default → rectangle (with optional corner radius)
    const rxAttr = cornerRadius > 0 ? ` rx="${cornerRadius}" ry="${cornerRadius}"` : "";
    const roundedStyle = cornerRadius > 0 ? `;border-radius:${cornerRadius}px` : "";
    const svg = `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"${rxAttr} ${fillAttr} stroke="${color.hex}" stroke-width="${stroke}" transform="rotate(${r(rot)} ${r(x + w / 2)} ${r(y + h / 2)})" data-id="${shape.id}" />`;
    const html = `<div data-id="${shape.id}" class="absolute ${filled ? `bg-${color.tw}${p.fill === "semi" ? "/50" : ""}` : ""} border-[${stroke}px] border-${color.tw}" style="left:${r(x)}px;top:${r(y)}px;width:${r(w)}px;height:${r(h)}px;transform:rotate(${r(rot)}deg)${roundedStyle}"></div>`;
    return { svg, html };
  }

  if (shape.type === "text") {
    const p: any = shape.props;
    const text = (p.text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const fontPx = FONT_SIZE_MAP[p.size ?? "m"] ?? 24;
    const fontFam = FONT_FAMILY_MAP[p.font ?? "sans"] ?? FONT_FAMILY_MAP.sans;
    const color = resolveColor(p.color);
    // tldraw text y is top; SVG <text> y is baseline → offset by fontPx.
    const svg = `<text x="${r(x)}" y="${r(y + fontPx)}" font-size="${fontPx}" font-family="${fontFam}" fill="${color.hex}" transform="rotate(${r(rot)} ${r(x)} ${r(y)})" data-id="${shape.id}">${text}</text>`;
    const html = `<p data-id="${shape.id}" class="absolute text-${color.tw} font-${p.font ?? "sans"} whitespace-pre" style="left:${r(x)}px;top:${r(y)}px;font-size:${fontPx}px;transform:rotate(${r(rot)}deg)">${text}</p>`;
    return { svg, html };
  }

  return null;
}

// ---------- helpers ----------

function getBounds(shapes: TLShape[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of shapes) {
    const p: any = s.props;
    const w = p.w ?? 100;
    const h = p.h ?? 100;
    minX = Math.min(minX, s.x);
    minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x + w);
    maxY = Math.max(maxY, s.y + h);
  }
  // pad a touch
  const pad = 16;
  return {
    minX: minX - pad,
    minY: minY - pad,
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2,
  };
}

const r = (n: number) => Math.round(n * 100) / 100;
