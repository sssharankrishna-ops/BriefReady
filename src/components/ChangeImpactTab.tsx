import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Copy,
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
  const matchedSample = SAMPLE_REQUESTS.find(
    (s) => s.text.trim() === analysis.originalRequest.trim(),
  );
  const defaultRev = suggestedRevised || matchedSample?.revisedText || '';

  const [revisedText, setRevisedText] = useState(defaultRev);
  const [report, setReport] = useState<ChangeImpactReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!revisedText.trim()) {
      setError(
        'Revised request is empty. Click "Copy baseline to edit" above to start from your current request, or paste the client’s updated wording.',
      );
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

  const handleCopyBaseline = () => {
    setRevisedText(analysis.originalRequest);
    setError(null);
  };

  const handleLoadDemoRevision = () => {
    if (matchedSample?.revisedText) {
      setRevisedText(matchedSample.revisedText);
      setError(null);
    }
  };

  return (
    <div className="br-animate-in space-y-5">
      <section className="br-surface-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompare className="h-4 w-4 text-[#C98B68]" aria-hidden="true" />
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
              Innovation 02 · Change Impact Analyzer
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyBaseline}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0C0] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-semibold text-[#19343A] transition hover:border-[#C98B68]"
            >
              <Copy className="h-3 w-3 text-[#C98B68]" />
              Copy baseline to edit
            </button>
            {matchedSample?.revisedText && (
              <button
                type="button"
                onClick={handleLoadDemoRevision}
                className="cursor-pointer rounded-lg border border-[#C8D7D3] bg-[#E8EFED] px-2.5 py-1 text-[11px] font-semibold text-[#19343A] transition hover:border-[#1D544A]"
              >
                Load sample revision
              </button>
            )}
          </div>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-[#63686E]">
          Paste a follow-up message or revised request from the client (or click{' '}
          <strong className="text-[#19343A]">Copy baseline to edit</strong> and modify a few
          lines). BriefReady diffs it against the baseline to surface{' '}
          <strong className="text-[#19343A]">added</strong>,{' '}
          <strong className="text-[#19343A]">removed</strong>, and{' '}
          <strong className="text-[#19343A]">modified</strong> requirements — plus any newly
          introduced contradictions.
        </p>

        <form onSubmit={handleCompare} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold tracking-[0.12em] text-[#63686E] uppercase">
                Baseline Request (Read-only)
              </label>
              <div className="h-48 overflow-y-auto overflow-x-hidden rounded-lg border border-[#DFD9CC] bg-[#FAF8F3] p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[#3F4449]">
                {analysis.originalRequest}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor="revised-request-input"
                  className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#19343A] uppercase"
                >
                  Revised Client Request
                </label>
                <span className="font-mono text-[10px] text-[#63686E]">
                  {revisedText.trim().length} chars
                </span>
              </div>
              <textarea
                id="revised-request-input"
                value={revisedText}
                onChange={(e) => {
                  setRevisedText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Paste the client's updated request here, or click 'Copy baseline to edit' above to tweak the original text…"
                className="h-48 w-full resize-none rounded-lg border border-[#D8D0C0] bg-white p-3 font-mono text-xs leading-relaxed text-[#25282B] focus:border-[#C98B68] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#ECC2BF] bg-[#FCECEB] px-3.5 py-2.5 text-xs text-[#8F2D2D]"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-[#63686E]">
              {revisedText.trim()
                ? 'Ready to compare baseline vs revised wording.'
                : 'Tip: Click "Copy baseline to edit" to simulate a scope change on this request.'}
            </span>
            <button
              type="submit"
              disabled={loading}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold transition ${
                revisedText.trim()
                  ? 'bg-[#19343A] text-[#FAF8F3] hover:bg-[#234850]'
                  : 'border border-[#D8D0C0] bg-[#EBE5D9] text-[#3F4449] hover:border-[#C98B68]'
              } disabled:opacity-60`}
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Comparing…
                </>
              ) : (
                <>
                  Analyse Change Impact
                  <ArrowRight className="h-3.5 w-3.5 text-[#C98B68]" />
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {report && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="br-surface-card p-4">
              <p className="font-mono text-[10px] font-semibold text-[#1D544A] uppercase">Added</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#1D544A]">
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
              <p className="font-mono text-[10px] font-semibold text-[#874B1B] uppercase">
                Modified
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#874B1B]">
                ~{report.modifiedCount}
              </p>
            </div>
            <div className="br-surface-card p-4">
              <p className="font-mono text-[10px] font-semibold text-[#6B8B84] uppercase">
                Clarity Delta
              </p>
              <p
                className={`mt-1 font-display text-2xl font-bold ${
                  report.clarityDelta >= 0 ? 'text-[#1D544A]' : 'text-[#8F2D2D]'
                }`}
              >
                {report.clarityDelta >= 0 ? `+${report.clarityDelta}` : report.clarityDelta}
              </p>
              <p className="font-mono text-[10px] text-[#63686E]">
                {report.clarityBefore} → {report.clarityAfter}/100
              </p>
            </div>
          </div>

          <div className="br-surface-dark flex flex-wrap items-center justify-between gap-3 p-4 text-[#F2EEE5]">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] tracking-[0.12em] text-[#C98B68] uppercase">
                Change Control Recommendation
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#E6ECEA]">{report.recommendation}</p>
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

          <section className="br-surface-card overflow-hidden">
            <div className="border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3">
              <h4 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#6B8B84] uppercase">
                Detected Requirement Deltas ({report.changes.length})
              </h4>
            </div>
            <div className="divide-y divide-[#E7E1D4]">
              {report.changes.length === 0 ? (
                <p className="px-5 py-6 text-center text-xs text-[#63686E]">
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
                      ? 'text-[#1D544A] bg-[#E8EFED] border-[#C8D7D3]'
                      : chg.changeType === 'Removed'
                        ? 'text-[#8F2D2D] bg-[#FCECEB] border-[#ECC2BF]'
                        : 'text-[#874B1B] bg-[#FAF0E6] border-[#E7C2A2]';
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
                          <h5 className="text-sm font-bold text-[#19343A]">{chg.title}</h5>
                        </div>
                        <SeverityBadge severity={chg.scopeImpact} />
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-[#63686E]">
                        {chg.impactNote}
                      </p>

                      <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-2">
                        {chg.previousQuote && (
                          <div className="rounded border border-[#ECC2BF] bg-[#FCF7F6] px-3 py-2 font-mono text-[11px] break-words text-[#6A2B2B]">
                            <span className="block text-[9px] font-semibold uppercase opacity-75">
                              Before
                            </span>
                            “{chg.previousQuote}”
                          </div>
                        )}
                        {chg.revisedQuote && (
                          <div className="rounded border border-[#C8D7D3] bg-[#F2F7F5] px-3 py-2 font-mono text-[11px] break-words text-[#1D544A]">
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
