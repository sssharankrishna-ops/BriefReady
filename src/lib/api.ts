import type { AnalysisResult, ChangeImpactReport } from '../types/brief';
import { AnalysisResultSchema, ChangeImpactReportSchema } from '../types/brief';
import { analyzeRequest } from '../engine/analyzer';
import { compareRequests } from '../engine/diff';

export interface BackendHealth {
  ok: boolean;
  mode: 'api' | 'local-only';
  llmConfigured: boolean;
  provider: 'gemini' | 'openai' | null;
  geminiConfigured: boolean;
  model: string | null;
  persistence: 'server-json' | 'browser-local';
  statusNote: string;
}

export interface SavedBriefRecord {
  id: string;
  savedAt: string;
  title: string;
  clarityScore: number;
  analysis: AnalysisResult;
}

export interface LocalStorageMutation {
  records: SavedBriefRecord[];
  warning?: string;
}

const STORAGE_KEY = 'briefready.savedBriefs.v1';

export async function checkBackendHealth(): Promise<BackendHealth> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`Health endpoint returned HTTP ${res.status}`);
    }
    const data = await res.json();
    const provider =
      data.provider === 'gemini' || data.provider === 'openai' ? data.provider : null;
    const llmConfigured = Boolean(data.llmConfigured ?? data.geminiConfigured);
    return {
      ok: true,
      mode: 'api',
      llmConfigured,
      provider,
      geminiConfigured: Boolean(data.geminiConfigured),
      model: typeof data.model === 'string' ? data.model : null,
      persistence: data.persistence === 'server-json' ? 'server-json' : 'browser-local',
      statusNote: llmConfigured
        ? `API online · ${provider?.toUpperCase() ?? 'LLM'} (${data.model}) configured with Layer 3 quote guard.`
        : 'API online · No LLM key configured (deterministic 6-layer rule engine active).',
    };
  } catch {
    return {
      ok: false,
      mode: 'local-only',
      llmConfigured: false,
      provider: null,
      geminiConfigured: false,
      model: null,
      persistence: 'browser-local',
      statusNote:
        'Running offline in browser-only deterministic mode (backend server not reachable).',
    };
  }
}

export async function runAnalysis(
  rawText: string,
  preferHybrid: boolean,
): Promise<AnalysisResult> {
  const cleaned = rawText.trim();
  if (!cleaned) {
    throw new Error('Please paste a project request before running analysis.');
  }
  if (cleaned.length < 4) {
    throw new Error('Request is too short to analyse. Paste at least one phrase or sentence.');
  }
  if (cleaned.length > 25000) {
    throw new Error(
      'Request exceeds the 25,000-character limit. Please trim unrelated thread history.',
    );
  }

  let serverUnreachable = false;
  let apiErrorMessage: string | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), preferHybrid ? 32000 : 6000);
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: cleaned, useAi: preferHybrid }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const parsed = AnalysisResultSchema.safeParse(json);
      if (parsed.success) {
        return parsed.data;
      }
      apiErrorMessage =
        'Backend returned an unexpected response schema. Falling back to the verified local engine.';
    } else if (res.status >= 400 && res.status < 500) {
      const errBody = await res.json().catch(() => null);
      throw new Error(
        typeof errBody?.error === 'string'
          ? errBody.error
          : `Request rejected by server (HTTP ${res.status}).`,
      );
    } else {
      apiErrorMessage = `Server error (HTTP ${res.status}). Falling back to the verified local engine.`;
    }
  } catch (err) {
    // Re-throw genuine validation errors from the server (never swallow!)
    if (
      err instanceof Error &&
      !/Failed to fetch|NetworkError|Load failed|aborted|AbortError/i.test(err.message) &&
      err.name !== 'AbortError'
    ) {
      throw err;
    }
    serverUnreachable = true;
  }

  const localResult = analyzeRequest(cleaned);
  if (apiErrorMessage) {
    return {
      ...localResult,
      aiWarning: apiErrorMessage,
    };
  }
  if (serverUnreachable && preferHybrid) {
    return {
      ...localResult,
      aiWarning:
        'Backend API could not be reached for LLM enhancement — analysed locally using deterministic rules with verbatim quote verification.',
    };
  }
  return localResult;
}

export async function runChangeImpact(
  baseline: AnalysisResult,
  revisedText: string,
): Promise<ChangeImpactReport> {
  const cleaned = revisedText.trim();
  if (!cleaned) {
    throw new Error('Please paste the revised client request to compare.');
  }
  if (cleaned.length > 25000) {
    throw new Error('Revised request exceeds the 25,000-character limit.');
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch('/api/diff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseline, revisedRequest: cleaned }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const parsed = ChangeImpactReportSchema.safeParse(json);
      if (parsed.success) {
        return parsed.data;
      }
      throw new Error('Diff response failed schema validation; using local comparison.');
    } else if (res.status >= 400 && res.status < 500) {
      const errBody = await res.json().catch(() => null);
      throw new Error(
        typeof errBody?.error === 'string'
          ? errBody.error
          : `Change impact rejected (HTTP ${res.status}).`,
      );
    }
  } catch (err) {
    if (
      err instanceof Error &&
      !/Failed to fetch|NetworkError|Load failed|aborted|AbortError|schema validation/i.test(
        err.message,
      ) &&
      err.name !== 'AbortError'
    ) {
      throw err;
    }
  }

  return compareRequests(baseline, cleaned);
}

export function loadSavedBriefs(): SavedBriefRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedBriefRecord[]) : [];
  } catch (err) {
    console.warn('Unable to read saved BriefReady records from localStorage:', err);
    return [];
  }
}

export function saveBriefLocally(analysis: AnalysisResult): LocalStorageMutation {
  const existing = loadSavedBriefs().filter((item) => item.id !== analysis.id);
  const next: SavedBriefRecord[] = [
    {
      id: analysis.id,
      savedAt: new Date().toISOString(),
      title: analysis.brief.projectTitle,
      clarityScore: analysis.clarityScore,
      analysis,
    },
    ...existing,
  ].slice(0, 20);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return { records: next };
  } catch (err) {
    return {
      records: existing,
      warning:
        err instanceof Error
          ? `Could not persist locally (storage quota or privacy mode): ${err.message}`
          : 'Browser storage is unavailable; brief was not saved.',
    };
  }
}

export function deleteSavedBriefLocally(id: string): LocalStorageMutation {
  const next = loadSavedBriefs().filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return { records: next };
  } catch (err) {
    return {
      records: next,
      warning:
        err instanceof Error ? `Failed to update local storage: ${err.message}` : undefined,
    };
  }
}

export function clearAllSavedBriefs(): { ok: boolean; warning?: string } {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      warning:
        err instanceof Error ? `Failed to clear local storage: ${err.message}` : undefined,
    };
  }
}

export async function saveBriefToServer(
  analysis: AnalysisResult,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/briefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: analysis.id,
        title: analysis.brief.projectTitle,
        clarityScore: analysis.clarityScore,
        analysis,
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      return { ok: false, error: body?.error || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach server storage.',
    };
  }
}
