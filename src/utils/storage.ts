import type { SavedExpenseEntry } from '../types/receipt';

const STORAGE_KEY = 'struklens_daily_expenses_v1';

export function loadSavedExpenses(): SavedExpenseEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedExpenseEntry =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof entry.receipt === 'object' &&
        entry.receipt !== null &&
        typeof entry.receipt.id === 'string' &&
        Array.isArray(entry.receipt.items),
    );
  } catch {
    return [];
  }
}

export function saveExpensesToStorage(entries: SavedExpenseEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota / private mode failures
  }
}
