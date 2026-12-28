import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  GitCompare,
  Loader2,
  MinusCircle,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import type { AnalysisResult, ChangeImpactReport } from '../types/brief';
import { SAMPLE_REQUESTS } from '../data/samples';
import { runChangeImpact } from '../lib/api';
import { SeverityBadge } from './StatusBadge';

interface ChangeImpactTabProps {
  analysis: AnalysisResult;
  suggestedRevised?: string;
}

export function ChangeImpactTab({ analysis, suggestedRevised }: ChangeImpactTabProps) {
  const defaultRev =
    suggestedRevised ||
    SAMPLE_REQUESTS.find((s) => s.text.trim() === analysis.originalRequest.trim())?.revisedText ||
    '';

  const [revisedText, setRevisedText] = useState(defaultRev);
  const [report, setReport] = useState<ChangeImpactReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!revisedText.trim()) {
      setError('Paste a revised client message to detect scope changes.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const next = await runChangeImpact(analysis, revisedText);
      setReport(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run change impact comparison.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemoRevision = () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'ecommerce-email');
    if (sample?.revisedText) {
      setRevisedText(sample.revisedText);
    }
  };

  return (
    <div className="br-animate-in space-y-5">
      <section className="br-surface-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompare className="h-4 w-4 text-[#C2845E]" aria-hidden="true" />
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#466C74] uppercase">
              Innovation 02 · Change Impact Analyzer
            </h3>
          </div>
          {!defaultRev && (
            <button
              type="button"
              onClick={handleLoadDemoRevision}
              className="cursor-pointer rounded border border-[#D8D0C3] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-medium text-[#466C74] hover:border-[#C2845E]"
            >
              Load demo revision
            </button>
          )}
        </div>

        <p className="mb-4 text-xs leading-relaxed text-[#5B544C]">
          Paste a follow-up message or revised request from the client. BriefReady diffs it against
          the baseline brief to surface <strong className="text-[#162E34]">added</strong>,{' '}
          <strong className="text-[#162E34]">removed</strong>, and{' '}
          <strong className="text-[#162E34]">modified</strong> requirements — plus any newly
          introduced contradictions.
        </p>

        <form onSubmit={handleCompare} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold tracking-[0.12em] text-[#787066] uppercase">
                Baseline Request (Read-only)
              </label>
              <div className="h-44 overflow-y-auto rounded-lg border border-[#E2DCD2] bg-[#FAF8F5] p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#4F4842]">
                {analysis.originalRequest}
              </div>
            </div>

            <div>
              <label
                htmlFor="revised-request-input"
                className="mb-1 block font-mono text-[10px] font-semibold tracking-[0.12em] text-[#466C74] uppercase"
              >
                Revised Client Request
              </label>
              <textarea
                id="revised-request-input"
                value={revisedText}
                onChange={(e) => setRevisedText(e.target.value)}
                placeholder="Paste the client's updated request here (e.g., adding an administrator dashboard or removing guest checkout)…"
                className="h-44 w-full resize-none rounded-lg border border-[#D8D0C3] bg-white p-3 font-mono text-xs leading-relaxed text-[#162E34] focus:border-[#C2845E] focus:outline-none"
              />
            </div>
          </div>

          {error && <p className="text-xs font-medium text-[#8F2D2D]">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || !revisedText.trim()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#162E34] px-5 py-2.5 text-xs font-semibold text-[#FAF8F5] transition hover:bg-[#1F3F47] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Comparing…
                </>
              ) : (
                <>
                  Analyse Change Impact
                  <ArrowRight className="h-3.5 w-3.5 text-[#D19773]" />
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {report && (
        <div className="space-y-4">
          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="br-surface-card p-4">
              <p className="font-mono text-[10px] font-semibold text-[#1F5E52] uppercase">Added</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#1F5E52]">
                +{report.addedCount}
              </p>
            </div>
            <div className="br-surface-card p-4">
              <p className="font-mono text-[10px] font-semibold text-[#8F2D2D] uppercase">
                Removed
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#8F2D2D]">
                −{report.removedCount}
              </p>
            </div>
            <div className="br-surface-card p-4">
              <p className="font-mono text-[10px] font-semibold text-[#8A4E16] uppercase">
                Modified
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#8A4E16]">
                ~{report.modifiedCount}
              </p>
            </div>
            <div className="br-surface-card p-4">
              <p className="font-mono text-[10px] font-semibold text-[#466C74] uppercase">
                Clarity Delta
              </p>
              <p
                className={`mt-1 font-display text-2xl font-bold ${
                  report.clarityDelta >= 0 ? 'text-[#1F5E52]' : 'text-[#8F2D2D]'
                }`}
              >
                {report.clarityDelta >= 0 ? `+${report.clarityDelta}` : report.clarityDelta}
              </p>
              <p className="font-mono text-[10px] text-[#787066]">
                {report.clarityBefore} → {report.clarityAfter}/100
              </p>
            </div>
          </div>

          <div className="br-surface-dark flex flex-wrap items-center justify-between gap-3 p-4 text-[#FAF8F5]">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] tracking-[0.12em] text-[#D19773] uppercase">
                Change Control Recommendation
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#DCE6E8]">{report.recommendation}</p>
            </div>
            <SeverityBadge severity={report.overallRisk} />
          </div>

          {report.newContradictions.length > 0 && (
            <div className="rounded-xl border border-[#E4BECE] bg-[#F9EAF0] p-4 text-[#6E213C]">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold">
                <AlertTriangle className="h-4 w-4" />
                {report.newContradictions.length} new contradiction(s) introduced by revision
              </div>
              <ul className="space-y-1 text-xs">
                {report.newContradictions.map((c) => (
                  <li key={c.id}>
                    • <strong>{c.title}</strong> — {c.resolutionQuestion}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Delta cards */}
          <section className="br-surface-card overflow-hidden">
            <div className="border-b border-[#EAE4DA] bg-[#FAF8F5] px-5 py-3">
              <h4 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#466C74] uppercase">
                Detected Requirement Deltas ({report.changes.length})
              </h4>
            </div>
            <div className="divide-y divide-[#EAE4DA]">
              {report.changes.length === 0 ? (
                <p className="px-5 py-6 text-center text-xs text-[#787066]">
                  No material requirement changes detected between the two versions.
                </p>
              ) : (
                report.changes.map((chg) => {
                  const Icon =
                    chg.changeType === 'Added'
                      ? PlusCircle
                      : chg.changeType === 'Removed'
                        ? MinusCircle
                        : RefreshCw;
                  const tone =
                    chg.changeType === 'Added'
                      ? 'text-[#1F5E52] bg-[#E6F2EE] border-[#B8DDD3]'
                      : chg.changeType === 'Removed'
                        ? 'text-[#8F2D2D] bg-[#FCECEB] border-[#ECC2BF]'
                        : 'text-[#8A4E16] bg-[#FDF1E4] border-[#EBC9A7]';
                  return (
                    <article key={chg.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tone}`}
                          >
                            <Icon className="h-3 w-3" />
                            {chg.changeType}
                          </span>
                          <h5 className="text-sm font-bold text-[#162E34]">{chg.title}</h5>
                        </div>
                        <SeverityBadge severity={chg.scopeImpact} />
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-[#5B544C]">
                        {chg.impactNote}
                      </p>

                      <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-2">
                        {chg.previousQuote && (
                          <div className="rounded border border-[#ECC2BF] bg-[#FCF7F6] px-3 py-2 font-mono text-[11px] text-[#6A2B2B]">
                            <span className="block text-[9px] font-semibold uppercase opacity-75">
                              Before
                            </span>
                            “{chg.previousQuote}”
                          </div>
                        )}
                        {chg.revisedQuote && (
                          <div className="rounded border border-[#B8DDD3] bg-[#F4FAF8] px-3 py-2 font-mono text-[11px] text-[#1A4D43]">
                            <span className="block text-[9px] font-semibold uppercase opacity-75">
                              After
                            </span>
                            “{chg.revisedQuote}”
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
