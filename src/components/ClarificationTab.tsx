import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { ClientQuestion, Priority } from '../types/brief';
import { formatClientQuestionsMessage } from '../engine/export';
import { copyTextToClipboard } from '../lib/clipboard';
import { PriorityBadge } from './StatusBadge';

interface ClarificationTabProps {
  questions: ClientQuestion[];
  onUpdateQuestions: (next: ClientQuestion[]) => void;
  onApplyClientReply?: (replyText: string) => Promise<void> | void;
  isMergingReply?: boolean;
}

export function ClarificationTab({
  questions,
  onUpdateQuestions,
  onApplyClientReply,
  isMergingReply = false,
}: ClarificationTabProps) {
  const [channel, setChannel] = useState<'email' | 'chat' | 'plain'>('email');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  const [customPriority, setCustomPriority] = useState<Priority>('P2');
  const [clientReply, setClientReply] = useState('');

  const formattedMessage = useMemo(
    () => formatClientQuestionsMessage(questions, channel),
    [questions, channel],
  );

  const selectedCount = questions.filter((q) => q.selected).length;

  const handleToggle = (id: string) => {
    onUpdateQuestions(questions.map((q) => (q.id === id ? { ...q, selected: !q.selected } : q)));
  };

  const handleEditText = (id: string, question: string) => {
    onUpdateQuestions(questions.map((q) => (q.id === id ? { ...q, question } : q)));
  };

  const handleDelete = (id: string) => {
    onUpdateQuestions(questions.filter((q) => q.id !== id));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    onUpdateQuestions([
      ...questions,
      {
        id: `Q-USER-${Date.now().toString(36)}`,
        priority: customPriority,
        category: 'Custom',
        question: customText.trim(),
        whyItMatters: 'Added manually by reviewer before sending to client.',
        linkedIds: [],
        selected: true,
      },
    ]);
    setCustomText('');
  };

  const handleCopy = async () => {
    setCopyError(null);
    const result = await copyTextToClipboard(formattedMessage);
    if (!result.ok) {
      setCopyError(result.error || 'Unable to copy questions.');
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="br-animate-in space-y-5">
      <section className="br-surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3.5">
          <div>
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#6B8B84] uppercase">
              Prioritised Client Questions ({selectedCount}/{questions.length} selected)
            </h3>
            <p className="mt-0.5 text-xs text-[#63686E]">
              P1 High = blockers & conflicts · P2 Medium = vague scope & key decisions · P3 Low =
              governance
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateQuestions(questions.map((q) => ({ ...q, selected: true })))}
              className="cursor-pointer rounded border border-[#D8D0C0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#19343A] hover:bg-[#EBE5D9]"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={() => onUpdateQuestions(questions.map((q) => ({ ...q, selected: false })))}
              className="cursor-pointer rounded border border-[#D8D0C0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#19343A] hover:bg-[#EBE5D9]"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#E7E1D4]">
          {questions.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-[#63686E]">
              No open clarification questions remaining. Add a custom question below if needed.
            </p>
          ) : (
            questions.map((q) => (
              <div
                key={q.id}
                className={`flex items-start gap-3 px-5 py-3.5 transition ${
                  q.selected ? 'bg-white' : 'bg-[#FAF8F3] opacity-65'
                }`}
              >
                <input
                  type="checkbox"
                  checked={q.selected}
                  onChange={() => handleToggle(q.id)}
                  aria-label={`Include question ${q.id}`}
                  className="mt-1 h-4 w-4 cursor-pointer accent-[#19343A]"
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={q.priority} />
                    <span className="text-[11px] font-semibold text-[#3F4449]">{q.category}</span>
                    <span className="font-mono text-[10px] text-[#63686E]">{q.id}</span>
                  </div>
                  <textarea
                    value={q.question}
                    rows={2}
                    aria-label={`Edit question ${q.id}`}
                    onChange={(e) => handleEditText(q.id, e.target.value)}
                    className="w-full resize-none rounded border border-transparent bg-transparent text-xs leading-relaxed font-medium text-[#25282B] focus:border-[#D8D0C0] focus:bg-[#FAF8F3] focus:px-2 focus:py-1 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#63686E]">
                    Why it matters: {q.whyItMatters}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(q.id)}
                  aria-label={`Delete question ${q.id}`}
                  className="cursor-pointer rounded p-1.5 text-[#63686E] hover:bg-[#FCECEB] hover:text-[#8F2D2D]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleAdd}
          className="flex flex-wrap gap-2 border-t border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3.5"
        >
          <select
            aria-label="Priority for custom question"
            value={customPriority}
            onChange={(e) => setCustomPriority(e.target.value as Priority)}
            className="rounded-lg border border-[#D8D0C0] bg-white px-2.5 py-2 text-xs font-semibold text-[#19343A]"
          >
            <option value="P1">P1 · High</option>
            <option value="P2">P2 · Medium</option>
            <option value="P3">P3 · Low</option>
          </select>
          <input
            type="text"
            value={customText}
            aria-label="Custom question text"
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Add a custom question for the client…"
            className="min-w-[220px] flex-1 rounded-lg border border-[#D8D0C0] bg-white px-3 py-2 text-xs text-[#25282B]"
          />
          <button
            type="submit"
            disabled={!customText.trim()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#19343A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#234850] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </section>

      {/* Send-Ready Message Composer */}
      <section className="br-surface-dark overflow-hidden text-[#F2EEE5]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A4D55] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'email', label: 'Email', icon: Mail },
                { id: 'chat', label: 'Chat / WhatsApp', icon: MessageSquare },
                { id: 'plain', label: 'Plain List', icon: Copy },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setChannel(id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  channel === id
                    ? 'bg-[#C98B68] text-[#112428]'
                    : 'bg-[#204047] text-[#C8D7D3] hover:bg-[#2A4D55]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#F2EEE5] px-4 py-1.5 text-xs font-bold text-[#19343A] transition hover:bg-[#E7E1D4]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#1D544A]" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy message
              </>
            )}
          </button>
        </div>

        {copyError && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b border-[#2A4D55] bg-[#6E213C] px-5 py-2 text-xs text-white"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{copyError}</span>
          </div>
        )}

        <pre className="max-h-72 overflow-y-auto px-5 py-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#E6ECEA]">
          {formattedMessage}
        </pre>
      </section>

      {/* Close the Loop — Paste Client's Reply to Auto-Update Brief */}
      {onApplyClientReply && (
        <section className="br-surface-card p-5">
          <div className="mb-2 flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-[#C98B68]" aria-hidden="true" />
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#6B8B84] uppercase">
              Close the Loop · Apply Client Reply
            </h3>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-[#63686E]">
            Once your client answers these questions, paste their reply below. BriefReady appends it
            with a clear marker, re-runs analysis, and updates Confirmed / Unclear / Missing fields
            and your Clarity Score automatically.
          </p>
          <textarea
            value={clientReply}
            onChange={(e) => setClientReply(e.target.value)}
            rows={4}
            aria-label="Client reply to clarification questions"
            placeholder="Example: 5 pages (Home, Menu, Catering, About, Contact). Our team will provide all photos and copy. Target launch date is 10 May 2027. Budget is $8,500."
            className="w-full resize-y rounded-lg border border-[#D8D0C0] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#25282B] focus:border-[#C98B68] focus:outline-none"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={isMergingReply || !clientReply.trim()}
              onClick={async () => {
                await onApplyClientReply(clientReply.trim());
                setClientReply('');
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#19343A] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#234850] disabled:opacity-50"
            >
              {isMergingReply ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Merging & re-analysing…
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-[#C98B68]" />
                  Merge Reply & Re-analyse
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
