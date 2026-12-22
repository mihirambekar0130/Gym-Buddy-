import { useMemo, useState } from 'react';
import {
  ArrowRight,
  History,
  ImageIcon,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { AnalysisFocus, SavedCheckIn } from '../types';

const FILTER_OPTIONS: Array<'All' | AnalysisFocus> = [
  'All',
  'Physique & Form',
  'Meal & Macros',
  'Equipment & Space',
  'General Check-in',
];

interface HistoryViewProps {
  items: SavedCheckIn[];
  onOpenItem: (item: SavedCheckIn) => void;
  onDeleteItem: (id: string) => void;
  onStartAnalyze: () => void;
  onOpenLogSets: () => void;
}

export function HistoryView({
  items,
  onOpenItem,
  onDeleteItem,
  onStartAnalyze,
  onOpenLogSets,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | AnalysisFocus>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'All' && item.focus !== filter) return false;
      if (!q) return true;
      return (
        item.result.headline.toLowerCase().includes(q) ||
        item.result.detectedSubject.toLowerCase().includes(q) ||
        item.goal.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [items, query, filter]);

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-800/80 bg-[#111A2C] px-6 py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/80 text-sky-400">
          <History className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-slate-50">
          No check-in history yet
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Your completed check-ins and logged workout sets are saved locally on
          this device so you can revisit and edit them anytime.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenLogSets}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-sky-400 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Log Sets &amp; Schedule</span>
          </button>
          <button
            type="button"
            onClick={onStartAnalyze}
            className="inline-flex h-11 items-center rounded-lg border border-slate-700 px-5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            Run Photo Check-in
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-800/80 bg-[#111A2C] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search check-ins, goals, or notes..."
            className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900/80 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFilter(opt)}
                  className={`min-h-[38px] shrink-0 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-sky-400 text-slate-950 font-semibold'
                      : 'bg-slate-900/70 text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onOpenLogSets}
            className="inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-sky-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log Sets</span>
          </button>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#111A2C] px-6 py-12 text-center text-sm text-slate-400">
          No check-ins match your current search or filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const dateLabel = new Date(item.createdAt).toLocaleDateString(
              undefined,
              { month: 'short', day: 'numeric', year: 'numeric' }
            );
            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-[#111A2C]"
              >
                <div className="aspect-[16/10] w-full bg-slate-900">
                  {item.thumbnailDataUrl ? (
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.result.headline}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-500">
                      <ImageIcon className="h-7 w-7" aria-hidden="true" />
                      <span className="text-[11px]">
                        {item.sourceType === 'manual'
                          ? 'Manual Sets & Schedule'
                          : 'No preview'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                    <span>{item.sourceType === 'manual' ? 'Manual Log' : item.focus}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.goal}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{dateLabel}</span>
                  </div>

                  <h2 className="mt-1.5 font-display text-base font-semibold text-slate-100 line-clamp-2">
                    {item.result.headline}
                  </h2>

                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                    {item.result.workoutSchedule.length} day(s) · Safety:{' '}
                    {item.result.safety.status}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-sky-400 hover:text-slate-950 whitespace-nowrap"
                    >
                      <span>Open &amp; Edit Sets</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete ${item.result.headline}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
