import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AnalysisResult, RequirementStatus } from '../types/brief';
import type { ActiveHighlight } from './SourcePanel';
import { SeverityBadge, StatusBadge } from './StatusBadge';

interface EvidenceTabProps {
  analysis: AnalysisResult;
  onHighlight: (highlight: ActiveHighlight) => void;
  onOverrideStatus: (reqId: string, nextStatus: RequirementStatus) => void;
}

export function EvidenceTab({ analysis, onHighlight, onOverrideStatus }: EvidenceTabProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | RequirementStatus>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return analysis.requirements.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.sourceQuote ?? '').toLowerCase().includes(q)
      );
    });
  }, [analysis.requirements, statusFilter, search]);

  return (
    <div className="br-animate-in space-y-5">
      {/* Innovation 01: Contradiction Detection */}
      <section className="br-surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE4DA] bg-[#FAF8F5] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#6E213C]" aria-hidden="true" />
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#162E34] uppercase">
              Innovation 01 · Contradiction Detection ({analysis.contradictions.length})
            </h3>
          </div>
          <span className="text-[11px] text-[#787066]">
            Conflicting instructions cited with dual verbatim evidence
          </span>
        </div>

        <div className="p-5">
          {analysis.contradictions.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-[#B8DDD3] bg-[#E6F2EE] px-4 py-3 text-xs font-medium text-[#1F5E52]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              No internal contradictions detected in the pasted wording.
            </div>
          ) : (
            <div className="space-y-4">
              {analysis.contradictions.map((c) => (
                <article
                  key={c.id}
                  className="rounded-xl border border-[#E4BECE] bg-[#FCF6F8] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#6E213C]">
                        {c.id}
                      </span>
                      <h4 className="mt-0.5 text-sm font-bold text-[#162E34]">{c.title}</h4>
                    </div>
                    <SeverityBadge severity={c.severity} />
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#4F4842]">{c.explanation}</p>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (c.quoteAStart !== null && c.quoteAEnd !== null) {
                          onHighlight({
                            start: c.quoteAStart,
                            end: c.quoteAEnd,
                            label: `${c.id} · Quote A`,
                            tone: 'conflict',
                          });
                        }
                      }}
                      className="cursor-pointer rounded-lg border border-[#E4BECE] bg-white p-3 text-left transition hover:border-[#9C3559]"
                    >
                      <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#6E213C] uppercase">
                        Quote A (click to locate)
                      </span>
                      <p className="mt-1 font-mono text-xs text-[#162E34]">“{c.quoteA}”</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (c.quoteBStart !== null && c.quoteBEnd !== null) {
                          onHighlight({
                            start: c.quoteBStart,
                            end: c.quoteBEnd,
                            label: `${c.id} · Quote B`,
                            tone: 'conflict',
                          });
                        }
                      }}
                      className="cursor-pointer rounded-lg border border-[#E4BECE] bg-white p-3 text-left transition hover:border-[#9C3559]"
                    >
                      <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#6E213C] uppercase">
                        Quote B (click to locate)
                      </span>
                      <p className="mt-1 font-mono text-xs text-[#162E34]">“{c.quoteB}”</p>
                    </button>
                  </div>

                  <div className="mt-3 rounded-lg bg-white/80 px-3 py-2 text-xs text-[#162E34]">
                    <strong className="text-[#6E213C]">Suggested resolution question:</strong>{' '}
                    {c.resolutionQuestion}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Vague Word Inspector (L2) */}
      <section className="br-surface-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#C2845E]" aria-hidden="true" />
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#162E34] uppercase">
              L2 · Flagged Vague & Subjective Phrases ({analysis.vagueFlags.length})
            </h3>
          </div>
          <span className="text-[11px] text-[#787066]">Click any chip to highlight in source</span>
        </div>

        {analysis.vagueFlags.length === 0 ? (
          <p className="text-xs text-[#1F5E52]">
            No subjective terms (like “modern”, “simple”, or “ASAP”) detected.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {analysis.vagueFlags.map((vf) => (
              <button
                key={vf.id}
                type="button"
                onClick={() =>
                  onHighlight({
                    start: vf.start,
                    end: vf.end,
                    label: `${vf.id} · "${vf.term}"`,
                    tone: 'unclear',
                  })
                }
                className="cursor-pointer rounded-lg border border-[#EBC9A7] bg-[#FDF8F1] p-3 text-left transition hover:border-[#C2845E]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#F5E0C8] px-2 py-0.5 font-mono text-xs font-bold text-[#8A4E16]">
                    “{vf.term}”
                  </span>
                  <span className="font-mono text-[10px] text-[#8B8378]">{vf.id}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4F4842]">{vf.reason}</p>
                <p className="mt-1 text-[11px] font-medium text-[#1F5E52]">
                  Ask: {vf.clarificationHint}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Full Requirement Explorer with human-in-the-loop override */}
      <section className="br-surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE4DA] bg-[#FAF8F5] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Confirmed', 'Unclear', 'Missing'] as const).map((tab) => {
              const count =
                tab === 'All'
                  ? analysis.requirements.length
                  : analysis.requirements.filter((r) => r.status === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === tab
                      ? 'bg-[#162E34] text-[#FAF8F5]'
                      : 'bg-[#EDE8DF] text-[#466C74] hover:bg-[#E1DBD0]'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#787066]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter requirements…"
              className="w-full rounded-lg border border-[#D8D0C3] bg-white py-1.5 pr-3 pl-8 text-xs text-[#162E34] placeholder:text-[#9A9185]"
            />
          </div>
        </div>

        <div className="divide-y divide-[#EAE4DA]">
          {filtered.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-[#787066]">
              No requirements match the current filter.
            </p>
          ) : (
            filtered.map((item) => (
              <article key={item.id} className="px-5 py-4 hover:bg-[#FAF8F5]/60">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#466C74]">
                        {item.id}
                      </span>
                      <span className="rounded bg-[#EDE8DF] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#5B544C] uppercase">
                        {item.category}
                      </span>
                      {item.status !== 'Missing' && item.evidenceVerified && (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1F5E52]"
                          title="Quoted phrase verified verbatim inside original request"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Verified quote
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-[#162E34]">{item.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#5B544C]">{item.rationale}</p>
                  </div>

                  {/* Human-in-the-loop classification control */}
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} />
                    <label className="sr-only" htmlFor={`override-${item.id}`}>
                      Override status for {item.id}
                    </label>
                    <select
                      id={`override-${item.id}`}
                      value={item.status}
                      onChange={(e) =>
                        onOverrideStatus(item.id, e.target.value as RequirementStatus)
                      }
                      title="Human oversight: manually adjust classification"
                      className="cursor-pointer rounded border border-[#D8D0C3] bg-white px-2 py-1 text-[11px] text-[#466C74]"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Unclear">Unclear</option>
                      <option value="Missing">Missing</option>
                    </select>
                  </div>
                </div>

                {item.sourceQuote ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (item.quoteStart !== null && item.quoteEnd !== null) {
                        onHighlight({
                          start: item.quoteStart,
                          end: item.quoteEnd,
                          label: `${item.id}: ${item.title}`,
                          tone: item.status === 'Confirmed' ? 'confirmed' : 'unclear',
                        });
                      }
                    }}
                    className="mt-2.5 inline-flex max-w-full cursor-pointer items-start gap-2 rounded-lg border border-[#E2DCD2] bg-[#FAF8F5] px-3 py-2 text-left transition hover:border-[#C2845E]"
                  >
                    <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C2845E]" />
                    <span className="font-mono text-xs text-[#1F3A40]">“{item.sourceQuote}”</span>
                  </button>
                ) : (
                  <p className="mt-2 font-mono text-[11px] text-[#8F2D2D]">
                    No source quote — absent from original request (never fabricated).
                  </p>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
