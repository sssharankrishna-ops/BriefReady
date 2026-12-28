import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  ShieldCheck,
  Sparkles,
  Trash2,
  Loader2,
  Info,
  Upload,
} from 'lucide-react';
import { SAMPLE_REQUESTS, type SampleRequest } from '../data/samples';
import type { BackendHealth, SavedBriefRecord } from '../lib/api';
import { AnalysisLoader } from './AnalysisLoader';
import { ConfirmDialog } from './ConfirmDialog';

interface IntakeViewProps {
  initialText?: string;
  health: BackendHealth;
  savedBriefs: SavedBriefRecord[];
  isAnalyzing: boolean;
  error: string | null;
  onAnalyze: (text: string, useAi: boolean, sampleHint?: SampleRequest | null) => void;
  onOpenSaved: (record: SavedBriefRecord) => void;
  onDeleteSaved: (id: string) => void;
  onClearAllSaved: () => void;
}

export function IntakeView({
  initialText = '',
  health,
  savedBriefs,
  isAnalyzing,
  error,
  onAnalyze,
  onOpenSaved,
  onDeleteSaved,
  onClearAllSaved,
}: IntakeViewProps) {
  const [text, setText] = useState(initialText);
  const [selectedSample, setSelectedSample] = useState<SampleRequest | null>(null);
  const [useAi, setUseAi] = useState(true);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SavedBriefRecord | null>(null);
  const [loaderStep, setLoaderStep] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  const stripEmailNoise = (raw: string): string => {
    const lines = raw.split(/\r?\n/);
    const cleaned: string[] = [];
    for (const line of lines) {
      if (/^On .+ wrote:\s*$/i.test(line.trim())) break;
      if (/^-{2,}\s*Original Message\s*-{2,}/i.test(line.trim())) break;
      if (line.trim().startsWith('>')) continue;
      cleaned.push(line);
    }
    return cleaned.join('\n').trim() || raw.trim();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    if (file.size > 200_000) {
      setUploadError('File exceeds 200 KB. Please upload a concise .txt, .md, or .eml file.');
      return;
    }
    try {
      const content = await file.text();
      const processed = /\.eml$/i.test(file.name) ? stripEmailNoise(content) : content.trim();
      setText(processed.slice(0, 25000));
      setSelectedSample(null);
      setUploadName(file.name);
    } catch {
      setUploadError('Could not read the selected file. Try pasting its text directly.');
    }
  };

  useEffect(() => {
    if (!isAnalyzing) {
      setLoaderStep(0);
      return;
    }
    const timer = setInterval(() => {
      setLoaderStep((prev) => (prev < 5 ? prev + 1 : prev));
    }, 320);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  const handleLoadSample = (sample: SampleRequest) => {
    setText(sample.text);
    setSelectedSample(sample);
  };

  const triggerSubmit = () => {
    if (!text.trim() || isAnalyzing) return;
    onAnalyze(text, useAi && health.llmConfigured, selectedSample);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSubmit();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      triggerSubmit();
    }
  };

  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="min-h-screen bg-[#F2EEE5] text-[#25282B]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] grid-cols-1 lg:grid-cols-12">
        {/* Left Midnight Teal Hero Panel */}
        <aside className="flex flex-col justify-between bg-[#19343A] px-8 py-10 text-[#F2EEE5] lg:col-span-5 lg:px-12 lg:py-14">
          <div>
            <div className="mb-10 flex items-center justify-between">
              <div>
                <p className="font-display text-lg font-extrabold tracking-[0.14em] text-[#FAF8F3]">
                  BRIEFREADY
                </p>
                <div className="mt-2 h-[2px] w-14 bg-[#C98B68]" />
              </div>
              <span className="rounded-full border border-[#30555E] bg-[#204047] px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-[#8CA6A0] uppercase">
                AI Workspace
              </span>
            </div>

            <h1 className="font-display text-3xl leading-[1.12] font-bold tracking-tight text-[#FAF8F3] sm:text-4xl lg:text-[42px]">
              Transforming Complexity into Clarity.
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#C8D7D3]">
              Paste any messy client chat or email. BriefReady separates{' '}
              <strong className="font-semibold text-[#FAF8F3]">confirmed requirements</strong>{' '}
              from unclear wording and missing decisions — citing exact source phrases and never
              inventing assumptions.
            </p>

            {/* Layered Intelligence Classification Ledger */}
            <div className="mt-9 overflow-hidden rounded-2xl border border-[#2D5058] bg-[#1D3940]">
              <div className="flex items-center justify-between border-b border-[#2D5058] bg-[#204047] px-4 py-2.5">
                <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#8CA6A0] uppercase">
                  Classification Taxonomy
                </p>
                <span className="font-mono text-[9.5px] text-[#C98B68]">L3 Verbatim Guard</span>
              </div>
              <div className="divide-y divide-[#284850]">
                {[
                  {
                    code: '01',
                    tag: 'CONFIRMED',
                    title: 'Verified source statement',
                    desc: 'Backed by an exact quote matched character-for-character.',
                    dot: 'bg-[#8CA6A0]',
                    pill: 'text-[#8CA6A0] border-[#385E5A] bg-[#224241]',
                  },
                  {
                    code: '02',
                    tag: 'UNCLEAR',
                    title: 'Ambiguous wording flagged',
                    desc: 'Subjective terms like "modern", "simple", or "ASAP" surfaced.',
                    dot: 'bg-[#C98B68]',
                    pill: 'text-[#E3B496] border-[#664B3C] bg-[#3B3330]',
                  },
                  {
                    code: '03',
                    tag: 'MISSING',
                    title: 'Unresolved decision gap',
                    desc: 'Kept as "To be confirmed" — never silently invented.',
                    dot: 'bg-[#C9645F]',
                    pill: 'text-[#EAA5A1] border-[#643A3A] bg-[#3A2B2E]',
                  },
                ].map((item) => (
                  <div key={item.code} className="flex items-start gap-3.5 px-4 py-3.5">
                    <span className="mt-0.5 font-mono text-[11px] font-semibold text-[#6F8E94]">
                      {item.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-[0.08em] ${item.pill}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
                          {item.tag}
                        </span>
                        <p className="text-[13px] font-semibold text-[#FAF8F3]">{item.title}</p>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#C8D7D3]">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-3 border-t border-[#2A4D55] pt-6">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#C8D7D3]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C98B68]" aria-hidden="true" />
              <span>{health.statusNote}</span>
            </div>
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#8CA6A0] uppercase">
              6 intelligence layers · 3 signature innovations · Zero sign-in required
            </p>
          </div>
        </aside>

        {/* Right Workspace Intake Panel */}
        <main className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:col-span-7 lg:px-14 lg:py-12">
          <div className="mx-auto w-full max-w-2xl">
            <div className="mb-6">
              <p className="font-mono text-[11px] font-medium tracking-[0.16em] text-[#C98B68] uppercase">
                Stage 01 · Input
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#19343A] sm:text-3xl">
                Paste a project request to review
              </h2>
              <p className="mt-1.5 text-sm text-[#63686E]">
                Drop in a single message, email, or WhatsApp note. Your exact wording stays visible
                side-by-side throughout the review.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="br-surface-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1D4] bg-[#FAF8F3] px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="project-request-input"
                    className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#6B8B84] uppercase"
                  >
                    Client Request
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.eml,text/plain,text/markdown"
                    onChange={handleFileUpload}
                    className="hidden"
                    aria-label="Upload project request file"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D8D0C0] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#19343A] transition hover:border-[#C98B68]"
                    title="Upload a .txt, .md, or .eml file (email quotes auto-trimmed)"
                  >
                    <Upload className="h-3 w-3 text-[#C98B68]" />
                    Upload .txt / .eml
                  </button>
                  {uploadName && (
                    <span className="truncate font-mono text-[10px] text-[#1D544A]">
                      {uploadName}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-[#63686E]">
                  {wordCount} words · {charCount.toLocaleString()} / 25,000 chars
                </span>
              </div>
              {uploadError && (
                <p
                  role="alert"
                  className="border-b border-[#ECC2BF] bg-[#FCECEB] px-4 py-2 text-xs text-[#8F2D2D]"
                >
                  {uploadError}
                </p>
              )}

              <textarea
                id="project-request-input"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (selectedSample && e.target.value !== selectedSample.text) {
                    setSelectedSample(null);
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder='Example: "Build a modern website quickly."'
                rows={7}
                className="w-full resize-y bg-white px-5 py-4 font-sans text-[15px] leading-relaxed text-[#25282B] placeholder:text-[#9C968B] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E1D4] bg-[#FAF8F3] px-4 py-3">
                <label
                  className={`inline-flex items-center gap-2 text-xs ${
                    health.llmConfigured
                      ? 'cursor-pointer text-[#19343A]'
                      : 'cursor-not-allowed text-[#63686E]'
                  }`}
                  title={
                    health.llmConfigured
                      ? 'Run optional LLM enhancement audited by BriefReady L3 verbatim quote guard'
                      : 'Set GEMINI_API_KEY or OPENAI_API_KEY in .env to enable hybrid LLM mode'
                  }
                >
                  <input
                    type="checkbox"
                    checked={useAi && health.llmConfigured}
                    disabled={!health.llmConfigured}
                    onChange={(e) => setUseAi(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#C9C1B2] accent-[#C98B68]"
                  />
                  <Sparkles className="h-3.5 w-3.5 text-[#C98B68]" aria-hidden="true" />
                  <span>
                    {health.llmConfigured
                      ? `Enhance with ${health.provider?.toUpperCase()} · ${health.model}`
                      : 'Deterministic local engine (no LLM key set)'}
                  </span>
                </label>

                <div className="flex items-center gap-2.5">
                  <span className="hidden font-mono text-[10px] text-[#63686E] sm:inline">
                    Ctrl+Enter
                  </span>
                  <button
                    type="submit"
                    disabled={isAnalyzing || !text.trim()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#19343A] px-5 py-2.5 text-sm font-semibold text-[#FAF8F3] shadow-sm transition hover:bg-[#234850] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Analysing…
                      </>
                    ) : (
                      <>
                        Analyse Request
                        <ArrowRight className="h-4 w-4 text-[#C98B68]" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {isAnalyzing && (
              <AnalysisLoader activeStep={loaderStep} usingLlm={useAi && health.llmConfigured} />
            )}

            {error && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#ECC2BF] bg-[#FCECEB] px-4 py-3 text-sm text-[#8F2D2D]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Demo / Sample Mode clearly labelled */}
            <div className="mt-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#63686E] uppercase">
                  Demo Mode · Curated Test Scenarios
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#6B8B84]">
                  <Info className="h-3 w-3" />
                  Synthetic examples analysed live (not hardcoded outputs)
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className={`br-surface-card group cursor-pointer p-3.5 text-left transition hover:border-[#C98B68] ${
                      selectedSample?.id === sample.id
                        ? 'border-[#C98B68] ring-2 ring-[#C98B68]/20'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#19343A] group-hover:text-[#B0724F]">
                        {sample.label}
                      </span>
                      <span className="rounded bg-[#EBE5D9] px-2 py-0.5 font-mono text-[10px] font-medium text-[#3F4449]">
                        {sample.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#63686E]">
                      {sample.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Briefs with accessible delete/clear confirmations */}
            {savedBriefs.length > 0 && (
              <div className="mt-8 border-t border-[#DFD9CC] pt-6">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#3F4449] uppercase">
                    <Clock className="h-3.5 w-3.5 text-[#C98B68]" aria-hidden="true" />
                    Saved in this browser ({savedBriefs.length})
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(true)}
                    className="cursor-pointer text-xs font-medium text-[#8F2D2D] hover:underline"
                  >
                    Clear local data
                  </button>
                </div>
                <div className="space-y-2">
                  {savedBriefs.slice(0, 5).map((record) => (
                    <div
                      key={record.id}
                      className="br-surface-card flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenSaved(record)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 text-left"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#19343A] hover:text-[#B0724F]">
                            {record.title}
                          </p>
                          <p className="font-mono text-[11px] text-[#63686E]">
                            {new Date(record.savedAt).toLocaleDateString()} · Clarity{' '}
                            {record.clarityScore}/100
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${record.title}`}
                        onClick={() => setPendingDelete(record)}
                        className="cursor-pointer rounded p-1.5 text-[#63686E] hover:bg-[#FCECEB] hover:text-[#8F2D2D]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all saved briefs?"
        description="This permanently removes every brief saved in this browser’s local storage. Export any brief as Markdown or TXT first if you want to keep a copy."
        confirmLabel="Clear all data"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          onClearAllSaved();
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete saved brief?"
        description={`Remove "${pendingDelete?.title ?? ''}" from this browser’s local storage?`}
        confirmLabel="Delete brief"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) onDeleteSaved(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
