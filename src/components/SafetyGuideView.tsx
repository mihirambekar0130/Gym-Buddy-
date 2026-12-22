import { AlertTriangle, Plus, ShieldCheck } from 'lucide-react';
import type { ExerciseItem } from '../types';

const GUIDELINES = [
  {
    title: '01. Separate soreness from joint pain',
    body: 'Dull muscle soreness that eases after a light warm-up is normal after new training volume. Sharp, pinching, radiating, or one-sided joint pain is a signal to lower load, shorten range of motion, or stop the movement.',
  },
  {
    title: '02. Warm up with intent',
    body: 'Spend 5 to 8 minutes raising heart rate and rehearsing the day’s primary patterns using light loads before working sets. Gradually ramp up resistance instead of jumping directly to your heaviest weight.',
  },
  {
    title: '03. Progress one variable at a time',
    body: 'Increase weight, reps, or weekly sets modestly—typically 2 to 5% load jumps or 1 to 2 added reps per set—while keeping clean tempo and control on the lowering phase.',
  },
  {
    title: '04. Anchor recovery and protein',
    body: 'Pair consistent strength work with 7 to 9 hours of sleep, steady hydration, and balanced protein across meals. High fatigue increases form drift and slows tissue recovery.',
  },
];

const STOP_SIGNALS = [
  'Sharp or sudden pain during a lift, especially in the spine, shoulder, or knee.',
  'Numbness, tingling, or weakness traveling down an arm or leg.',
  'Dizziness, chest tightness, unusual shortness of breath, or lightheadedness.',
  'Noticeable swelling, joint locking, or pain that worsens over 48 hours after training.',
];

const MODIFICATION_TABLE = [
  {
    discomfort: 'Front knee tightness on squats',
    swap: 'Box Squat',
    displaySwap: 'Box squat, heel-elevated split squat, or hip-hinge RDL',
    cue: 'Control the descent and keep midfoot pressure planted.',
  },
  {
    discomfort: 'Lower back fatigue on hinges',
    swap: 'Dumbbell RDL',
    displaySwap: 'Trap bar/dumbbell RDL, hip thrust, or chest-supported row',
    cue: 'Brace ribs gently over pelvis before pulling from the floor.',
  },
  {
    discomfort: 'Shoulder pinch on overhead press',
    swap: 'Landmine Press',
    displaySwap: 'Landmine press, neutral-grip incline press, or cable lateral raise',
    cue: 'Angle elbows slightly forward in the scapular plane.',
  },
  {
    discomfort: 'Wrist strain on push-ups or curls',
    swap: 'Neutral-Grip Dumbbell Curl',
    displaySwap: 'Neutral-grip dumbbell handles or EZ-bar curls',
    cue: 'Stack knuckles directly above wrists with a firm grip.',
  },
];

interface SafetyGuideViewProps {
  onAddExerciseToSchedule: (exercise: Partial<ExerciseItem>) => void;
  onOpenLogSets: () => void;
}

export function SafetyGuideView({
  onAddExerciseToSchedule,
  onOpenLogSets,
}: SafetyGuideViewProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-sky-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold">
                Training Safety Reference
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
              Train consistently without pushing through injury signals.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
              Use these practical guardrails whenever you log discomfort in a
              check-in. Always seek evaluation from a licensed physician or
              physical therapist for persistent or acute symptoms.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogSets}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log Sets &amp; Schedule</span>
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 border-t border-slate-800/80 pt-6 md:grid-cols-2">
          {GUIDELINES.map((item) => (
            <div key={item.title}>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5 text-rose-300">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-50">
              When to stop immediately
            </h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200">
            {STOP_SIGNALS.map((signal, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="font-mono text-xs text-rose-300 tabular-nums mt-0.5">
                  0{i + 1}.
                </span>
                <span>{signal}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-slate-50">
            Common exercise modifications
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400">
                  <th className="py-2.5 pr-3">Reported Discomfort</th>
                  <th className="py-2.5 px-3">Joint-Friendly Option</th>
                  <th className="py-2.5 px-3">Adjustment Cue</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-xs">
                {MODIFICATION_TABLE.map((row) => (
                  <tr key={row.discomfort}>
                    <td className="py-3 pr-3 font-medium text-slate-100">
                      {row.discomfort}
                    </td>
                    <td className="py-3 px-3 text-sky-300">
                      {row.displaySwap}
                    </td>
                    <td className="py-3 px-3 text-slate-400 leading-relaxed">
                      {row.cue}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onAddExerciseToSchedule({
                            name: row.swap,
                            sets: '3',
                            reps: '10',
                            rest: '60s',
                            cue: row.cue,
                          })
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 px-2.5 text-[11px] font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-sky-400/60 hover:text-sky-300"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>Add Sets</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
