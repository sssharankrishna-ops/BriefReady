import { Check, Loader2 } from 'lucide-react';

const STAGES = [
  { code: 'L1', label: 'Extracting explicit requirements' },
  { code: 'L2', label: 'Flagging vague & subjective wording' },
  { code: 'L3', label: 'Verifying verbatim source quotes' },
  { code: 'L4', label: 'Checking internal contradictions' },
  { code: 'L5', label: 'Auditing brief completeness gaps' },
  { code: 'L6', label: 'Drafting risks, DoD & questions' },
];

export function AnalysisLoader({
  activeStep = 2,
  usingLlm = false,
}: {
  activeStep?: number;
  usingLlm?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="br-surface-card br-animate-in mt-4 overflow-hidden p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#C98B68] uppercase">
            {usingLlm ? 'Running Hybrid LLM + Evidence Guard' : 'Running 6-Layer Analysis Engine'}
          </p>
          <h3 className="mt-0.5 text-sm font-bold text-[#19343A]">
            Inspecting wording without inventing assumptions…
          </h3>
        </div>
        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#19343A]" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {STAGES.map((stage, idx) => {
          const done = idx < activeStep;
          const active = idx === activeStep;
          return (
            <div
              key={stage.code}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                done
                  ? 'border-[#C8D7D3] bg-[#E8EFED] text-[#19343A]'
                  : active
                    ? 'border-[#C98B68] bg-[#FAF4EF] font-semibold text-[#19343A]'
                    : 'border-[#E7E1D4] bg-[#FAF8F3] text-[#63686E]'
              }`}
            >
              <span className="font-mono text-[10px] font-semibold text-[#C98B68]">
                {done ? <Check className="h-3.5 w-3.5 text-[#2B695D]" /> : stage.code}
              </span>
              <span className="truncate">{stage.label}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 space-y-2">
        <div className="br-skeleton h-3 w-4/5" />
        <div className="br-skeleton h-3 w-3/5" />
      </div>
    </div>
  );
}
