import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bookmark,
  Check,
  ClipboardCheck,
  Copy,
  Download,
  FileSearch,
  FolderOpen,
  GitCompare,
  Home,
  LayoutDashboard,
  Menu,
  MessageSquareQuote,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  Plus,
  Search,
  Settings,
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
import {
  appendActivity,
  clearActivityLog,
  loadActivityLog,
  type ActivityEvent,
} from './lib/activity';
import { copyTextToClipboard } from './lib/clipboard';
import type { SampleRequest } from './data/samples';
import { IntakeView } from './components/IntakeView';
import { DashboardHome } from './components/DashboardHome';
import { MyBriefsTab } from './components/MyBriefsTab';
import { ActivityTab } from './components/ActivityTab';
import { SettingsTab } from './components/SettingsTab';
import { SourcePanel, type ActiveHighlight } from './components/SourcePanel';
import { OverviewTab } from './components/OverviewTab';
import { EvidenceTab } from './components/EvidenceTab';
import { BriefStudioTab } from './components/BriefStudioTab';
import { ClarificationTab } from './components/ClarificationTab';
import { ChangeImpactTab } from './components/ChangeImpactTab';
import { DoDTab } from './components/DoDTab';
import { ExportsTab } from './components/ExportsTab';

type AppRoute = 'dashboard' | 'intake' | 'briefs' | 'activity' | 'settings' | 'workspace';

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
  const [activity, setActivity] = useState<ActivityEvent[]>(() => loadActivityLog());

  const [route, setRoute] = useState<AppRoute>('intake');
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
  const [globalSearch, setGlobalSearch] = useState('');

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

  const logEvent = (type: ActivityEvent['type'], title: string, detail: string) => {
    setActivity(appendActivity(type, title, detail));
  };

  const navigateRoute = (next: AppRoute, prefill = '') => {
    if (next === 'intake') setIntakeDraft(prefill);
    setRoute(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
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
    setRoute('workspace');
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
      logEvent(
        'analysed',
        `Analysed "${result.brief.projectTitle}"`,
        `${result.metrics.confirmed} confirmed · ${result.metrics.unclear} unclear · ${result.metrics.missing} missing · Clarity ${result.clarityScore}/100 (${result.engineMode})`,
      );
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
      logEvent(
        'edited',
        'Merged client clarification reply',
        `Re-analysed "${result.brief.projectTitle}" → Clarity ${result.clarityScore}/100`,
      );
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
    logEvent('edited', `Updated ${reqId} to ${nextStatus}`, `Clarity recalculated to ${clarityScore}/100`);
    showToast(`${reqId} updated to ${nextStatus}.`);
  };

  const handleEditRequirement = (
    reqId: string,
    updates: { title: string; rationale: string },
  ) => {
    if (!analysis) return;
    const nextRequirements = analysis.requirements.map((r) =>
      r.id === reqId ? { ...r, title: updates.title, rationale: updates.rationale } : r,
    );
    setAnalysis({ ...analysis, requirements: nextRequirements });
    logEvent('edited', `Edited ${reqId}`, updates.title);
    showToast(`${reqId} updated.`);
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
    logEvent('saved', `Saved "${brief.projectTitle}"`, `${analysis.id} · Clarity ${analysis.clarityScore}/100`);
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
    logEvent('copied', `Copied brief "${brief.projectTitle}"`, 'Full Markdown copied to clipboard.');
    showToast('Full Markdown brief copied!');
  };

  const workspaceTabs = useMemo(() => {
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
        label: 'Clarifications',
        icon: MessageSquareQuote,
        badge: `${questions.filter((q) => q.selected).length}`,
      },
      { id: 'impact' as const, label: 'Change Impact', icon: GitCompare, badge: 'PRO' },
      {
        id: 'dod' as const,
        label: 'Deliverables DoD',
        icon: ClipboardCheck,
        badge: `${analysis.acceptanceCriteria.length}`,
      },
      { id: 'exports' as const, label: 'Exports', icon: Download, badge: null },
    ];
  }, [analysis, checklist.length, questions]);

  const breadcrumbLabel =
    route === 'dashboard'
      ? 'Dashboard'
      : route === 'intake'
        ? 'New Analysis'
        : route === 'briefs'
          ? 'My Briefs'
          : route === 'activity'
            ? 'Activity History'
            : route === 'settings'
              ? 'Settings'
              : workspaceTabs.find((t) => t.id === activeTab)?.label || 'Workspace';

  // Full-bleed Intake hero screen when no sidebar route is active (first-time visitor clarity)
  if (route === 'intake' && !analysis && savedBriefs.length === 0) {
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

      {/* Left Midnight Teal Sidebar — Layered Enterprise Shell */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between bg-[#19343A] text-[#F2EEE5] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col overflow-y-auto px-4 py-5">
          <div className="mb-5 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => navigateRoute('dashboard')}
              className="cursor-pointer text-left"
            >
              <p className="font-display text-base font-extrabold tracking-[0.14em] text-[#FAF8F3]">
                BRIEFREADY
              </p>
              <div className="mt-1 h-[2px] w-11 bg-[#C98B68]" />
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
            onClick={() => navigateRoute('intake', '')}
            className="mb-5 flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C98B68] px-3 py-2 text-xs font-bold text-[#112428] transition hover:bg-[#D59E7E]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Analysis
          </button>

          {/* WORKSPACE GROUP */}
          <p className="mb-1.5 px-2.5 font-mono text-[9.5px] font-semibold tracking-[0.16em] text-[#8CA6A0] uppercase">
            Workspace
          </p>
          <nav aria-label="Primary workspace navigation" className="mb-4 space-y-0.5">
            {[
              { id: 'dashboard' as const, label: 'Dashboard', icon: Home, badge: null },
              {
                id: 'briefs' as const,
                label: 'My Briefs',
                icon: FolderOpen,
                badge: savedBriefs.length > 0 ? `${savedBriefs.length}` : null,
              },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateRoute(item.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition ${
                    isActive
                      ? 'bg-[#274D56] text-[#FAF8F3]'
                      : 'text-[#C8D7D3] hover:bg-[#204047] hover:text-[#FAF8F3]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#C98B68]' : 'text-[#8CA6A0]'}`} />
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="rounded bg-[#204047] px-1.5 py-0.5 font-mono text-[10px] text-[#8CA6A0]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* CURRENT BRIEF INTELLIGENCE GROUP */}
          {analysis && (
            <>
              <p className="mb-1.5 px-2.5 font-mono text-[9.5px] font-semibold tracking-[0.16em] text-[#8CA6A0] uppercase">
                Requirement Intelligence
              </p>
              <nav aria-label="Active brief views" className="mb-4 space-y-0.5">
                {workspaceTabs.map((item) => {
                  const Icon = item.icon;
                  const isActive = route === 'workspace' && activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setRoute('workspace');
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition ${
                        isActive
                          ? 'bg-[#274D56] text-[#FAF8F3]'
                          : 'text-[#C8D7D3] hover:bg-[#204047] hover:text-[#FAF8F3]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#C98B68]' : 'text-[#8CA6A0]'}`}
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
            </>
          )}

          {/* SYSTEM GROUP */}
          <p className="mb-1.5 px-2.5 font-mono text-[9.5px] font-semibold tracking-[0.16em] text-[#8CA6A0] uppercase">
            System
          </p>
          <nav aria-label="System views" className="space-y-0.5">
            {[
              { id: 'activity' as const, label: 'Activity History', icon: Activity },
              { id: 'settings' as const, label: 'Settings', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateRoute(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition ${
                    isActive
                      ? 'bg-[#274D56] text-[#FAF8F3]'
                      : 'text-[#C8D7D3] hover:bg-[#204047] hover:text-[#FAF8F3]'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#C98B68]' : 'text-[#8CA6A0]'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#2A4D55] px-5 py-4">
          <div className="flex items-center gap-2 text-[11px] text-[#C8D7D3]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#C98B68]" />
            <span className="truncate">
              {health.llmConfigured
                ? `Hybrid AI · ${health.provider?.toUpperCase()}`
                : 'Deterministic · Local'}
            </span>
          </div>
          <p className="mt-1 font-mono text-[10px] tracking-[0.12em] text-[#8CA6A0] uppercase">
            BriefReady Platform
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Lightweight Top Workspace Bar */}
        <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD9CC] bg-[#F2EEE5]/95 px-4 py-2.5 backdrop-blur-sm sm:px-6">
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
              <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.1em] text-[#63686E] uppercase">
                <span>Workspace</span>
                <span>/</span>
                <span className="font-semibold text-[#19343A]">{breadcrumbLabel}</span>
              </p>
              {route === 'workspace' && brief && analysis ? (
                <p className="truncate font-display text-sm font-bold text-[#19343A]">
                  {brief.projectTitle}{' '}
                  <span className="font-mono text-[10px] font-normal text-[#63686E]">
                    · Clarity {analysis.clarityScore}/100
                  </span>
                </p>
              ) : (
                <p className="truncate font-display text-sm font-bold text-[#19343A]">
                  BriefReady Requirement Intelligence
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {route !== 'workspace' && (
              <div className="relative hidden md:block">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#63686E]" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => {
                    setGlobalSearch(e.target.value);
                    if (e.target.value.trim() && route !== 'briefs') setRoute('briefs');
                  }}
                  placeholder="Search briefs…"
                  aria-label="Search briefs"
                  className="w-44 rounded-lg border border-[#D8D0C0] bg-white py-1.5 pr-2.5 pl-8 text-xs text-[#25282B] focus:border-[#C98B68] focus:outline-none"
                />
              </div>
            )}

            {route === 'workspace' && analysis && brief && (
              <>
                <button
                  type="button"
                  onClick={() => navigateRoute('intake', analysis.originalRequest)}
                  className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#19343A] hover:border-[#C98B68] md:inline-flex"
                  title="Edit original client request and re-run"
                >
                  <PenLine className="h-3.5 w-3.5 text-[#C98B68]" />
                  Edit Input
                </button>
                <button
                  type="button"
                  onClick={() => setShowSourcePanel((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#19343A] hover:border-[#C98B68]"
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
              </>
            )}

            <span
              className="hidden items-center gap-1.5 rounded-full border border-[#C8D7D3] bg-[#E8EFED] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#1D544A] xl:inline-flex"
              title={health.statusNote}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#1D544A]" />
              {health.llmConfigured ? 'LLM Ready' : 'Local Mode'}
            </span>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {route === 'dashboard' && (
            <DashboardHome
              health={health}
              savedBriefs={savedBriefs}
              activeAnalysis={analysis}
              activity={activity}
              onNewAnalysis={() => navigateRoute('intake', '')}
              onViewAllBriefs={() => navigateRoute('briefs')}
              onOpenSaved={(record) => {
                loadIntoWorkspace(record.analysis);
                showToast(`Reopened "${record.title}".`);
              }}
              onOpenActive={() => navigateRoute('workspace')}
            />
          )}

          {route === 'intake' && (
            <div className="-m-4 sm:-m-6">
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
                  logEvent('deleted', 'Deleted saved brief', id);
                  showToast(result.warning || 'Removed saved brief.', Boolean(result.warning));
                }}
                onClearAllSaved={() => {
                  const result = clearAllSavedBriefs();
                  setSavedBriefs([]);
                  logEvent('deleted', 'Cleared all saved briefs', 'Browser storage emptied.');
                  showToast(result.warning || 'All local briefs cleared.', Boolean(result.warning));
                }}
              />
            </div>
          )}

          {route === 'briefs' && (
            <MyBriefsTab
              savedBriefs={savedBriefs}
              globalQuery={globalSearch}
              onOpenSaved={(record) => {
                loadIntoWorkspace(record.analysis);
                showToast(`Reopened "${record.title}".`);
              }}
              onDeleteSaved={(id) => {
                const result = deleteSavedBriefLocally(id);
                setSavedBriefs(result.records);
                logEvent('deleted', 'Deleted saved brief', id);
                showToast(result.warning || 'Removed saved brief.', Boolean(result.warning));
              }}
              onClearAll={() => {
                const result = clearAllSavedBriefs();
                setSavedBriefs([]);
                logEvent('deleted', 'Cleared all saved briefs', 'Browser storage emptied.');
                showToast(result.warning || 'All local briefs cleared.', Boolean(result.warning));
              }}
              onNewAnalysis={() => navigateRoute('intake', '')}
            />
          )}

          {route === 'activity' && (
            <ActivityTab
              events={activity}
              onClear={() => {
                clearActivityLog();
                setActivity([]);
                showToast('Activity history cleared.');
              }}
            />
          )}

          {route === 'settings' && (
            <SettingsTab
              health={health}
              savedCount={savedBriefs.length}
              activityCount={activity.length}
              onClearAllData={() => {
                clearAllSavedBriefs();
                clearActivityLog();
                setSavedBriefs([]);
                setActivity([]);
                showToast('All local workspace data wiped.');
              }}
            />
          )}

          {route === 'workspace' && analysis && brief && (
            <>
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
                      onEditRequirement={handleEditRequirement}
                      onNavigate={(tab) => {
                        setActiveTab(tab);
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                    />
                  )}
                  {activeTab === 'brief' && (
                    <BriefStudioTab
                      analysis={analysis}
                      brief={brief}
                      checklist={checklist}
                      onUpdateBrief={setBrief}
                      onUpdateChecklist={(next) => {
                        setChecklist(next);
                        logEvent('checklist', 'Updated deliverables checklist', `${next.filter((c) => c.done).length}/${next.length} checked`);
                      }}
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
                      onNotify={(msg, isErr) => {
                        if (!isErr) logEvent('exported', 'Brief export / sync', msg);
                        showToast(msg, isErr);
                      }}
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
            </>
          )}
        </main>
      </div>

      {/* Non-overlapping Top-Right Dismissible Toast */}
      {toast && (
        <div
          role={toast.isError ? 'alert' : 'status'}
          aria-live="polite"
          className={`no-print br-animate-in fixed top-[68px] right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-lg px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.isError ? 'bg-[#8F2D2D] text-white' : 'bg-[#19343A] text-[#FAF8F3]'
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
