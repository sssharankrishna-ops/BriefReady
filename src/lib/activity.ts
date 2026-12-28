export type ActivityType =
  | 'created'
  | 'analysed'
  | 'edited'
  | 'checklist'
  | 'saved'
  | 'exported'
  | 'copied'
  | 'deleted';

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  detail: string;
  timestamp: string;
}

const ACTIVITY_KEY = 'briefready.activityLog.v1';

export function loadActivityLog(): ActivityEvent[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ActivityEvent[]) : [];
  } catch {
    return [];
  }
}

export function appendActivity(
  type: ActivityType,
  title: string,
  detail: string,
): ActivityEvent[] {
  const event: ActivityEvent = {
    id: `ACT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    type,
    title,
    detail,
    timestamp: new Date().toISOString(),
  };
  const next = [event, ...loadActivityLog()].slice(0, 40);
  try {
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next));
  } catch {
    // Storage quota or privacy mode — keep in-memory state cleanly
  }
  return next;
}

export function clearActivityLog(): void {
  try {
    localStorage.removeItem(ACTIVITY_KEY);
  } catch {
    // Ignore storage errors
  }
}
