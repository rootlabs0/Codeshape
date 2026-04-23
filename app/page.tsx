"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Editor, TLShape } from "tldraw";
import CodePanel from "@/components/code-panel/CodePanel";
import PropertiesPanel from "@/components/properties/PropertiesPanel";
import { generateCode } from "@/lib/mappers";
import { applyCodeToEditor } from "@/lib/parsers";

// tldraw requires window — disable SSR.
const ShapeCanvas = dynamic(() => import("@/components/canvas/ShapeCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-studio-muted">
      Loading canvas…
    </div>
  ),
});

export default function StudioPage() {
  const [editor, setEditor] = useState<Editor | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const [shapes, setShapes] = useState<TLShape[]>([]);

  const onShapesChange = useCallback((s: TLShape[]) => setShapes(s), []);
  const onEditorReady = useCallback((e: Editor) => {
    editorRef.current = e;
    setEditor(e);
  }, []);

  const { svg, html } = useMemo(() => generateCode(shapes), [shapes]);

  const onCodeEdit = useCallback(
    (code: string, tab: "svg" | "html") => {
      const ed = editorRef.current;
      if (!ed) return { applied: 0, skipped: 0, error: "No editor" };
      try {
        return applyCodeToEditor(ed, code, tab);
      } catch (err) {
        return { applied: 0, skipped: 0, error: String(err) };
      }
    },
    []
  );

  return (
    <main className="flex h-screen w-screen">
      {/* Canvas */}
      <section className="relative h-full flex-1 border-r border-studio-border">
        <ShapeCanvas onShapesChange={onShapesChange} onEditorReady={onEditorReady} />
      </section>

      {/* Properties */}
      <aside className="h-full w-[260px] shrink-0 border-r border-studio-border bg-studio-panel">
        <PropertiesPanel editor={editor} />
      </aside>

      {/* Code */}
      <aside className="h-full w-[380px] shrink-0 bg-studio-panel">
        <CodePanel svg={svg} html={html} onCodeEdit={onCodeEdit} />
      </aside>
    </main>
  );
}
