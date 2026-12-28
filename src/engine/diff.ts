import type { AnalysisResult, ChangeImpactReport, ChangeItem, RequirementItem } from '../types/brief';
import { analyzeRequest } from './analyzer';
import { jaccardSimilarity, tokenSet } from './utils';

function matchKey(req: RequirementItem): string {
  return `${req.category}:${req.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\d+/g, '#').trim()}`;
}

function estimateImpact(req: RequirementItem): 'High' | 'Medium' | 'Low' {
  if (/payment|admin|dashboard|ai|offline|real-time|multi-language|role|deadline|budget/i.test(req.title)) {
    return 'High';
  }
  if (req.category === 'Feature' || req.category === 'Deliverable' || req.category === 'Constraint') {
    return 'Medium';
  }
  return 'Low';
}

function impactNarrative(changeType: ChangeItem['changeType'], req: RequirementItem): string {
  if (changeType === 'Added') {
    if (/dashboard|admin/i.test(req.title)) {
      return 'Adds a separate protected interface, authentication/role checks, and CRUD views — typically significant timeline & cost impact.';
    }
    if (/multi-language|localisation/i.test(req.title)) {
      return 'Requires i18n architecture, translation strings across all screens, QA per language, and layout overflow testing.';
    }
    if (/payment|billing|stripe/i.test(req.title)) {
      return 'Introduces payment gateway setup, error/refund flows, webhook handling, and security/compliance verification.';
    }
    if (/ai|chat/i.test(req.title)) {
      return 'Introduces external API costs, latency handling, prompt guardrails, and output evaluation testing.';
    }
    if (req.category === 'Constraint') {
      return 'New constraint may reshape architecture, testing scope, or hosting choices.';
    }
    return 'New requirement increases implementation, QA, and client sign-off scope. Re-confirm schedule and estimate before proceeding.';
  }

  if (changeType === 'Removed') {
    if (/guest checkout/i.test(req.title)) {
      return 'Removing guest checkout forces every user to register/log in — may raise checkout drop-off and shifts UX validation.';
    }
    return 'Removed from revised wording. Confirm whether this was intentionally dropped or omitted by accident before cutting it.';
  }

  return 'Wording or clarity status shifted between revisions. Verify updated expectation with client and refresh affected tests.';
}

/**
 * Innovation 02: Change Impact Analyzer.
 * Compares a baseline AnalysisResult against a revised client request and surfaces
 * Added, Removed, and Modified requirements, clarity delta, and new contradictions.
 */
export function compareRequests(baseline: AnalysisResult, revisedText: string): ChangeImpactReport {
  const revised = analyzeRequest(revisedText);

  const baseActive = baseline.requirements.filter((r) => r.status !== 'Missing');
  const revActive = revised.requirements.filter((r) => r.status !== 'Missing');

  const matchedBaseIds = new Set<string>();
  const matchedRevIds = new Set<string>();
  const changes: ChangeItem[] = [];

  // Pass 1: exact semantic matchKey
  for (const bReq of baseActive) {
    const bKey = matchKey(bReq);
    const exactMatch = revActive.find((r) => !matchedRevIds.has(r.id) && matchKey(r) === bKey);
    if (exactMatch) {
      matchedBaseIds.add(bReq.id);
      matchedRevIds.add(exactMatch.id);
      const quoteChanged =
        (bReq.sourceQuote ?? '').trim().toLowerCase() !== (exactMatch.sourceQuote ?? '').trim().toLowerCase();
      const statusChanged = bReq.status !== exactMatch.status;
      const titleChanged = bReq.title !== exactMatch.title;
      if (statusChanged || titleChanged || (quoteChanged && (bReq.category === 'Timeline' || bReq.category === 'Budget' || bReq.category === 'Deliverable'))) {
        changes.push({
          id: `CHG-${String(changes.length + 1).padStart(2, '0')}`,
          changeType: 'Modified',
          title: exactMatch.title,
          previousQuote: bReq.sourceQuote,
          revisedQuote: exactMatch.sourceQuote,
          statusChange: statusChanged ? `${bReq.status} → ${exactMatch.status}` : `${exactMatch.status} (updated)`,
          scopeImpact: estimateImpact(exactMatch),
          impactNote: impactNarrative('Modified', exactMatch),
        });
      }
    }
  }

  // Pass 2: fuzzy Jaccard similarity within same category
  for (const bReq of baseActive) {
    if (matchedBaseIds.has(bReq.id)) continue;
    const bTokens = tokenSet(bReq.title);
    let best: { req: RequirementItem; score: number } | null = null;
    for (const rReq of revActive) {
      if (matchedRevIds.has(rReq.id) || rReq.category !== bReq.category) continue;
      const score = jaccardSimilarity(bTokens, tokenSet(rReq.title));
      if (score >= 0.45 && (!best || score > best.score)) {
        best = { req: rReq, score };
      }
    }
    if (best) {
      matchedBaseIds.add(bReq.id);
      matchedRevIds.add(best.req.id);
      changes.push({
        id: `CHG-${String(changes.length + 1).padStart(2, '0')}`,
        changeType: 'Modified',
        title: `${bReq.title} → ${best.req.title}`,
        previousQuote: bReq.sourceQuote,
        revisedQuote: best.req.sourceQuote,
        statusChange: `${bReq.status} → ${best.req.status}`,
        scopeImpact: estimateImpact(best.req),
        impactNote: impactNarrative('Modified', best.req),
      });
    }
  }

  // Remaining in revised = Added
  for (const rReq of revActive) {
    if (matchedRevIds.has(rReq.id)) continue;
    changes.push({
      id: `CHG-${String(changes.length + 1).padStart(2, '0')}`,
      changeType: 'Added',
      title: rReq.title,
      previousQuote: null,
      revisedQuote: rReq.sourceQuote,
      statusChange: `New (${rReq.status})`,
      scopeImpact: estimateImpact(rReq),
      impactNote: impactNarrative('Added', rReq),
    });
  }

  // Remaining in baseline = Removed
  for (const bReq of baseActive) {
    if (matchedBaseIds.has(bReq.id)) continue;
    changes.push({
      id: `CHG-${String(changes.length + 1).padStart(2, '0')}`,
      changeType: 'Removed',
      title: bReq.title,
      previousQuote: bReq.sourceQuote,
      revisedQuote: null,
      statusChange: `Removed (was ${bReq.status})`,
      scopeImpact: estimateImpact(bReq),
      impactNote: impactNarrative('Removed', bReq),
    });
  }

  const baseConflictTitles = new Set(baseline.contradictions.map((c) => c.title));
  const newContradictions = revised.contradictions.filter((c) => !baseConflictTitles.has(c.title));

  const addedCount = changes.filter((c) => c.changeType === 'Added').length;
  const removedCount = changes.filter((c) => c.changeType === 'Removed').length;
  const modifiedCount = changes.filter((c) => c.changeType === 'Modified').length;
  const highCount = changes.filter((c) => c.scopeImpact === 'High').length;

  const overallRisk =
    newContradictions.length > 0 || highCount >= 2 || addedCount >= 3
      ? 'High'
      : changes.length >= 2 || highCount === 1
        ? 'Medium'
        : 'Low';

  const recommendation =
    changes.length === 0
      ? 'No material requirement shifts detected between the baseline and revised wording.'
      : overallRisk === 'High'
        ? `Significant scope change detected (${addedCount} added, ${removedCount} removed, ${modifiedCount} modified${newContradictions.length > 0 ? `, ${newContradictions.length} new contradiction(s)` : ''}). Issue a formal change-order note and re-confirm timeline & budget before writing code.`
        : `Moderate update (${addedCount} added, ${removedCount} removed, ${modifiedCount} modified). Confirm each delta in writing with the client and update the deliverables checklist.`;

  return {
    baselineSummary: `${baseActive.length} explicit items · Clarity ${baseline.clarityScore}/100`,
    revisedSummary: `${revActive.length} explicit items · Clarity ${revised.clarityScore}/100`,
    clarityBefore: baseline.clarityScore,
    clarityAfter: revised.clarityScore,
    clarityDelta: revised.clarityScore - baseline.clarityScore,
    changes,
    newContradictions,
    addedCount,
    removedCount,
    modifiedCount,
    overallRisk,
    recommendation,
  };
}
