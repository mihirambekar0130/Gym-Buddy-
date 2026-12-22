import type { ActivePlan, SavedCheckIn } from '../types';

const HISTORY_KEY = 'gymbuddy_history_v1';
const PLAN_KEY = 'gymbuddy_active_plan_v1';
const MAX_HISTORY_ITEMS = 15;

export function loadHistory(): SavedCheckIn[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCheckInToHistory(item: SavedCheckIn): SavedCheckIn[] {
  const existing = loadHistory().filter((entry) => entry.id !== item.id);
  const next = [item, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // If quota is tight, drop thumbnails on older entries and retry once
    const compact = next.map((entry, idx) =>
      idx > 3 ? { ...entry, thumbnailDataUrl: '' } : entry
    );
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(compact));
      return compact;
    } catch {
      return next;
    }
  }
  return next;
}

export function deleteHistoryItem(id: string): SavedCheckIn[] {
  const next = loadHistory().filter((entry) => entry.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function loadActivePlan(): ActivePlan | null {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActivePlan;
  } catch {
    return null;
  }
}

export function saveActivePlan(plan: ActivePlan): void {
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
  } catch {
    // ignore storage errors
  }
}

export function clearActivePlan(): void {
  try {
    localStorage.removeItem(PLAN_KEY);
  } catch {
    // ignore storage errors
  }
}
