import { useState } from 'react';
import { Check, CheckCircle2, ClipboardCheck, Copy, ShieldCheck, Square } from 'lucide-react';
import type { AnalysisResult } from '../types/brief';
import { copyTextToClipboard } from '../lib/clipboard';

interface DoDTabProps {
  analysis: AnalysisResult;
  onNotify?: (msg: string, isError?: boolean) => void;
}

export function DoDTab({ analysis, onNotify }: DoDTabProps) {
  const [checkedScenarios, setCheckedScenarios] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggle = (key: string) => {
    setCheckedScenarios((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyDoD = async (acId: string, title: string, given: string, when: string, then: string, scenarios: string[]) => {
    const text = [
      `${acId}: ${title}`,
      `Given: ${given}`,
      `When: ${when}`,
      `Then: ${then}`,
      'Test Scenarios:',
      ...scenarios.map((s) => `- [ ] ${s}`),
    ].join('\n');
    const res = await copyTextToClipboard(text);
    if (!res.ok) {
      onNotify?.(res.error || 'Copy failed.', true);
      return;
    }
    setCopiedId(acId);
    onNotify?.(`Copied ${acId} acceptance criteria.`);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const totalScenarios = analysis.acceptanceCriteria.reduce(
    (sum, ac) => sum + ac.testScenarios.length,
    0,
  );
  const completedScenarios = Object.values(checkedScenarios).filter(Boolean).length;

  return (
    <div className="br-animate-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C8D7D3] bg-[#E8EFED] px-4 py-3 text-xs text-[#19343A]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1D544A]" />
          <p>
            <strong>Innovation 03 · Strict Grounding:</strong> Acceptance criteria are generated{' '}
            <em>only</em> for <strong>Confirmed</strong> requirements with verified source quotes.
            Missing or unclear items are excluded until the client confirms them.
          </p>
        </div>
        {totalScenarios > 0 && (
          <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#1D544A]">
            {completedScenarios}/{totalScenarios} verified
          </span>
        )}
      </div>

      {analysis.acceptanceCriteria.length === 0 ? (
        <section className="br-surface-card p-8 text-center">
          <ClipboardCheck className="mx-auto h-8 w-8 text-[#C98B68]" />
          <h3 className="mt-3 text-sm font-bold text-[#19343A]">
            No Confirmed Requirements Ready for Definition of Done
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#63686E]">
            BriefReady refuses to fabricate test criteria for vague or missing requests. Send the
            prioritised questions in the Clarification Centre, or paste a more detailed request.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {analysis.acceptanceCriteria.map((ac) => (
            <article key={ac.id} className="br-surface-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#19343A] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FAF8F3]">
                    {ac.id}
                  </span>
                  <h4 className="text-sm font-bold text-[#19343A]">{ac.requirementTitle}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[#63686E]">
                    Linked to {ac.requirementId}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyDoD(
                        ac.id,
                        ac.requirementTitle,
                        ac.given,
                        ac.when,
                        ac.then,
                        ac.testScenarios,
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D8D0C0] bg-white px-2 py-1 text-[10px] font-semibold text-[#19343A] hover:border-[#C98B68]"
                  >
                    {copiedId === ac.id ? (
                      <Check className="h-3 w-3 text-[#1D544A]" />
                    ) : (
                      <Copy className="h-3 w-3 text-[#C98B68]" />
                    )}
                    {copiedId === ac.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <p className="rounded-lg border border-[#DFD9CC] bg-[#FAF8F3] px-3 py-2 font-mono text-[11px] text-[#3F4449]">
                  Source quote: “{ac.sourceQuote}”
                </p>

                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                  {[
                    { label: 'Given', text: ac.given },
                    { label: 'When', text: ac.when },
                    { label: 'Then', text: ac.then },
                  ].map((step) => (
                    <div
                      key={step.label}
                      className="rounded-lg border border-[#E7E1D4] bg-white p-3"
                    >
                      <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#C98B68] uppercase">
                        {step.label}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#25282B]">{step.text}</p>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="mb-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#6B8B84] uppercase">
                    Testable Sign-Off Scenarios
                  </p>
                  <div className="space-y-1.5">
                    {ac.testScenarios.map((scenario, idx) => {
                      const key = `${ac.id}:${idx}`;
                      const checked = Boolean(checkedScenarios[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => toggle(key)}
                          className={`flex w-full cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition ${
                            checked
                              ? 'border-[#C8D7D3] bg-[#F2F7F5] text-[#1D544A] line-through'
                              : 'border-[#E7E1D4] bg-[#FAF8F3] text-[#25282B] hover:border-[#C98B68]'
                          }`}
                        >
                          {checked ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D544A]" />
                          ) : (
                            <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8CA6A0]" />
                          )}
                          <span>{scenario}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
