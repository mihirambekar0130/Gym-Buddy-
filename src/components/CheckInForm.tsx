import { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AnalysisFocus,
  ExerciseItem,
  ExperienceLevel,
  FitnessGoal,
} from '../types';
import { prepareImageFile, type PreparedImage } from '../utils/image';

const FOCUS_OPTIONS: AnalysisFocus[] = [
  'Physique & Form',
  'Meal & Macros',
  'Equipment & Space',
  'General Check-in',
];

const GOAL_OPTIONS: FitnessGoal[] = [
  'Fat Loss',
  'Muscle Gain',
  'Strength',
  'Mobility & Recovery',
  'Endurance',
];

const EXPERIENCE_OPTIONS: ExperienceLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

const DAYS_OPTIONS = [2, 3, 4, 5, 6];

export interface DraftScheduleEntry {
  dayLabel: string;
  focus: string;
  durationMinutes: number;
  exercises: ExerciseItem[];
}

interface CheckInFormProps {
  image: PreparedImage | null;
  focus: AnalysisFocus;
  goal: FitnessGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  notes: string;
  customSchedule: DraftScheduleEntry;
  isLoading: boolean;
  error: string;
  onImageChange: (image: PreparedImage | null) => void;
  onFocusChange: (focus: AnalysisFocus) => void;
  onGoalChange: (goal: FitnessGoal) => void;
  onExperienceChange: (experience: ExperienceLevel) => void;
  onDaysChange: (days: number) => void;
  onNotesChange: (notes: string) => void;
  onCustomScheduleChange: (entry: DraftScheduleEntry) => void;
  onOpenCamera: () => void;
  onOpenFullScheduleModal: () => void;
  onSubmit: () => void;
  onSaveManualEntry: () => void;
  onClearError: () => void;
}

export function CheckInForm({
  image,
  focus,
  goal,
  experience,
  daysPerWeek,
  notes,
  customSchedule,
  isLoading,
  error,
  onImageChange,
  onFocusChange,
  onGoalChange,
  onExperienceChange,
  onDaysChange,
  onNotesChange,
  onCustomScheduleChange,
  onOpenCamera,
  onOpenFullScheduleModal,
  onSubmit,
  onSaveManualEntry,
  onClearError,
}: CheckInFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showSetsEditor, setShowSetsEditor] = useState(true);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploadError('');
    onClearError();
    try {
      const prepared = await prepareImageFile(file);
      onImageChange(prepared);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to load image.'
      );
    }
  }

  function addExercise() {
    onCustomScheduleChange({
      ...customSchedule,
      exercises: [
        ...customSchedule.exercises,
        { name: '', sets: '3', reps: '10', rest: '60s', weight: '', cue: '' },
      ],
    });
  }

  function updateExercise(
    index: number,
    field: keyof ExerciseItem,
    value: string
  ) {
    onCustomScheduleChange({
      ...customSchedule,
      exercises: customSchedule.exercises.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    });
  }

  function removeExercise(index: number) {
    onCustomScheduleChange({
      ...customSchedule,
      exercises:
        customSchedule.exercises.length <= 1
          ? [{ name: '', sets: '3', reps: '10', rest: '60s', weight: '', cue: '' }]
          : customSchedule.exercises.filter((_, idx) => idx !== index),
    });
  }

  const hasEnteredExercise = customSchedule.exercises.some(
    (ex) => ex.name.trim().length > 0
  );

  return (
    <section
      aria-label="Check-in details"
      className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-5 sm:p-6"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-slate-50">
            Check-in Setup
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Add a photo, log your sets and schedule, or both.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFullScheduleModal}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-700 px-2.5 text-[11px] font-medium text-sky-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quick Log</span>
        </button>
      </div>

      {/* Photo Upload / Dropzone */}
      <div className="space-y-3">
        <input
          ref={fileInputRef}
          id="gymbuddy-file-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {image ? (
          <div className="relative overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950">
            <img
              src={image.dataUrl}
              alt="Selected check-in photo preview"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent px-3.5 pb-3 pt-8">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 text-xs font-medium text-slate-100 border border-slate-700 transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                onClick={() => onImageChange(null)}
                aria-label="Remove photo"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 text-xs font-medium text-rose-300 border border-slate-700 transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleFile(e.dataTransfer.files?.[0]);
            }}
            className={`flex aspect-[16/10] flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center transition-colors ${
              isDragging
                ? 'border-sky-400 bg-sky-400/10'
                : 'border-slate-700 bg-slate-900/50 hover:border-slate-600'
            }`}
          >
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800/80 text-sky-400">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-slate-200">
              Optional photo for visual review
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              JPEG, PNG, or WebP
            </p>
            <div className="mt-4 flex w-full max-w-xs gap-2.5">
              <button
                type="button"
                onClick={onOpenCamera}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-slate-800 px-3 text-xs font-semibold text-slate-100 border border-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Camera</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-slate-800 px-3 text-xs font-semibold text-slate-100 border border-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Gallery</span>
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <p role="alert" className="text-xs text-rose-400">
            {uploadError}
          </p>
        )}
      </div>

      {/* Analysis Focus */}
      <div className="mt-5 space-y-2">
        <label className="block text-xs font-medium text-slate-300">
          Photo Focus
        </label>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-900/80 p-1">
          {FOCUS_OPTIONS.map((option) => {
            const active = focus === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onFocusChange(option)}
                className={`min-h-[38px] rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'bg-[#1D2B44] text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {/* Goal & Experience */}
      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="goal-select"
            className="block text-xs font-medium text-slate-300"
          >
            Primary Goal
          </label>
          <select
            id="goal-select"
            value={goal}
            onChange={(e) => onGoalChange(e.target.value as FitnessGoal)}
            className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          >
            {GOAL_OPTIONS.map((opt) => (
              <option key={opt} value={opt} className="bg-slate-900 text-slate-100">
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="experience-select"
            className="block text-xs font-medium text-slate-300"
          >
            Experience Level
          </label>
          <select
            id="experience-select"
            value={experience}
            onChange={(e) =>
              onExperienceChange(e.target.value as ExperienceLevel)
            }
            className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          >
            {EXPERIENCE_OPTIONS.map((opt) => (
              <option key={opt} value={opt} className="bg-slate-900 text-slate-100">
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Training Frequency */}
      <div className="mt-4 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300">
            Days per Week
          </span>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {daysPerWeek} sessions
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5 rounded-xl bg-slate-900/80 p-1">
          {DAYS_OPTIONS.map((d) => {
            const active = daysPerWeek === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onDaysChange(d)}
                className={`min-h-[38px] rounded-lg font-mono text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'bg-[#1D2B44] text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>

      {/* Schedule & Sets Entry Section inside Check-in */}
      <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/40 p-3.5">
        <button
          type="button"
          onClick={() => setShowSetsEditor((prev) => !prev)}
          className="flex w-full items-center justify-between text-left"
        >
          <div>
            <span className="text-xs font-semibold text-slate-200">
              Schedule & Sets Entry
            </span>
            <p className="text-[11px] text-slate-400">
              Log your day, exercises, sets, reps, and weights
            </p>
          </div>
          {showSetsEditor ? (
            <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {showSetsEditor && (
          <div className="mt-3.5 space-y-3 border-t border-slate-800/80 pt-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="checkin-day-label"
                  className="mb-1 block text-[11px] text-slate-400"
                >
                  Day
                </label>
                <input
                  id="checkin-day-label"
                  type="text"
                  value={customSchedule.dayLabel}
                  onChange={(e) =>
                    onCustomScheduleChange({
                      ...customSchedule,
                      dayLabel: e.target.value,
                    })
                  }
                  placeholder="Day 1 (Mon)"
                  className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="checkin-day-focus"
                  className="mb-1 block text-[11px] text-slate-400"
                >
                  Focus
                </label>
                <input
                  id="checkin-day-focus"
                  type="text"
                  value={customSchedule.focus}
                  onChange={(e) =>
                    onCustomScheduleChange({
                      ...customSchedule,
                      focus: e.target.value,
                    })
                  }
                  placeholder="Lower Body"
                  className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {customSchedule.exercises.map((ex, idx) => (
                <div key={idx} className="space-y-1.5 border-t border-slate-800/60 pt-2.5 first:border-t-0 first:pt-0">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={ex.name}
                      onChange={(e) =>
                        updateExercise(idx, 'name', e.target.value)
                      }
                      placeholder={`Exercise ${idx + 1} (e.g. Goblet Squat)`}
                      className="h-9 flex-1 rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeExercise(idx)}
                      aria-label={`Remove exercise ${idx + 1}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    <input
                      type="text"
                      value={ex.sets}
                      onChange={(e) =>
                        updateExercise(idx, 'sets', e.target.value)
                      }
                      placeholder="Sets"
                      aria-label="Sets"
                      className="h-8 rounded-lg border border-slate-700/80 bg-slate-950/50 px-2 font-mono text-[11px] text-slate-100 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={ex.reps}
                      onChange={(e) =>
                        updateExercise(idx, 'reps', e.target.value)
                      }
                      placeholder="Reps"
                      aria-label="Reps"
                      className="h-8 rounded-lg border border-slate-700/80 bg-slate-950/50 px-2 font-mono text-[11px] text-slate-100 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={ex.weight ?? ''}
                      onChange={(e) =>
                        updateExercise(idx, 'weight', e.target.value)
                      }
                      placeholder="Weight"
                      aria-label="Weight"
                      className="h-8 rounded-lg border border-slate-700/80 bg-slate-950/50 px-2 font-mono text-[11px] text-slate-100 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={ex.rest}
                      onChange={(e) =>
                        updateExercise(idx, 'rest', e.target.value)
                      }
                      placeholder="Rest"
                      aria-label="Rest"
                      className="h-8 rounded-lg border border-slate-700/80 bg-slate-950/50 px-2 font-mono text-[11px] text-slate-100 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addExercise}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-700 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400/60 hover:bg-slate-800/60"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Exercise Row</span>
            </button>
          </div>
        )}
      </div>

      {/* Notes & Discomfort */}
      <div className="mt-4 space-y-1.5">
        <label
          htmlFor="notes-input"
          className="block text-xs font-medium text-slate-300"
        >
          Notes, Symptoms & Discomfort
        </label>
        <textarea
          id="notes-input"
          rows={2}
          maxLength={1500}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Example: Mild right knee tightness on deep squats, 40 min available."
          className="w-full resize-none rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Action Buttons: Analyze with photo OR save manual sets & schedule */}
      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          disabled={!image || isLoading}
          onClick={onSubmit}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 text-sm font-semibold text-slate-950 transition-all hover:bg-sky-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111A2C]"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Analyzing Check-in...</span>
            </>
          ) : (
            <span>Analyze Photo with GymBuddy</span>
          )}
        </button>

        <button
          type="button"
          disabled={!hasEnteredExercise}
          onClick={onSaveManualEntry}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-5 text-sm font-semibold text-slate-100 transition-colors hover:border-sky-400/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <span>Save Sets & Schedule</span>
        </button>
      </div>

      <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
        Save sets &amp; schedule directly, or attach a photo for a full review.
      </p>
    </section>
  );
}
