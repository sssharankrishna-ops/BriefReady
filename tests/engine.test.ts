import { describe, expect, it } from 'vitest';
import {
  analyzeRequest,
  compareRequests,
  detectContradictions,
  formatBriefMarkdown,
  formatBriefPlainText,
  formatClientQuestionsMessage,
  priorityLabel,
  recalculateAnalysis,
  verifyRequirementsEvidence,
} from '../src/engine';
import { AnalysisResultSchema } from '../src/types/brief';
import { SAMPLE_REQUESTS } from '../src/data/samples';

describe('BriefReady 6-layer requirement intelligence engine', () => {
  it('flags vague wording and marks missing fields without inventing details on classic PDF prompt', () => {
    const result = analyzeRequest('Build a modern website quickly.');

    expect(result.vagueFlags.map((v) => v.term.toLowerCase())).toContain('modern');
    expect(result.vagueFlags.map((v) => v.term.toLowerCase())).toContain('quickly');

    // No firm deadline, budget, content owner, or page count should be invented
    expect(result.brief.timeline).toBe('To be confirmed');
    expect(result.brief.budget).toBe('To be confirmed');
    expect(result.brief.contentOwner).toBe('To be confirmed');

    const missingCategories = result.requirements
      .filter((r) => r.status === 'Missing')
      .map((r) => r.category);
    expect(missingCategories).toContain('Timeline');
    expect(missingCategories).toContain('Content');
    expect(missingCategories).toContain('Budget');
    expect(missingCategories).toContain('Acceptance');

    // Clarity score must reflect heavy ambiguity
    expect(result.clarityScore).toBeLessThan(40);
    // Must produce short prioritised questions
    expect(result.questions.length).toBeGreaterThanOrEqual(4);
    expect(result.questions[0].priority).toBe('P1');
  });

  it('guarantees verbatim offset integrity for every cited requirement quote', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'ecommerce-email')!;
    const result = analyzeRequest(sample.text);

    const cited = result.requirements.filter((r) => r.status !== 'Missing');
    expect(cited.length).toBeGreaterThan(5);

    for (const item of cited) {
      expect(item.evidenceVerified).toBe(true);
      expect(item.sourceQuote).toBeTruthy();
      expect(item.quoteStart).not.toBeNull();
      expect(item.quoteEnd).not.toBeNull();
      const slice = result.originalRequest.slice(item.quoteStart!, item.quoteEnd!);
      expect(slice).toBe(item.sourceQuote);
    }
  });

  it('downgrades unverified/hallucinated quotes from Confirmed to Unclear via Layer 3 guard', () => {
    const verified = verifyRequirementsEvidence('Build a modern website quickly.', [
      {
        id: 'REQ-HALLUCINATED',
        title: 'AI Recommendation Engine',
        description: 'Fake item',
        category: 'Feature',
        status: 'Confirmed',
        sourceQuote: 'Must include a neural recommendation engine by Q1',
        quoteStart: null,
        quoteEnd: null,
        evidenceVerified: true,
        vagueTerms: [],
        rationale: 'Test AI claim',
      },
    ]);

    expect(verified[0].evidenceVerified).toBe(false);
    expect(verified[0].status).toBe('Unclear');
    expect(verified[0].rationale).toContain('Evidence guard');
  });

  it('Innovation 01: detects offline-only vs online payment and real-time sync contradictions', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'contradictory-field-app')!;
    const conflicts = detectContradictions(sample.text);

    expect(conflicts.length).toBeGreaterThanOrEqual(2);
    expect(conflicts.some((c) => /offline/i.test(c.title) && /payment/i.test(c.title))).toBe(true);
    expect(conflicts.some((c) => /offline/i.test(c.title) && /real-time/i.test(c.title))).toBe(true);

    for (const c of conflicts) {
      expect(c.quoteA.length).toBeGreaterThan(0);
      expect(c.quoteB.length).toBeGreaterThan(0);
      expect(sample.text.toLowerCase()).toContain(c.quoteA.toLowerCase());
      expect(sample.text.toLowerCase()).toContain(c.quoteB.toLowerCase());
    }
  });

  it('Innovation 02: Change Impact Analyzer detects added dashboard, multi-language & removed guest checkout', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'ecommerce-email')!;
    const baseline = analyzeRequest(sample.text);
    const report = compareRequests(baseline, sample.revisedText!);

    expect(report.addedCount).toBeGreaterThanOrEqual(2);
    expect(report.changes.some((c) => c.changeType === 'Added' && /dashboard/i.test(c.title))).toBe(
      true,
    );
    expect(
      report.changes.some((c) => c.changeType === 'Added' && /multi-language/i.test(c.title)),
    ).toBe(true);
    expect(
      report.changes.some(
        (c) =>
          (c.changeType === 'Removed' || c.changeType === 'Modified') &&
          /guest checkout/i.test(c.title),
      ),
    ).toBe(true);
  });

  it('Innovation 03: Definition of Done generates measurable login criteria ONLY for confirmed items', () => {
    // Vague prompt should not fabricate fake acceptance tests
    const vague = analyzeRequest('Build a modern website quickly.');
    expect(vague.acceptanceCriteria.length).toBe(0);

    // Rich e-commerce prompt with confirmed login should produce testable login scenarios
    const ecom = analyzeRequest(SAMPLE_REQUESTS.find((s) => s.id === 'ecommerce-email')!.text);
    const loginDod = ecom.acceptanceCriteria.find((a) => /auth|login/i.test(a.requirementTitle));
    expect(loginDod).toBeDefined();
    expect(loginDod!.testScenarios.some((s) => /valid email\/password/i.test(s))).toBe(true);
    expect(loginDod!.testScenarios.some((s) => /invalid password/i.test(s))).toBe(true);
    expect(loginDod!.testScenarios.some((s) => /logout/i.test(s))).toBe(true);
  });

  it('detects static-only vs backend auth/dashboard conflicts', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'static-portal-conflict')!;
    const result = analyzeRequest(sample.text);
    expect(result.contradictions.some((c) => /static/i.test(c.title))).toBe(true);
    expect(result.contradictions.some((c) => /public/i.test(c.title))).toBe(true);
  });

  it('exports Markdown brief and channel-specific client question messages cleanly', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'ecommerce-email')!;
    const result = analyzeRequest(sample.text);

    const md = formatBriefMarkdown(result, result.brief, result.checklist, result.questions);
    expect(md).toContain('## Original Client Request (Verbatim)');
    expect(md.toLowerCase()).toContain('organic teas');
    expect(md).toContain('## Acceptance Criteria & Definition of Done');
    expect(md).toContain('## Prioritised Client Clarification Questions');

    const emailMsg = formatClientQuestionsMessage(result.questions, 'email');
    expect(emailMsg).toContain('Subject:');
    const chatMsg = formatClientQuestionsMessage(result.questions, 'chat');
    expect(chatMsg).toContain('1. [P');
  });

  it('handles Unicode, punctuation, and whitespace safely', () => {
    const result = analyzeRequest(
      '  Need a web app for customers — budget is ₹80,000, launch by 2027-05-01. 🚀  ',
    );
    expect(result.clarityScore).toBeGreaterThanOrEqual(8);
    expect(result.clarityScore).toBeLessThanOrEqual(98);
    expect(result.brief.budget).toContain('₹80,000');
    expect(result.brief.timeline).toContain('2027-05-01');
  });

  it('ignores explicitly negated or removed features (e.g., "Phase 1 skips AI chat")', () => {
    const result = analyzeRequest(
      'Build a web app for our field team. Phase 1 skips AI chat and we removed guest checkout. Budget is $12,000, launch 30 April 2027.',
    );
    const activeTitles = result.requirements
      .filter((r) => r.status !== 'Missing')
      .map((r) => r.title.toLowerCase());
    expect(activeTitles.some((t) => /ai \/ chatbot/.test(t))).toBe(false);
    expect(activeTitles.some((t) => /guest checkout/.test(t))).toBe(false);
  });

  it('extracts "Target launch date is 15 February 2027" and separates Guest Checkout DoD from Login DoD', () => {
    const ecom = analyzeRequest(SAMPLE_REQUESTS.find((s) => s.id === 'ecommerce-email')!.text);
    expect(ecom.brief.timeline).toContain('15 February 2027');

    const guestDod = ecom.acceptanceCriteria.find((a) => /guest checkout/i.test(a.requirementTitle));
    expect(guestDod).toBeDefined();
    expect(guestDod!.testScenarios.some((s) => /without creating an account/i.test(s))).toBe(true);
    expect(guestDod!.testScenarios.some((s) => /invalid password/i.test(s))).toBe(false);
  });

  it('cites explicit budget/date phrase for CNF-03 tight-budget vs complex-scope conflict', () => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === 'contradictory-field-app')!;
    const conflicts = detectContradictions(sample.text);
    const budgetConflict = conflicts.find((c) => /tight \/ fixed/i.test(c.title));
    expect(budgetConflict).toBeDefined();
    expect(budgetConflict!.quoteA).toMatch(/\$5,000|next Friday/i);
  });

  it('exports valid TXT brief with High/Medium/Low priorities and passes Zod v4 schema', () => {
    const ecom = analyzeRequest(SAMPLE_REQUESTS.find((s) => s.id === 'ecommerce-email')!.text);
    const parsed = AnalysisResultSchema.safeParse(ecom);
    expect(parsed.success).toBe(true);

    const txt = formatBriefPlainText(ecom, ecom.brief, ecom.checklist, ecom.questions);
    expect(txt).toContain('PROJECT OVERVIEW');
    expect(txt).toContain('CONFIRMED REQUIREMENTS');
    expect(txt).toContain('ORIGINAL CLIENT REQUEST (VERBATIM)');
    expect(priorityLabel('P1')).toBe('High');
    expect(priorityLabel('P2')).toBe('Medium');
    expect(priorityLabel('P3')).toBe('Low');
  });

  it('recalculateAnalysis syncs AI-discovered items into Clarity Score, Brief, Checklist, DoD & Layers', () => {
    const base = analyzeRequest(
      'Build a modern website quickly for our organic bakery. We need online catering orders with pickup scheduling, Instagram gallery embed, and allergen labels on every menu item.',
    );
    const updated = recalculateAnalysis(
      base,
      [
        ...base.requirements,
        {
          id: 'REQ-AI-01',
          title: 'Online catering orders with pickup scheduling',
          description: 'AI-surfaced feature',
          category: 'Feature',
          status: 'Confirmed',
          sourceQuote: 'online catering orders with pickup scheduling',
          quoteStart: null,
          quoteEnd: null,
          evidenceVerified: false,
          vagueTerms: [],
          rationale: 'Verified by AI pass',
        },
        {
          id: 'REQ-AI-02',
          title: 'Instagram gallery embed',
          description: 'AI-surfaced feature',
          category: 'Feature',
          status: 'Confirmed',
          sourceQuote: 'Instagram gallery embed',
          quoteStart: null,
          quoteEnd: null,
          evidenceVerified: false,
          vagueTerms: [],
          rationale: 'Verified by AI pass',
        },
        {
          id: 'REQ-AI-03',
          title: 'Allergen labels on every menu item',
          description: 'AI-surfaced content requirement',
          category: 'Content',
          status: 'Confirmed',
          sourceQuote: 'allergen labels on every menu item',
          quoteStart: null,
          quoteEnd: null,
          evidenceVerified: false,
          vagueTerms: [],
          rationale: 'Verified by AI pass',
        },
      ],
      base.contradictions,
      base.questions,
    );

    expect(updated.metrics.confirmed).toBe(base.metrics.confirmed + 3);
    expect(updated.metrics.missing).toBeLessThan(base.metrics.missing);
    expect(updated.clarityScore).toBeGreaterThan(base.clarityScore);
    expect(updated.acceptanceCriteria.length).toBeGreaterThan(base.acceptanceCriteria.length);
    expect(updated.brief.deliverablesSummary).toContain('Online catering orders');
    expect(updated.checklist.some((c) => /catering/i.test(c.label))).toBe(true);
    expect(updated.layers.find((l) => l.layer === 'L1')?.findings).toBe(
      base.metrics.totalExtracted + 3,
    );
  });
});
