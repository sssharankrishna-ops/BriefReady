import type {
  AnalysisResult,
  ChecklistItem,
  ClientQuestion,
  Contradiction,
  EditableBrief,
  IntelligenceLayerMetric,
  RequirementItem,
  RiskItem,
  VagueFlag,
} from '../types/brief';
import { COMPLETENESS_CHECKS, EXTRACTION_RULES, VAGUE_TERMS } from './lexicon';
import { detectContradictions } from './contradictions';
import { generateDefinitionOfDone } from './dod';
import { excerptForMatch, locateQuote, splitIntoSpans } from './utils';

function makeId(prefix: string, num: number): string {
  return `${prefix}-${String(num).padStart(2, '0')}`;
}

/**
 * Layer 2: Detect vague/subjective phrases with exact character offsets.
 */
export function detectVagueTerms(originalRequest: string): VagueFlag[] {
  const flags: VagueFlag[] = [];
  const seenOffsets = new Set<string>();
  const spans = splitIntoSpans(originalRequest);

  for (const span of spans) {
    for (const entry of VAGUE_TERMS) {
      entry.pattern.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = entry.pattern.exec(span.text)) !== null) {
        const start = span.start + match.index;
        const end = start + match[0].length;
        const key = `${start}:${end}`;
        if (seenOffsets.has(key)) continue;
        // Skip overlaps with longer already-flagged terms
        const overlaps = flags.some((f) => start < f.end && end > f.start);
        if (overlaps) continue;
        seenOffsets.add(key);

        flags.push({
          id: makeId('AMB', flags.length + 1),
          term: match[0],
          phrase: excerptForMatch(span, match.index, match[0].length).quote,
          start,
          end,
          reason: entry.reason,
          clarificationHint: entry.clarificationHint,
        });
      }
    }
  }

  return flags.sort((a, b) => a.start - b.start);
}

/**
 * Layer 3: Strict evidence validation guard.
 * Every Confirmed or Unclear requirement MUST cite a substring verified inside originalRequest.
 * Any unverified quote automatically downgrades Confirmed -> Unclear and flags it.
 */
export function verifyRequirementsEvidence(
  originalRequest: string,
  items: RequirementItem[],
): RequirementItem[] {
  return items.map((item) => {
    if (item.status === 'Missing') {
      return {
        ...item,
        sourceQuote: null,
        quoteStart: null,
        quoteEnd: null,
        evidenceVerified: true,
      };
    }

    const found = locateQuote(originalRequest, item.sourceQuote);
    if (!found) {
      return {
        ...item,
        status: 'Unclear',
        evidenceVerified: false,
        rationale: `${item.rationale} [Evidence guard: cited phrase could not be matched verbatim in the original request; downgraded from Confirmed to Unclear.]`,
      };
    }

    return {
      ...item,
      sourceQuote: found.exact,
      quoteStart: found.start,
      quoteEnd: found.end,
      evidenceVerified: true,
    };
  });
}

/**
 * Layer 1: Extract explicit deliverables, features, constraints, dates, budget, and ownership.
 */
function extractRequirements(
  originalRequest: string,
  vagueFlags: VagueFlag[],
): { items: RequirementItem[]; matchedKeys: Set<string> } {
  const spans = splitIntoSpans(originalRequest);
  const items: RequirementItem[] = [];
  const matchedKeys = new Set<string>();

  for (const rule of EXTRACTION_RULES) {
    for (const span of spans) {
      const m = rule.pattern.exec(span.text);
      if (!m || m.index === undefined) continue;
      if (matchedKeys.has(rule.key)) continue;

      // Negation / removal guard: skip features explicitly dropped, removed, or deferred
      if (rule.category !== 'Constraint') {
        const prefix = span.text.slice(Math.max(0, m.index - 40), m.index);
        const isRemoved =
          /\b(?:removed|remove|dropped|drop|skip(?:s|ped|ping)?|exclude[ds]?|omit(?:ted)?|cut|cancel(?:led|ed)|no\s+longer\s+(?:need|want|require|include|support)|don['’]t\s+(?:need|want|include|require)|do\s+not\s+(?:need|want|include|require)|without)\s+(?:the\s+|our\s+|any\s+|a\s+|an\s+)?$/i.test(
            prefix,
          );
        if (isRemoved) continue;
      }

      matchedKeys.add(rule.key);
      const exc = excerptForMatch(span, m.index, m[0].length);
      const localVague = vagueFlags
        .filter((vf) => vf.start >= exc.start && vf.end <= exc.end)
        .map((vf) => vf.term);

      // Determine status carefully:
      // 1. Default status from rule (e.g. "quickly" -> Unclear)
      // 2. If the matched sentence contains a vague modifier directly qualifying this item
      let status: 'Confirmed' | 'Unclear' = rule.defaultStatus ?? 'Confirmed';
      let rationale = rule.rationale;

      if (status === 'Confirmed' && localVague.length > 0) {
        // Explicit numeric page count / concrete date / explicit budget stays Confirmed unless vague modifier overrides
        if (!['del-page-count', 'time-explicit', 'bud-explicit', 'resp-content-client', 'resp-content-builder'].includes(rule.key)) {
          // Check if the vague term modifies the exact deliverable/feature itself
          const lowerMatch = m[0].toLowerCase();
          const directlyModified = localVague.some(
            (vt) =>
              lowerMatch.includes(vt.toLowerCase()) ||
              new RegExp(`\\b${vt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b\\s+${m[0].split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(exc.quote),
          );
          if (directlyModified) {
            status = 'Unclear';
            rationale = `${rule.rationale} However, it relies on subjective wording (${localVague.map((t) => `"${t}"`).join(', ')}) and needs measurable clarification before lock-in.`;
          }
        }
      }

      // Format title specifically for numeric page counts or named pages
      let title = rule.title;
      let description = m[0].trim();
      if (rule.key === 'del-page-count') {
        title = `Page / screen count: ${m[0].trim()}`;
        description = `Client explicitly requested ${m[0].trim()}.`;
      } else if (rule.key === 'time-explicit') {
        title = `Target timeline: ${m[0].trim()}`;
        description = `Stated target timing: "${m[0].trim()}". Confirm timezone, review buffer, and dependency freeze date.`;
      } else if (rule.key === 'bud-explicit') {
        title = `Budget cap stated: ${m[0].trim()}`;
        description = `Client cited ${m[0].trim()} in the request. Confirm currency, tax inclusivity, and excluded third-party fees.`;
      } else {
        description = `Extracted from request phrase: "${exc.quote}"`;
      }

      items.push({
        id: makeId('REQ', items.length + 1),
        title,
        description,
        category: rule.category,
        status,
        sourceQuote: exc.quote,
        quoteStart: exc.start,
        quoteEnd: exc.end,
        evidenceVerified: true,
        vagueTerms: localVague,
        rationale,
      });
      break;
    }
  }

  return { items, matchedKeys };
}

/**
 * Layer 5: Detect missing critical brief dimensions without inventing assumptions.
 */
function detectMissingRequirements(
  existingItems: RequirementItem[],
  matchedKeys: Set<string>,
): { missingItems: RequirementItem[]; missingQuestions: ClientQuestion[] } {
  const missingItems: RequirementItem[] = [];
  const missingQuestions: ClientQuestion[] = [];
  const existingCategories = new Set(existingItems.map((r) => r.category));

  for (const check of COMPLETENESS_CHECKS) {
    const keyHit = check.satisfiedByKeys.some((k) => matchedKeys.has(k));
    const catHit = check.satisfiedByCategories?.some((c) => existingCategories.has(c)) ?? false;
    if (keyHit || catHit) continue;

    const reqId = makeId('REQ', existingItems.length + missingItems.length + 1);
    missingItems.push({
      id: reqId,
      title: check.title,
      description: check.missingReason,
      category: check.category,
      status: 'Missing',
      sourceQuote: null,
      quoteStart: null,
      quoteEnd: null,
      evidenceVerified: true,
      vagueTerms: [],
      rationale: `Not stated in the original request. Marked Missing so it is never silently assumed.`,
    });

    missingQuestions.push({
      id: makeId('Q', missingQuestions.length + 1),
      priority: check.priority,
      category: check.category,
      question: check.question,
      whyItMatters: check.whyItMatters,
      linkedIds: [reqId],
      selected: true,
    });
  }

  return { missingItems, missingQuestions };
}

/**
 * Layer 6: Risk intelligence synthesizing contradictions, ambiguity, missing decisions, and sensitive features.
 */
function detectRisks(
  requirements: RequirementItem[],
  vagueFlags: VagueFlag[],
  contradictions: Contradiction[],
): RiskItem[] {
  const risks: RiskItem[] = [];

  for (const c of contradictions) {
    risks.push({
      id: makeId('RSK', risks.length + 1),
      title: `Blocker conflict: ${c.title}`,
      severity: c.severity,
      category: 'Technical / Scope Conflict',
      description: c.explanation,
      mitigation: `Resolve before quoting or starting build: ${c.resolutionQuestion}`,
      linkedIds: [c.id],
    });
  }

  const missingTimeline = requirements.find((r) => r.status === 'Missing' && r.category === 'Timeline');
  const vagueTimeline = requirements.filter((r) => r.status === 'Unclear' && r.category === 'Timeline');
  if (missingTimeline || vagueTimeline.length > 0) {
    risks.push({
      id: makeId('RSK', risks.length + 1),
      title: 'Schedule expectation mismatch',
      severity: 'High',
      category: 'Timeline Risk',
      description: 'Without a confirmed launch date and review SLA, urgency wording ("quickly" / "ASAP") creates delivery disputes.',
      mitigation: 'Lock a milestone calendar with kickoff prerequisites and client feedback cutoffs.',
      linkedIds: [...(missingTimeline ? [missingTimeline.id] : []), ...vagueTimeline.map((r) => r.id)],
    });
  }

  const missingContent = requirements.find((r) => r.status === 'Missing' && r.category === 'Content');
  if (missingContent) {
    risks.push({
      id: makeId('RSK', risks.length + 1),
      title: 'Content bottleneck risk',
      severity: 'Medium',
      category: 'Ownership Risk',
      description: 'Missing ownership of text copy, images, and brand assets routinely delays project completion.',
      mitigation: 'Specify who delivers assets and tie schedule start/milestones to final asset handover.',
      linkedIds: [missingContent.id],
    });
  }

  if (vagueFlags.length >= 2) {
    risks.push({
      id: makeId('RSK', risks.length + 1),
      title: `High subjectivity (${vagueFlags.length} vague terms detected)`,
      severity: vagueFlags.length >= 4 ? 'High' : 'Medium',
      category: 'Ambiguity / Scope Creep',
      description: `Subjective descriptors (${vagueFlags.slice(0, 4).map((v) => `"${v.term}"`).join(', ')}) leave visual and functional scope open to differing interpretations.`,
      mitigation: 'Replace every flagged adjective with concrete references, counts, or testable criteria.',
      linkedIds: vagueFlags.slice(0, 4).map((v) => v.id),
    });
  }

  const hasPayments = requirements.some((r) => r.status !== 'Missing' && /payment|stripe|billing/i.test(r.title));
  const hasAuth = requirements.some((r) => r.status !== 'Missing' && /login|auth|account/i.test(r.title));
  if (hasPayments || hasAuth) {
    risks.push({
      id: makeId('RSK', risks.length + 1),
      title: 'Security, privacy & compliance exposure',
      severity: hasPayments ? 'High' : 'Medium',
      category: 'Security & Compliance',
      description: `${hasPayments ? 'Payment processing' : 'User authentication'} handles sensitive user/financial data requiring HTTPS, secret protection, PCI/GDPR review, and error-handling rigor.`,
      mitigation: 'Use vetted providers (never store raw card data), enforce server-side authorisation, and confirm legal compliance obligations.',
      linkedIds: requirements.filter((r) => /payment|login|auth/i.test(r.title)).map((r) => r.id),
    });
  }

  const missingDoD = requirements.find((r) => r.status === 'Missing' && r.category === 'Acceptance');
  if (missingDoD) {
    risks.push({
      id: makeId('RSK', risks.length + 1),
      title: 'Unbounded revision cycles',
      severity: 'Medium',
      category: 'Acceptance Risk',
      description: 'Without an agreed Definition of Done, "finished" becomes subjective and revisions can extend indefinitely.',
      mitigation: 'Attach the BriefReady Definition of Done checklist and agree on revision rounds before development begins.',
      linkedIds: [missingDoD.id],
    });
  }

  return risks;
}

/**
 * Assemble prioritised, concise, copy-ready client questions.
 */
function buildClientQuestions(
  contradictions: Contradiction[],
  vagueFlags: VagueFlag[],
  missingQuestions: ClientQuestion[],
): ClientQuestion[] {
  const all: ClientQuestion[] = [];
  const seenText = new Set<string>();

  const pushUnique = (q: Omit<ClientQuestion, 'id'>) => {
    const key = q.question.toLowerCase().trim();
    if (seenText.has(key)) return;
    seenText.add(key);
    all.push({ id: makeId('Q', all.length + 1), ...q });
  };

  // 1. P1: Contradictions first (highest leverage blockers)
  for (const c of contradictions) {
    pushUnique({
      priority: 'P1',
      category: 'Conflict Resolution',
      question: c.resolutionQuestion,
      whyItMatters: `Resolves flagged contradiction: ${c.title}.`,
      linkedIds: [c.id],
      selected: true,
    });
  }

  // 2. P1 missing decisions
  for (const mq of missingQuestions.filter((q) => q.priority === 'P1')) {
    pushUnique({
      priority: mq.priority,
      category: mq.category,
      question: mq.question,
      whyItMatters: mq.whyItMatters,
      linkedIds: mq.linkedIds,
      selected: true,
    });
  }

  // 3. P2: High-impact vague term clarifications (grouped cleanly)
  const uniqueVague = new Map<string, VagueFlag>();
  for (const vf of vagueFlags) {
    const k = vf.term.toLowerCase();
    if (!uniqueVague.has(k)) uniqueVague.set(k, vf);
  }
  const styleTerms = ['modern', 'simple', 'minimal', 'clean', 'sleek', 'professional', 'premium', 'nice'];
  const foundStyleTerms = [...uniqueVague.values()].filter((v) =>
    styleTerms.some((st) => v.term.toLowerCase().includes(st)),
  );
  if (foundStyleTerms.length > 0) {
    pushUnique({
      priority: 'P2',
      category: 'Ambiguity',
      question: `You mentioned "${foundStyleTerms.map((v) => v.term).join('", "')}". Could you share 2–3 reference examples and confirm what visual direction or feature boundary you expect?`,
      whyItMatters: 'Turns subjective style words into concrete design & scope references.',
      linkedIds: foundStyleTerms.map((v) => v.id),
      selected: true,
    });
  }
  const nonStyleFlags = [...uniqueVague.values()].filter(
    (v) =>
      !styleTerms.some((st) => v.term.toLowerCase().includes(st)) &&
      !/quickly|asap|urgent|soon|right away/i.test(v.term),
  );
  for (const vf of nonStyleFlags.slice(0, 2)) {
    pushUnique({
      priority: 'P2',
      category: 'Ambiguity',
      question: `Could you clarify what "${vf.term}" means in practice? ${vf.clarificationHint}`,
      whyItMatters: vf.reason,
      linkedIds: [vf.id],
      selected: true,
    });
  }

  // 4. P2 and P3 missing decisions
  for (const mq of missingQuestions.filter((q) => q.priority !== 'P1')) {
    pushUnique({
      priority: mq.priority,
      category: mq.category,
      question: mq.question,
      whyItMatters: mq.whyItMatters,
      linkedIds: mq.linkedIds,
      selected: true,
    });
  }

  return all.slice(0, 12);
}

/**
 * Generates editable brief strictly using CONFIRMED items.
 * Every unresolved or missing field explicitly says "To be confirmed".
 */
function buildEditableBrief(
  requirements: RequirementItem[],
  contradictions: Contradiction[],
  acceptanceCount: number,
): EditableBrief {
  const confirmed = requirements.filter((r) => r.status === 'Confirmed' && r.evidenceVerified);
  const unclear = requirements.filter((r) => r.status === 'Unclear');
  const missing = requirements.filter((r) => r.status === 'Missing');

  const firstDeliverable = confirmed.find((r) => r.category === 'Deliverable');
  const projectTitle = firstDeliverable
    ? `${firstDeliverable.title.replace(/^Explicit\s+/i, '').replace(/deliverable$/i, '').trim()} — Draft Brief`
    : 'Untitled Project — Draft Brief';

  const confirmedScope = confirmed.map((r) => `${r.title} [Source: "${r.sourceQuote}"]`);

  const deliverables = confirmed.filter((r) => r.category === 'Deliverable' || r.category === 'Feature');
  const constraints = confirmed.filter((r) => r.category === 'Constraint');
  const timeline = confirmed.find((r) => r.category === 'Timeline');
  const budget = confirmed.find((r) => r.category === 'Budget');
  const content = confirmed.find((r) => r.category === 'Content');
  const approver = confirmed.find((r) => /approver|decision-maker/i.test(r.title));
  const audience = confirmed.find((r) => /target user/i.test(r.title));
  const acceptance = confirmed.find((r) => r.category === 'Acceptance');

  const openParts: string[] = [];
  if (contradictions.length > 0) openParts.push(`${contradictions.length} conflict(s) requiring resolution`);
  if (unclear.length > 0) openParts.push(`${unclear.length} unclear requirement(s)`);
  if (missing.length > 0) openParts.push(`${missing.length} missing decision(s)`);

  return {
    projectTitle,
    summary:
      confirmed.length > 0
        ? `Draft brief compiled strictly from ${confirmed.length} verified statement(s) in the client request. ${openParts.length > 0 ? `Unresolved: ${openParts.join(', ')}.` : 'No unresolved items detected.'}`
        : 'No fully confirmed requirements could be verified yet. Every unstated detail is marked "To be confirmed" below.',
    objective: 'To be confirmed — align on primary business outcome and success metric with client.',
    confirmedScope:
      confirmedScope.length > 0
        ? confirmedScope
        : ['To be confirmed — no unambiguous scope items verified yet.'],
    deliverablesSummary:
      deliverables.length > 0
        ? deliverables.map((d) => `• ${d.title}`).join('\n')
        : 'To be confirmed — exact deliverables, page count, and features are not yet verified.',
    constraintsSummary:
      constraints.length > 0
        ? constraints.map((c) => `• ${c.title}`).join('\n')
        : 'To be confirmed — platform, performance, accessibility, and compliance constraints are unstated.',
    timeline: timeline ? `${timeline.title.replace(/^Target timeline:\s*/i, '')} (verified from request)` : 'To be confirmed',
    budget: budget ? `${budget.title.replace(/^Budget cap stated:\s*/i, '')} (verified from request)` : 'To be confirmed',
    contentOwner: content ? `${content.title} — verified from request` : 'To be confirmed',
    stakeholders: [
      audience ? `Target users: ${audience.sourceQuote}` : 'Target users: To be confirmed',
      approver ? `Approver: ${approver.sourceQuote}` : 'Final approver: To be confirmed',
    ].join('\n'),
    definitionOfDone: acceptance
      ? `${acceptance.sourceQuote}\n(${acceptanceCount} measurable acceptance criterion item(s) drafted from confirmed requirements.)`
      : acceptanceCount > 0
        ? `To be confirmed — ${acceptanceCount} draft Definition of Done test scenario(s) generated from confirmed requirements only; client sign-off required.`
        : 'To be confirmed — confirm acceptance criteria and revision limits prior to kickoff.',
    openItemsSummary:
      openParts.length > 0
        ? [
            ...contradictions.map((c) => `[CONFLICT] ${c.title}`),
            ...unclear.map((u) => `[UNCLEAR] ${u.title}`),
            ...missing.map((m) => `[MISSING] ${m.title}`),
          ].join('\n')
        : 'None — all standard brief dimensions are addressed.',
    assumptionsGuardrail:
      'BriefReady Guardrail: No missing or vague details have been invented or assumed as fact. Resolve all "To be confirmed" fields with the client before approving scope, quote, or delivery dates.',
  };
}

function buildChecklist(requirements: RequirementItem[], contradictions: Contradiction[]): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  for (const r of requirements.filter((x) => x.status === 'Confirmed' && (x.category === 'Deliverable' || x.category === 'Feature' || x.category === 'Content' || x.category === 'Constraint'))) {
    items.push({
      id: makeId('CHK', items.length + 1),
      label: r.title,
      status: 'Confirmed',
      sourceRef: r.id,
      done: false,
    });
  }

  for (const c of contradictions) {
    items.push({
      id: makeId('CHK', items.length + 1),
      label: `Resolve conflict: ${c.title}`,
      status: 'To be confirmed',
      sourceRef: c.id,
      done: false,
    });
  }

  for (const r of requirements.filter((x) => x.status !== 'Confirmed')) {
    items.push({
      id: makeId('CHK', items.length + 1),
      label: `Confirm ${r.title.toLowerCase()}`,
      status: 'To be confirmed',
      sourceRef: r.id,
      done: false,
    });
  }

  return items;
}

/**
 * Computes a transparent, auditable Clarity Score (0–100).
 */
export function computeClarityScore(
  requirements: RequirementItem[],
  vagueFlags: VagueFlag[],
  contradictions: Contradiction[],
): AnalysisResult['clarityBreakdown'] & { score: number } {
  const confirmed = requirements.filter((r) => r.status === 'Confirmed').length;
  const missing = requirements.filter((r) => r.status === 'Missing').length;
  const unclear = requirements.filter((r) => r.status === 'Unclear').length;

  const confirmedPoints = Math.min(72, confirmed * 9 + (requirements.some((r) => r.category === 'Deliverable' && r.status === 'Confirmed') ? 6 : 0));
  const missingPenalty = Math.min(42, missing * 4);
  const vaguePenalty = Math.min(20, vagueFlags.length * 4 + unclear * 2);
  const conflictPenalty = Math.min(35, contradictions.length * 14);

  const rawScore = 24 + confirmedPoints - missingPenalty - vaguePenalty - conflictPenalty;
  const score = Math.max(8, Math.min(98, Math.round(rawScore)));

  return {
    score,
    confirmedPoints,
    missingPenalty,
    vaguePenalty,
    conflictPenalty,
    explanation: `Base 24 + ${confirmedPoints} (verified items) − ${missingPenalty} (missing dimensions) − ${vaguePenalty} (vague/unclear wording) − ${conflictPenalty} (contradictions) = ${score}/100.`,
  };
}

/**
 * Runs the full deterministic 6-layer BriefReady intelligence pipeline.
 * Works identically in browser and Node.js backend with zero external calls.
 */
export function analyzeRequest(rawInput: string): AnalysisResult {
  const originalRequest = rawInput.trim();
  const vagueFlags = detectVagueTerms(originalRequest);
  const contradictions = detectContradictions(originalRequest);
  const { items: extracted, matchedKeys } = extractRequirements(originalRequest, vagueFlags);
  const { missingItems, missingQuestions } = detectMissingRequirements(extracted, matchedKeys);

  // Run Layer 3 strict evidence verifier across ALL extracted items
  const allRequirements = verifyRequirementsEvidence(originalRequest, [...extracted, ...missingItems]);
  const risks = detectRisks(allRequirements, vagueFlags, contradictions);
  const acceptanceCriteria = generateDefinitionOfDone(allRequirements);
  const questions = buildClientQuestions(contradictions, vagueFlags, missingQuestions);
  const brief = buildEditableBrief(allRequirements, contradictions, acceptanceCriteria.length);
  const checklist = buildChecklist(allRequirements, contradictions);
  const { score: clarityScore, ...clarityBreakdown } = computeClarityScore(
    allRequirements,
    vagueFlags,
    contradictions,
  );

  const confirmedCount = allRequirements.filter((r) => r.status === 'Confirmed').length;
  const unclearCount = allRequirements.filter((r) => r.status === 'Unclear').length;
  const missingCount = allRequirements.filter((r) => r.status === 'Missing').length;
  const verifiedCount = allRequirements.filter((r) => r.status !== 'Missing' && r.evidenceVerified).length;

  const layers: IntelligenceLayerMetric[] = [
    {
      layer: 'L1',
      name: 'Requirement Extraction',
      findings: extracted.length,
      summary: `${extracted.length} explicit item(s) extracted across deliverables, features, constraints, timeline, budget & ownership.`,
    },
    {
      layer: 'L2',
      name: 'Ambiguity Analysis',
      findings: vagueFlags.length,
      summary:
        vagueFlags.length > 0
          ? `Flagged ${vagueFlags.length} subjective term(s) such as ${vagueFlags.slice(0, 3).map((v) => `"${v.term}"`).join(', ')}.`
          : 'No subjective or vague phrasing detected.',
    },
    {
      layer: 'L3',
      name: 'Evidence Validation',
      findings: verifiedCount,
      summary: `${verifiedCount}/${extracted.length} extracted item(s) verified verbatim against the original wording.`,
    },
    {
      layer: 'L4',
      name: 'Contradiction Detection',
      findings: contradictions.length,
      summary:
        contradictions.length > 0
          ? `Detected ${contradictions.length} conflicting instruction(s) with dual quoted evidence.`
          : 'No internal contradictions detected.',
    },
    {
      layer: 'L5',
      name: 'Completeness Analysis',
      findings: missingCount,
      summary: `${COMPLETENESS_CHECKS.length - missingCount}/${COMPLETENESS_CHECKS.length} essential brief dimensions addressed; ${missingCount} missing.`,
    },
    {
      layer: 'L6',
      name: 'Risk Intelligence',
      findings: risks.length,
      summary: `${risks.filter((r) => r.severity === 'High').length} high, ${risks.filter((r) => r.severity === 'Medium').length} medium, ${risks.filter((r) => r.severity === 'Low').length} low severity risks.`,
    },
  ];

  return {
    id: `BR-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    engineMode: 'deterministic',
    engineNote:
      'Analysed locally using BriefReady’s deterministic 6-layer NLP & rule engine. Zero data left your device; every quote is verified verbatim.',
    originalRequest,
    requirements: allRequirements,
    vagueFlags,
    contradictions,
    risks,
    checklist,
    acceptanceCriteria,
    questions,
    brief,
    clarityScore,
    clarityBreakdown,
    layers,
    metrics: {
      totalExtracted: extracted.length,
      confirmed: confirmedCount,
      unclear: unclearCount,
      missing: missingCount,
      conflicts: contradictions.length,
      vagueCount: vagueFlags.length,
      risksCount: risks.length,
      unresolvedDecisions: unclearCount + missingCount + contradictions.length,
    },
  };
}

/**
 * Recomputes Clarity Score, Definition of Done, Editable Brief, Deliverables Checklist,
 * Risk Intelligence, Layer metrics, and KPI totals after hybrid AI enrichment or manual edits.
 */
export function recalculateAnalysis(
  base: AnalysisResult,
  mergedRequirements: RequirementItem[],
  mergedContradictions: Contradiction[],
  mergedQuestions: ClientQuestion[],
): AnalysisResult {
  const verifiedAll = verifyRequirementsEvidence(base.originalRequest, mergedRequirements);

  // Drop redundant "Missing" placeholder items when a verified Confirmed/Unclear item now covers that category
  const coveredCategories = new Set(
    verifiedAll.filter((r) => r.status !== 'Missing').map((r) => r.category),
  );
  const verifiedReqs = verifiedAll.filter((r) => {
    if (r.status !== 'Missing') return true;
    // Keep Deliverable missing if only general deliverable exists without page count; drop others once covered
    if (r.category === 'Deliverable' && /page count/i.test(r.title)) return true;
    if (r.category === 'Responsibility') return true;
    return !coveredCategories.has(r.category);
  });

  const extracted = verifiedReqs.filter((r) => r.status !== 'Missing');
  const confirmed = verifiedReqs.filter((r) => r.status === 'Confirmed').length;
  const unclear = verifiedReqs.filter((r) => r.status === 'Unclear').length;
  const missing = verifiedReqs.filter((r) => r.status === 'Missing').length;
  const verifiedCount = verifiedReqs.filter((r) => r.status !== 'Missing' && r.evidenceVerified).length;

  const risks = detectRisks(verifiedReqs, base.vagueFlags, mergedContradictions);
  const acceptanceCriteria = generateDefinitionOfDone(verifiedReqs);
  const brief = buildEditableBrief(verifiedReqs, mergedContradictions, acceptanceCriteria.length);
  const checklist = buildChecklist(verifiedReqs, mergedContradictions);
  const { score: clarityScore, ...clarityBreakdown } = computeClarityScore(
    verifiedReqs,
    base.vagueFlags,
    mergedContradictions,
  );

  const layers: IntelligenceLayerMetric[] = [
    {
      layer: 'L1',
      name: 'Requirement Extraction',
      findings: extracted.length,
      summary: `${extracted.length} explicit item(s) extracted across deliverables, features, constraints, timeline, budget & ownership.`,
    },
    {
      layer: 'L2',
      name: 'Ambiguity Analysis',
      findings: base.vagueFlags.length,
      summary:
        base.vagueFlags.length > 0
          ? `Flagged ${base.vagueFlags.length} subjective term(s) such as ${base.vagueFlags.slice(0, 3).map((v) => `"${v.term}"`).join(', ')}.`
          : 'No subjective or vague phrasing detected.',
    },
    {
      layer: 'L3',
      name: 'Evidence Validation',
      findings: verifiedCount,
      summary: `${verifiedCount}/${extracted.length} extracted item(s) verified verbatim against the original wording.`,
    },
    {
      layer: 'L4',
      name: 'Contradiction Detection',
      findings: mergedContradictions.length,
      summary:
        mergedContradictions.length > 0
          ? `Detected ${mergedContradictions.length} conflicting instruction(s) with dual quoted evidence.`
          : 'No internal contradictions detected.',
    },
    {
      layer: 'L5',
      name: 'Completeness Analysis',
      findings: missing,
      summary: `${COMPLETENESS_CHECKS.length - missing}/${COMPLETENESS_CHECKS.length} essential brief dimensions addressed; ${missing} missing.`,
    },
    {
      layer: 'L6',
      name: 'Risk Intelligence',
      findings: risks.length,
      summary: `${risks.filter((r) => r.severity === 'High').length} high, ${risks.filter((r) => r.severity === 'Medium').length} medium, ${risks.filter((r) => r.severity === 'Low').length} low severity risks.`,
    },
  ];

  return {
    ...base,
    requirements: verifiedReqs,
    contradictions: mergedContradictions,
    risks,
    checklist,
    acceptanceCriteria,
    questions: mergedQuestions,
    brief,
    clarityScore,
    clarityBreakdown,
    layers,
    metrics: {
      totalExtracted: extracted.length,
      confirmed,
      unclear,
      missing,
      conflicts: mergedContradictions.length,
      vagueCount: base.vagueFlags.length,
      risksCount: risks.length,
      unresolvedDecisions: unclear + missing + mergedContradictions.length,
    },
  };
}
