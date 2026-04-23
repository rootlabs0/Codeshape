"use client";

import { useEffect, useState } from "react";
import type { Editor, TLShape } from "tldraw";
import {
  Move,
  Maximize2,
  RotateCw,
  Palette,
  Square,
  Type as TypeIcon,
  Trash2,
  CornerDownRight,
  MousePointer2,
} from "lucide-react";
import { COLOR_MAP } from "@/lib/mappers/shared";

type Props = { editor: Editor | null };

type Selected = {
  shape: TLShape;
} | null;

export default function PropertiesPanel({ editor }: Props) {
  const [selected, setSelected] = useState<Selected>(null);

  // Track selection changes.
  useEffect(() => {
    if (!editor) return;

    const sync = () => {
      const ids = editor.getSelectedShapeIds();
      if (ids.length !== 1) {
        setSelected(null);
        return;
      }
      const shape = editor.getShape(ids[0]);
      setSelected(shape ? { shape } : null);
    };

    sync();
    const unlistenStore = editor.store.listen(sync, { scope: "document" });
    const unlistenSession = editor.store.listen(sync, { scope: "session" });
    return () => {
      unlistenStore();
      unlistenSession();
    };
  }, [editor]);

  if (!editor) return <PanelShell empty="Loading editor…" />;
  if (!selected) return <PanelShell empty="Select a single shape to edit its properties." />;

  const { shape } = selected;
  const p: any = shape.props;
  const meta: any = shape.meta ?? {};

  const update = (patch: Partial<TLShape>) => {
    editor.updateShapes([{ id: shape.id, type: shape.type as any, ...patch } as any]);
  };
  const updateProps = (patch: Record<string, any>) => update({ props: { ...patch } as any });
  const updateMeta = (patch: Record<string, any>) =>
    editor.updateShapes([{ id: shape.id, type: shape.type as any, meta: { ...meta, ...patch } } as any]);

  const isGeo = shape.type === "geo";
  const isText = shape.type === "text";
  const isRect = isGeo && p.geo === "rectangle";

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="flex items-center justify-between border-b border-studio-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-medium text-studio-text">
          <MousePointer2 size={16} className="text-studio-accent" />
          Properties
        </div>
        <span className="text-[10px] uppercase tracking-wider text-studio-muted">
          {isGeo ? p.geo : shape.type}
        </span>
      </header>

      <div className="flex flex-col gap-5 px-4 py-4 text-xs">
        {/* Position */}
        <Section icon={<Move size={12} />} label="Position">
          <Grid2>
            <NumberField
              label="X"
              value={shape.x}
              onChange={(v) => update({ x: v })}
            />
            <NumberField
              label="Y"
              value={shape.y}
              onChange={(v) => update({ y: v })}
            />
          </Grid2>
        </Section>

        {/* Size */}
        {isGeo && (
          <Section icon={<Maximize2 size={12} />} label="Size">
            <Grid2>
              <NumberField
                label="W"
                value={p.w ?? 100}
                min={1}
                onChange={(v) => updateProps({ w: Math.max(1, v) })}
              />
              <NumberField
                label="H"
                value={p.h ?? 100}
                min={1}
                onChange={(v) => updateProps({ h: Math.max(1, v) })}
              />
            </Grid2>
          </Section>
        )}

        {/* Rotation */}
        <Section icon={<RotateCw size={12} />} label="Rotation">
          <NumberField
            label="°"
            value={Math.round(((shape.rotation || 0) * 180) / Math.PI)}
            onChange={(v) => update({ rotation: (v * Math.PI) / 180 })}
          />
        </Section>

        {/* Geo-only: fill + stroke */}
        {isGeo && (
          <>
            <Section icon={<Palette size={12} />} label="Color">
              <ColorPicker value={p.color} onChange={(c) => updateProps({ color: c })} />
            </Section>

            <Section icon={<Square size={12} />} label="Fill">
              <Segmented
                value={p.fill ?? "none"}
                options={[
                  { v: "none", label: "None" },
                  { v: "semi", label: "Semi" },
                  { v: "solid", label: "Solid" },
                ]}
                onChange={(v) => updateProps({ fill: v })}
              />
            </Section>

            <Section icon={<Square size={12} />} label="Stroke">
              <Segmented
                value={p.size ?? "m"}
                options={[
                  { v: "s", label: "S" },
                  { v: "m", label: "M" },
                  { v: "l", label: "L" },
                  { v: "xl", label: "XL" },
                ]}
                onChange={(v) => updateProps({ size: v })}
              />
            </Section>
          </>
        )}

        {/* Corner radius — rectangles only, export-only */}
        {isRect && (
          <Section
            icon={<CornerDownRight size={12} />}
            label="Corner radius"
            hint="Affects exported code"
          >
            <SliderField
              value={meta.cornerRadius ?? 0}
              min={0}
              max={100}
              onChange={(v) => updateMeta({ cornerRadius: v })}
            />
          </Section>
        )}

        {/* Text-only */}
        {isText && (
          <>
            <Section icon={<TypeIcon size={12} />} label="Text">
              <textarea
                value={p.text ?? ""}
                onChange={(e) => updateProps({ text: e.target.value })}
                rows={3}
                className="w-full resize-none rounded-md border border-studio-border bg-studio-bg px-2 py-1.5 text-studio-text outline-none focus:border-studio-accent/50"
              />
            </Section>

            <Section icon={<TypeIcon size={12} />} label="Size">
              <Segmented
                value={p.size ?? "m"}
                options={[
                  { v: "s", label: "S" },
                  { v: "m", label: "M" },
                  { v: "l", label: "L" },
                  { v: "xl", label: "XL" },
                ]}
                onChange={(v) => updateProps({ size: v })}
              />
            </Section>

            <Section icon={<TypeIcon size={12} />} label="Font">
              <Segmented
                value={p.font ?? "sans"}
                options={[
                  { v: "sans", label: "Sans" },
                  { v: "serif", label: "Serif" },
                  { v: "mono", label: "Mono" },
                  { v: "draw", label: "Draw" },
                ]}
                onChange={(v) => updateProps({ font: v })}
              />
            </Section>

            <Section icon={<Palette size={12} />} label="Color">
              <ColorPicker value={p.color} onChange={(c) => updateProps({ color: c })} />
            </Section>
          </>
        )}

        {/* Delete */}
        <button
          onClick={() => editor.deleteShapes([shape.id])}
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs font-medium text-red-400 transition hover:border-red-500/60 hover:bg-red-500/10"
        >
          <Trash2 size={14} /> Delete shape
        </button>
      </div>
    </div>
  );
}

// ---------- subcomponents ----------

function PanelShell({ empty }: { empty: string }) {
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-studio-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-medium text-studio-text">
          <MousePointer2 size={16} className="text-studio-accent" />
          Properties
        </div>
      </header>
      <div className="flex flex-1 items-center justify-center px-6 text-center text-xs text-studio-muted">
        {empty}
      </div>
    </div>
  );
}

function Section({
  icon,
  label,
  hint,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-studio-muted">
          {icon}
          {label}
        </div>
        {hint && <span className="text-[10px] text-studio-muted/70">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Grid2({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2">{children}</div>;
}

function NumberField({
  label,
  value,
  onChange,
  min,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
}) {
  return (
    <label className="flex items-center gap-1.5 rounded-md border border-studio-border bg-studio-bg px-2 py-1.5 focus-within:border-studio-accent/50">
      <span className="w-4 shrink-0 text-[10px] font-semibold uppercase text-studio-muted">
        {label}
      </span>
      <input
        type="number"
        value={Math.round(value * 100) / 100}
        min={min}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
        className="w-full bg-transparent text-xs text-studio-text outline-none"
      />
    </label>
  );
}

function SliderField({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1 flex-1 accent-studio-accent"
      />
      <span className="w-10 rounded-md border border-studio-border bg-studio-bg px-2 py-1 text-right text-xs text-studio-text">
        {value}
      </span>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { v: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 rounded-md border border-studio-border bg-studio-bg p-0.5">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v)}
          className={`flex-1 rounded px-1.5 py-1 text-[11px] font-medium transition ${
            value === o.v
              ? "bg-studio-panel text-studio-text"
              : "text-studio-muted hover:text-studio-text"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value?: string;
  onChange: (c: string) => void;
}) {
  const entries = Object.entries(COLOR_MAP);
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {entries.map(([key, { hex }]) => (
        <button
          key={key}
          title={key}
          onClick={() => onChange(key)}
          className={`h-6 w-6 rounded-md border transition ${
            value === key
              ? "border-studio-accent ring-2 ring-studio-accent/30"
              : "border-studio-border hover:border-studio-text/40"
          }`}
          style={{ backgroundColor: hex }}
        />
      ))}
    </div>
  );
}
