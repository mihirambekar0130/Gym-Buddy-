import { useState } from 'react';
import { ArrowUpRight, Dumbbell, Utensils } from 'lucide-react';
import type { AnalysisFocus, FitnessGoal } from '../types';

export const HERO_IMAGE_URL =
  '/src/assets/images/gym_studio_hero_1797952386903.jpg';
export const SAMPLE_FORM_URL =
  '/src/assets/images/sample_training_form_1797952387623.jpg';
export const SAMPLE_MEAL_URL =
  '/src/assets/images/sample_meal_bowl_1797952386678.jpg';

export interface SamplePreset {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  focus: AnalysisFocus;
  goal: FitnessGoal;
  notes: string;
  icon: 'form' | 'meal';
}

const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'goblet-squat',
    title: 'Goblet Squat Form Check',
    subtitle: 'Physique & Form · Fat Loss',
    imageUrl: SAMPLE_FORM_URL,
    focus: 'Physique & Form',
    goal: 'Fat Loss',
    notes:
      'Mild stiffness in right knee during the bottom of deep squats. Training 4 days a week with dumbbells and a bench.',
    icon: 'form',
  },
  {
    id: 'salmon-bowl',
    title: 'Post-Workout Salmon Bowl',
    subtitle: 'Meal & Macros · Muscle Gain',
    imageUrl: SAMPLE_MEAL_URL,
    focus: 'Meal & Macros',
    goal: 'Muscle Gain',
    notes:
      'Post-workout dinner around 7 PM. Trying to hit higher daily protein without feeling overly heavy before sleep.',
    icon: 'meal',
  },
];

interface WelcomeShowcaseProps {
  onLoadSample: (preset: SamplePreset) => void;
  onOpenScheduleModal: () => void;
  onSelectMealFocus: () => void;
  onOpenSafety: () => void;
  loadingSampleId: string | null;
}

export function WelcomeShowcase({
  onLoadSample,
  onOpenScheduleModal,
  onSelectMealFocus,
  onOpenSafety,
  loadingSampleId,
}: WelcomeShowcaseProps) {
  const [heroBroken, setHeroBroken] = useState(false);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#111A2C]">
        <div className="relative aspect-[16/9] w-full bg-slate-900">
          {!heroBroken ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Modern dark strength training studio with squat rack and kettlebells"
              referrerPolicy="no-referrer"
              onError={() => setHeroBroken(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950">
              <Dumbbell className="h-12 w-12 text-slate-600" aria-hidden="true" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
              Turn any gym photo into a clear training plan.
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300">
              Upload a movement check, meal bowl, or home rack setup—or log your
              own sets and schedule directly using the check-in panel.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-800/80 border-t border-slate-800/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <button
            type="button"
            onClick={onOpenScheduleModal}
            className="p-5 text-left transition-colors hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
          >
            <p className="font-mono text-xs text-sky-400 tabular-nums">01</p>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
              Workout Schedule &amp; Sets
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Enter your own days, sets, reps, and weights or generate a plan.
            </p>
          </button>
          <button
            type="button"
            onClick={onSelectMealFocus}
            className="p-5 text-left transition-colors hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
          >
            <p className="font-mono text-xs text-sky-400 tabular-nums">02</p>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
              Diet &amp; Macro Review
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Estimated meal calories and protein plus practical daily targets.
            </p>
          </button>
          <button
            type="button"
            onClick={onOpenSafety}
            className="p-5 text-left transition-colors hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
          >
            <p className="font-mono text-xs text-sky-400 tabular-nums">03</p>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
              Safety Guidance
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Joint-friendly exercise swaps you can add straight to your sets.
            </p>
          </button>
        </div>
      </div>

      {/* Quick sample photos */}
      <div>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Try a sample check-in
          </h2>
          <span className="text-xs text-slate-500">
            Loads photo and notes into the form
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SAMPLE_PRESETS.map((preset) => {
            const isLoading = loadingSampleId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={Boolean(loadingSampleId)}
                onClick={() => onLoadSample(preset)}
                className="group overflow-hidden rounded-2xl border border-slate-800/80 bg-[#111A2C] text-left transition-colors hover:border-slate-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                  <img
                    src={preset.imageUrl}
                    alt={preset.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                </div>
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">{preset.subtitle}</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-100 truncate">
                      {isLoading ? 'Loading photo...' : preset.title}
                    </p>
                  </div>
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800/80 text-slate-300 transition-colors group-hover:bg-sky-400 group-hover:text-slate-950">
                    {preset.icon === 'meal' ? (
                      <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
