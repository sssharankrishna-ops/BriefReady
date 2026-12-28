export interface SentenceSpan {
  text: string;
  start: number;
  end: number;
}

/**
 * Splits raw request into sentence/clause spans with exact character offsets
 * so every quote references the exact original substring.
 */
export function splitIntoSpans(input: string): SentenceSpan[] {
  const spans: SentenceSpan[] = [];
  const regex = /[^\n.!?;]+(?:[.!?;]+|$)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const leadingWs = raw.indexOf(trimmed);
    const start = match.index + leadingWs;
    const end = start + trimmed.length;
    spans.push({ text: trimmed, start, end });
  }
  return spans;
}

/**
 * Finds the exact character range of a quote inside originalText.
 * Performs exact match first, then case-insensitive fallback.
 */
export function locateQuote(
  originalText: string,
  quote: string | null | undefined,
): { start: number; end: number; exact: string; verified: boolean } | null {
  if (!quote || !quote.trim()) return null;
  const cleaned = quote.trim();

  const exactIdx = originalText.indexOf(cleaned);
  if (exactIdx !== -1) {
    return {
      start: exactIdx,
      end: exactIdx + cleaned.length,
      exact: originalText.slice(exactIdx, exactIdx + cleaned.length),
      verified: true,
    };
  }

  const lowerIdx = originalText.toLowerCase().indexOf(cleaned.toLowerCase());
  if (lowerIdx !== -1) {
    return {
      start: lowerIdx,
      end: lowerIdx + cleaned.length,
      exact: originalText.slice(lowerIdx, lowerIdx + cleaned.length),
      verified: true,
    };
  }

  // Whitespace-tolerant regex fallback
  const escaped = cleaned
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+');
  try {
    const re = new RegExp(escaped, 'i');
    const m = re.exec(originalText);
    if (m && m.index !== undefined) {
      return {
        start: m.index,
        end: m.index + m[0].length,
        exact: originalText.slice(m.index, m.index + m[0].length),
        verified: true,
      };
    }
  } catch {
    // Ignore malformed pattern
  }

  return null;
}

/**
 * Returns a readable excerpt around a match inside a longer sentence.
 */
export function excerptForMatch(span: SentenceSpan, matchIndexInSpan: number, matchLen: number): {
  quote: string;
  start: number;
  end: number;
} {
  if (span.text.length <= 140) {
    return { quote: span.text, start: span.start, end: span.end };
  }
  const padBefore = 42;
  const padAfter = 58;
  let localStart = Math.max(0, matchIndexInSpan - padBefore);
  let localEnd = Math.min(span.text.length, matchIndexInSpan + matchLen + padAfter);

  // Snap to word boundaries
  if (localStart > 0) {
    const space = span.text.indexOf(' ', localStart);
    if (space !== -1 && space < matchIndexInSpan) localStart = space + 1;
  }
  if (localEnd < span.text.length) {
    const space = span.text.lastIndexOf(' ', localEnd);
    if (space !== -1 && space > matchIndexInSpan + matchLen) localEnd = space;
  }

  return {
    quote: span.text.slice(localStart, localEnd).trim(),
    start: span.start + localStart,
    end: span.start + localEnd,
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

export function tokenSet(text: string): Set<string> {
  const stop = new Set([
    'a', 'an', 'the', 'to', 'of', 'and', 'or', 'for', 'in', 'on', 'with',
    'by', 'is', 'are', 'be', 'will', 'must', 'we', 'our', 'that', 'this',
  ]);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !stop.has(t)),
  );
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let inter = 0;
  for (const token of a) {
    if (b.has(token)) inter++;
  }
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}
