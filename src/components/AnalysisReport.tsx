import { useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Pencil,
  Plus,
  Printer,
  Send,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  Trash2,
} from 'lucide-react';
import type {
  AnalysisFocus,
  AnalysisResult,
  ExerciseItem,
  ExperienceLevel,
  FitnessGoal,
  FollowUpMessage,
  WorkoutDay,
} from '../types';

interface AnalysisReportProps {
  result: AnalysisResult;
  focus: AnalysisFocus;
  goal: FitnessGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  createdAt: string;
  isSavedToPlan: boolean;
  onSaveToPlan: () => void;
  onUpdateSchedule: (nextSchedule: WorkoutDay[]) => void;
  onOpenAddDay: () => void;
  onOpenEditDay: (day: WorkoutDay, dayIndex: number) => void;
}

function getSafetyMeta(status: AnalysisResult['safety']['status']) {
  if (status === 'Consult Clinician') {
    return {
      icon: ShieldAlert,
      textClass: 'text-rose-300',
      borderClass: 'border-rose-500/30',
      bgClass: 'bg-rose-500/10',
      label: 'Consult Clinician',
    };
  }
  if (status === 'Modify Load') {
    return {
      icon: AlertTriangle,
      textClass: 'text-amber-300',
      borderClass: 'border-amber-500/30',
      bgClass: 'bg-amber-500/10',
      label: 'Modify Load',
    };
  }
  return {
    icon: ShieldCheck,
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/30',
    bgClass: 'bg-emerald-500/10',
    label: 'Standard',
  };
}

export function AnalysisReport({
  result,
  focus,
  goal,
  experience,
  daysPerWeek,
  createdAt,
  isSavedToPlan,
  onSaveToPlan,
  onUpdateSchedule,
  onOpenAddDay,
  onOpenEditDay,
}: AnalysisReportProps) {
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpMessages, setFollowUpMessages] = useState<FollowUpMessage[]>(
    []
  );
  const [isAsking, setIsAsking] = useState(false);
  const [followUpError, setFollowUpError] = useState('');

  const safetyMeta = getSafetyMeta(result.safety.status);
  const SafetyIcon = safetyMeta.icon;
  const safeDayIdx =
    activeDayIdx < result.workoutSchedule.length ? activeDayIdx : 0;
  const currentDay = result.workoutSchedule[safeDayIdx];

  function toggleStep(idx: number) {
    setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  function handleInlineExerciseChange(
    exerciseIdx: number,
    field: keyof ExerciseItem,
    value: string
  ) {
    const nextSchedule = result.workoutSchedule.map((day, dIdx) => {
      if (dIdx !== safeDayIdx) return day;
      return {
        ...day,
        exercises: day.exercises.map((ex, eIdx) =>
          eIdx === exerciseIdx ? { ...ex, [field]: value } : ex
        ),
      };
    });
    onUpdateSchedule(nextSchedule);
  }

  function handleAddExerciseInline() {
    const nextSchedule = result.workoutSchedule.map((day, dIdx) => {
      if (dIdx !== safeDayIdx) return day;
      return {
        ...day,
        exercises: [
          ...day.exercises,
          {
            name: 'New Exercise',
            sets: '3',
            reps: '10',
            rest: '60s',
            weight: '',
            cue: 'Controlled tempo.',
          },
        ],
      };
    });
    onUpdateSchedule(nextSchedule);
  }

  function handleRemoveExerciseInline(exerciseIdx: number) {
    const nextSchedule = result.workoutSchedule.map((day, dIdx) => {
      if (dIdx !== safeDayIdx) return day;
      return {
        ...day,
        exercises: day.exercises.filter((_, eIdx) => eIdx !== exerciseIdx),
      };
    });
    onUpdateSchedule(nextSchedule);
  }

  async function handleCopy() {
    const lines = [
      `GymBuddy Check-in: ${result.headline}`,
      `Focus: ${focus} | Goal: ${goal} | Level: ${experience} | ${daysPerWeek} days/week`,
      '',
      `Summary: ${result.summary}`,
      '',
      `Safety (${result.safety.status}): ${result.safety.summary}`,
      '',
      `Daily Targets: ${result.nutrition.targets.calories} | Protein ${result.nutrition.targets.protein} | Carbs ${result.nutrition.targets.carbs} | Fats ${result.nutrition.targets.fats} | Hydration ${result.nutrition.targets.hydration}`,
      '',
      ...result.workoutSchedule.map(
        (day) =>
          `${day.day} — ${day.focus} (${day.durationMinutes} min, ${day.intensity}): ` +
          day.exercises.map((ex) => `${ex.name} ${ex.sets}x${ex.reps}`).join(', ')
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleAskFollowUp(e: React.FormEvent) {
    e.preventDefault();
    const q = followUpInput.trim();
    if (!q || isAsking) return;

    const userMsg: FollowUpMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
    };
    setFollowUpMessages((prev) => [...prev, userMsg]);
    setFollowUpInput('');
    setFollowUpError('');
    setIsAsking(true);

    try {
      const contextSummary = [
        `Headline: ${result.headline}`,
        `Subject: ${result.detectedSubject}`,
        `Goal: ${goal}, Experience: ${experience}, Days/week: ${daysPerWeek}`,
        `Safety status: ${result.safety.status} — ${result.safety.summary}`,
        `Workout days: ${result.workoutSchedule.map((d) => `${d.day} (${d.focus})`).join(', ')}`,
      ].join('\n');

      const res = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, contextSummary }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        throw new Error(data.error || 'Could not get a follow-up answer.');
      }

      setFollowUpMessages((prev) => [
        ...prev,
        { id: `c-${Date.now()}`, role: 'coach', text: data.answer! },
      ]);
    } catch (err) {
      setFollowUpError(
        err instanceof Error ? err.message : 'Unable to send question.'
      );
    } finally {
      setIsAsking(false);
    }
  }

  const formattedDate = new Date(createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Report Header Card */}
      <article className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{focus}</span>
              <span aria-hidden="true">·</span>
              <span>{goal}</span>
              <span aria-hidden="true">·</span>
              <span>{experience}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formattedDate}</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
              {result.headline}
            </h2>
            <p className="mt-1 text-xs text-sky-300">
              Detected: {result.detectedSubject}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSaveToPlan}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isSavedToPlan
                  ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
              }`}
            >
              {isSavedToPlan ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Saved to Plan</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save to Plan</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print report"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300 max-w-3xl">
          {result.summary}
        </p>

        {result.visualObservations.length > 0 && (
          <div className="mt-5 border-t border-slate-800/80 pt-4">
            <h3 className="text-xs font-semibold text-slate-200">
              Visual Observations
            </h3>
            <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {result.visualObservations.map((obs, i) => (
                <li
                  key={i}
                  className="text-xs leading-relaxed text-slate-400"
                >
                  <span className="mr-2 font-mono text-slate-500 tabular-nums">
                    0{i + 1}.
                  </span>
                  {obs}
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>

      {/* Safety & Discomfort Guidance */}
      <article
        className={`rounded-2xl border p-6 ${safetyMeta.borderClass} ${safetyMeta.bgClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <SafetyIcon
              className={`h-5 w-5 shrink-0 ${safetyMeta.textClass}`}
              aria-hidden="true"
            />
            <h3 className="font-display text-lg font-semibold text-slate-50">
              Safety & Joint Guidance
            </h3>
          </div>
          <span className={`text-xs font-semibold ${safetyMeta.textClass}`}>
            {safetyMeta.label}
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
          {result.safety.summary}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 border-t border-slate-800/60 pt-4 md:grid-cols-3">
          <div>
            <h4 className="text-xs font-semibold text-slate-200">
              Load Modifications
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
              {result.safety.modifications.map((item, i) => (
                <li key={i}>— {item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-slate-200">
              Pre-Session Warm-up
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
              {result.safety.warmupChecklist.map((item, i) => (
                <li key={i}>— {item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-slate-200">
              Stop & Seek Care If
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
              {result.safety.redFlags.map((item, i) => (
                <li key={i}>— {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </article>

      {/* Weekly Workout Schedule */}
      <article className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-50">
              Weekly Workout Schedule &amp; Sets
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Edit sets, reps, weights, or rest directly—changes save
              automatically.
            </p>
          </div>
          <div className="no-print flex items-center gap-2 shrink-0">
            {currentDay && (
              <button
                type="button"
                onClick={() => onOpenEditDay(currentDay, safeDayIdx)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Day</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddDay}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-xs font-semibold text-sky-300 border border-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Day</span>
            </button>
          </div>
        </div>

        {result.workoutSchedule.length > 0 ? (
          <>
            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
              {result.workoutSchedule.map((day, idx) => {
                const active = idx === safeDayIdx;
                return (
                  <button
                    key={`${day.day}-${idx}`}
                    type="button"
                    onClick={() => setActiveDayIdx(idx)}
                    className={`min-h-[40px] shrink-0 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      active
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'bg-slate-900/70 text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {day.day}
                  </button>
                );
              })}
            </div>

            {currentDay && (
              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                  <p className="text-sm font-semibold text-slate-100">
                    {currentDay.focus}
                  </p>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    {currentDay.durationMinutes} min · {currentDay.intensity}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-800/70 text-[11px] font-medium text-slate-500">
                        <th className="py-2.5 pr-3">Exercise</th>
                        <th className="py-2.5 px-2 text-right w-16">Sets</th>
                        <th className="py-2.5 px-2 text-right w-20">Reps</th>
                        <th className="py-2.5 px-2 text-right w-20">Weight</th>
                        <th className="py-2.5 px-2 text-right w-16">Rest</th>
                        <th className="py-2.5 pl-3">Form Cue</th>
                        <th className="no-print py-2.5 pl-2 w-9" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50 text-xs">
                      {currentDay.exercises.map((ex, idx) => (
                        <tr key={idx} className="hover:bg-slate-900/30">
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              value={ex.name}
                              onChange={(e) =>
                                handleInlineExerciseChange(
                                  idx,
                                  'name',
                                  e.target.value
                                )
                              }
                              aria-label="Exercise name"
                              className="h-8 w-full rounded-md border border-transparent bg-transparent px-1.5 font-medium text-slate-100 hover:border-slate-700 focus:border-sky-400 focus:bg-slate-950/70 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="text"
                              value={ex.sets}
                              onChange={(e) =>
                                handleInlineExerciseChange(
                                  idx,
                                  'sets',
                                  e.target.value
                                )
                              }
                              aria-label="Sets"
                              className="h-8 w-full rounded-md border border-slate-800 bg-slate-950/50 px-1.5 text-right font-mono text-slate-200 tabular-nums focus:border-sky-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="text"
                              value={ex.reps}
                              onChange={(e) =>
                                handleInlineExerciseChange(
                                  idx,
                                  'reps',
                                  e.target.value
                                )
                              }
                              aria-label="Reps"
                              className="h-8 w-full rounded-md border border-slate-800 bg-slate-950/50 px-1.5 text-right font-mono text-slate-200 tabular-nums focus:border-sky-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="text"
                              value={ex.weight ?? ''}
                              onChange={(e) =>
                                handleInlineExerciseChange(
                                  idx,
                                  'weight',
                                  e.target.value
                                )
                              }
                              placeholder="-"
                              aria-label="Weight"
                              className="h-8 w-full rounded-md border border-slate-800 bg-slate-950/50 px-1.5 text-right font-mono text-slate-200 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-1">
                            <input
                              type="text"
                              value={ex.rest}
                              onChange={(e) =>
                                handleInlineExerciseChange(
                                  idx,
                                  'rest',
                                  e.target.value
                                )
                              }
                              aria-label="Rest"
                              className="h-8 w-full rounded-md border border-slate-800 bg-slate-950/50 px-1.5 text-right font-mono text-slate-300 tabular-nums focus:border-sky-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 pl-2">
                            <input
                              type="text"
                              value={ex.cue}
                              onChange={(e) =>
                                handleInlineExerciseChange(
                                  idx,
                                  'cue',
                                  e.target.value
                                )
                              }
                              aria-label="Form cue"
                              className="h-8 w-full rounded-md border border-transparent bg-transparent px-1.5 text-slate-400 hover:border-slate-700 focus:border-sky-400 focus:bg-slate-950/70 focus:text-slate-200 focus:outline-none"
                            />
                          </td>
                          <td className="no-print py-2 pl-1 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveExerciseInline(idx)}
                              aria-label={`Remove ${ex.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={handleAddExerciseInline}
                  className="no-print mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-slate-700 px-3.5 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400/60 hover:bg-slate-800/50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Exercise</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center">
            <p className="text-xs text-slate-400">
              No workout days yet. Add your first day and enter sets.
            </p>
            <button
              type="button"
              onClick={onOpenAddDay}
              className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Day &amp; Sets</span>
            </button>
          </div>
        )}
      </article>

      {/* Nutrition & Diet Review */}
      <article className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-slate-50">
            Nutrition & Diet Review
          </h3>
          <span className="text-xs text-slate-400">
            Daily coaching estimates
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-slate-800/80 py-4 sm:grid-cols-5">
          <div>
            <dt className="text-[11px] text-slate-400">Calories</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
              {result.nutrition.targets.calories}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-slate-400">Protein</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-sky-300 tabular-nums">
              {result.nutrition.targets.protein}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-slate-400">Carbs</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
              {result.nutrition.targets.carbs}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-slate-400">Fats</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
              {result.nutrition.targets.fats}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-slate-400">Hydration</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
              {result.nutrition.targets.hydration}
            </dd>
          </div>
        </dl>

        {result.nutrition.mealReview && (
          <div className="mt-5 border-b border-slate-800/80 pb-5">
            <h4 className="text-xs font-semibold text-slate-200">
              Meal Photo Estimate
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              {result.nutrition.mealReview.summary}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-xs text-slate-300 tabular-nums">
              <span>{result.nutrition.mealReview.estimatedCalories}</span>
              <span className="text-slate-600">·</span>
              <span>Protein {result.nutrition.mealReview.estimatedProtein}</span>
              <span className="text-slate-600">·</span>
              <span>Carbs {result.nutrition.mealReview.estimatedCarbs}</span>
              <span className="text-slate-600">·</span>
              <span>Fats {result.nutrition.mealReview.estimatedFats}</span>
            </div>
            {result.nutrition.mealReview.swaps.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-slate-400">
                {result.nutrition.mealReview.swaps.map((swap, i) => (
                  <li key={i}>— {swap}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {result.nutrition.timingTips.length > 0 && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold text-slate-200">
              Timing & Habit Tips
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-400">
              {result.nutrition.timingTips.map((tip, i) => (
                <li key={i}>— {tip}</li>
              ))}
            </ul>
          </div>
        )}
      </article>

      {/* Action Steps & Follow-up */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <article className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
          <h3 className="font-display text-lg font-semibold text-slate-50">
            This Week&apos;s Action Steps
          </h3>
          <ul className="mt-3 divide-y divide-slate-800/60">
            {result.nextSteps.map((step, i) => {
              const done = Boolean(checkedSteps[i]);
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => toggleStep(i)}
                    className="flex w-full min-h-[44px] items-start gap-3 py-2.5 text-left transition-colors hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 transition-colors ${
                        done ? 'text-emerald-400' : 'text-slate-600'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`text-xs leading-relaxed ${
                        done ? 'text-slate-500 line-through' : 'text-slate-300'
                      }`}
                    >
                      {step}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </article>

        <article className="no-print flex flex-col rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
          <h3 className="font-display text-lg font-semibold text-slate-50">
            Ask a Follow-up
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Request exercise swaps, equipment alternatives, or quick adjustments.
          </p>

          <div className="mt-4 flex-1 space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {followUpMessages.length === 0 ? (
              <p className="text-xs italic text-slate-500">
                Try: &ldquo;Swap squats for a knee-friendly option&rdquo; or
                &ldquo;How do I shorten Day 1 to 30 minutes?&rdquo;
              </p>
            ) : (
              followUpMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-6 bg-sky-400/15 text-sky-100'
                      : 'mr-4 bg-slate-900/90 text-slate-300'
                  }`}
                >
                  {msg.text}
                </div>
              ))
            )}
          </div>

          {followUpError && (
            <p role="alert" className="mt-2 text-xs text-rose-400">
              {followUpError}
            </p>
          )}

          <form onSubmit={(e) => void handleAskFollowUp(e)} className="mt-4 flex gap-2">
            <input
              type="text"
              value={followUpInput}
              onChange={(e) => setFollowUpInput(e.target.value)}
              placeholder="Ask about your plan..."
              maxLength={500}
              className="h-11 flex-1 rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
            <button
              type="submit"
              disabled={!followUpInput.trim() || isAsking}
              aria-label="Send follow-up question"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-400 text-slate-950 transition-colors hover:bg-sky-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
            >
              {isAsking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </article>
      </div>
    </div>
  );
}
