import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CloudUpload,
  Copy,
  Download,
  FileCode,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type { AnalysisResult, ChecklistItem, ClientQuestion, EditableBrief } from '../types/brief';
import { formatBriefMarkdown, formatBriefPlainText } from '../engine/export';
import { copyTextToClipboard } from '../lib/clipboard';
import { saveBriefToServer } from '../lib/api';

interface ExportsTabProps {
  analysis: AnalysisResult;
  brief: EditableBrief;
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  serverOnline?: boolean;
  onNotify?: (msg: string, isError?: boolean) => void;
}

export function ExportsTab({
  analysis,
  brief,
  checklist,
  questions,
  serverOnline = false,
  onNotify,
}: ExportsTabProps) {
  const [previewFormat, setPreviewFormat] = useState<'markdown' | 'txt'>('markdown');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [savingServer, setSavingServer] = useState(false);
  const [savedServer, setSavedServer] = useState(false);

  const handleSaveServer = async () => {
    setSavingServer(true);
    const snapshot: AnalysisResult = { ...analysis, brief, checklist, questions };
    const res = await saveBriefToServer(snapshot);
    setSavingServer(false);
    if (!res.ok) {
      onNotify?.(res.error || 'Could not save brief to server.', true);
      return;
    }
    setSavedServer(true);
    onNotify?.('Brief synced to server workspace (.data/briefs.json).');
    setTimeout(() => setSavedServer(false), 2500);
  };

  const markdown = useMemo(
    () => formatBriefMarkdown(analysis, brief, checklist, questions),
    [analysis, brief, checklist, questions],
  );

  const plainText = useMemo(
    () => formatBriefPlainText(analysis, brief, checklist, questions),
    [analysis, brief, checklist, questions],
  );

  const jsonPayload = useMemo(
    () => JSON.stringify({ ...analysis, brief, checklist, questions }, null, 2),
    [analysis, brief, checklist, questions],
  );

  const activeContent = previewFormat === 'markdown' ? markdown : plainText;

  const handleCopy = async () => {
    setCopyError(null);
    const result = await copyTextToClipboard(activeContent);
    if (!result.ok) {
      setCopyError(result.error || 'Unable to copy to clipboard.');
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const slug =
    brief.projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'briefready-export';

  return (
    <div className="br-animate-in space-y-5">
      <section className="br-surface-card p-5">
        <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#6B8B84] uppercase">
          Export & Share Brief Package
        </h3>
        <p className="mt-1 text-xs text-[#63686E]">
          Includes your edited overview, objectives, confirmed/unclear/missing breakdown,
          deliverables checklist, flagged contradictions, acceptance criteria, prioritised client
          questions, and the verbatim original request.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#19343A] px-4 py-2.5 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#234850]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#8CA6A0]" />
                {previewFormat === 'markdown' ? 'Markdown copied!' : 'Plain text copied!'}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#C98B68]" />
                Copy {previewFormat === 'markdown' ? 'Markdown' : 'Plain Text'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => downloadFile(markdown, `${slug}.md`, 'text/markdown;charset=utf-8')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D8D0C0] bg-white px-4 py-2.5 text-xs font-semibold text-[#19343A] transition hover:border-[#C98B68]"
          >
            <Download className="h-3.5 w-3.5 text-[#C98B68]" />
            Download .md
          </button>

          <button
            type="button"
            onClick={() => downloadFile(plainText, `${slug}.txt`, 'text/plain;charset=utf-8')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D8D0C0] bg-white px-4 py-2.5 text-xs font-semibold text-[#19343A] transition hover:border-[#C98B68]"
          >
            <FileText className="h-3.5 w-3.5 text-[#6B8B84]" />
            Download .txt
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(jsonPayload, `${slug}.json`, 'application/json;charset=utf-8')
            }
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D8D0C0] bg-white px-4 py-2.5 text-xs font-semibold text-[#19343A] transition hover:border-[#C98B68]"
          >
            <FileCode className="h-3.5 w-3.5 text-[#6B8B84]" />
            Download .json
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D8D0C0] bg-white px-4 py-2.5 text-xs font-semibold text-[#19343A] transition hover:border-[#C98B68]"
          >
            <Printer className="h-3.5 w-3.5 text-[#6B8B84]" />
            Print / Save PDF
          </button>

          {serverOnline && (
            <button
              type="button"
              disabled={savingServer}
              onClick={handleSaveServer}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#C8D7D3] bg-[#E8EFED] px-4 py-2.5 text-xs font-semibold text-[#19343A] transition hover:border-[#1D544A] disabled:opacity-50"
              title="Opt-in save to the local backend JSON store (/api/briefs)"
            >
              {savedServer ? (
                <Check className="h-3.5 w-3.5 text-[#1D544A]" />
              ) : (
                <CloudUpload className="h-3.5 w-3.5 text-[#1D544A]" />
              )}
              {savedServer ? 'Saved to Server' : savingServer ? 'Saving…' : 'Sync to Server'}
            </button>
          )}
        </div>

        {copyError && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-lg border border-[#ECC2BF] bg-[#FCECEB] px-3 py-2 text-xs text-[#8F2D2D]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{copyError}</span>
          </div>
        )}
      </section>

      <section className="br-surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3">
          <div className="flex items-center gap-1.5">
            {(['markdown', 'txt'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setPreviewFormat(fmt)}
                className={`cursor-pointer rounded px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition ${
                  previewFormat === fmt
                    ? 'bg-[#19343A] text-[#FAF8F3]'
                    : 'bg-[#EBE5D9] text-[#3F4449] hover:bg-[#DFD9CC]'
                }`}
              >
                {fmt === 'markdown' ? 'Markdown (.md)' : 'Plain Text (.txt)'}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-[#63686E]">
            {activeContent.split('\n').length} lines
          </span>
        </div>
        <pre className="max-h-[480px] overflow-auto bg-[#19343A] p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#E6ECEA]">
          {activeContent}
        </pre>
      </section>

      <section className="flex items-start gap-3 rounded-xl border border-[#DFD9CC] bg-[#FAF8F3] p-4 text-xs text-[#3F4449]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1D544A]" />
        <div>
          <p className="font-bold text-[#19343A]">Responsible Design & Engine Transparency</p>
          <p className="mt-1 leading-relaxed">{analysis.engineNote}</p>
          <p className="mt-1 text-[11px] text-[#63686E]">
            Human-in-the-loop rule: AI or rule outputs are draft decision aids, never binding
            contracts. Clients must confirm all unresolved fields before kickoff.
          </p>
        </div>
      </section>
    </div>
  );
}
