import { useEffect, useState } from 'react';
import { Camera, Plus, Trash2, X } from 'lucide-react';
import type {
  ExerciseItem,
  ExperienceLevel,
  FitnessGoal,
  WorkoutDay,
} from '../types';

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

function createEmptyExercise(seed?: Partial<ExerciseItem>): ExerciseItem {
  return {
    name: seed?.name ?? '',
    sets: seed?.sets ?? '3',
    reps: seed?.reps ?? '10',
    rest: seed?.rest ?? '60s',
    weight: seed?.weight ?? '',
    cue: seed?.cue ?? '',
  };
}

export interface SetScheduleSavePayload {
  day: WorkoutDay;
  goal: FitnessGoal;
  experience: ExperienceLevel;
  notes: string;
  editDayIndex?: number;
}

interface SetScheduleModalProps {
  isOpen: boolean;
  title?: string;
  initialDay?: WorkoutDay | null;
  editDayIndex?: number;
  initialExercise?: Partial<ExerciseItem> | null;
  initialGoal?: FitnessGoal;
  initialExperience?: ExperienceLevel;
  initialDayLabel?: string;
  showPhotoSwitch?: boolean;
  onClose: () => void;
  onSave: (payload: SetScheduleSavePayload) => void;
  onSwitchToPhoto?: () => void;
}

export function SetScheduleModal({
  isOpen,
  title = 'Log Sets & Schedule',
  initialDay,
  editDayIndex,
  initialExercise,
  initialGoal = 'Fat Loss',
  initialExperience = 'Beginner',
  initialDayLabel = 'Day 1 (Mon)',
  showPhotoSwitch = true,
  onClose,
  onSave,
  onSwitchToPhoto,
}: SetScheduleModalProps) {
  const [dayLabel, setDayLabel] = useState(initialDayLabel);
  const [focus, setFocus] = useState('Full Body Strength');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [intensity, setIntensity] = useState('Moderate (RPE 7)');
  const [goal, setGoal] = useState<FitnessGoal>(initialGoal);
  const [experience, setExperience] = useState<ExperienceLevel>(initialExperience);
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<ExerciseItem[]>([
    createEmptyExercise(),
  ]);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setValidationError('');
    setGoal(initialGoal);
    setExperience(initialExperience);
    setNotes('');

    if (initialDay) {
      setDayLabel(initialDay.day);
      setFocus(initialDay.focus);
      setDurationMinutes(initialDay.durationMinutes || 45);
      setIntensity(initialDay.intensity || 'Moderate (RPE 7)');
      setExercises(
        initialDay.exercises.length > 0
          ? initialDay.exercises.map((ex) => ({ ...ex }))
          : [createEmptyExercise()]
      );
    } else {
      setDayLabel(initialDayLabel);
      setFocus(
        initialExercise?.name ? 'Joint-Friendly Session' : 'Full Body Strength'
      );
      setDurationMinutes(45);
      setIntensity('Moderate (RPE 7)');
      setExercises([createEmptyExercise(initialExercise ?? undefined)]);
    }
  }, [
    isOpen,
    initialDay,
    initialExercise,
    initialGoal,
    initialExperience,
    initialDayLabel,
  ]);

  if (!isOpen) return null;

  function updateExercise(
    index: number,
    field: keyof ExerciseItem,
    value: string
  ) {
    setExercises((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addExerciseRow() {
    setExercises((prev) => [...prev, createEmptyExercise()]);
  }

  function removeExerciseRow(index: number) {
    setExercises((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedExercises = exercises
      .map((ex) => ({
        ...ex,
        name: ex.name.trim(),
        sets: ex.sets.trim() || '3',
        reps: ex.reps.trim() || '10',
        rest: ex.rest.trim() || '60s',
        weight: ex.weight?.trim() || '',
        cue: ex.cue.trim() || 'Controlled tempo with steady breathing.',
      }))
      .filter((ex) => ex.name.length > 0);

    if (!dayLabel.trim()) {
      setValidationError('Please enter a day label (for example, Day 1 (Mon)).');
      return;
    }

    if (cleanedExercises.length === 0) {
      setValidationError('Add at least one exercise with a name.');
      return;
    }

    const safeDuration =
      Number.isFinite(durationMinutes) && durationMinutes >= 10
        ? Math.min(180, Math.round(durationMinutes))
        : 45;

    onSave({
      day: {
        day: dayLabel.trim(),
        focus: focus.trim() || 'Training Session',
        durationMinutes: safeDuration,
        intensity: intensity.trim() || 'Moderate',
        exercises: cleanedExercises,
      },
      goal,
      experience,
      notes: notes.trim(),
      editDayIndex,
    });
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-800 bg-[#111A2C] sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-50 truncate">
              {title}
            </h2>
            <p className="text-xs text-slate-400">
              Enter your workout day, exercises, sets, reps, and weights.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Optional switch to photo check-in */}
        {showPhotoSwitch && onSwitchToPhoto && (
          <div className="flex items-center gap-1.5 border-b border-slate-800/80 bg-slate-900/50 px-5 py-2.5">
            <span className="inline-flex h-9 items-center rounded-lg bg-[#1D2B44] px-3 text-xs font-semibold text-sky-300">
              Sets & Schedule Entry
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToPhoto();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Photo Check-in</span>
            </button>
          </div>
        )}

        {/* Scrollable Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {/* Schedule Day Details */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="modal-day-label"
                  className="block text-xs font-medium text-slate-300"
                >
                  Schedule Day
                </label>
                <input
                  id="modal-day-label"
                  type="text"
                  value={dayLabel}
                  onChange={(e) => setDayLabel(e.target.value)}
                  placeholder="Day 1 (Mon)"
                  className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="modal-day-focus"
                  className="block text-xs font-medium text-slate-300"
                >
                  Session Focus
                </label>
                <input
                  id="modal-day-focus"
                  type="text"
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="Upper Push, Lower Body, Cardio..."
                  className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="modal-duration"
                  className="block text-xs font-medium text-slate-300"
                >
                  Duration (min)
                </label>
                <input
                  id="modal-duration"
                  type="number"
                  min={10}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 font-mono text-sm text-slate-100 tabular-nums focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="modal-intensity"
                  className="block text-xs font-medium text-slate-300"
                >
                  Intensity Target
                </label>
                <input
                  id="modal-intensity"
                  type="text"
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value)}
                  placeholder="Moderate (RPE 7)"
                  className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                />
              </div>
            </div>

            {/* Goal & Level */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="modal-goal"
                  className="block text-xs font-medium text-slate-300"
                >
                  Goal
                </label>
                <select
                  id="modal-goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value as FitnessGoal)}
                  className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                >
                  {GOAL_OPTIONS.map((g) => (
                    <option key={g} value={g} className="bg-slate-900">
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="modal-exp"
                  className="block text-xs font-medium text-slate-300"
                >
                  Experience Level
                </label>
                <select
                  id="modal-exp"
                  value={experience}
                  onChange={(e) =>
                    setExperience(e.target.value as ExperienceLevel)
                  }
                  className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                >
                  {EXPERIENCE_OPTIONS.map((level) => (
                    <option key={level} value={level} className="bg-slate-900">
                      {level}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Exercises & Sets */}
            <div className="space-y-3 border-t border-slate-800/80 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-200">
                  Exercises & Sets
                </h3>
                <button
                  type="button"
                  onClick={addExerciseRow}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-sky-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Exercise</span>
                </button>
              </div>

              <div className="space-y-3">
                {exercises.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500 tabular-nums w-5 shrink-0">
                        0{idx + 1}
                      </span>
                      <input
                        type="text"
                        value={ex.name}
                        onChange={(e) =>
                          updateExercise(idx, 'name', e.target.value)
                        }
                        placeholder="Exercise name (e.g. Goblet Squat)"
                        className="h-10 flex-1 rounded-lg border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                      />
                      <button
                        type="button"
                        onClick={() => removeExerciseRow(idx)}
                        disabled={exercises.length <= 1}
                        aria-label={`Remove exercise ${idx + 1}`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-300 disabled:opacity-30 disabled:pointer-events-none"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pl-7">
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Sets
                        </label>
                        <input
                          type="text"
                          value={ex.sets}
                          onChange={(e) =>
                            updateExercise(idx, 'sets', e.target.value)
                          }
                          placeholder="3"
                          className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 font-mono text-xs text-slate-100 tabular-nums focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Reps
                        </label>
                        <input
                          type="text"
                          value={ex.reps}
                          onChange={(e) =>
                            updateExercise(idx, 'reps', e.target.value)
                          }
                          placeholder="10-12"
                          className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 font-mono text-xs text-slate-100 tabular-nums focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Weight
                        </label>
                        <input
                          type="text"
                          value={ex.weight ?? ''}
                          onChange={(e) =>
                            updateExercise(idx, 'weight', e.target.value)
                          }
                          placeholder="20 kg"
                          className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Rest
                        </label>
                        <input
                          type="text"
                          value={ex.rest}
                          onChange={(e) =>
                            updateExercise(idx, 'rest', e.target.value)
                          }
                          placeholder="60s"
                          className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 font-mono text-xs text-slate-100 tabular-nums focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="pl-7">
                      <input
                        type="text"
                        value={ex.cue}
                        onChange={(e) =>
                          updateExercise(idx, 'cue', e.target.value)
                        }
                        placeholder="Optional form cue or discomfort note"
                        className="h-9 w-full rounded-lg border border-slate-700/70 bg-slate-950/40 px-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="modal-notes"
                className="block text-xs font-medium text-slate-300"
              >
                Notes or Discomfort (optional)
              </label>
              <textarea
                id="modal-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Energy level, equipment used, or any tightness..."
                className="w-full resize-none rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </div>

            {validationError && (
              <p role="alert" className="text-xs text-rose-400">
                {validationError}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-800 bg-[#0F172A] px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center rounded-lg border border-slate-700 px-4 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-11 items-center rounded-lg bg-sky-400 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300 whitespace-nowrap"
            >
              Save Sets & Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
