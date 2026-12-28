import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  ClipboardCheck,
  Copy,
  Download,
  FileSearch,
  GitCompare,
  LayoutDashboard,
  Menu,
  MessageSquareQuote,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AnalysisResult,
  ChecklistItem,
  ClientQuestion,
  EditableBrief,
  RequirementStatus,
  WorkspaceTab,
} from './types/brief';
import { computeClarityScore } from './engine/analyzer';
import { formatBriefMarkdown } from './engine/export';
import {
  checkBackendHealth,
  clearAllSavedBriefs,
  deleteSavedBriefLocally,
  loadSavedBriefs,
  runAnalysis,
  saveBriefLocally,
  type BackendHealth,
  type SavedBriefRecord,
} from './lib/api';
import { copyTextToClipboard } from './lib/clipboard';
import type { SampleRequest } from './data/samples';
import { IntakeView } from './components/IntakeView';
import { SourcePanel, type ActiveHighlight } from './components/SourcePanel';
import { OverviewTab } from './components/OverviewTab';
import { EvidenceTab } from './components/EvidenceTab';
import { BriefStudioTab } from './components/BriefStudioTab';
import { ClarificationTab } from './components/ClarificationTab';
import { ChangeImpactTab } from './components/ChangeImpactTab';
import { DoDTab } from './components/DoDTab';
import { ExportsTab } from './components/ExportsTab';

const DEFAULT_HEALTH: BackendHealth = {
  ok: false,
  mode: 'local-only',
  llmConfigured: false,
  provider: null,
  geminiConfigured: false,
  model: null,
  persistence: 'browser-local',
  statusNote: 'Checking backend connection…',
};

export function App() {
  const [health, setHealth] = useState<BackendHealth>(DEFAULT_HEALTH);
  const [savedBriefs, setSavedBriefs] = useState<SavedBriefRecord[]>(() => loadSavedBriefs());
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [brief, setBrief] = useState<EditableBrief | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [suggestedRevised, setSuggestedRevised] = useState<string | undefined>(undefined);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [showSourcePanel, setShowSourcePanel] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight | null>(null);
  const [dismissedWarning, setDismissedWarning] = useState(false);
  const [intakeDraft, setIntakeDraft] = useState('');
  const [lastUsedAi, setLastUsedAi] = useState(true);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    let active = true;
    checkBackendHealth().then((result) => {
      if (active) setHealth(result);
    });
    return () => {
      active = false;
    };
  }, []);

  // Keyboard accessibility: Escape closes mobile navigation drawer
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const showToast = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, isError ? 4200 : 2400);
  };

  const loadIntoWorkspace = (result: AnalysisResult, revisedHint?: string) => {
    setAnalysis(result);
    setBrief(result.brief);
    setChecklist(result.checklist);
    setQuestions(result.questions);
    setSuggestedRevised(revisedHint);
    setActiveTab('overview');
    setActiveHighlight(null);
    setSavedFlag(false);
    setDismissedWarning(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openIntake = (prefill = '') => {
    setIntakeDraft(prefill);
    setAnalysis(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAnalyze = async (
    text: string,
    useAi: boolean,
    sampleHint?: SampleRequest | null,
  ) => {
    setError(null);
    setIsAnalyzing(true);
    setLastUsedAi(useAi);
    try {
      const result = await runAnalysis(text, useAi);
      loadIntoWorkspace(result, sampleHint?.revisedText);
      if (result.aiWarning) {
        showToast('Analysed with note — see banner at top.', true);
      } else {
        showToast(
          result.engineMode !== 'deterministic'
            ? 'Live AI brief ready — all quotes verified verbatim.'
            : 'Brief ready — all cited quotes verified verbatim.',
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyClientReply = async (replyText: string) => {
    if (!analysis) return;
    const merged = `${analysis.originalRequest}\n\nClient clarification reply:\n${replyText}`;
    setIsAnalyzing(true);
    try {
      const result = await runAnalysis(merged, lastUsedAi && health.llmConfigured);
      loadIntoWorkspace(result, suggestedRevised);
      showToast('Client reply merged & brief recalculated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to re-analyse reply.', true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleOverrideStatus = (reqId: string, nextStatus: RequirementStatus) => {
    if (!analysis) return;
    const nextRequirements = analysis.requirements.map((r) =>
      r.id === reqId ? { ...r, status: nextStatus } : r,
    );
    const { score: clarityScore, ...clarityBreakdown } = computeClarityScore(
      nextRequirements,
      analysis.vagueFlags,
      analysis.contradictions,
    );
    const confirmed = nextRequirements.filter((r) => r.status === 'Confirmed').length;
    const unclear = nextRequirements.filter((r) => r.status === 'Unclear').length;
    const missing = nextRequirements.filter((r) => r.status === 'Missing').length;

    setAnalysis({
      ...analysis,
      requirements: nextRequirements,
      clarityScore,
      clarityBreakdown,
      metrics: {
        ...analysis.metrics,
        confirmed,
        unclear,
        missing,
        unresolvedDecisions: unclear + missing + analysis.contradictions.length,
      },
    });
    showToast(`${reqId} updated to ${nextStatus}.`);
  };

  const handleHighlight = (hl: ActiveHighlight) => {
    setActiveHighlight(hl);
    if (!showSourcePanel) setShowSourcePanel(true);
  };

  const handleSave = () => {
    if (!analysis || !brief) return;
    const snapshot: AnalysisResult = { ...analysis, brief, checklist, questions };
    const result = saveBriefLocally(snapshot);
    setSavedBriefs(result.records);
    if (result.warning) {
      showToast(result.warning, true);
      return;
    }
    setSavedFlag(true);
    showToast('Saved locally in this browser.');
    setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleQuickCopyBrief = async () => {
    if (!analysis || !brief) return;
    const md = formatBriefMarkdown(analysis, brief, checklist, questions);
    const res = await copyTextToClipboard(md);
    if (!res.ok) {
      showToast(res.error || 'Clipboard copy failed.', true);
      return;
    }
    showToast('Full Markdown brief copied!');
  };

  const navItems = useMemo(() => {
    if (!analysis) return [];
    return [
      { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard, badge: null },
      {
        id: 'evidence' as const,
        label: 'Evidence Explorer',
        icon: FileSearch,
        badge:
          analysis.metrics.conflicts > 0
            ? `${analysis.metrics.conflicts}!`
            : `${analysis.metrics.totalExtracted}`,
        badgeAlert: analysis.metrics.conflicts > 0,
      },
      { id: 'brief' as const, label: 'Brief Studio', icon: PenLine, badge: `${checklist.length}` },
      {
        id: 'clarification' as const,
        label: 'Clarification Centre',
        icon: MessageSquareQuote,
        badge: `${questions.filter((q) => q.selected).length}`,
      },
      { id: 'impact' as const, label: 'Change Impact', icon: GitCompare, badge: 'PRO' },
      {
        id: 'dod' as const,
        label: 'Definition of Done',
        icon: ClipboardCheck,
        badge: `${analysis.acceptanceCriteria.length}`,
      },
      { id: 'exports' as const, label: 'Exports', icon: Download, badge: null },
    ];
  }, [analysis, checklist.length, questions]);

  if (!analysis || !brief) {
    return (
      <IntakeView
        initialText={intakeDraft}
        health={health}
        savedBriefs={savedBriefs}
        isAnalyzing={isAnalyzing}
        error={error}
        onAnalyze={handleAnalyze}
        onOpenSaved={(record) => {
          loadIntoWorkspace(record.analysis);
          showToast(`Reopened "${record.title}".`);
        }}
        onDeleteSaved={(id) => {
          const result = deleteSavedBriefLocally(id);
          setSavedBriefs(result.records);
          showToast(result.warning || 'Removed saved brief.', Boolean(result.warning));
        }}
        onClearAllSaved={() => {
          const result = clearAllSavedBriefs();
          setSavedBriefs([]);
          showToast(result.warning || 'All local briefs cleared.', Boolean(result.warning));
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F2EEE5] text-[#25282B]">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#112428]/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Midnight Teal Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between bg-[#19343A] text-[#F2EEE5] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col overflow-y-auto px-5 py-6">
          <div className="mb-7 flex items-center justify-between">
            <button
              type="button"
              onClick={() => openIntake('')}
              className="cursor-pointer text-left"
            >
              <p className="font-display text-base font-extrabold tracking-[0.14em] text-[#FAF8F3]">
                BRIEFREADY
              </p>
              <div className="mt-1.5 h-[2px] w-12 bg-[#C98B68]" />
            </button>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
              className="cursor-pointer rounded p-1 text-[#C8D7D3] hover:bg-[#274D56] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openIntake('')}
            className="mb-5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#335F69] bg-[#204047] px-3 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:border-[#C98B68] hover:bg-[#274D56]"
          >
            <Plus className="h-3.5 w-3.5 text-[#C98B68]" />
            New Request
          </button>

          <nav aria-label="Workspace views" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition ${
                    isActive
                      ? 'bg-[#274D56] text-[#FAF8F3] shadow-inner'
                      : 'text-[#C8D7D3] hover:bg-[#204047] hover:text-[#FAF8F3]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#C98B68]' : 'text-[#8CA6A0]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        item.badgeAlert
                          ? 'bg-[#9C3559] text-white'
                          : isActive
                            ? 'bg-[#19343A] text-[#C98B68]'
                            : 'bg-[#204047] text-[#8CA6A0]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#2A4D55] px-5 py-4">
          <div className="flex items-center gap-2 text-[11px] text-[#C8D7D3]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#C98B68]" />
            <span className="truncate">
              {analysis.engineMode === 'hybrid-gemini'
                ? 'Hybrid AI · Gemini'
                : analysis.engineMode === 'hybrid-openai'
                  ? 'Hybrid AI · OpenAI'
                  : 'Deterministic · Local'}
            </span>
          </div>
          <p className="mt-1 font-mono text-[10px] tracking-[0.12em] text-[#8CA6A0] uppercase">
            Team CodeCaines
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD9CC] bg-[#F2EEE5]/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="cursor-pointer rounded-lg border border-[#D8D0C0] bg-white p-2 text-[#19343A] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#19343A] sm:text-base">
                {brief.projectTitle}
              </p>
              <p className="font-mono text-[10px] text-[#63686E]">
                {analysis.id} · Clarity {analysis.clarityScore}/100 · {analysis.metrics.confirmed}{' '}
                confirmed · {analysis.metrics.unresolvedDecisions} unresolved
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openIntake(analysis.originalRequest)}
              className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#19343A] hover:border-[#C98B68] md:inline-flex"
              title="Edit the original client request and re-run analysis"
            >
              <PenLine className="h-3.5 w-3.5 text-[#C98B68]" />
              Edit Input
            </button>

            <button
              type="button"
              onClick={() => setShowSourcePanel((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#19343A] hover:border-[#C98B68]"
              title="Toggle side-by-side original request panel"
            >
              {showSourcePanel ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Original Request</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#19343A] hover:border-[#C98B68]"
            >
              {savedFlag ? (
                <Check className="h-3.5 w-3.5 text-[#1D544A]" />
              ) : (
                <Bookmark className="h-3.5 w-3.5 text-[#C98B68]" />
              )}
              <span className="hidden sm:inline">{savedFlag ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleQuickCopyBrief}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#19343A] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F3] hover:bg-[#234850]"
            >
              <Copy className="h-3.5 w-3.5 text-[#C98B68]" />
              Copy Brief
            </button>
          </div>
        </header>

        {/* Body Grid: Main Workspace + Persistent Side-by-Side Original Request */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {analysis.aiWarning && !dismissedWarning && (
            <div
              role="alert"
              className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-[#E7C2A2] bg-[#FAF0E6] px-4 py-3 text-xs text-[#874B1B]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{analysis.aiWarning}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss warning"
                onClick={() => setDismissedWarning(true)}
                className="cursor-pointer rounded p-0.5 hover:bg-[#F3DFCC]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div
            className={`grid grid-cols-1 gap-5 ${
              showSourcePanel ? 'xl:grid-cols-[minmax(0,1fr)_330px]' : ''
            }`}
          >
            <div className="min-w-0">
              {activeTab === 'overview' && (
                <OverviewTab
                  analysis={{ ...analysis, brief }}
                  onNavigate={setActiveTab}
                  onHighlight={handleHighlight}
                />
              )}
              {activeTab === 'evidence' && (
                <EvidenceTab
                  analysis={analysis}
                  onHighlight={handleHighlight}
                  onOverrideStatus={handleOverrideStatus}
                />
              )}
              {activeTab === 'brief' && (
                <BriefStudioTab
                  analysis={analysis}
                  brief={brief}
                  checklist={checklist}
                  onUpdateBrief={setBrief}
                  onUpdateChecklist={setChecklist}
                  onNotify={showToast}
                />
              )}
              {activeTab === 'clarification' && (
                <ClarificationTab
                  questions={questions}
                  onUpdateQuestions={setQuestions}
                  onApplyClientReply={handleApplyClientReply}
                  isMergingReply={isAnalyzing}
                />
              )}
              {activeTab === 'impact' && (
                <ChangeImpactTab analysis={analysis} suggestedRevised={suggestedRevised} />
              )}
              {activeTab === 'dod' && <DoDTab analysis={analysis} onNotify={showToast} />}
              {activeTab === 'exports' && (
                <ExportsTab
                  analysis={analysis}
                  brief={brief}
                  checklist={checklist}
                  questions={questions}
                  serverOnline={health.ok}
                  onNotify={showToast}
                />
              )}
            </div>

            {showSourcePanel && (
              <div className="no-print xl:sticky xl:top-[76px] xl:self-start">
                <SourcePanel
                  analysis={analysis}
                  activeHighlight={activeHighlight}
                  onSelectRange={setActiveHighlight}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Non-overlapping Top-Right Dismissible Toast */}
      {toast && (
        <div
          role={toast.isError ? 'alert' : 'status'}
          aria-live="polite"
          className={`no-print br-animate-in fixed top-[72px] right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-lg px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.isError
              ? 'bg-[#8F2D2D] text-white'
              : 'bg-[#19343A] text-[#FAF8F3]'
          }`}
        >
          {toast.isError ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Check className="h-3.5 w-3.5 shrink-0 text-[#8CA6A0]" />
          )}
          <span className="leading-snug">{toast.msg}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="ml-1 cursor-pointer opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
