import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleSlash,
  Edit3,
  MessageSquarePlus,
  Quote,
  ScanSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AnalysisResult,
  RequirementItem,
  RequirementStatus,
  WorkspaceTab,
} from '../types/brief';
import type { ActiveHighlight } from './SourcePanel';
import { PriorityBadge, SeverityBadge } from './StatusBadge';

interface EvidenceTabProps {
  analysis: AnalysisResult;
  onHighlight: (highlight: ActiveHighlight) => void;
  onOverrideStatus: (reqId: string, nextStatus: RequirementStatus) => void;
  onEditRequirement?: (reqId: string, updates: { title: string; rationale: string }) => void;
  onNavigate?: (tab: WorkspaceTab) => void;
}

const COLORS = {
  confirmed: '#2D6B5F',
  confirmedSoft: '#E8EFED',
  confirmedBorder: '#C3D6D0',
  unclear: '#C98B68',
  unclearSoft: '#FAF1EA',
  unclearBorder: '#E7C4AA',
  missing: '#9E3F3B',
  missingSoft: '#F9ECEB',
  missingBorder: '#E8C1BE',
};

function DistributionDonut({
  confirmed,
  unclear,
  missing,
}: {
  confirmed: number;
  unclear: number;
  missing: number;
}) {
  const total = Math.max(1, confirmed + unclear + missing);
  const size = 68;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  const segConfirmed = (confirmed / total) * c;
  const segUnclear = (unclear / total) * c;
  const segMissing = (missing / total) * c;

  const pct = Math.round((confirmed / total) * 100);

  return (
    <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E7E1D4" strokeWidth={stroke} />
        {confirmed > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={COLORS.confirmed}
            strokeWidth={stroke}
            strokeDasharray={`${segConfirmed} ${c}`}
            strokeDashoffset={0}
          />
        )}
        {unclear > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={COLORS.unclear}
            strokeWidth={stroke}
            strokeDasharray={`${segUnclear} ${c}`}
            strokeDashoffset={-segConfirmed}
          />
        )}
        {missing > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={COLORS.missing}
            strokeWidth={stroke}
            strokeDasharray={`${segMissing} ${c}`}
            strokeDashoffset={-(segConfirmed + segUnclear)}
          />
        )}
      </svg>
      <span className="absolute font-mono text-[11px] font-semibold text-[#19343A]">{pct}%</span>
    </div>
  );
}

function suggestedNextAction(item: RequirementItem): string {
  if (item.status === 'Confirmed') {
    return item.evidenceVerified
      ? 'Ready to include in the locked project brief and Definition of Done checklist.'
      : 'Verify the exact wording with the client before moving into signed scope.';
  }
  if (item.status === 'Unclear') {
    return item.vagueTerms.length > 0
      ? `Replace subjective wording (${item.vagueTerms.map((t) => `"${t}"`).join(', ')}) with measurable examples or numeric limits.`
      : 'Confirm scope boundary and exact expected behaviour with the client.';
  }
  return 'Send the corresponding clarification question to the client before quoting or scheduling.';
}

function aiInterpretation(item: RequirementItem): string {
  if (item.status === 'Missing') {
    return 'Not stated anywhere in the client request. BriefReady leaves this unresolved rather than guessing defaults.';
  }
  if (item.id.startsWith('REQ-AI-')) {
    return 'Surfaced by the hybrid LLM pass and audited verbatim against the original client request via Layer 3 evidence checking.';
  }
  if (item.status === 'Unclear') {
    return 'Requirement intent is present, but measurable acceptance criteria or boundaries are missing.';
  }
  return 'Explicitly requested statement backed by an exact substring in the original wording.';
}

export function EvidenceTab({
  analysis,
  onHighlight,
  onOverrideStatus,
  onEditRequirement,
  onNavigate,
}: EvidenceTabProps) {
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editRationale, setEditRationale] = useState('');
  const [showConflicts, setShowConflicts] = useState(analysis.contradictions.length > 0);
  const [activeGroup, setActiveGroup] = useState<'all' | RequirementStatus>('all');

  const query = search.trim().toLowerCase();

  const matchesQuery = (r: RequirementItem) => {
    if (!query) return true;
    return (
      r.title.toLowerCase().includes(query) ||
      r.id.toLowerCase().includes(query) ||
      r.category.toLowerCase().includes(query) ||
      r.rationale.toLowerCase().includes(query) ||
      (r.sourceQuote ?? '').toLowerCase().includes(query)
    );
  };

  const confirmedItems = useMemo(
    () => analysis.requirements.filter((r) => r.status === 'Confirmed' && matchesQuery(r)),
    [analysis.requirements, query],
  );
  const unclearItems = useMemo(
    () => analysis.requirements.filter((r) => r.status === 'Unclear' && matchesQuery(r)),
    [analysis.requirements, query],
  );
  const missingItems = useMemo(
    () => analysis.requirements.filter((r) => r.status === 'Missing' && matchesQuery(r)),
    [analysis.requirements, query],
  );

  const totalCount = analysis.requirements.length;
  const rawConfirmed = analysis.requirements.filter((r) => r.status === 'Confirmed').length;
  const rawUnclear = analysis.requirements.filter((r) => r.status === 'Unclear').length;
  const rawMissing = analysis.requirements.filter((r) => r.status === 'Missing').length;
  const safeTotal = Math.max(1, totalCount);

  const completenessPct = Math.round((rawConfirmed / safeTotal) * 100);
  const confirmedPct = (rawConfirmed / safeTotal) * 100;
  const unclearPct = (rawUnclear / safeTotal) * 100;
  const missingPct = (rawMissing / safeTotal) * 100;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const r of analysis.requirements) next[r.id] = true;
    setExpandedIds(next);
  };

  const collapseAll = () => {
    setExpandedIds({});
  };

  const startEdit = (item: RequirementItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditRationale(item.rationale);
    setExpandedIds((prev) => ({ ...prev, [item.id]: true }));
  };

  const commitEdit = (id: string) => {
    if (onEditRequirement && editTitle.trim()) {
      onEditRequirement(id, {
        title: editTitle.trim(),
        rationale: editRationale.trim() || 'Updated manually during review.',
      });
    }
    setEditingId(null);
  };

  const renderRequirementRow = (
    item: RequirementItem,
    accent: 'confirmed' | 'unclear' | 'missing',
  ) => {
    const isExpanded = Boolean(expandedIds[item.id]);
    const isEditing = editingId === item.id;
    const accentHex =
      accent === 'confirmed'
        ? COLORS.confirmed
        : accent === 'unclear'
          ? COLORS.unclear
          : COLORS.missing;
    const softBg =
      accent === 'confirmed'
        ? 'hover:bg-[#F3F8F6]'
        : accent === 'unclear'
          ? 'hover:bg-[#FCF6F0]'
          : 'hover:bg-[#FCF4F3]';

    return (
      <article
        key={item.id}
        className={`border-b border-[#EAE4D9] last:border-b-0 transition-colors ${
          isExpanded ? 'bg-[#FAF8F3]' : 'bg-white'
        }`}
      >
        {/* Compact Row Header */}
        <div className={`flex items-start gap-2.5 px-4 py-3 transition-colors ${softBg}`}>
          <button
            type="button"
            onClick={() => toggleExpand(item.id)}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${item.id}`}
            className="mt-0.5 cursor-pointer rounded p-0.5 text-[#63686E] hover:bg-[#EBE5D9] hover:text-[#19343A]"
          >
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          <div
            className="mt-1 h-4 w-[3px] shrink-0 rounded-full"
            style={{ backgroundColor: accentHex }}
            aria-hidden="true"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold tracking-wide text-[#19343A]">
                {item.id}
              </span>
              <span className="rounded border border-[#E2DCD0] bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[#63686E] uppercase">
                {item.category}
              </span>
              {item.id.startsWith('REQ-AI-') && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[#FAF0E6] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#874B1B]">
                  <Sparkles className="h-2.5 w-2.5" />
                  AI
                </span>
              )}
              {item.status !== 'Missing' && item.evidenceVerified && (
                <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-medium text-[#2D6B5F]">
                  <ShieldCheck className="h-3 w-3" />
                  Verified
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleExpand(item.id)}
              className="mt-1 block w-full cursor-pointer text-left text-[13px] leading-snug font-semibold text-[#19343A] hover:text-[#B0724F]"
            >
              {item.title}
            </button>

            {/* Compact inline quote preview for confirmed/unclear rows */}
            {!isExpanded && item.sourceQuote && (
              <p className="mt-1 truncate font-mono text-[11px] text-[#63686E]">
                “{item.sourceQuote}”
              </p>
            )}
            {!isExpanded && !item.sourceQuote && (
              <p className="mt-1 line-clamp-1 text-[11px] text-[#63686E]">{item.description}</p>
            )}

            {/* Ambiguity tags */}
            {!isExpanded && item.vagueTerms.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {item.vagueTerms.slice(0, 3).map((vt) => (
                  <span
                    key={vt}
                    className="rounded border border-[#E7C4AA] bg-[#FAF1EA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#874B1B]"
                  >
                    “{vt}”
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {item.status === 'Missing' && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('clarification')}
                className="hidden cursor-pointer items-center gap-1 rounded border border-[#E8C1BE] bg-[#F9ECEB] px-2 py-1 text-[10px] font-semibold text-[#8F2D2D] transition hover:bg-[#F3DCDC] sm:inline-flex"
              >
                <MessageSquarePlus className="h-3 w-3" />
                Ask client
              </button>
            )}
            {onEditRequirement && (
              <button
                type="button"
                onClick={() => startEdit(item)}
                title={`Edit ${item.id}`}
                aria-label={`Edit ${item.id}`}
                className="cursor-pointer rounded p-1 text-[#63686E] transition hover:bg-[#EBE5D9] hover:text-[#19343A]"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
            )}
            <label className="sr-only" htmlFor={`cls-${item.id}`}>
              Change classification for {item.id}
            </label>
            <select
              id={`cls-${item.id}`}
              value={item.status}
              onChange={(e) =>
                onOverrideStatus(item.id, e.target.value as RequirementStatus)
              }
              title="Change classification"
              className="cursor-pointer rounded-md border border-[#D8D0C0] bg-white px-2 py-1 font-mono text-[10px] font-medium text-[#19343A] focus:border-[#C98B68] focus:outline-none"
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Unclear">Unclear</option>
              <option value="Missing">Missing</option>
            </select>
          </div>
        </div>

        {/* Expanded Evidence Intelligence Drawer */}
        {isExpanded && (
          <div className="border-t border-[#E7E1D4] bg-[#F7F4ED] px-4 py-4 pl-10">
            {isEditing ? (
              <div className="space-y-3 rounded-lg border border-[#D8D0C0] bg-white p-3.5">
                <div>
                  <label
                    htmlFor={`edit-title-${item.id}`}
                    className="mb-1 block font-mono text-[10px] font-semibold tracking-[0.1em] text-[#63686E] uppercase"
                  >
                    Requirement Title
                  </label>
                  <input
                    id={`edit-title-${item.id}`}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-md border border-[#D8D0C0] px-3 py-1.5 text-xs font-medium text-[#25282B] focus:border-[#C98B68] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`edit-rat-${item.id}`}
                    className="mb-1 block font-mono text-[10px] font-semibold tracking-[0.1em] text-[#63686E] uppercase"
                  >
                    Classification Note / Rationale
                  </label>
                  <textarea
                    id={`edit-rat-${item.id}`}
                    value={editRationale}
                    rows={2}
                    onChange={(e) => setEditRationale(e.target.value)}
                    className="w-full rounded-md border border-[#D8D0C0] px-3 py-1.5 text-xs text-[#25282B] focus:border-[#C98B68] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D8D0C0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3F4449]"
                  >
                    <X className="h-3 w-3" />
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => commitEdit(item.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#19343A] px-3 py-1 text-[11px] font-semibold text-[#FAF8F3]"
                  >
                    <Check className="h-3 w-3 text-[#C98B68]" />
                    Save change
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Document-style evidence quotation snippet */}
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
                    className="group relative block w-full cursor-pointer overflow-hidden rounded-lg border border-[#DFD9CC] bg-white p-3.5 pl-4 text-left shadow-[0_1px_2px_rgba(25,52,58,0.03)] transition hover:border-[#C98B68]"
                  >
                    <span
                      className="absolute inset-y-0 left-0 w-[3px] bg-[#C98B68]"
                      aria-hidden="true"
                    />
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[9.5px] font-semibold tracking-[0.12em] text-[#874B1B] uppercase">
                        <Quote className="h-3 w-3 text-[#C98B68]" />
                        Original Request Quotation
                      </span>
                      <span className="font-mono text-[9.5px] text-[#6B8B84] group-hover:text-[#19343A]">
                        Highlight in source →
                      </span>
                    </div>
                    <p className="font-mono text-[12px] leading-relaxed break-words text-[#19343A]">
                      “{item.sourceQuote}”
                    </p>
                  </button>
                ) : (
                  <div className="relative rounded-lg border border-dashed border-[#E8C1BE] bg-[#FCF4F3] p-3 pl-4 text-xs text-[#8F2D2D]">
                    <span
                      className="absolute inset-y-0 left-0 w-[3px] bg-[#9E3F3B]"
                      aria-hidden="true"
                    />
                    <p className="font-mono text-[9.5px] font-semibold tracking-[0.12em] uppercase">
                      No Source Evidence Present
                    </p>
                    <p className="mt-1 text-[#6A2B2B]">
                      Absent from original wording — marked Missing so no assumption is fabricated.
                    </p>
                  </div>
                )}

                {/* Layered metadata grid */}
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  <div className="rounded-lg border border-[#E7E1D4] bg-white p-3">
                    <p className="font-mono text-[9.5px] font-semibold tracking-[0.12em] text-[#6B8B84] uppercase">
                      AI Interpretation
                    </p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#25282B]">
                      {aiInterpretation(item)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E7E1D4] bg-white p-3">
                    <p className="font-mono text-[9.5px] font-semibold tracking-[0.12em] text-[#6B8B84] uppercase">
                      Classification Reason
                    </p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#25282B]">
                      {item.rationale}
                    </p>
                  </div>
                </div>

                {/* Suggested Next Action bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DFD9CC] bg-[#EFEBE2] px-3.5 py-2.5 text-[11.5px]">
                  <span className="text-[#25282B]">
                    <strong className="font-semibold text-[#19343A]">Next action:</strong>{' '}
                    {suggestedNextAction(item)}
                  </span>
                  <div className="flex items-center gap-2">
                    {item.status !== 'Confirmed' && onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('clarification')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#19343A] px-2.5 py-1 text-[10.5px] font-semibold text-[#FAF8F3] hover:bg-[#234850]"
                      >
                        Clarify with client
                        <ArrowRight className="h-3 w-3 text-[#C98B68]" />
                      </button>
                    )}
                    {item.status === 'Confirmed' && onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('brief')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#C3D6D0] bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#19343A] hover:border-[#2D6B5F]"
                      >
                        Open in brief
                        <ArrowRight className="h-3 w-3 text-[#2D6B5F]" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="br-animate-in space-y-5">
      {/* TOP: AI Requirement Intelligence Console Summary */}
      <section className="overflow-hidden rounded-[16px] border border-[#DFD9CC] bg-white shadow-[0_1px_3px_rgba(25,52,58,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E1D4] bg-[#19343A] px-5 py-3.5 text-[#F2EEE5]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#C98B68]" />
            <h2 className="font-display text-sm font-bold tracking-tight text-[#FAF8F3]">
              AI Requirement Intelligence Console
            </h2>
            <span className="hidden rounded border border-[#30555E] bg-[#204047] px-2 py-0.5 font-mono text-[9.5px] tracking-[0.12em] text-[#8CA6A0] uppercase sm:inline">
              {analysis.engineMode === 'deterministic' ? 'L1–L6 Verified Rules' : 'Hybrid LLM + L3 Guard'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="cursor-pointer rounded border border-[#30555E] bg-[#204047] px-2.5 py-1 font-mono text-[10px] text-[#C8D7D3] transition hover:border-[#C98B68] hover:text-white"
            >
              Expand all
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="cursor-pointer rounded border border-[#30555E] bg-[#204047] px-2.5 py-1 font-mono text-[10px] text-[#C8D7D3] transition hover:border-[#C98B68] hover:text-white"
            >
              Collapse
            </button>
          </div>
        </div>

        {/* Horizontal Intelligence Metrics + Donut & Segmented Bar */}
        <div className="grid grid-cols-1 gap-4 px-5 py-4 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          <DistributionDonut
            confirmed={rawConfirmed}
            unclear={rawUnclear}
            missing={rawMissing}
          />

          <div className="min-w-0 space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  id: 'all' as const,
                  label: 'Total',
                  value: totalCount,
                  dot: 'bg-[#19343A]',
                  text: 'text-[#19343A]',
                },
                {
                  id: 'Confirmed' as const,
                  label: 'Confirmed',
                  value: rawConfirmed,
                  dot: 'bg-[#2D6B5F]',
                  text: 'text-[#2D6B5F]',
                },
                {
                  id: 'Unclear' as const,
                  label: 'Unclear',
                  value: rawUnclear,
                  dot: 'bg-[#C98B68]',
                  text: 'text-[#874B1B]',
                },
                {
                  id: 'Missing' as const,
                  label: 'Missing',
                  value: rawMissing,
                  dot: 'bg-[#9E3F3B]',
                  text: 'text-[#9E3F3B]',
                },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveGroup(m.id)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-left transition ${
                    activeGroup === m.id
                      ? 'border-[#19343A] bg-[#FAF8F3]'
                      : 'border-[#E7E1D4] bg-white hover:border-[#C98B68]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
                    <span className="font-mono text-[9.5px] font-semibold tracking-[0.12em] text-[#63686E] uppercase">
                      {m.label}
                    </span>
                  </div>
                  <p className={`mt-1 font-display text-2xl leading-none font-bold ${m.text}`}>
                    {m.value}
                  </p>
                </button>
              ))}
            </div>

            {/* Segmented Horizontal Distribution Bar */}
            <div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#EBE5D9]">
                {confirmedPct > 0 && (
                  <div
                    className="h-full transition-all duration-500"
                    style={{ width: `${confirmedPct}%`, backgroundColor: COLORS.confirmed }}
                    title={`Confirmed: ${rawConfirmed}`}
                  />
                )}
                {unclearPct > 0 && (
                  <div
                    className="h-full transition-all duration-500"
                    style={{ width: `${unclearPct}%`, backgroundColor: COLORS.unclear }}
                    title={`Unclear: ${rawUnclear}`}
                  />
                )}
                {missingPct > 0 && (
                  <div
                    className="h-full transition-all duration-500"
                    style={{ width: `${missingPct}%`, backgroundColor: COLORS.missing }}
                    title={`Missing: ${rawMissing}`}
                  />
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#63686E]">
                <span>
                  {rawConfirmed} confirmed · {rawUnclear} unclear · {rawMissing} missing
                </span>
                {analysis.contradictions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowConflicts(true)}
                    className="cursor-pointer font-semibold text-[#6E213C] hover:underline"
                  >
                    {analysis.contradictions.length} conflict(s) flagged ↓
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Inline Console Search */}
          <div className="relative w-full lg:w-52">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#63686E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, quote…"
              aria-label="Search requirements"
              className="w-full rounded-lg border border-[#D8D0C0] bg-[#FAF8F3] py-2 pr-3 pl-8 text-xs text-[#25282B] focus:border-[#C98B68] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* MIDDLE + RIGHT: Asymmetrical Intelligence Grid + Contextual Right Rail */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_270px]">
        {/* MAIN WORKSPACE */}
        <div className="min-w-0 space-y-5">
          {/* PANEL 1 (Full-width Lead Panel): CONFIRMED REQUIREMENTS */}
          {(activeGroup === 'all' || activeGroup === 'Confirmed') && (
            <section className="overflow-hidden rounded-[14px] border border-[#C3D6D0] bg-white shadow-[0_2px_6px_rgba(25,52,58,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C3D6D0] bg-[#E8EFED] px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2D6B5F] text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#19343A] uppercase">
                      Confirmed Requirements
                    </h3>
                    <p className="text-[10.5px] text-[#3F4449]">
                      Explicitly stated & verified verbatim in source text
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-[#B0CBC3] bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#2D6B5F]">
                  {confirmedItems.length}
                </span>
              </div>

              {confirmedItems.length === 0 ? (
                <p className="px-5 py-6 text-center text-xs text-[#63686E]">
                  No confirmed requirements match yet. Review unclear or missing panels below.
                </p>
              ) : (
                <div>{confirmedItems.map((item) => renderRequirementRow(item, 'confirmed'))}</div>
              )}
            </section>
          )}

          {/* ASYMMETRICAL 7/5 SPLIT: UNCLEAR (Copper) + MISSING (Restrained Crimson) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {(activeGroup === 'all' || activeGroup === 'Unclear') && (
              <section
                className={`overflow-hidden rounded-[14px] border border-[#E7C4AA] bg-white shadow-[0_2px_6px_rgba(201,139,104,0.08)] ${
                  activeGroup === 'Unclear' ? 'lg:col-span-12' : 'lg:col-span-7'
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#E7C4AA] bg-[#FAF1EA] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#C98B68] text-white">
                      <ScanSearch className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#874B1B] uppercase">
                        Unclear Requirements
                      </h3>
                      <p className="text-[10.5px] text-[#6E4420]">
                        Ambiguous wording needing concrete boundaries
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#E7C4AA] bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#874B1B]">
                    {unclearItems.length}
                  </span>
                </div>

                {unclearItems.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-[#2D6B5F]">
                    No ambiguous requirements flagged.
                  </p>
                ) : (
                  <div>{unclearItems.map((item) => renderRequirementRow(item, 'unclear'))}</div>
                )}
              </section>
            )}

            {(activeGroup === 'all' || activeGroup === 'Missing') && (
              <section
                className={`overflow-hidden rounded-[14px] border border-[#E8C1BE] bg-white shadow-[0_2px_6px_rgba(158,63,59,0.06)] ${
                  activeGroup === 'Missing' ? 'lg:col-span-12' : 'lg:col-span-5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#E8C1BE] bg-[#F9ECEB] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#9E3F3B] text-white">
                      <CircleSlash className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#8F2D2D] uppercase">
                        Missing Decisions
                      </h3>
                      <p className="text-[10.5px] text-[#78312E]">
                        Not provided — never assumed
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#E8C1BE] bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#8F2D2D]">
                    {missingItems.length}
                  </span>
                </div>

                {missingItems.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-[#2D6B5F]">
                    All standard brief dimensions are addressed.
                  </p>
                ) : (
                  <div>{missingItems.map((item) => renderRequirementRow(item, 'missing'))}</div>
                )}
              </section>
            )}
          </div>

          {/* Collapsible L4 Contradiction Detection Band */}
          <section className="overflow-hidden rounded-[14px] border border-[#DFD9CC] bg-white">
            <button
              type="button"
              onClick={() => setShowConflicts((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-[#E7E1D4] bg-[#FAF8F3] px-4 py-3 text-left"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#6E213C]" />
                <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#19343A] uppercase">
                  L4 · Contradiction Detection ({analysis.contradictions.length})
                </span>
              </div>
              {showConflicts ? (
                <ChevronDown className="h-4 w-4 text-[#63686E]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#63686E]" />
              )}
            </button>

            {showConflicts && (
              <div className="p-4">
                {analysis.contradictions.length === 0 ? (
                  <p className="text-xs text-[#2D6B5F]">
                    No internal contradictions detected across the request.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {analysis.contradictions.map((c) => (
                      <article
                        key={c.id}
                        className="rounded-xl border border-[#E4BECE] bg-[#FCF6F8] p-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-[10px] font-semibold text-[#6E213C]">
                              {c.id}
                            </span>
                            <h4 className="text-xs font-bold text-[#19343A]">{c.title}</h4>
                          </div>
                          <SeverityBadge severity={c.severity} />
                        </div>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#3F4449]">
                          {c.explanation}
                        </p>
                        <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-2">
                          <button
                            type="button"
                            onClick={() =>
                              c.quoteAStart !== null &&
                              c.quoteAEnd !== null &&
                              onHighlight({
                                start: c.quoteAStart,
                                end: c.quoteAEnd,
                                label: `${c.id} · Quote A`,
                                tone: 'conflict',
                              })
                            }
                            className="cursor-pointer rounded-md border border-[#E4BECE] bg-white p-2.5 text-left font-mono text-[11px] break-words text-[#19343A] hover:border-[#9C3559]"
                          >
                            <span className="block text-[9px] font-semibold text-[#6E213C] uppercase">
                              Quote A
                            </span>
                            “{c.quoteA}”
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              c.quoteBStart !== null &&
                              c.quoteBEnd !== null &&
                              onHighlight({
                                start: c.quoteBStart,
                                end: c.quoteBEnd,
                                label: `${c.id} · Quote B`,
                                tone: 'conflict',
                              })
                            }
                            className="cursor-pointer rounded-md border border-[#E4BECE] bg-white p-2.5 text-left font-mono text-[11px] break-words text-[#19343A] hover:border-[#9C3559]"
                          >
                            <span className="block text-[9px] font-semibold text-[#6E213C] uppercase">
                              Quote B
                            </span>
                            “{c.quoteB}”
                          </button>
                        </div>
                        <p className="mt-2 text-[11px] text-[#19343A]">
                          <strong className="text-[#6E213C]">Resolve:</strong>{' '}
                          {c.resolutionQuestion}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT: Contextual AI Intelligence Sidebar */}
        <aside className="space-y-4">
          <div className="rounded-[14px] border border-[#2A4D55] bg-[#19343A] p-4 text-[#F2EEE5]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9.5px] font-semibold tracking-[0.14em] text-[#C98B68] uppercase">
                Completeness
              </span>
              <span className="font-mono text-sm font-bold text-[#FAF8F3]">
                {completenessPct}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#274D56]">
              <div
                className="h-full rounded-full bg-[#C98B68] transition-all duration-500"
                style={{ width: `${completenessPct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#C8D7D3]">
              {rawConfirmed} of {totalCount} tracked items confirmed verbatim. Clarity Score:{' '}
              <strong className="text-white">{analysis.clarityScore}/100</strong>.
            </p>
          </div>

          {/* Ambiguity Alerts */}
          <div className="rounded-[14px] border border-[#DFD9CC] bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#874B1B] uppercase">
                Ambiguity Alerts
              </span>
              <span className="font-mono text-[10px] font-bold text-[#874B1B]">
                {analysis.vagueFlags.length}
              </span>
            </div>
            {analysis.vagueFlags.length === 0 ? (
              <p className="text-[11px] text-[#2D6B5F]">Zero vague terms detected.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {analysis.vagueFlags.slice(0, 8).map((vf) => (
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
                    className="cursor-pointer rounded border border-[#E7C4AA] bg-[#FAF1EA] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#874B1B] hover:border-[#C98B68]"
                    title={vf.reason}
                  >
                    “{vf.term}”
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Critical Missing Info */}
          <div className="rounded-[14px] border border-[#DFD9CC] bg-white p-4">
            <span className="mb-2 block font-mono text-[10px] font-semibold tracking-[0.12em] text-[#8F2D2D] uppercase">
              Critical Missing
            </span>
            {rawMissing === 0 ? (
              <p className="text-[11px] text-[#2D6B5F]">No missing brief fields.</p>
            ) : (
              <ul className="space-y-1.5 text-[11px] text-[#25282B]">
                {analysis.requirements
                  .filter((r) => r.status === 'Missing')
                  .slice(0, 4)
                  .map((r) => (
                    <li key={r.id} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9E3F3B]" />
                      <span>{r.title}</span>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          {/* Suggested Questions */}
          <div className="rounded-[14px] border border-[#DFD9CC] bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#19343A] uppercase">
                Ask Client
              </span>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('clarification')}
                  className="cursor-pointer text-[10.5px] font-semibold text-[#B0724F] hover:underline"
                >
                  All →
                </button>
              )}
            </div>
            <div className="space-y-2">
              {analysis.questions.slice(0, 2).map((q) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-[#E7E1D4] bg-[#FAF8F3] p-2.5 text-[11px]"
                >
                  <div className="mb-1">
                    <PriorityBadge priority={q.priority} />
                  </div>
                  <p className="leading-snug text-[#25282B]">{q.question}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Scope Risks */}
          {analysis.risks.length > 0 && (
            <div className="rounded-[14px] border border-[#DFD9CC] bg-white p-4">
              <div className="mb-2 flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-[#C98B68]" />
                <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#19343A] uppercase">
                  Scope Risks ({analysis.risks.length})
                </span>
              </div>
              <ul className="space-y-2">
                {analysis.risks.slice(0, 2).map((rk) => (
                  <li key={rk.id} className="text-[11px]">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-semibold text-[#19343A]">{rk.title}</span>
                      <SeverityBadge severity={rk.severity} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('brief')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#19343A] px-4 py-2.5 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#234850]"
            >
              Navigate to Full Brief
              <ArrowRight className="h-3.5 w-3.5 text-[#C98B68]" />
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
