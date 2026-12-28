import { useState } from 'react';
import { Activity, Clock, Trash2 } from 'lucide-react';
import type { ActivityEvent } from '../lib/activity';
import { ConfirmDialog } from './ConfirmDialog';

interface ActivityTabProps {
  events: ActivityEvent[];
  onClear: () => void;
}

export function ActivityTab({ events, onClear }: ActivityTabProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="br-animate-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#19343A]">Activity History</h1>
          <p className="text-xs text-[#63686E]">
            Real chronological log of briefs created, analysed, saved, copied, and exported in this
            browser.
          </p>
        </div>
        {events.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#ECC2BF] bg-[#FCECEB] px-3 py-2 text-xs font-semibold text-[#8F2D2D]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear history
          </button>
        )}
      </div>

      <section className="br-surface-card overflow-hidden">
        {events.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Activity className="mx-auto h-8 w-8 text-[#8CA6A0]" />
            <p className="mt-3 text-sm font-bold text-[#19343A]">No recorded activity yet</p>
            <p className="mt-1 text-xs text-[#63686E]">
              Actions you perform inside BriefReady will appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E7E1D4]">
            {events.map((evt) => (
              <li key={evt.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#EBE5D9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#19343A] uppercase">
                      {evt.type}
                    </span>
                    <p className="text-xs font-bold text-[#19343A]">{evt.title}</p>
                  </div>
                  <p className="mt-1 text-xs text-[#63686E]">{evt.detail}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[#63686E]">
                  <Clock className="h-3 w-3" />
                  {new Date(evt.timestamp).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Clear activity history?"
        description="This clears only the local activity timeline; saved briefs are not deleted."
        confirmLabel="Clear history"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onClear();
        }}
      />
    </div>
  );
}
