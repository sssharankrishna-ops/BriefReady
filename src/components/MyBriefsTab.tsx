import { useMemo, useState } from 'react';
import { ArrowRight, FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import type { SavedBriefRecord } from '../lib/api';
import { ConfirmDialog } from './ConfirmDialog';

interface MyBriefsTabProps {
  savedBriefs: SavedBriefRecord[];
  globalQuery?: string;
  onOpenSaved: (record: SavedBriefRecord) => void;
  onDeleteSaved: (id: string) => void;
  onClearAll: () => void;
  onNewAnalysis: () => void;
}

export function MyBriefsTab({
  savedBriefs,
  globalQuery = '',
  onOpenSaved,
  onDeleteSaved,
  onClearAll,
  onNewAnalysis,
}: MyBriefsTabProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState<SavedBriefRecord | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const query = (localSearch || globalQuery).trim().toLowerCase();
  const filtered = useMemo(
    () =>
      savedBriefs.filter((b) => {
        if (!query) return true;
        return (
          b.title.toLowerCase().includes(query) ||
          b.id.toLowerCase().includes(query) ||
          b.analysis.originalRequest.toLowerCase().includes(query)
        );
      }),
    [savedBriefs, query],
  );

  return (
    <div className="br-animate-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#19343A]">My Briefs</h1>
          <p className="text-xs text-[#63686E]">
            Saved analyses stored locally in this browser (max 20 records, zero silent retention).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedBriefs.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="cursor-pointer rounded-lg border border-[#ECC2BF] bg-[#FCECEB] px-3 py-2 text-xs font-semibold text-[#8F2D2D] hover:bg-[#F7DDD9]"
            >
              Clear all
            </button>
          )}
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#19343A] px-4 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#234850]"
          >
            <Plus className="h-3.5 w-3.5 text-[#C98B68]" />
            New Analysis
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#63686E]" />
        <input
          type="search"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Search saved briefs by title, ID, or text…"
          className="w-full rounded-lg border border-[#D8D0C0] bg-white py-2 pr-3 pl-9 text-xs text-[#25282B] focus:border-[#C98B68] focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <section className="br-surface-card p-10 text-center">
          <FolderOpen className="mx-auto h-9 w-9 text-[#8CA6A0]" />
          <h2 className="mt-3 text-sm font-bold text-[#19343A]">
            {savedBriefs.length === 0 ? 'No saved briefs yet' : 'No matching briefs'}
          </h2>
          <p className="mt-1 text-xs text-[#63686E]">
            {savedBriefs.length === 0
              ? 'Click "Save" inside any analysed brief to store it here.'
              : 'Try a different search keyword.'}
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((record) => (
            <article
              key={record.id}
              className="br-surface-card flex flex-col justify-between p-4 transition hover:border-[#C98B68]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold text-[#6B8B84]">
                    {record.id}
                  </span>
                  <span className="rounded-full bg-[#E8EFED] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1D544A]">
                    Clarity {record.clarityScore}/100
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-[#19343A]">{record.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-[#63686E]">
                  {record.analysis.originalRequest}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#E7E1D4] pt-3">
                <span className="font-mono text-[10px] text-[#63686E]">
                  {new Date(record.savedAt).toLocaleDateString()} ·{' '}
                  {record.analysis.metrics?.confirmed ?? 0} confirmed ·{' '}
                  {record.analysis.metrics?.conflicts ?? 0} conflicts
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Delete ${record.title}`}
                    onClick={() => setPendingDelete(record)}
                    className="cursor-pointer rounded p-1.5 text-[#63686E] hover:bg-[#FCECEB] hover:text-[#8F2D2D]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSaved(record)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#19343A] px-3 py-1.5 text-xs font-semibold text-[#FAF8F3] hover:bg-[#234850]"
                  >
                    Open
                    <ArrowRight className="h-3 w-3 text-[#C98B68]" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete saved brief?"
        description={`Permanently remove "${pendingDelete?.title ?? ''}" from browser storage?`}
        confirmLabel="Delete brief"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) onDeleteSaved(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
      <ConfirmDialog
        open={confirmClear}
        title="Clear all saved briefs?"
        description="Removes every brief saved in this browser's local storage. Export Markdown or TXT first if you want a backup."
        confirmLabel="Clear all"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          onClearAll();
        }}
      />
    </div>
  );
}
