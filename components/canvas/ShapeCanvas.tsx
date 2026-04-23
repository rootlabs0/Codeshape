"use client";

import { useEffect, useState } from "react";
import { Tldraw, Editor, TLShape } from "tldraw";
import "tldraw/tldraw.css";

type Props = {
  onShapesChange?: (shapes: TLShape[]) => void;
  onEditorReady?: (editor: Editor) => void;
};

export default function ShapeCanvas({ onShapesChange, onEditorReady }: Props) {
  const [editor, setEditor] = useState<Editor | null>(null);

  // Listen to store changes → push shapes upward in real time.
  useEffect(() => {
    if (!editor) return;
    onEditorReady?.(editor);

    const push = () => {
      const shapes = editor.getCurrentPageShapes();
      onShapesChange?.(shapes);
    };

    push(); // initial

    // Fire on every document change — captures drag, resize, style edits.
    const unlisten = editor.store.listen(push, { scope: "document" });

    return () => unlisten();
  }, [editor, onShapesChange, onEditorReady]);

  return (
    <div className="absolute inset-0">
      <Tldraw onMount={setEditor} />
    </div>
  );
}
