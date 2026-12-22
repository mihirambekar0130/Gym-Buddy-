import { useState } from 'react';
import { Header, type AppView } from './components/Header';
import { CheckInForm, type DraftScheduleEntry } from './components/CheckInForm';
import { AnalysisReport } from './components/AnalysisReport';
import { WelcomeShowcase, type SamplePreset } from './components/WelcomeShowcase';
import { CameraModal } from './components/CameraModal';
import {
  SetScheduleModal,
  type SetScheduleSavePayload,
} from './components/SetScheduleModal';
import { PlanView } from './components/PlanView';
import { HistoryView } from './components/HistoryView';
import { SafetyGuideView } from './components/SafetyGuideView';
import type {
  ActivePlan,
  AnalysisFocus,
  AnalysisResult,
  ExerciseItem,
  ExperienceLevel,
  FitnessGoal,
  SavedCheckIn,
  SetLogEntry,
  WorkoutDay,
} from './types';
import { prepareImageFromUrl, type PreparedImage } from './utils/image';
import {
  clearActivePlan,
  deleteHistoryItem,
  loadActivePlan,
  loadHistory,
  saveActivePlan,
  saveCheckInToHistory,
} from './utils/storage';

const DEFAULT_DRAFT_SCHEDULE: DraftScheduleEntry = {
  dayLabel: 'Day 1 (Mon)',
  focus: 'Full Body Strength',
  durationMinutes: 45,
  exercises: [
    { name: '', sets: '3', reps: '10', rest: '60s', weight: '', cue: '' },
  ],
};

function createManualResult(
  days: WorkoutDay[],
  goal: FitnessGoal,
  experience: ExperienceLevel,
  notes: string
): AnalysisResult {
  const firstDay = days[0];
  return {
    headline: firstDay ? `${firstDay.day} — ${firstDay.focus}` : `${goal} Schedule`,
    detectedSubject: 'Custom sets & schedule entry',
    summary: notes
      ? `Manual check-in logged for ${goal} (${experience}). Notes: ${notes}`
      : `Manual workout schedule and set log saved for ${goal} (${experience}).`,
    visualObservations: [
      `${days.length} training day(s) configured with custom sets and reps.`,
      'You can attach a photo at any time for visual form or meal feedback.',
    ],
    safety: {
      status: 'Standard',
      summary:
        'Use controlled tempo on every working set and stop immediately if you experience sharp or radiating pain.',
      modifications: [
        'Lower load by 10–15% if technique breaks down on final reps.',
        'Use shorter range of motion or neutral grips if a joint feels tight.',
      ],
      redFlags: [
        'Sharp, pinching, or sudden joint pain during a movement.',
        'Numbness, tingling, dizziness, or chest tightness.',
      ],
      warmupChecklist: [
        '5 minutes of light cardio to elevate temperature.',
        '2 light ramp-up sets of your first primary exercise.',
      ],
    },
    workoutSchedule: days,
    nutrition: {
      targets: {
        calories: 'Based on bodyweight & activity',
        protein: '1.6-2.0 g/kg daily',
        carbs: 'Moderate around workouts',
        fats: '0.6-0.9 g/kg daily',
        hydration: '2.5-3.0 L daily',
      },
      mealReview: null,
      timingTips: [
        'Include 25–40 g protein within a few hours of finishing training.',
        'Stay hydrated before and during sessions.',
      ],
    },
    nextSteps: [
      'Record actual weights and completed reps in the Plan tab.',
      'Progress load gradually once all target reps feel controlled.',
      'Upload a form or meal photo anytime for personalized coaching notes.',
    ],
  };
}

function formatCustomScheduleForApi(entry: DraftScheduleEntry): string {
  const valid = entry.exercises.filter((ex) => ex.name.trim().length > 0);
  if (valid.length === 0) return '';
  const lines = valid.map(
    (ex) =>
      `- ${ex.name.trim()}: ${ex.sets || '3'} sets x ${ex.reps || '10'} reps${
        ex.weight ? ` @ ${ex.weight}` : ''
      }, rest ${ex.rest || '60s'}`
  );
  return `${entry.dayLabel || 'Day 1'} (${entry.focus || 'General'}, ${entry.durationMinutes} min):\n${lines.join('\n')}`;
}

function ReportSkeleton() {
  return (
    <div
      aria-live="polite"
      aria-label="Analyzing your check-in"
      className="space-y-6 animate-pulse"
    >
      <div className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
        <div className="h-3 w-48 rounded bg-slate-800" />
        <div className="mt-3 h-7 w-3/4 rounded bg-slate-800" />
        <div className="mt-4 space-y-2">
          <div className="h-3.5 w-full rounded bg-slate-800/80" />
          <div className="h-3.5 w-5/6 rounded bg-slate-800/80" />
        </div>
      </div>
      <div className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
        <div className="h-5 w-44 rounded bg-slate-800" />
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="h-20 rounded-xl bg-slate-800/70" />
          <div className="h-20 rounded-xl bg-slate-800/70" />
          <div className="h-20 rounded-xl bg-slate-800/70" />
        </div>
      </div>
      <div className="rounded-2xl border border-slate-800/80 bg-[#111A2C] p-6">
        <div className="h-5 w-52 rounded bg-slate-800" />
        <div className="mt-4 space-y-3">
          <div className="h-10 w-full rounded-lg bg-slate-800/60" />
          <div className="h-10 w-full rounded-lg bg-slate-800/60" />
          <div className="h-10 w-full rounded-lg bg-slate-800/60" />
        </div>
      </div>
    </div>
  );
}

interface ModalConfig {
  isOpen: boolean;
  title: string;
  target: 'plan' | 'report' | 'checkin';
  initialDay: WorkoutDay | null;
  editDayIndex?: number;
  initialExercise: Partial<ExerciseItem> | null;
  showPhotoSwitch: boolean;
}

const CLOSED_MODAL: ModalConfig = {
  isOpen: false,
  title: 'Log Sets & Schedule',
  target: 'checkin',
  initialDay: null,
  editDayIndex: undefined,
  initialExercise: null,
  showPhotoSwitch: true,
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('analyze');

  // Check-in form state
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [focus, setFocus] = useState<AnalysisFocus>('Physique & Form');
  const [goal, setGoal] = useState<FitnessGoal>('Fat Loss');
  const [experience, setExperience] = useState<ExperienceLevel>('Beginner');
  const [daysPerWeek, setDaysPerWeek] = useState<number>(4);
  const [notes, setNotes] = useState('');
  const [draftSchedule, setDraftSchedule] = useState<DraftScheduleEntry>(
    DEFAULT_DRAFT_SCHEDULE
  );

  // Async & report state
  const [isLoading, setIsLoading] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [currentReport, setCurrentReport] = useState<SavedCheckIn | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scheduleModal, setScheduleModal] = useState<ModalConfig>(CLOSED_MODAL);

  // Persisted history & active plan
  const [history, setHistory] = useState<SavedCheckIn[]>(() => loadHistory());
  const [activePlan, setActivePlan] = useState<ActivePlan | null>(() =>
    loadActivePlan()
  );

  function openNewCheckInModal() {
    const nextIdx = (activePlan?.schedule.length ?? 0) + 1;
    setScheduleModal({
      isOpen: true,
      title: 'New Check-in — Sets & Schedule',
      target: 'checkin',
      initialDay: null,
      editDayIndex: undefined,
      initialExercise: null,
      showPhotoSwitch: true,
    });
    if (!draftSchedule.dayLabel) {
      setDraftSchedule((prev) => ({ ...prev, dayLabel: `Day ${nextIdx}` }));
    }
  }

  function openPlanAddDayModal() {
    setScheduleModal({
      isOpen: true,
      title: 'Add Workout Day & Sets',
      target: 'plan',
      initialDay: null,
      editDayIndex: undefined,
      initialExercise: null,
      showPhotoSwitch: false,
    });
  }

  function openPlanEditDayModal(day: WorkoutDay, dayIndex: number) {
    setScheduleModal({
      isOpen: true,
      title: `Edit ${day.day}`,
      target: 'plan',
      initialDay: day,
      editDayIndex: dayIndex,
      initialExercise: null,
      showPhotoSwitch: false,
    });
  }

  function openReportAddDayModal() {
    setScheduleModal({
      isOpen: true,
      title: 'Add Day to Schedule',
      target: 'report',
      initialDay: null,
      editDayIndex: undefined,
      initialExercise: null,
      showPhotoSwitch: false,
    });
  }

  function openReportEditDayModal(day: WorkoutDay, dayIndex: number) {
    setScheduleModal({
      isOpen: true,
      title: `Edit ${day.day}`,
      target: 'report',
      initialDay: day,
      editDayIndex: dayIndex,
      initialExercise: null,
      showPhotoSwitch: false,
    });
  }

  function openAddExerciseFromSafety(exercise: Partial<ExerciseItem>) {
    setScheduleModal({
      isOpen: true,
      title: `Add ${exercise.name ?? 'Exercise'} & Sets`,
      target: 'plan',
      initialDay: null,
      editDayIndex: undefined,
      initialExercise: exercise,
      showPhotoSwitch: false,
    });
  }

  function handleSaveScheduleModal(payload: SetScheduleSavePayload) {
    const { day, goal: savedGoal, experience: savedExp, notes: savedNotes, editDayIndex } = payload;

    if (scheduleModal.target === 'report' && currentReport) {
      const prevSchedule = currentReport.result.workoutSchedule;
      const nextSchedule =
        typeof editDayIndex === 'number'
          ? prevSchedule.map((d, i) => (i === editDayIndex ? day : d))
          : [...prevSchedule, day];
      updateReportSchedule(nextSchedule);
      return;
    }

    if (scheduleModal.target === 'plan') {
      const currentSchedule = activePlan?.schedule ?? [];
      const nextSchedule =
        typeof editDayIndex === 'number'
          ? currentSchedule.map((d, i) => (i === editDayIndex ? day : d))
          : [...currentSchedule, day];
      const nextPlan: ActivePlan = {
        savedAt: new Date().toISOString(),
        sourceCheckInId: activePlan?.sourceCheckInId ?? `manual-${Date.now()}`,
        goal: activePlan?.goal ?? savedGoal,
        experience: activePlan?.experience ?? savedExp,
        daysPerWeek: nextSchedule.length,
        headline: activePlan?.headline ?? `${savedGoal} Custom Schedule`,
        schedule: nextSchedule,
        nutritionTargets: activePlan?.nutritionTargets ?? {
          calories: 'Based on bodyweight & activity',
          protein: '1.6-2.0 g/kg daily',
          carbs: 'Moderate around workouts',
          fats: '0.6-0.9 g/kg daily',
          hydration: '2.5-3.0 L daily',
        },
        completedDays: activePlan?.completedDays ?? [],
      };
      saveActivePlan(nextPlan);
      setActivePlan(nextPlan);

      // Also save into check-in history when adding from safety/quick log
      if (typeof editDayIndex !== 'number') {
        const manualCheckIn: SavedCheckIn = {
          id: `ci-${Date.now()}`,
          createdAt: new Date().toISOString(),
          thumbnailDataUrl: '',
          sourceType: 'manual',
          focus: 'General Check-in',
          goal: savedGoal,
          experience: savedExp,
          daysPerWeek: nextSchedule.length,
          notes: savedNotes,
          result: createManualResult([day], savedGoal, savedExp, savedNotes),
        };
        setHistory(saveCheckInToHistory(manualCheckIn));
      }
      setActiveView('plan');
      return;
    }

    // Target === 'checkin': add to Active Plan AND open as active report in History
    const existingSchedule = activePlan?.schedule ?? [];
    const nextSchedule = [...existingSchedule, day];
    const manualCheckIn: SavedCheckIn = {
      id: `ci-${Date.now()}`,
      createdAt: new Date().toISOString(),
      thumbnailDataUrl: '',
      sourceType: 'manual',
      focus,
      goal: savedGoal,
      experience: savedExp,
      daysPerWeek: nextSchedule.length,
      notes: savedNotes,
      result: createManualResult([day], savedGoal, savedExp, savedNotes),
    };
    const nextPlan: ActivePlan = {
      savedAt: new Date().toISOString(),
      sourceCheckInId: manualCheckIn.id,
      goal: savedGoal,
      experience: savedExp,
      daysPerWeek: nextSchedule.length,
      headline: activePlan?.headline ?? `${savedGoal} Schedule`,
      schedule: nextSchedule,
      nutritionTargets: activePlan?.nutritionTargets ?? manualCheckIn.result.nutrition.targets,
      completedDays: activePlan?.completedDays ?? [],
    };
    saveActivePlan(nextPlan);
    setActivePlan(nextPlan);
    setHistory(saveCheckInToHistory(manualCheckIn));
    setCurrentReport(manualCheckIn);
    setGoal(savedGoal);
    setExperience(savedExp);
    setActiveView('analyze');
  }

  function handleSaveManualFromForm() {
    const cleanedExercises = draftSchedule.exercises
      .filter((ex) => ex.name.trim().length > 0)
      .map((ex) => ({
        ...ex,
        name: ex.name.trim(),
        sets: ex.sets.trim() || '3',
        reps: ex.reps.trim() || '10',
        rest: ex.rest.trim() || '60s',
        weight: ex.weight?.trim() || '',
        cue: ex.cue.trim() || 'Controlled tempo with steady breathing.',
      }));

    if (cleanedExercises.length === 0) {
      setError('Add at least one exercise before saving sets and schedule.');
      return;
    }

    const day: WorkoutDay = {
      day: draftSchedule.dayLabel.trim() || 'Day 1',
      focus: draftSchedule.focus.trim() || 'Training Session',
      durationMinutes: draftSchedule.durationMinutes || 45,
      intensity: 'Moderate (RPE 7)',
      exercises: cleanedExercises,
    };

    const manualCheckIn: SavedCheckIn = {
      id: `ci-${Date.now()}`,
      createdAt: new Date().toISOString(),
      thumbnailDataUrl: image?.thumbnailDataUrl ?? '',
      sourceType: 'manual',
      focus,
      goal,
      experience,
      daysPerWeek,
      notes: notes.trim(),
      result: createManualResult([day], goal, experience, notes.trim()),
    };

    setCurrentReport(manualCheckIn);
    setHistory(saveCheckInToHistory(manualCheckIn));
    setError('');
  }

  function updateReportSchedule(nextSchedule: WorkoutDay[]) {
    if (!currentReport) return;
    const updatedReport: SavedCheckIn = {
      ...currentReport,
      result: {
        ...currentReport.result,
        workoutSchedule: nextSchedule,
      },
    };
    setCurrentReport(updatedReport);
    setHistory(saveCheckInToHistory(updatedReport));

    if (activePlan?.sourceCheckInId === currentReport.id) {
      const updatedPlan: ActivePlan = {
        ...activePlan,
        daysPerWeek: nextSchedule.length,
        schedule: nextSchedule,
      };
      saveActivePlan(updatedPlan);
      setActivePlan(updatedPlan);
    }
  }

  async function handleLoadSample(preset: SamplePreset) {
    setLoadingSampleId(preset.id);
    setError('');
    try {
      const prepared = await prepareImageFromUrl(preset.imageUrl);
      setImage(prepared);
      setFocus(preset.focus);
      setGoal(preset.goal);
      setNotes(preset.notes);
      if (preset.id === 'goblet-squat') {
        setDraftSchedule({
          dayLabel: 'Day 1 (Mon)',
          focus: 'Lower Body & Core',
          durationMinutes: 40,
          exercises: [
            {
              name: 'Goblet Squat',
              sets: '3',
              reps: '10',
              rest: '75s',
              weight: '16 kg',
              cue: 'Keep torso upright and drive evenly through midfoot.',
            },
            {
              name: 'Dumbbell Romanian Deadlift',
              sets: '3',
              reps: '12',
              rest: '75s',
              weight: '14 kg',
              cue: 'Soft knees, push hips back steadily.',
            },
          ],
        });
      }
      setCurrentReport(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load sample photo.'
      );
    } finally {
      setLoadingSampleId(null);
    }
  }

  async function handleAnalyze() {
    if (!image || isLoading) return;
    setIsLoading(true);
    setError('');

    try {
      const customScheduleText = formatCustomScheduleForApi(draftSchedule);
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: image.base64,
          mimeType: image.mimeType,
          focus,
          goal,
          experience,
          daysPerWeek,
          notes,
          customSchedule: customScheduleText,
        }),
      });

      const payload = (await res.json()) as {
        result?: AnalysisResult;
        error?: string;
      };

      if (!res.ok || !payload.result) {
        throw new Error(
          payload.error || 'Could not complete analysis. Please try again.'
        );
      }

      const checkIn: SavedCheckIn = {
        id: `ci-${Date.now()}`,
        createdAt: new Date().toISOString(),
        thumbnailDataUrl: image.thumbnailDataUrl,
        sourceType: 'photo',
        focus,
        goal,
        experience,
        daysPerWeek,
        notes: notes.trim(),
        result: payload.result,
      };

      setCurrentReport(checkIn);
      setHistory(saveCheckInToHistory(checkIn));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unexpected error occurred.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSaveToPlan(checkIn: SavedCheckIn) {
    const plan: ActivePlan = {
      savedAt: new Date().toISOString(),
      sourceCheckInId: checkIn.id,
      goal: checkIn.goal,
      experience: checkIn.experience,
      daysPerWeek: checkIn.result.workoutSchedule.length || checkIn.daysPerWeek,
      headline: checkIn.result.headline,
      schedule: checkIn.result.workoutSchedule,
      nutritionTargets: checkIn.result.nutrition.targets,
      completedDays: [],
    };
    saveActivePlan(plan);
    setActivePlan(plan);
  }

  function handleToggleDayComplete(dayLabel: string) {
    if (!activePlan) return;
    const exists = activePlan.completedDays.includes(dayLabel);
    const completedDays = exists
      ? activePlan.completedDays.filter((d) => d !== dayLabel)
      : [...activePlan.completedDays, dayLabel];
    const updated = { ...activePlan, completedDays };
    saveActivePlan(updated);
    setActivePlan(updated);
  }

  function handleUpdatePlanSetLogs(
    dayIndex: number,
    exerciseIndex: number,
    nextLogs: SetLogEntry[]
  ) {
    if (!activePlan) return;
    const nextSchedule = activePlan.schedule.map((day, dIdx) => {
      if (dIdx !== dayIndex) return day;
      return {
        ...day,
        exercises: day.exercises.map((ex, eIdx) =>
          eIdx === exerciseIndex
            ? {
                ...ex,
                sets: String(nextLogs.length),
                setLogs: nextLogs,
              }
            : ex
        ),
      };
    });
    const updated = { ...activePlan, schedule: nextSchedule };
    saveActivePlan(updated);
    setActivePlan(updated);
  }

  function handleDeletePlanDay(dayIndex: number) {
    if (!activePlan) return;
    const removed = activePlan.schedule[dayIndex];
    const nextSchedule = activePlan.schedule.filter((_, i) => i !== dayIndex);
    const updated: ActivePlan = {
      ...activePlan,
      daysPerWeek: nextSchedule.length,
      schedule: nextSchedule,
      completedDays: removed
        ? activePlan.completedDays.filter((d) => d !== removed.day)
        : activePlan.completedDays,
    };
    saveActivePlan(updated);
    setActivePlan(updated);
  }

  function handleResetWeek() {
    if (!activePlan) return;
    const updated = { ...activePlan, completedDays: [] };
    saveActivePlan(updated);
    setActivePlan(updated);
  }

  function handleDeletePlan() {
    clearActivePlan();
    setActivePlan(null);
  }

  function handleOpenHistoryItem(item: SavedCheckIn) {
    setCurrentReport(item);
    setFocus(item.focus);
    setGoal(item.goal);
    setExperience(item.experience);
    setDaysPerWeek(item.daysPerWeek);
    setNotes(item.notes);
    setActiveView('analyze');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDeleteHistoryItem(id: string) {
    const next = deleteHistoryItem(id);
    setHistory(next);
    if (currentReport?.id === id) {
      setCurrentReport(null);
    }
  }

  const isCurrentSaved = Boolean(
    currentReport && activePlan?.sourceCheckInId === currentReport.id
  );

  const nextDayLabel =
    scheduleModal.target === 'report' && currentReport
      ? `Day ${currentReport.result.workoutSchedule.length + 1}`
      : `Day ${(activePlan?.schedule.length ?? 0) + 1}`;

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        onNewCheckIn={openNewCheckInModal}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-8 md:pb-12 lg:px-8">
        {activeView === 'analyze' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="no-print lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20">
              <CheckInForm
                image={image}
                focus={focus}
                goal={goal}
                experience={experience}
                daysPerWeek={daysPerWeek}
                notes={notes}
                customSchedule={draftSchedule}
                isLoading={isLoading}
                error={error}
                onImageChange={setImage}
                onFocusChange={setFocus}
                onGoalChange={setGoal}
                onExperienceChange={setExperience}
                onDaysChange={setDaysPerWeek}
                onNotesChange={setNotes}
                onCustomScheduleChange={setDraftSchedule}
                onOpenCamera={() => setCameraOpen(true)}
                onOpenFullScheduleModal={openNewCheckInModal}
                onSubmit={() => void handleAnalyze()}
                onSaveManualEntry={handleSaveManualFromForm}
                onClearError={() => setError('')}
              />
            </div>

            <div className="lg:col-span-7 xl:col-span-8 min-w-0">
              {isLoading ? (
                <ReportSkeleton />
              ) : currentReport ? (
                <AnalysisReport
                  key={currentReport.id}
                  result={currentReport.result}
                  focus={currentReport.focus}
                  goal={currentReport.goal}
                  experience={currentReport.experience}
                  daysPerWeek={currentReport.daysPerWeek}
                  createdAt={currentReport.createdAt}
                  isSavedToPlan={isCurrentSaved}
                  onSaveToPlan={() => handleSaveToPlan(currentReport)}
                  onUpdateSchedule={updateReportSchedule}
                  onOpenAddDay={openReportAddDayModal}
                  onOpenEditDay={openReportEditDayModal}
                />
              ) : (
                <WelcomeShowcase
                  onLoadSample={(preset) => void handleLoadSample(preset)}
                  onOpenScheduleModal={openNewCheckInModal}
                  onSelectMealFocus={() => {
                    setFocus('Meal & Macros');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenSafety={() => setActiveView('safety')}
                  loadingSampleId={loadingSampleId}
                />
              )}
            </div>
          </div>
        )}

        {activeView === 'plan' && (
          <PlanView
            plan={activePlan}
            onToggleDayComplete={handleToggleDayComplete}
            onResetWeek={handleResetWeek}
            onDeletePlan={handleDeletePlan}
            onStartAnalyze={() => setActiveView('analyze')}
            onOpenAddDay={openPlanAddDayModal}
            onOpenEditDay={openPlanEditDayModal}
            onDeleteDay={handleDeletePlanDay}
            onUpdateSetLogs={handleUpdatePlanSetLogs}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            items={history}
            onOpenItem={handleOpenHistoryItem}
            onDeleteItem={handleDeleteHistoryItem}
            onStartAnalyze={() => setActiveView('analyze')}
            onOpenLogSets={openNewCheckInModal}
          />
        )}

        {activeView === 'safety' && (
          <SafetyGuideView
            onAddExerciseToSchedule={openAddExerciseFromSafety}
            onOpenLogSets={openNewCheckInModal}
          />
        )}
      </main>

      <footer className="no-print hidden md:block border-t border-slate-800/70 py-5">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>GymBuddy · Visual fitness and nutrition check-in studio</span>
          <span>Check-in history and sets stay stored locally in your browser</span>
        </div>
      </footer>

      <CameraModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(prepared) => {
          setImage(prepared);
          setError('');
        }}
        onFallbackToFilePicker={() => {
          const el = document.getElementById('gymbuddy-file-input');
          el?.click();
        }}
      />

      <SetScheduleModal
        isOpen={scheduleModal.isOpen}
        title={scheduleModal.title}
        initialDay={scheduleModal.initialDay}
        editDayIndex={scheduleModal.editDayIndex}
        initialExercise={scheduleModal.initialExercise}
        initialGoal={goal}
        initialExperience={experience}
        initialDayLabel={nextDayLabel}
        showPhotoSwitch={scheduleModal.showPhotoSwitch}
        onClose={() => setScheduleModal(CLOSED_MODAL)}
        onSave={handleSaveScheduleModal}
        onSwitchToPhoto={() => {
          setCurrentReport(null);
          setActiveView('analyze');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
