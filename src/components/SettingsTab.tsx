import { useState } from 'react';
import { Keyboard, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import type { BackendHealth } from '../lib/api';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsTabProps {
  health: BackendHealth;
  savedCount: number;
  activityCount: number;
  onClearAllData: () => void;
}

export function SettingsTab({
  health,
  savedCount,
  activityCount,
  onClearAllData,
}: SettingsTabProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="br-animate-in space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#19343A]">Settings & Engine Status</h1>
        <p className="text-xs text-[#63686E]">
          Live backend connectivity, privacy controls, and responsible-AI configuration.
        </p>
      </div>

      <section className="br-surface-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#C98B68]" />
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
            AI Engine & Backend Connectivity
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'API Mode', value: health.ok ? 'Online (Express 5)' : 'Browser-only fallback' },
            {
              label: 'LLM Provider',
              value: health.llmConfigured ? `${health.provider?.toUpperCase()}` : 'Not configured',
            },
            { label: 'Active Model', value: health.model || 'Deterministic 6-layer rules' },
            { label: 'Server Storage', value: health.persistence },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-[#E7E1D4] bg-[#FAF8F3] p-3">
              <p className="font-mono text-[10px] font-semibold text-[#63686E] uppercase">
                {item.label}
              </p>
              <p className="mt-1 font-semibold text-[#19343A]">{item.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-[#63686E]">{health.statusNote}</p>
      </section>

      <section className="br-surface-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1D544A]" />
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
            Privacy & Local Data Retention
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#63686E]">
          API keys stay strictly server-side inside environment variables and are never exposed to
          the browser. Briefs saved locally remain only in this browser until you remove them.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E7E1D4] bg-[#FAF8F3] p-3.5 text-xs">
          <span className="text-[#25282B]">
            Stored locally: <strong>{savedCount}</strong> brief(s) ·{' '}
            <strong>{activityCount}</strong> activity event(s)
          </span>
          <button
            type="button"
            disabled={savedCount === 0 && activityCount === 0}
            onClick={() => setConfirmReset(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#8F2D2D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#732323] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Wipe local data
          </button>
        </div>
      </section>

      <section className="br-surface-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-[#C98B68]" />
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
            Keyboard Shortcuts & Responsible AI
          </h2>
        </div>
        <ul className="space-y-2 text-xs text-[#3F4449]">
          <li>
            <kbd className="rounded border border-[#D8D0C0] bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[10px]">
              Ctrl + Enter
            </kbd>{' '}
            / <kbd className="rounded border border-[#D8D0C0] bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[10px]">Cmd + Enter</kbd> — Run analysis from the request editor.
          </li>
          <li>
            <kbd className="rounded border border-[#D8D0C0] bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[10px]">
              Escape
            </kbd>{' '}
            — Close mobile navigation drawer or confirmation dialogs.
          </li>
          <li className="pt-2 text-[#63686E]">
            <strong>Guardrail:</strong> BriefReady never presents unverified assumptions as
            confirmed requirements. Every extracted claim passes verbatim Layer 3 quote checking.
          </li>
        </ul>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Wipe all local workspace data?"
        description="Permanently deletes all saved briefs and activity history stored in this browser."
        confirmLabel="Wipe all data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          onClearAllData();
        }}
      />
    </div>
  );
}
