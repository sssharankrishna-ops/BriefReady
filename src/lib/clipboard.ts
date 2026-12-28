export interface CopyResult {
  ok: boolean;
  error?: string;
}

/**
 * Shared clipboard helper that never fakes success.
 * Uses the modern Async Clipboard API with a verified legacy fallback.
 */
export async function copyTextToClipboard(text: string): Promise<CopyResult> {
  if (!text) {
    return { ok: false, error: 'Nothing to copy.' };
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } catch {
      // Fall through to execCommand fallback below (e.g., insecure HTTP origins)
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const succeeded = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (succeeded) {
      return { ok: true };
    }
    return {
      ok: false,
      error: 'Clipboard permission was blocked by the browser. Select the text manually to copy.',
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Copy failed: ${err.message}`
          : 'Unable to access clipboard in this browser context.',
    };
  }
}
