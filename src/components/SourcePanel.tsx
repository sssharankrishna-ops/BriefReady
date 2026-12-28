import { useEffect, useMemo, useRef } from 'react';
import { FileText, Quote } from 'lucide-react';
import type { AnalysisResult } from '../types/brief';

export interface ActiveHighlight {
  start: number;
  end: number;
  label: string;
  tone: 'confirmed' | 'unclear' | 'conflict';
}

interface SourcePanelProps {
  analysis: AnalysisResult;
  activeHighlight: ActiveHighlight | null;
  onSelectRange?: (highlight: ActiveHighlight | null) => void;
  compact?: boolean;
}

interface Segment {
  text: string;
  start: number;
  end: number;
  kind: 'plain' | 'confirmed' | 'unclear' | 'conflict' | 'active';
  title?: string;
}

export function SourcePanel({ analysis, activeHighlight, compact = false }: SourcePanelProps) {
  const activeRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (activeHighlight && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    }
  }, [activeHighlight]);

  const segments = useMemo<Segment[]>(() => {
    const text = analysis.originalRequest;
    const len = text.length;
    if (len === 0) return [];

    const marks: Array<{
      start: number;
      end: number;
      kind: 'confirmed' | 'unclear' | 'conflict' | 'active';
      priority: number;
      title: string;
    }> = [];

    for (const r of analysis.requirements) {
      if (r.quoteStart !== null && r.quoteEnd !== null && r.quoteEnd > r.quoteStart) {
        marks.push({
          start: Math.max(0, r.quoteStart),
          end: Math.min(len, r.quoteEnd),
          kind: r.status === 'Confirmed' ? 'confirmed' : 'unclear',
          priority: r.status === 'Confirmed' ? 1 : 2,
          title: `${r.id} (${r.status}): ${r.title}`,
        });
      }
    }

    for (const v of analysis.vagueFlags) {
      marks.push({
        start: Math.max(0, v.start),
        end: Math.min(len, v.end),
        kind: 'unclear',
        priority: 3,
        title: `${v.id} · Vague term "${v.term}": ${v.reason}`,
      });
    }

    for (const c of analysis.contradictions) {
      if (c.quoteAStart !== null && c.quoteAEnd !== null) {
        marks.push({
          start: Math.max(0, c.quoteAStart),
          end: Math.min(len, c.quoteAEnd),
          kind: 'conflict',
          priority: 4,
          title: `${c.id} (Conflict A): ${c.title}`,
        });
      }
      if (c.quoteBStart !== null && c.quoteBEnd !== null) {
        marks.push({
          start: Math.max(0, c.quoteBStart),
          end: Math.min(len, c.quoteBEnd),
          kind: 'conflict',
          priority: 4,
          title: `${c.id} (Conflict B): ${c.title}`,
        });
      }
    }

    if (activeHighlight) {
      marks.push({
        start: Math.max(0, activeHighlight.start),
        end: Math.min(len, activeHighlight.end),
        kind: 'active',
        priority: 10,
        title: activeHighlight.label,
      });
    }

    const boundaries = new Set<number>([0, len]);
    for (const m of marks) {
      boundaries.add(m.start);
      boundaries.add(m.end);
    }
    const sorted = [...boundaries].sort((a, b) => a - b);

    const out: Segment[] = [];
    for (let i = 0; i < sorted.length - 1; i++) {
      const s = sorted[i];
      const e = sorted[i + 1];
      if (s === e) continue;
      let winner: (typeof marks)[number] | null = null;
      for (const m of marks) {
        if (m.start <= s && m.end >= e) {
          if (!winner || m.priority > winner.priority) {
            winner = m;
          }
        }
      }
      out.push({
        text: text.slice(s, e),
        start: s,
        end: e,
        kind: winner ? winner.kind : 'plain',
        title: winner?.title,
      });
    }
    return out;
  }, [analysis, activeHighlight]);

  const wordCount = analysis.originalRequest.trim().split(/\s+/).filter(Boolean).length;

  return (
    <section
      aria-label="Original client request verbatim"
      className="br-surface-card flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-[#E7E1D4] bg-[#FAF8F3] px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#C98B68]" aria-hidden="true" />
          <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#19343A] uppercase">
            Original Request (Verbatim)
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[#63686E]">{wordCount} words</span>
      </div>

      <div
        className={`overflow-y-auto overflow-x-hidden px-4 py-4 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap break-words text-[#25282B] ${
          compact ? 'max-h-[260px]' : 'max-h-[calc(100vh-280px)] min-h-[220px]'
        }`}
      >
        {segments.map((seg) => {
          if (seg.kind === 'plain') {
            return <span key={`${seg.start}-${seg.end}`}>{seg.text}</span>;
          }
          const cls =
            seg.kind === 'active'
              ? 'br-quote-highlight-active'
              : seg.kind === 'conflict'
                ? 'br-quote-highlight-conflict'
                : seg.kind === 'unclear'
                  ? 'br-quote-highlight-unclear'
                  : 'br-quote-highlight-confirmed';
          return (
            <mark
              key={`${seg.start}-${seg.end}`}
              ref={seg.kind === 'active' ? activeRef : undefined}
              title={seg.title}
              className={`${cls} text-[#19343A] transition-colors`}
            >
              {seg.text}
            </mark>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-[#E7E1D4] bg-[#FAF8F3] px-4 py-2.5 text-[11px] text-[#3F4449]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border-b-2 border-[#2B695D] bg-[#8CA6A0]/40" />
          Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border-b-2 border-[#C98B68] bg-[#C98B68]/30" />
          Unclear / vague
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border-b-2 border-[#9C3559] bg-[#9C3559]/25" />
          Conflict
        </span>
        {activeHighlight && (
          <span className="ml-auto inline-flex items-center gap-1 font-medium text-[#874B1B]">
            <Quote className="h-3 w-3" />
            {activeHighlight.label}
          </span>
        )}
      </div>
    </section>
  );
}
