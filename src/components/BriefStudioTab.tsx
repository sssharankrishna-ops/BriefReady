import { useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import type { AnalysisResult, ChecklistItem, EditableBrief } from '../types/brief';
import { copyTextToClipboard } from '../lib/clipboard';
import { StatusBadge } from './StatusBadge';

interface BriefStudioTabProps {
  analysis: AnalysisResult;
  brief: EditableBrief;
  checklist: ChecklistItem[];
  onUpdateBrief: (next: EditableBrief) => void;
  onUpdateChecklist: (next: ChecklistItem[]) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function BriefStudioTab({
  analysis,
  brief,
  checklist,
  onUpdateBrief,
  onUpdateChecklist,
  onNotify,
}: BriefStudioTabProps) {
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemStatus, setNewItemStatus] = useState<'Confirmed' | 'To be confirmed'>(
    'To be confirmed',
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const setField = <K extends keyof EditableBrief>(key: K, value: EditableBrief[K]) => {
    onUpdateBrief({ ...brief, [key]: value });
  };

  const handleCopySection = async (key: string, label: string, content: string) => {
    const res = await copyTextToClipboard(`${label}\n${content}`);
    if (!res.ok) {
      onNotify(res.error || 'Clipboard copy failed.', true);
      return;
    }
    setCopiedField(key);
    onNotify(`Copied "${label}".`);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const handleToggleChecklist = (id: string) => {
    onUpdateChecklist(
      checklist.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    );
  };

  const handleRenameChecklist = (id: string, label: string) => {
    onUpdateChecklist(checklist.map((item) => (item.id === id ? { ...item, label } : item)));
  };

  const handleDeleteChecklist = (id: string) => {
    onUpdateChecklist(checklist.filter((item) => item.id !== id));
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemLabel.trim()) return;
    const item: ChecklistItem = {
      id: `CHK-USER-${Date.now().toString(36)}`,
      label: newItemLabel.trim(),
      status: newItemStatus,
      sourceRef: null,
      done: false,
    };
    onUpdateChecklist([...checklist, item]);
    setNewItemLabel('');
  };

  const isTbc = (val: string) => /to be confirmed/i.test(val);

  const confirmedReqs = analysis.requirements.filter((r) => r.status === 'Confirmed');
  const unclearReqs = analysis.requirements.filter((r) => r.status === 'Unclear');
  const missingReqs = analysis.requirements.filter((r) => r.status === 'Missing');

  const editableFields: Array<{
    key: keyof EditableBrief;
    label: string;
    rows?: number;
    hint: string;
  }> = [
    { key: 'projectTitle', label: 'Project Title', hint: 'Short identifier for this brief.' },
    {
      key: 'summary',
      label: 'Project Overview',
      rows: 2,
      hint: 'Verified overview grounded strictly in client wording.',
    },
    {
      key: 'objective',
      label: 'Objectives & Success Metrics',
      rows: 2,
      hint: 'Confirm primary business outcome with client before finalising quote.',
    },
    {
      key: 'deliverablesSummary',
      label: 'Deliverables (Confirmed Only)',
      rows: 4,
      hint: 'Unresolved deliverables stay marked "To be confirmed".',
    },
    {
      key: 'constraintsSummary',
      label: 'Constraints & Technical Guardrails',
      rows: 3,
      hint: 'Only constraints explicitly stated in request.',
    },
    {
      key: 'timeline',
      label: 'Timeline / Launch Date',
      hint: 'Never invent dates from vague words like "ASAP" or "quickly".',
    },
    { key: 'budget', label: 'Budget & Commercial Model', hint: 'Confirm currency & tax treatment.' },
    {
      key: 'contentOwner',
      label: 'Responsibilities · Content Ownership',
      hint: 'Who supplies copy, images, branding, and legal text.',
    },
    {
      key: 'stakeholders',
      label: 'Responsibilities · Stakeholders & Approver',
      rows: 2,
      hint: 'Single sign-off owner avoids conflicting revisions.',
    },
    {
      key: 'definitionOfDone',
      label: 'Acceptance Criteria / Definition of Done',
      rows: 3,
      hint: 'Measurable conditions required for final sign-off.',
    },
    {
      key: 'openItemsSummary',
      label: 'Missing & Unclear Decisions Summary',
      rows: 4,
      hint: 'Remove lines only after client confirmation.',
    },
  ];

  const confirmedCount = checklist.filter((c) => c.status === 'Confirmed').length;
  const doneCount = checklist.filter((c) => c.done).length;

  return (
    <div className="br-animate-in space-y-5">
      {/* Guardrail notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#C8D7D3] bg-[#E8EFED] px-4 py-3 text-xs text-[#19343A]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1D544A]" aria-hidden="true" />
        <p>{brief.assumptionsGuardrail}</p>
      </div>

      {/* Compact Layered Requirement Classification Strip */}
      <section className="overflow-hidden rounded-[14px] border border-[#DFD9CC] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#19343A] uppercase">
              Classification Snapshot
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#2D6B5F]">
              <span className="h-2 w-2 rounded-full bg-[#2D6B5F]" />
              {confirmedReqs.length} Confirmed
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#874B1B]">
              <span className="h-2 w-2 rounded-full bg-[#C98B68]" />
              {unclearReqs.length} Unclear
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#9E3F3B]">
              <span className="h-2 w-2 rounded-full bg-[#9E3F3B]" />
              {missingReqs.length} Missing
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              handleCopySection(
                'classification-summary',
                'Requirement Classification Summary',
                [
                  `Confirmed (${confirmedReqs.length}):`,
                  ...confirmedReqs.map((r) => `  - ${r.id}: ${r.title}`),
                  `Unclear (${unclearReqs.length}):`,
                  ...unclearReqs.map((r) => `  - ${r.id}: ${r.title}`),
                  `Missing (${missingReqs.length}):`,
                  ...missingReqs.map((r) => `  - ${r.id}: ${r.title}`),
                ].join('\n'),
              )
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#D8D0C0] bg-[#FAF8F3] px-2.5 py-1 text-[10.5px] font-semibold text-[#19343A] hover:border-[#C98B68]"
          >
            {copiedField === 'classification-summary' ? (
              <Check className="h-3 w-3 text-[#2D6B5F]" />
            ) : (
              <Copy className="h-3 w-3 text-[#C98B68]" />
            )}
            Copy summary
          </button>
        </div>
        <div className="flex h-1.5 w-full bg-[#EBE5D9]">
          <div
            className="h-full bg-[#2D6B5F] transition-all"
            style={{
              width: `${(confirmedReqs.length / Math.max(1, analysis.requirements.length)) * 100}%`,
            }}
          />
          <div
            className="h-full bg-[#C98B68] transition-all"
            style={{
              width: `${(unclearReqs.length / Math.max(1, analysis.requirements.length)) * 100}%`,
            }}
          />
          <div
            className="h-full bg-[#9E3F3B] transition-all"
            style={{
              width: `${(missingReqs.length / Math.max(1, analysis.requirements.length)) * 100}%`,
            }}
          />
        </div>
      </section>

      {/* Editable Brief Form with per-section copy */}
      <section className="br-surface-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1D4] pb-3">
          <div>
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#6B8B84] uppercase">
              Editable Project Brief
            </h3>
            <p className="mt-0.5 text-xs text-[#63686E]">
              Every field is editable inline and has its own copy button. Edits update all exports
              instantly.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {editableFields.map((field) => {
            const val = brief[field.key];
            const strVal = typeof val === 'string' ? val : '';
            const fullWidth = (field.rows ?? 1) >= 2 || field.key === 'projectTitle';
            const tbc = isTbc(strVal);

            return (
              <div key={field.key} className={fullWidth ? 'md:col-span-2' : ''}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`brief-${field.key}`}
                    className="text-xs font-semibold text-[#19343A]"
                  >
                    {field.label}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {tbc && (
                      <span className="rounded-full border border-[#E7C2A2] bg-[#FAF0E6] px-2 py-0.5 text-[10px] font-semibold text-[#874B1B]">
                        To be confirmed
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopySection(field.key, field.label, strVal)}
                      title={`Copy ${field.label}`}
                      aria-label={`Copy ${field.label}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DFD9CC] bg-[#FAF8F3] px-1.5 py-0.5 text-[10px] font-medium text-[#63686E] transition hover:border-[#C98B68] hover:text-[#19343A]"
                    >
                      {copiedField === field.key ? (
                        <Check className="h-3 w-3 text-[#1D544A]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedField === field.key ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
                {field.rows && field.rows > 1 ? (
                  <textarea
                    id={`brief-${field.key}`}
                    aria-label={field.label}
                    value={strVal}
                    rows={field.rows}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed text-[#25282B] transition focus:border-[#C98B68] focus:outline-none ${
                      tbc ? 'border-[#E7C2A2] bg-[#FDF9F4]' : 'border-[#D8D0C0] bg-white'
                    }`}
                  />
                ) : (
                  <input
                    id={`brief-${field.key}`}
                    aria-label={field.label}
                    type="text"
                    value={strVal}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className={`w-full rounded-lg border px-3.5 py-2 text-xs text-[#25282B] transition focus:border-[#C98B68] focus:outline-none ${
                      tbc ? 'border-[#E7C2A2] bg-[#FDF9F4]' : 'border-[#D8D0C0] bg-white'
                    }`}
                  />
                )}
                <p className="mt-1 text-[11px] text-[#63686E]">{field.hint}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Editable Deliverables Checklist */}
      <section className="br-surface-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#6B8B84] uppercase">
              Deliverables & Sign-Off Checklist
            </h3>
            <p className="mt-0.5 text-xs text-[#63686E]">
              {doneCount}/{checklist.length} checked · {confirmedCount} confirmed from source ·{' '}
              {checklist.length - confirmedCount} pending client confirmation
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleCopySection(
                'checklist',
                'Deliverables Checklist',
                checklist
                  .map((c) => `- [${c.done ? 'x' : ' '}] ${c.label} (${c.status})`)
                  .join('\n'),
              )
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#19343A] hover:border-[#C98B68]"
          >
            {copiedField === 'checklist' ? (
              <Check className="h-3.5 w-3.5 text-[#1D544A]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#C98B68]" />
            )}
            Copy checklist
          </button>
        </div>

        <div className="space-y-2">
          {checklist.map((item) => (
            <div
              key={item.id}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition ${
                item.done ? 'border-[#C8D7D3] bg-[#F2F7F5]' : 'border-[#E7E1D4] bg-[#FAF8F3]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggleChecklist(item.id)}
                aria-label={item.done ? `Uncheck ${item.label}` : `Check ${item.label}`}
                className="cursor-pointer text-[#19343A]"
              >
                {item.done ? (
                  <CheckSquare className="h-4 w-4 text-[#1D544A]" />
                ) : (
                  <Square className="h-4 w-4 text-[#8CA6A0]" />
                )}
              </button>

              <input
                type="text"
                value={item.label}
                aria-label={`Edit checklist item ${item.id}`}
                onChange={(e) => handleRenameChecklist(item.id, e.target.value)}
                className={`min-w-0 flex-1 bg-transparent text-xs focus:outline-none ${
                  item.done ? 'text-[#63686E] line-through' : 'font-medium text-[#25282B]'
                }`}
              />

              <StatusBadge status={item.status} />

              <button
                type="button"
                onClick={() => handleDeleteChecklist(item.id)}
                aria-label={`Remove ${item.label}`}
                className="cursor-pointer rounded p-1 text-[#63686E] hover:bg-[#FCECEB] hover:text-[#8F2D2D]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddChecklist} className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={newItemLabel}
            aria-label="New deliverable or checklist item"
            onChange={(e) => setNewItemLabel(e.target.value)}
            placeholder="Add a deliverable or action item…"
            className="min-w-[200px] flex-1 rounded-lg border border-[#D8D0C0] bg-white px-3 py-2 text-xs text-[#25282B]"
          />
          <select
            aria-label="Status for new checklist item"
            value={newItemStatus}
            onChange={(e) => setNewItemStatus(e.target.value as 'Confirmed' | 'To be confirmed')}
            className="rounded-lg border border-[#D8D0C0] bg-white px-2.5 py-2 text-xs text-[#19343A]"
          >
            <option value="To be confirmed">To be confirmed</option>
            <option value="Confirmed">Confirmed</option>
          </select>
          <button
            type="submit"
            disabled={!newItemLabel.trim()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#19343A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#234850] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add item
          </button>
        </form>
      </section>
    </div>
  );
}
