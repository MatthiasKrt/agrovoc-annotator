import { useEffect, useMemo, useRef } from "react";
import { type Annotation, segmentText, type Span, trimSpan } from "./annotations";

interface Props {
  text: string;
  annotations: Annotation[];
  pending: Span | null;
  activeId: string | null;
  onSelect: (span: Span | null) => void;
  onActivate: (id: string) => void;
}

/** Converts the browser selection to offsets. The container must render exactly `text`, nothing else. */
function selectedSpan(container: HTMLElement, text: string): Span | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!range.intersectsNode(container)) return null;
  const offset = (node: Node, nodeOffset: number, outside: number) => {
    if (!container.contains(node)) return outside;
    const before = document.createRange();
    before.selectNodeContents(container);
    before.setEnd(node, nodeOffset);
    return before.toString().length;
  };
  return trimSpan(text, {
    start: offset(range.startContainer, range.startOffset, 0),
    end: offset(range.endContainer, range.endOffset, text.length),
  });
}

export function AnnotatedText({ text, annotations, pending, activeId, onSelect, onActivate }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const segments = useMemo(() => segmentText(text, annotations, pending), [text, annotations, pending]);

  // Listens on the document because a drag may end outside the text.
  useEffect(() => {
    const onMouseUp = (e: MouseEvent) => {
      if (!dragging.current || !container.current) return;
      dragging.current = false;
      const span = selectedSpan(container.current, text);
      onSelect(span);
      if (span) {
        // The pending highlight replaces the native selection.
        window.getSelection()?.removeAllRanges();
        return;
      }
      const ids = (e.target as HTMLElement).dataset?.ids?.split(" ") ?? [];
      // Repeated clicks cycle through overlapping annotations.
      if (ids.length > 0) onActivate(ids[(ids.indexOf(activeId ?? "") + 1) % ids.length]);
    };
    document.addEventListener("mouseup", onMouseUp);
    return () => document.removeEventListener("mouseup", onMouseUp);
  }, [text, activeId, onSelect, onActivate]);

  return (
    <div
      className="text"
      ref={container}
      onMouseDown={(e) => {
        dragging.current = e.button === 0;
      }}
    >
      {segments.map((s) => {
        const content = text.slice(s.start, s.end);
        if (s.annotations.length === 0 && !s.pending) return <span key={s.start}>{content}</span>;
        const classes = [
          s.annotations.length > 0 && "annotated",
          s.annotations.length > 1 && "multiple",
          s.annotations.some((a) => a.id === activeId) && "active",
          s.pending && "pending",
        ];
        return (
          <mark
            key={s.start}
            className={classes.filter(Boolean).join(" ")}
            data-ids={s.annotations.map((a) => a.id).join(" ") || undefined}
            title={s.annotations.map((a) => `${a.concept.label} – ${a.concept.uri}`).join("\n") || undefined}
          >
            {content}
          </mark>
        );
      })}
    </div>
  );
}
