import type { Contradiction, RiskSeverity } from '../types/brief';
import { excerptForMatch, splitIntoSpans } from './utils';

interface ConflictPattern {
  id: string;
  title: string;
  severity: RiskSeverity;
  patternA: RegExp;
  patternB: RegExp;
  explanation: string;
  resolutionQuestion: string;
}

const CONFLICT_PATTERNS: ConflictPattern[] = [
  {
    id: 'conflict-offline-payment',
    title: 'Offline-only constraint vs online payment processing',
    severity: 'High',
    patternA: /\b(?:completely\s+offline(?:-only)?|strictly\s+offline|offline[- ]only|zero\s+internet(?:\s+dependency)?|no\s+internet(?:\s+connection|\s+required|\s+dependency)?|without\s+internet)\b/i,
    patternB: /\b(?:online\s+payments?|stripe|paypal|razorpay|pay\s+invoices?\s+(?:via|online|with)|payment\s+(?:processing|gateway)|credit\s+card\s+processing)\b/i,
    explanation:
      'Live payment gateways require an active internet connection for authorisation, fraud checks, and PCI compliance, which directly conflicts with an offline-only requirement.',
    resolutionQuestion:
      'Should payments be queued offline and charged later once connected, or can the app require internet access during checkout?',
  },
  {
    id: 'conflict-offline-realtime',
    title: 'Offline-only constraint vs real-time live sync',
    severity: 'High',
    patternA: /\b(?:completely\s+offline(?:-only)?|strictly\s+offline|offline[- ]only|zero\s+internet(?:\s+dependency)?|no\s+internet(?:\s+connection|\s+required|\s+dependency)?|without\s+internet)\b/i,
    patternB: /\b(?:real[- ]?time(?:\s+push|\s+sync|\s+updates?)?|live\s+(?:sync|updates?|tracking)|instant\s+sync|push\s+sync|websockets?|live\s+notifications?)\b/i,
    explanation:
      'Real-time push sync requires continuous network communication with a server, contradicting zero-internet / offline-only operation.',
    resolutionQuestion:
      'Do you mean offline-first with background sync whenever connectivity returns, rather than strictly offline-only?',
  },
  {
    id: 'conflict-static-backend',
    title: 'Static / no-backend constraint vs dynamic features',
    severity: 'High',
    patternA: /\b(?:static\s+(?:only|website|site|html)|no\s+backend|no\s+server|no\s+database)\b/i,
    patternB: /\b(?:user\s+login|user\s+accounts?|authentication|admin\s+dashboard|online\s+payments?|database|order\s+management|inventory\s+tracking|real[- ]?time)\b/i,
    explanation:
      'Authentication, admin dashboards, payments, and persistent user data require server-side logic or managed backend services, contradicting a static / no-backend constraint.',
    resolutionQuestion:
      'Are you open to a lightweight managed backend/serverless API (e.g., Supabase/Firebase/Node API) to power these dynamic features?',
  },
  {
    id: 'conflict-guest-auth',
    title: 'No-login / guest-only access vs user accounts',
    severity: 'High',
    patternA: /\b(?:no\s+login(?:\s+required)?|without\s+(?:an?\s+)?(?:account|login|sign[- ]?up)|guest[- ]only|anonymous[- ]only)\b/i,
    patternB: /\b(?:user\s+accounts?|saved\s+(?:order\s+)?history|personal(?:ised|ized)\s+dashboard|profile\s+page|member\s+login|role[- ]based)\b/i,
    explanation:
      'Requiring zero login/accounts conflicts with personalised dashboards, saved histories, or role-based access unless guests have a separate restricted path.',
    resolutionQuestion:
      'Should guest mode apply only to browsing/checkout while accounts remain optional for order history and admin access?',
  },
  {
    id: 'conflict-no3p-saas',
    title: 'No third-party services vs named external integrations',
    severity: 'High',
    patternA: /\b(?:no\s+third[- ]party(?:\s+tools|\s+services|\s+apis)?|self[- ]hosted\s+only|zero\s+external\s+(?:apis|services|dependencies))\b/i,
    patternB: /\b(?:stripe|paypal|razorpay|shopify|twilio|firebase|openai|gemini|chatgpt|google\s+analytics|mailchimp|sendgrid|hubspot)\b/i,
    explanation:
      'The request forbids third-party dependencies while explicitly naming external SaaS providers or APIs.',
    resolutionQuestion:
      'Which external services are approved exceptions, or should we scope self-hosted alternatives with higher build/maintenance effort?',
  },
  {
    id: 'conflict-public-private',
    title: 'Public open access vs internal / confidential restriction',
    severity: 'High',
    patternA: /\b(?:public(?:ly)?\s+(?:accessible|open)|open\s+to\s+everyone|anyone\s+can\s+view|seo[- ]indexed)\b/i,
    patternB: /\b(?:internal[- ]only|employees[- ]only|private\s+access|confidential\s+portal|invite[- ]only)\b/i,
    explanation:
      'Parts of the request imply open public discovery while another statement mandates private/internal-only access.',
    resolutionQuestion:
      'Which specific pages should be public (e.g., marketing landing page) and which must sit strictly behind authenticated internal access?',
  },
  {
    id: 'conflict-fixed-low-budget-ai',
    title: 'Tight / fixed timeline or budget vs high-complexity scope',
    severity: 'Medium',
    patternA: /\b(?:(?:[$£€]\s?[1-5],?\d{3}|₹\s?[1-9]\d?,?\d{3})\s*(?:fixed|max|cap|total)?|next\s+(?:monday|tuesday|wednesday|thursday|friday|week)|this\s+(?:friday|week)|in\s+(?:[1-7]\s+days?|1\s+week))\b/i,
    patternB: /\b(?:custom\s+ai|ai\s+chat(?:bot)?|marketplace|multi[- ]vendor|real[- ]?time\s+(?:sync|push)|offline[- ]only|admin\s+dashboard\s+.*payment)\b/i,
    explanation:
      'A compressed deadline or tight fixed budget conflicts with complex modules (AI chat, real-time sync, offline storage, payments, and admin tooling) in a single v1 release.',
    resolutionQuestion:
      'Which 2–3 core features must ship in Phase 1 to meet the deadline/budget, and what can move to Phase 2?',
  },
  {
    id: 'conflict-simple-enterprise',
    title: '"Simple" positioning vs multi-module complexity',
    severity: 'Medium',
    patternA: /\b(?:simple|minimal|basic|lightweight)\s+(?:website|site|app|dashboard|portal|system|mvp)\b/i,
    patternB: /\b(?:multi[- ]language|role[- ]based|ai\s+chat|real[- ]?time|offline[- ]only|payment\s+processing|inventory\s+management|analytics\s+dashboard)\b/i,
    explanation:
      'Describing the build as "simple" or "basic" understates the engineering effort required by complex requested capabilities.',
    resolutionQuestion:
      'Can we explicitly lock the v1 feature checklist so everyone agrees on what stays inside the "simple" release boundary?',
  },
  {
    id: 'conflict-no-maintenance-live',
    title: 'Zero maintenance expectation vs live transactional / AI features',
    severity: 'Medium',
    patternA: /\b(?:zero\s+maintenance|no\s+maintenance|set\s+and\s+forget|never\s+needs?\s+updates?)\b/i,
    patternB: /\b(?:stripe|paypal|payments?|ai\s+chat|llm|mobile\s+app|ios\s+and\s+android|security\s+updates|authentication|user\s+accounts?)\b/i,
    explanation:
      'Payments, auth, AI APIs, and mobile OS releases require periodic security patches, key rotation, and dependency updates.',
    resolutionQuestion:
      'Who will handle ongoing security updates, API key renewals, and OS compatibility patches after handover?',
  },
];

function findFirstMatch(text: string, pattern: RegExp) {
  const spans = splitIntoSpans(text);
  for (const span of spans) {
    const match = pattern.exec(span.text);
    if (match && match.index !== undefined) {
      // Ignore matches that are explicitly skipped, removed, or deferred
      const prefix = span.text.slice(Math.max(0, match.index - 32), match.index);
      if (/\b(?:skip(?:s|ped|ping)?|removed|dropped|no\s+longer|without|exclude[ds]?)\s+(?:the\s+|any\s+|a\s+|an\s+)?$/i.test(prefix)) {
        continue;
      }
      return excerptForMatch(span, match.index, match[0].length);
    }
  }
  return null;
}

/**
 * Innovation 01: Detects conflicting instructions inside a single request
 * and attaches verbatim quoted evidence for both sides of each conflict.
 */
export function detectContradictions(originalRequest: string): Contradiction[] {
  const results: Contradiction[] = [];

  for (const cp of CONFLICT_PATTERNS) {
    const matchA = findFirstMatch(originalRequest, cp.patternA);
    const matchB = findFirstMatch(originalRequest, cp.patternB);
    if (!matchA || !matchB) continue;

    // Ensure two distinct matches even if they live in the same sentence
    results.push({
      id: `CNF-${String(results.length + 1).padStart(2, '0')}`,
      title: cp.title,
      explanation: cp.explanation,
      severity: cp.severity,
      quoteA: matchA.quote,
      quoteB: matchB.quote,
      quoteAStart: matchA.start,
      quoteAEnd: matchA.end,
      quoteBStart: matchB.start,
      quoteBEnd: matchB.end,
      resolutionQuestion: cp.resolutionQuestion,
    });
  }

  // Also check explicit conflicting numeric dates or conflicting budgets inside one request
  const budgetRegex = /([$£€₹]\s?\d[\d,]*(?:\.\d{1,2})?\s*(?:k|m)?)/gi;
  const budgetHits: Array<{ val: string; norm: number; quote: string; start: number; end: number }> = [];
  for (const span of splitIntoSpans(originalRequest)) {
    let m: RegExpExecArray | null;
    while ((m = budgetRegex.exec(span.text)) !== null) {
      const raw = m[1];
      const numeric = parseFloat(raw.replace(/[^0-9.]/g, '')) * (/k$/i.test(raw) ? 1000 : /m$/i.test(raw) ? 1_000_000 : 1);
      if (!Number.isNaN(numeric) && numeric > 0) {
        const exc = excerptForMatch(span, m.index, raw.length);
        budgetHits.push({ val: raw, norm: numeric, ...exc });
      }
    }
  }
  if (budgetHits.length >= 2) {
    const first = budgetHits[0];
    const distinct = budgetHits.find((b) => Math.abs(b.norm - first.norm) / Math.max(first.norm, b.norm) > 0.25);
    if (distinct && !/between|range|to|-/i.test(originalRequest.slice(Math.min(first.start, distinct.start), Math.max(first.end, distinct.end)))) {
      results.push({
        id: `CNF-${String(results.length + 1).padStart(2, '0')}`,
        title: `Conflicting budget figures (${first.val} vs ${distinct.val})`,
        explanation:
          'Multiple distinct budget figures appear in the request without clarifying whether they represent a range, phases, or a revised cap.',
        severity: 'Medium',
        quoteA: first.quote,
        quoteB: distinct.quote,
        quoteAStart: first.start,
        quoteAEnd: first.end,
        quoteBStart: distinct.start,
        quoteBEnd: distinct.end,
        resolutionQuestion: `Should the approved v1 budget be ${first.val} or ${distinct.val}, or is one figure inclusive of Phase 2?`,
      });
    }
  }

  return results;
}
