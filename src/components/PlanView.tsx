import { useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { ActivePlan, SetLogEntry, WorkoutDay } from '../types';

interface PlanViewProps {
  plan: ActivePlan | null;
  onToggleDayComplete: (dayLabel: string) => void;
  onResetWeek: () => void;
  onDeletePlan: () => void;
  onStartAnalyze: () => void;
  onOpenAddDay: () => void;
  onOpenEditDay: (day: WorkoutDay, dayIndex: number) => void;
  onDeleteDay: (dayIndex: number) => void;
  onUpdateSetLogs: (
    dayIndex: number,
    exerciseIndex: number,
    nextLogs: SetLogEntry[]
  ) => void;
}

function buildInitialSetLogs(setsStr: string, defaultReps: string, defaultWeight = ''): SetLogEntry[] {
  const parsed = parseInt(setsStr, 10);
  const count = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 12) : 3;
  return Array.from({ length: count }, (_, idx) => ({
    setNumber: idx + 1,
    weight: defaultWeight,
    reps: defaultReps,
    completed: false,
  }));
}

export function PlanView({
  plan,
  onToggleDayComplete,
  onResetWeek,
  onDeletePlan,
  onStartAnalyze,
  onOpenAddDay,
  onOpenEditDay,
  onDeleteDay,
  onUpdateSetLogs,
}: PlanViewProps) {
  const [expandedExerciseKey, setExpandedExerciseKey] = useState<string | null>(
    null
  );

  if (!plan) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-800/80 bg-[#111A2C] px-6 py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/80 text-sky-400">
          <CalendarCheck2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-slate-50">
          No active workout plan yet
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Enter your own workout schedule and sets right now, or run a photo
          check-in and save it here to track completed sets every week.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenAddDay}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-sky-400 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Schedule &amp; Sets</span>
          </button>
          <button
            type="button"
            onClick={onStartAnalyze}
            className="inline-flex h-11 items-center rounded-lg border border-slate-700 px-5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            Start Photo Check-in
          </button>
        </div>
      </section>
    );
  }

  const completedCount = plan.completedDays.length;
  const totalCount = plan.schedule.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{plan.goal}</span>
              <span aria-hidden="true">·</span>
              <span>{plan.experience}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {plan.schedule.length} days scheduled
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
              {plan.headline}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAddDay}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Day</span>
            </button>
            <button
              type="button"
              onClick={onResetWeek}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Week</span>
            </button>
            <button
              type="button"
              onClick={onDeletePlan}
              aria-label="Remove active plan"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-800/80 pt-5 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-300 font-medium">
                Weekly Completion
              </span>
              <span className="font-mono text-sky-300 tabular-nums">
                {completedCount} of {totalCount} sessions ({progressPct}%)
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-7">
            <div>
              <dt className="text-[11px] text-slate-400">Calories</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-100 tabular-nums">
                {plan.nutritionTargets.calories}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-400">Protein</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-sky-300 tabular-nums">
                {plan.nutritionTargets.protein}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-400">Carbs</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-100 tabular-nums">
                {plan.nutritionTargets.carbs}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-400">Hydration</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-100 tabular-nums">
                {plan.nutritionTargets.hydration}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {plan.schedule.map((day, dIdx) => {
          const isDone = plan.completedDays.includes(day.day);
          return (
            <article
              key={`${day.day}-${dIdx}`}
              className={`rounded-2xl border p-5 transition-colors ${
                isDone
                  ? 'border-emerald-500/30 bg-[#111A2C]/80'
                  : 'border-slate-800/80 bg-[#111A2C]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    {day.day} · {day.durationMinutes} min · {day.intensity}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-slate-50">
                    {day.focus}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenEditDay(day, dIdx)}
                    aria-label={`Edit ${day.day}`}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-700 px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-sky-300"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleDayComplete(day.day)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      isDone
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'border border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Done</span>
                      </>
                    ) : (
                      <>
                        <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Done</span>
                      </>
                    )}
                  </button>
                  {plan.schedule.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteDay(dIdx)}
                      aria-label={`Remove ${day.day}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <ul className="mt-3 divide-y divide-slate-800/50 text-xs">
                {day.exercises.map((ex, eIdx) => {
                  const key = `${dIdx}-${eIdx}`;
                  const isExpanded = expandedExerciseKey === key;
                  const logs =
                    ex.setLogs && ex.setLogs.length > 0
                      ? ex.setLogs
                      : buildInitialSetLogs(ex.sets, ex.reps, ex.weight ?? '');
                  const doneLogsCount = logs.filter((l) => l.completed).length;

                  return (
                    <li key={eIdx} className="py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExerciseKey(isExpanded ? null : key)
                        }
                        className="flex w-full items-center justify-between gap-3 text-left transition-colors hover:text-sky-300"
                      >
                        <div className="min-w-0">
                          <span
                            className={`font-medium ${
                              isDone ? 'text-slate-400' : 'text-slate-200'
                            }`}
                          >
                            {ex.name}
                          </span>
                          {ex.weight && (
                            <span className="ml-2 font-mono text-[11px] text-slate-500 tabular-nums">
                              {ex.weight}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-sky-300/90 tabular-nums shrink-0">
                          {doneLogsCount > 0
                            ? `${doneLogsCount}/${logs.length} sets logged`
                            : `${ex.sets} × ${ex.reps} · Log sets`}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="mt-2.5 space-y-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-medium text-slate-500">
                            <span className="col-span-2">Set</span>
                            <span className="col-span-4">Weight</span>
                            <span className="col-span-4">Reps</span>
                            <span className="col-span-2 text-center">Done</span>
                          </div>
                          {logs.map((log, lIdx) => (
                            <div
                              key={log.setNumber}
                              className="grid grid-cols-12 items-center gap-2"
                            >
                              <span className="col-span-2 font-mono text-xs text-slate-400 tabular-nums">
                                #{log.setNumber}
                              </span>
                              <input
                                type="text"
                                value={log.weight}
                                onChange={(e) => {
                                  const next = logs.map((entry, idx) =>
                                    idx === lIdx
                                      ? { ...entry, weight: e.target.value }
                                      : entry
                                  );
                                  onUpdateSetLogs(dIdx, eIdx, next);
                                }}
                                placeholder="kg/lb"
                                aria-label={`Set ${log.setNumber} weight`}
                                className="col-span-4 h-8 rounded-md border border-slate-700 bg-slate-950/70 px-2 font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                              />
                              <input
                                type="text"
                                value={log.reps}
                                onChange={(e) => {
                                  const next = logs.map((entry, idx) =>
                                    idx === lIdx
                                      ? { ...entry, reps: e.target.value }
                                      : entry
                                  );
                                  onUpdateSetLogs(dIdx, eIdx, next);
                                }}
                                placeholder="reps"
                                aria-label={`Set ${log.setNumber} reps`}
                                className="col-span-4 h-8 rounded-md border border-slate-700 bg-slate-950/70 px-2 font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                              />
                              <div className="col-span-2 flex justify-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = logs.map((entry, idx) =>
                                      idx === lIdx
                                        ? {
                                            ...entry,
                                            completed: !entry.completed,
                                          }
                                        : entry
                                    );
                                    onUpdateSetLogs(dIdx, eIdx, next);
                                  }}
                                  aria-label={`Mark set ${log.setNumber} done`}
                                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                                    log.completed
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'border border-slate-700 text-slate-500 hover:text-slate-200'
                                  }`}
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                const next: SetLogEntry[] = [
                                  ...logs,
                                  {
                                    setNumber: logs.length + 1,
                                    weight: logs[logs.length - 1]?.weight ?? '',
                                    reps: ex.reps,
                                    completed: false,
                                  },
                                ];
                                onUpdateSetLogs(dIdx, eIdx, next);
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-sky-300 hover:bg-slate-800"
                            >
                              <Plus className="h-3 w-3" />
                              <span>Add Set</span>
                            </button>
                            {logs.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateSetLogs(dIdx, eIdx, logs.slice(0, -1));
                                }}
                                className="inline-flex h-8 items-center px-2 text-[11px] text-slate-400 hover:text-rose-300"
                              >
                                Remove Set
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
