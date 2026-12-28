import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  HelpCircle,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import type { AnalysisResult, WorkspaceTab } from '../types/brief';
import type { ActiveHighlight } from './SourcePanel';
import { PriorityBadge, SeverityBadge, StatusBadge } from './StatusBadge';

interface OverviewTabProps {
  analysis: AnalysisResult;
  onNavigate: (tab: WorkspaceTab) => void;
  onHighlight: (highlight: ActiveHighlight) => void;
}

export function OverviewTab({ analysis, onNavigate, onHighlight }: OverviewTabProps) {
  const { metrics, clarityScore, clarityBreakdown } = analysis;
  const totalChecks = Math.max(1, metrics.confirmed + metrics.unclear + metrics.missing);
  const confirmedPct = Math.round((metrics.confirmed / totalChecks) * 100);
  const unclearPct = Math.round((metrics.unclear / totalChecks) * 100);
  const missingPct = Math.max(0, 100 - confirmedPct - unclearPct);

  const scoreTone =
    clarityScore >= 70
      ? 'text-[#1D544A]'
      : clarityScore >= 40
        ? 'text-[#B0724F]'
        : 'text-[#8F2D2D]';

  const topEvidence = analysis.requirements
    .filter((r) => r.status !== 'Missing' && r.sourceQuote)
    .slice(0, 4);

  const topQuestions = analysis.questions.slice(0, 4);

  return (
    <div className="br-animate-in space-y-5">
      {/* KPI Strip — exact 5 tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="br-surface-card p-3.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.11em] text-[#63686E] uppercase">
            Total Extracted
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#19343A]">
            {metrics.totalExtracted}
          </p>
          <p className="mt-1 text-[11px] text-[#63686E]">explicit statements</p>
        </div>

        <div className="br-surface-card p-3.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.11em] text-[#63686E] uppercase">
            Confirmed
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#1D544A]">
            {metrics.confirmed}
          </p>
          <p className="mt-1 text-[11px] text-[#63686E]">quote-verified facts</p>
        </div>

        <div className="br-surface-card p-3.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.11em] text-[#63686E] uppercase">
            Unresolved
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#874B1B]">
            {metrics.unresolvedDecisions}
          </p>
          <p className="mt-1 text-[10px] leading-tight text-[#63686E]">
            {metrics.unclear} unclear · {metrics.missing} missing
            {metrics.conflicts > 0 ? ` · ${metrics.conflicts} conflict` : ''}
          </p>
        </div>

        <div className="br-surface-card p-3.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.11em] text-[#63686E] uppercase">
            Conflicts
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#6E213C]">
            {metrics.conflicts}
          </p>
          <p className="mt-1 text-[11px] text-[#63686E]">
            {metrics.conflicts > 0 ? 'resolve before quote' : 'none detected'}
          </p>
        </div>

        <div className="br-surface-card col-span-2 border-l-4 border-l-[#C98B68] p-3.5 sm:col-span-1">
          <p className="font-mono text-[10px] font-semibold tracking-[0.11em] text-[#63686E] uppercase">
            Clarity Score
          </p>
          <p className={`mt-1.5 font-display text-3xl font-bold ${scoreTone}`}>
            {clarityScore}
            <span className="text-base font-medium text-[#8CA6A0]">/100</span>
          </p>
          <p className="mt-1 text-[11px] text-[#63686E]" title={clarityBreakdown.explanation}>
            {clarityScore >= 70
              ? 'Ready after sign-off'
              : clarityScore >= 40
                ? 'Needs clarification'
                : 'Too vague to build'}
          </p>
        </div>
      </div>

      {/* Audit-transparent Clarity formula note */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DFD9CC] bg-[#FAF8F3] px-4 py-2.5 text-xs text-[#3F4449]">
        <span>
          <strong className="font-semibold text-[#19343A]">Score formula:</strong>{' '}
          {clarityBreakdown.explanation}
        </span>
        <span className="font-mono text-[10px] tracking-[0.1em] text-[#6B8B84] uppercase">
          {analysis.engineMode === 'hybrid-gemini'
            ? 'Hybrid AI · Gemini'
            : analysis.engineMode === 'hybrid-openai'
              ? 'Hybrid AI · OpenAI'
              : 'Deterministic Engine'}
        </span>
      </div>

      {/* High-priority conflict banner when detected */}
      {analysis.contradictions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4BECE] bg-[#F9EAF0] px-5 py-3.5 text-[#6E213C]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold">
                {analysis.contradictions.length} contradiction
                {analysis.contradictions.length > 1 ? 's' : ''} detected in the request
              </p>
              <p className="text-xs text-[#7E314D]">
                {analysis.contradictions[0].title}
                {analysis.contradictions.length > 1
                  ? ` (+${analysis.contradictions.length - 1} more)`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('evidence')}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#6E213C] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#57192F]"
          >
            Inspect conflicts
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4-Quadrant Workspace Overview matching Slide 9 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 1 · Requirement Overview */}
        <section className="br-surface-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#466C74] uppercase">
              1 · Requirement Overview
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('evidence')}
              className="cursor-pointer text-xs font-semibold text-[#A96E4A] hover:underline"
            >
              View all →
            </button>
          </div>

          <div className="space-y-3">
            {[
              {
                label: 'Confirmed',
                count: metrics.confirmed,
                pct: confirmedPct,
                bar: 'bg-[#1F5E52]',
                icon: <CheckCircle2 className="h-4 w-4 text-[#1F5E52]" />,
              },
              {
                label: 'Unclear',
                count: metrics.unclear,
                pct: unclearPct,
                bar: 'bg-[#C2845E]',
                icon: <HelpCircle className="h-4 w-4 text-[#C2845E]" />,
              },
              {
                label: 'Missing',
                count: metrics.missing,
                pct: missingPct,
                bar: 'bg-[#B8433E]',
                icon: <AlertTriangle className="h-4 w-4 text-[#B8433E]" />,
              },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#162E34]">
                    {row.icon}
                    {row.label}
                  </span>
                  <span className="font-mono text-[#5B544C]">
                    {row.count} ({row.pct}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#EDE8DF]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${row.bar}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EAE4DA] pt-3 text-xs text-[#5B544C]">
            <span className="font-medium text-[#162E34]">Vague terms flagged:</span>
            {analysis.vagueFlags.length > 0 ? (
              analysis.vagueFlags.slice(0, 6).map((vf) => (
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
                  className="cursor-pointer rounded border border-[#EBC9A7] bg-[#FDF1E4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#8A4E16] hover:bg-[#F8E2C8]"
                >
                  “{vf.term}”
                </button>
              ))
            ) : (
              <span className="text-[#1F5E52]">None detected</span>
            )}
          </div>
        </section>

        {/* 2 · Evidence Explorer Preview */}
        <section className="br-surface-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#466C74] uppercase">
              2 · Evidence Explorer
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('evidence')}
              className="cursor-pointer text-xs font-semibold text-[#A96E4A] hover:underline"
            >
              Inspect quotes →
            </button>
          </div>

          {topEvidence.length === 0 ? (
            <p className="rounded-lg bg-[#FAF8F5] px-4 py-6 text-center text-xs text-[#787066]">
              No explicit deliverables or features extracted yet. Review missing decisions below.
            </p>
          ) : (
            <div className="space-y-2.5">
              {topEvidence.map((item) => (
                <button
                  key={item.id}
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
                  className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#EAE4DA] bg-[#FAF8F5] px-3.5 py-2.5 text-left transition hover:border-[#C2845E]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] text-[#5B544C]">
                      “{item.sourceQuote}”
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#162E34]">
                      → {item.id} · {item.title}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 3 · Project Brief Studio Preview */}
        <section className="br-surface-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#466C74] uppercase">
              3 · Project Brief Studio
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('brief')}
              className="cursor-pointer text-xs font-semibold text-[#A96E4A] hover:underline"
            >
              Edit brief →
            </button>
          </div>
          <div className="space-y-2.5 text-xs">
            {[
              { label: 'Timeline', value: analysis.brief.timeline },
              { label: 'Budget', value: analysis.brief.budget },
              { label: 'Content Owner', value: analysis.brief.contentOwner },
              {
                label: 'Definition of Done',
                value:
                  analysis.acceptanceCriteria.length > 0
                    ? `${analysis.acceptanceCriteria.length} draft criterion item(s) from confirmed scope`
                    : 'To be confirmed',
              },
            ].map((field) => {
              const tbc = /^to be confirmed/i.test(field.value);
              return (
                <div
                  key={field.label}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[#EAE4DA] px-3.5 py-2.5"
                >
                  <span className="font-semibold text-[#466C74]">{field.label}</span>
                  <span
                    className={`max-w-[65%] text-right ${
                      tbc ? 'font-medium text-[#8A4E16]' : 'text-[#162E34]'
                    }`}
                  >
                    {field.value}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4 · Clarification Centre Preview */}
        <section className="br-surface-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#466C74] uppercase">
              4 · Clarification Centre
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('clarification')}
              className="cursor-pointer text-xs font-semibold text-[#A96E4A] hover:underline"
            >
              Copy questions →
            </button>
          </div>
          <div className="space-y-2.5">
            {topQuestions.map((q) => (
              <div
                key={q.id}
                className="flex items-start gap-2.5 rounded-lg border border-[#EAE4DA] bg-[#FAF8F5] px-3 py-2.5"
              >
                <PriorityBadge priority={q.priority} />
                <p className="text-xs leading-relaxed text-[#162E34]">{q.question}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 6 Intelligence Layers — Slide 6 */}
      <section className="br-surface-dark p-5 text-[#FAF8F5]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#C2845E]" aria-hidden="true" />
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#C6D5D9] uppercase">
              6-Layer Intelligence Pipeline
            </h3>
          </div>
          <span className="font-mono text-[10px] text-[#9BB4B8]">
            Never silently converts assumptions into confirmed requirements
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {analysis.layers.map((layer) => (
            <div key={layer.layer} className="br-surface-dark-card p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#D19773]">
                  {layer.layer}
                </span>
                <span className="rounded bg-[#26454C] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FAF8F5]">
                  {layer.findings}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#FAF8F5]">{layer.name}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#B6C7CA]">{layer.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Risk Intelligence Summary */}
      {analysis.risks.length > 0 && (
        <section className="br-surface-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#C2845E]" aria-hidden="true" />
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#466C74] uppercase">
              L6 · Key Project Risks ({analysis.risks.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {analysis.risks.slice(0, 4).map((risk) => (
              <div
                key={risk.id}
                className="rounded-lg border border-[#EAE4DA] bg-[#FAF8F5] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-[#162E34]">{risk.title}</p>
                  <SeverityBadge severity={risk.severity} />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5B544C]">
                  {risk.description}
                </p>
                <p className="mt-2 text-[11px] font-medium text-[#1F5E52]">
                  Mitigation: {risk.mitigation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
