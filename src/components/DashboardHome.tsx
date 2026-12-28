import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  FileText,
  FolderOpen,
  HelpCircle,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { BackendHealth, SavedBriefRecord } from '../lib/api';
import type { ActivityEvent } from '../lib/activity';
import type { AnalysisResult } from '../types/brief';

interface DashboardHomeProps {
  health: BackendHealth;
  savedBriefs: SavedBriefRecord[];
  activeAnalysis: AnalysisResult | null;
  activity: ActivityEvent[];
  onNewAnalysis: () => void;
  onViewAllBriefs: () => void;
  onOpenSaved: (record: SavedBriefRecord) => void;
  onOpenActive: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardHome({
  health,
  savedBriefs,
  activeAnalysis,
  activity,
  onNewAnalysis,
  onViewAllBriefs,
  onOpenSaved,
  onOpenActive,
}: DashboardHomeProps) {
  // Strictly compute real metrics from actual saved briefs + current active session (zero invented stats)
  const combined = [...savedBriefs];
  if (activeAnalysis && !combined.some((b) => b.id === activeAnalysis.id)) {
    combined.unshift({
      id: activeAnalysis.id,
      savedAt: activeAnalysis.createdAt,
      title: activeAnalysis.brief.projectTitle,
      clarityScore: activeAnalysis.clarityScore,
      analysis: activeAnalysis,
    });
  }

  const totalBriefs = combined.length;
  const totalReqsAnalysed = combined.reduce(
    (sum, b) => sum + (b.analysis.metrics?.totalExtracted ?? 0),
    0,
  );
  const totalAmbiguities = combined.reduce(
    (sum, b) => sum + (b.analysis.vagueFlags?.length ?? 0),
    0,
  );
  const totalPendingClarifications = combined.reduce(
    (sum, b) => sum + (b.analysis.metrics?.unresolvedDecisions ?? 0),
    0,
  );

  // Pull real intelligence items from the most recent brief
  const latest = combined[0]?.analysis ?? null;

  return (
    <div className="br-animate-in space-y-6">
      {/* Welcome Banner — layered Midnight Teal surface */}
      <section className="br-surface-dark flex flex-wrap items-end justify-between gap-5 px-6 py-7 text-[#F2EEE5]">
        <div className="max-w-2xl">
          <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#C98B68] uppercase">
            Requirement Intelligence Workspace
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAF8F3] sm:text-3xl">
            {getGreeting()}, CodeCaines
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#C8D7D3]">
            Turn complex client requests into clear, evidence-backed project specifications —
            without silently inventing missing decisions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#C98B68] px-4 py-2.5 text-xs font-bold text-[#112428] transition hover:bg-[#D59E7E]"
          >
            <Plus className="h-4 w-4" />
            Analyse New Request
          </button>
          <button
            type="button"
            onClick={onViewAllBriefs}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#335F69] bg-[#204047] px-4 py-2.5 text-xs font-semibold text-[#FAF8F3] transition hover:border-[#8CA6A0]"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#8CA6A0]" />
            View All Briefs
          </button>
        </div>
      </section>

      {/* Compact Real Intelligence Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: 'Total Briefs',
            value: totalBriefs,
            note: totalBriefs > 0 ? 'saved & active in workspace' : 'run your first analysis',
            icon: FileText,
            tone: 'text-[#19343A]',
          },
          {
            label: 'Requirements Analysed',
            value: totalReqsAnalysed,
            note: 'explicit clauses inspected',
            icon: Sparkles,
            tone: 'text-[#1D544A]',
          },
          {
            label: 'Ambiguities Detected',
            value: totalAmbiguities,
            note: 'vague terms flagged',
            icon: AlertTriangle,
            tone: 'text-[#874B1B]',
          },
          {
            label: 'Pending Clarifications',
            value: totalPendingClarifications,
            note: 'unclear, missing & conflicts',
            icon: HelpCircle,
            tone: 'text-[#6E213C]',
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="br-surface-card flex flex-col justify-between p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#63686E] uppercase">
                  {metric.label}
                </p>
                <Icon className="h-4 w-4 text-[#8CA6A0]" aria-hidden="true" />
              </div>
              <p className={`mt-2 font-display text-3xl font-bold ${metric.tone}`}>
                {metric.value}
              </p>
              <p className="mt-1 text-[11px] text-[#63686E]">{metric.note}</p>
            </div>
          );
        })}
      </div>

      {/* Main Two-Column Intelligence Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT: Recent Analyses */}
        <section className="br-surface-card overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3.5">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
              Recent Analyses
            </h2>
            {combined.length > 0 && (
              <button
                type="button"
                onClick={onViewAllBriefs}
                className="cursor-pointer text-xs font-semibold text-[#B0724F] hover:underline"
              >
                All briefs →
              </button>
            )}
          </div>

          {combined.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FileText className="mx-auto h-9 w-9 text-[#8CA6A0]" />
              <p className="mt-3 text-sm font-bold text-[#19343A]">No briefs analysed yet</p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[#63686E]">
                Paste a client email, chat message, or project spec to separate confirmed
                requirements from unclear wording and missing decisions.
              </p>
              <button
                type="button"
                onClick={onNewAnalysis}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#19343A] px-4 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#234850]"
              >
                Start first analysis
                <ArrowRight className="h-3.5 w-3.5 text-[#C98B68]" />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E7E1D4]">
              {combined.slice(0, 5).map((item) => {
                const isActive = activeAnalysis?.id === item.id;
                const confirmed = item.analysis.metrics?.confirmed ?? 0;
                const totalDims = Math.max(
                  1,
                  confirmed +
                    (item.analysis.metrics?.unclear ?? 0) +
                    (item.analysis.metrics?.missing ?? 0),
                );
                const pct = Math.round((confirmed / totalDims) * 100);
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-[#FAF8F3]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-[#19343A]">{item.title}</p>
                        {isActive && (
                          <span className="rounded bg-[#E8EFED] px-2 py-0.5 font-mono text-[9px] font-semibold text-[#1D544A] uppercase">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-[#63686E]">
                        {item.id} · Updated {new Date(item.savedAt).toLocaleDateString()} · Clarity{' '}
                        {item.clarityScore}/100
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 w-32 overflow-hidden rounded-full bg-[#EBE5D9]">
                          <div
                            className="h-full rounded-full bg-[#19343A]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-[#63686E]">
                          {pct}% confirmed
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => (isActive ? onOpenActive() : onOpenSaved(item))}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D8D0C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#19343A] hover:border-[#C98B68]"
                    >
                      Open
                      <ArrowRight className="h-3 w-3 text-[#C98B68]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* RIGHT: Contextual AI Intelligence Panel */}
        <aside className="br-surface-card overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#C98B68]" />
              <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
                AI Intelligence Panel
              </h2>
            </div>
            <span className="rounded bg-[#E8EFED] px-2 py-0.5 font-mono text-[9px] font-semibold text-[#1D544A] uppercase">
              {health.llmConfigured ? `${health.provider} live` : 'Local engine'}
            </span>
          </div>

          <div className="space-y-4 p-5 text-xs">
            {!latest ? (
              <p className="rounded-lg border border-[#E7E1D4] bg-[#FAF8F3] p-4 leading-relaxed text-[#63686E]">
                Once you analyse a request, this panel highlights detected ambiguities, missing
                decisions, flagged contradictions, and top-priority questions for your client.
              </p>
            ) : (
              <>
                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#874B1B] uppercase">
                    Recently Detected Ambiguities ({latest.vagueFlags.length})
                  </p>
                  {latest.vagueFlags.length === 0 ? (
                    <p className="text-[#1D544A]">No subjective phrasing flagged.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {latest.vagueFlags.slice(0, 6).map((vf) => (
                        <span
                          key={vf.id}
                          className="rounded border border-[#E7C2A2] bg-[#FAF0E6] px-2 py-0.5 font-mono text-[11px] font-medium text-[#874B1B]"
                        >
                          “{vf.term}”
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#8F2D2D] uppercase">
                    Key Missing Decisions (
                    {latest.requirements.filter((r) => r.status === 'Missing').length})
                  </p>
                  <ul className="space-y-1 text-[#3F4449]">
                    {latest.requirements
                      .filter((r) => r.status === 'Missing')
                      .slice(0, 4)
                      .map((r) => (
                        <li key={r.id}>• {r.title}</li>
                      ))}
                  </ul>
                </div>

                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#19343A] uppercase">
                    Top Clarification Questions
                  </p>
                  <ul className="space-y-1.5 text-[#25282B]">
                    {latest.questions.slice(0, 2).map((q) => (
                      <li
                        key={q.id}
                        className="rounded-lg border border-[#E7E1D4] bg-[#FAF8F3] px-3 py-2"
                      >
                        <span className="font-mono text-[10px] font-semibold text-[#C98B68]">
                          {q.priority} ·{' '}
                        </span>
                        {q.question}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Real Activity Timeline */}
      <section className="br-surface-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3.5">
          <Activity className="h-4 w-4 text-[#C98B68]" />
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
            Recent Activity
          </h2>
        </div>
        {activity.length === 0 ? (
          <p className="px-5 py-6 text-xs text-[#63686E]">
            Activity events are recorded automatically as you analyse, edit, save, copy, or export
            briefs.
          </p>
        ) : (
          <ul className="divide-y divide-[#E7E1D4]">
            {activity.slice(0, 6).map((evt) => (
              <li key={evt.id} className="flex items-center justify-between gap-3 px-5 py-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[#19343A]">{evt.title}</p>
                  <p className="truncate text-[11px] text-[#63686E]">{evt.detail}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[#63686E]">
                  <Clock className="h-3 w-3" />
                  {new Date(evt.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
