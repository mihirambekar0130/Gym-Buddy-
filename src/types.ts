export type AnalysisFocus =
  | 'Physique & Form'
  | 'Meal & Macros'
  | 'Equipment & Space'
  | 'General Check-in';

export type FitnessGoal =
  | 'Fat Loss'
  | 'Muscle Gain'
  | 'Strength'
  | 'Mobility & Recovery'
  | 'Endurance';

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SafetyStatus = 'Standard' | 'Modify Load' | 'Consult Clinician';

export interface SetLogEntry {
  setNumber: number;
  weight: string;
  reps: string;
  completed: boolean;
}

export interface ExerciseItem {
  name: string;
  sets: string;
  reps: string;
  rest: string;
  cue: string;
  weight?: string;
  setLogs?: SetLogEntry[];
}

export interface WorkoutDay {
  day: string;
  focus: string;
  durationMinutes: number;
  intensity: string;
  exercises: ExerciseItem[];
}

export interface MacroTarget {
  calories: string;
  protein: string;
  carbs: string;
  fats: string;
  hydration: string;
}

export interface MealReview {
  summary: string;
  estimatedCalories: string;
  estimatedProtein: string;
  estimatedCarbs: string;
  estimatedFats: string;
  swaps: string[];
}

export interface AnalysisResult {
  headline: string;
  detectedSubject: string;
  summary: string;
  visualObservations: string[];
  safety: {
    status: SafetyStatus;
    summary: string;
    modifications: string[];
    redFlags: string[];
    warmupChecklist: string[];
  };
  workoutSchedule: WorkoutDay[];
  nutrition: {
    targets: MacroTarget;
    mealReview: MealReview | null;
    timingTips: string[];
  };
  nextSteps: string[];
}

export interface SavedCheckIn {
  id: string;
  createdAt: string;
  thumbnailDataUrl: string;
  sourceType?: 'photo' | 'manual';
  focus: AnalysisFocus;
  goal: FitnessGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  notes: string;
  result: AnalysisResult;
}

export interface FollowUpMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
}

export interface ActivePlan {
  savedAt: string;
  sourceCheckInId: string;
  goal: FitnessGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  headline: string;
  schedule: WorkoutDay[];
  nutritionTargets: MacroTarget;
  completedDays: string[];
}
