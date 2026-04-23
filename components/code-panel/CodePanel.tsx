"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Code2, Pencil, Zap, AlertTriangle } from "lucide-react";

type Tab = "svg" | "html";

type ApplyResult = { applied: number; skipped: number; error?: string };

type Props = {
  svg: string;
  html: string;
  onCodeEdit?: (code: string, tab: Tab) => ApplyResult | void;
};

export default function CodePanel({ svg, html, onCodeEdit }: Props) {
  const [tab, setTab] = useState<Tab>("svg");
  const [copied, setCopied] = useState(false);
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string>(svg);
  const [status, setStatus] = useState<ApplyResult | null>(null);
  const debounceRef = useRef<number | null>(null);

  const generated = tab === "svg" ? svg : html;

  // Sync generated code → textarea when the user is NOT editing.
  useEffect(() => {
    if (!focused) setDraft(generated);
  }, [generated, focused]);

  // Reset draft when switching tabs.
  useEffect(() => {
    setDraft(tab === "svg" ? svg : html);
    setStatus(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const apply = (value: string) => {
    const res = onCodeEdit?.(value, tab);
    if (res) setStatus(res);
  };

  const onChange = (value: string) => {
    setDraft(value);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => apply(value), 180);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-studio-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-medium text-studio-text">
          <Code2 size={16} className="text-studio-accent" />
          Code Output
          {focused && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-studio-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-studio-accent">
              <Pencil size={10} /> editing
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => apply(draft)}
            title="Apply now"
            className="inline-flex items-center gap-1.5 rounded-md border border-studio-border bg-studio-bg px-2.5 py-1.5 text-xs text-studio-muted transition hover:border-studio-accent/40 hover:text-studio-text"
          >
            <Zap size={14} /> Apply
          </button>
          <button
            onClick={copy}
            className="inline-flex items-center gap-1.5 rounded-md border border-studio-border bg-studio-bg px-2.5 py-1.5 text-xs text-studio-muted transition hover:border-studio-accent/40 hover:text-studio-text"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </header>

      <div className="flex gap-1 border-b border-studio-border px-2 py-2">
        {(["svg", "html"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              tab === t
                ? "border border-studio-border bg-studio-bg text-studio-text"
                : "text-studio-muted hover:text-studio-text"
            }`}
          >
            {t === "svg" ? "SVG" : "Tailwind HTML"}
          </button>
        ))}
      </div>

      <textarea
        value={draft}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          apply(draft);
        }}
        spellCheck={false}
        wrap="off"
        className="flex-1 resize-none overflow-auto whitespace-pre bg-transparent p-4 font-mono text-[12.5px] leading-relaxed text-studio-text/90 outline-none selection:bg-studio-accent/30"
      />

      <footer className="flex items-center justify-between gap-2 border-t border-studio-border px-4 py-2 text-[11px]">
        <span className="text-studio-muted">
          Edits to <span className="text-studio-text/80">x · y · w · h · rotate</span> &amp; text sync to canvas.
        </span>
        {status && (
          <span
            className={`inline-flex items-center gap-1 ${
              status.error
                ? "text-red-400"
                : status.applied > 0
                ? "text-studio-accent"
                : "text-studio-muted"
            }`}
          >
            {status.error ? <AlertTriangle size={11} /> : <Check size={11} />}
            {status.error
              ? "Parse error"
              : `${status.applied} applied${status.skipped ? ` · ${status.skipped} skipped` : ""}`}
          </span>
        )}
      </footer>
    </div>
  );
}
