import type { AcceptanceCriterion, RequirementItem } from '../types/brief';

interface DoDTemplate {
  test: (req: RequirementItem) => boolean;
  given: string;
  when: string;
  then: string;
  scenarios: string[];
}

const DOD_TEMPLATES: DoDTemplate[] = [
  {
    test: (r) => /guest\s+checkout|no-login/i.test(r.title),
    given: 'A first-time visitor with no registered account browses the store',
    when: 'They proceed through checkout as a guest and place an order',
    then: 'The order completes end to end without forcing account registration or password creation, and sends confirmation to the provided contact email.',
    scenarios: [
      'Visitor can complete checkout without creating an account or signing in.',
      'Required contact/delivery fields validate inline with clear error messages.',
      'Guest confirmation screen displays order reference without exposing other customers’ orders.',
    ],
  },
  {
    test: (r) => !/no-login|guest/i.test(r.title) && /login|auth|account/i.test(r.title),
    given: 'A registered user is on the sign-in screen',
    when: 'They submit valid or invalid credentials, or trigger logout',
    then: 'Valid credentials open an authenticated session, invalid ones show a clear rejection without leaking account existence, and logout revokes the session token.',
    scenarios: [
      'Successful login with valid email/password redirects to the authorised landing view.',
      'Invalid password or unknown email displays an accessible error message and does not create a session.',
      'Logout clears session state and blocks back-button access to protected views.',
      'Rate-limiting or lockout safeguard prevents rapid repeated failed attempts.',
    ],
  },
  {
    test: (r) => /payment|stripe|billing|invoice/i.test(r.title),
    given: 'A user completes a payable action with a configured test payment method',
    when: 'They submit payment details for processing',
    then: 'Approved payments record a confirmed receipt and update status exactly once; declined cards surface a recoverable error without double-charging.',
    scenarios: [
      'Successful test card charge marks the order/invoice as Paid and shows a transaction reference.',
      'Declined or expired card keeps the order Pending and allows retrying without losing entered data.',
      'Duplicate submit clicks or webhook retries are handled idempotently (no duplicate charges).',
      'Payment errors log correlation IDs without storing raw card numbers.',
    ],
  },
  {
    test: (r) => /cart|checkout/i.test(r.title),
    given: 'A shopper views a product with available stock',
    when: 'They add items, change quantities, remove items, and proceed through checkout',
    then: 'Subtotal, taxes/shipping rules (once confirmed), and line items update accurately and persist through the checkout flow.',
    scenarios: [
      'Adding/updating quantity recalculates line totals and cart count immediately.',
      'Removing the last item displays an empty-cart state with a link back to the catalog.',
      'Out-of-stock or invalid quantity values are blocked with clear inline guidance.',
      'Checkout validates required shipping/contact fields before allowing submission.',
    ],
  },
  {
    test: (r) => /search|filter/i.test(r.title),
    given: 'A user browses a populated catalog or list view',
    when: 'They enter a search query and apply or combine filters',
    then: 'Matching items return accurately, non-matching queries show a helpful empty state, and clearing filters restores the full list.',
    scenarios: [
      'Keyword search returns case-insensitive matches across title/category fields.',
      'Combining search + category filter returns only the strict intersection of records.',
      'Zero-match query shows a clear empty state with a "Reset filters" control.',
    ],
  },
  {
    test: (r) => /dashboard|admin/i.test(r.title),
    given: 'An authorised administrator signs in to the management console',
    when: 'They open the dashboard and inspect summary views or update records',
    then: 'Metrics reflect stored records accurately, unauthorised roles receive 403/redirect, and edits persist across reload.',
    scenarios: [
      'Non-admin user cannot access admin routes directly via URL.',
      'Dashboard totals match underlying record counts with accurate empty states when zero records exist.',
      'Record updates show confirmation feedback and survive a full page refresh.',
    ],
  },
  {
    test: (r) => /notification|email|sms|push/i.test(r.title),
    given: 'A qualifying trigger event occurs (e.g., order placed or status changed)',
    when: 'The system dispatches the notification',
    then: 'The message renders with accurate dynamic fields and failures are logged without blocking the primary user flow.',
    scenarios: [
      'Trigger event delivers one properly formatted notification containing exact record details.',
      'Simulated provider failure does not crash the primary user transaction and is queued/logged for retry.',
      'User/recipient details are escaped to prevent template injection.',
    ],
  },
  {
    test: (r) => /offline/i.test(r.title),
    given: 'The device has airplane mode enabled or zero network connectivity',
    when: 'The user opens cached views and creates or updates local records',
    then: 'Core confirmed workflows complete locally with zero network errors and persist across app restarts.',
    scenarios: [
      'App launches cold while offline and displays previously saved data.',
      'Creating/editing a record offline persists locally after closing and reopening the app.',
      'No unguarded remote requests cause blocking spinners or unhandled exceptions offline.',
    ],
  },
  {
    test: (r) => /form|booking|inquiry/i.test(r.title),
    given: 'A visitor opens the form or booking workflow',
    when: 'They submit incomplete, malformed, or valid input',
    then: 'Validation catches missing/invalid fields inline, and valid submissions return a confirmation state with persisted record/receipt.',
    scenarios: [
      'Missing required fields or invalid email format block submission with accessible error messages.',
      'Valid submission displays confirmation feedback and disables repeat-submit while in flight.',
      'Form inputs support full keyboard navigation and clear focus states.',
    ],
  },
  {
    test: (r) => /page count|named pages|website|storefront|mobile app/i.test(r.title),
    given: 'The production build is deployed to the agreed staging URL or test device',
    when: 'A reviewer walks through every confirmed page/screen',
    then: 'Every confirmed screen loads without console errors, broken links, or placeholder lorem ipsum, across agreed viewports.',
    scenarios: [
      'Navigation links route cleanly to each confirmed page/screen with no 404 errors.',
      'No unhandled browser console errors or failed critical asset requests occur.',
      'Layout remains readable without horizontal overflow on desktop and mobile widths.',
    ],
  },
  {
    test: (r) => /content|asset/i.test(r.title),
    given: 'Final client-supplied assets are uploaded and linked',
    when: 'Each page renders in production',
    then: 'Approved copy, logos, and compressed media render cleanly with meaningful alt text and zero placeholder assets remaining.',
    scenarios: [
      'All images carry descriptive alt text and load without distortion or broken links.',
      'No draft/placeholder copy remains on any confirmed screen.',
    ],
  },
  {
    test: (r) => /export|csv|pdf/i.test(r.title),
    given: 'A user triggers an export action from a populated or empty view',
    when: 'The file is generated and downloaded',
    then: 'The exported file opens cleanly with matching rows, proper headers, and safe formatting for special characters.',
    scenarios: [
      'Exported row count and column values match the currently displayed data.',
      'Commas, quotes, and Unicode characters are escaped cleanly without corrupting columns.',
    ],
  },
  {
    test: (r) => /responsive|accessibility/i.test(r.title),
    given: 'The interface is tested on desktop, tablet, and mobile viewports plus keyboard-only navigation',
    when: 'A reviewer tabs through controls and inspects contrast/labels',
    then: 'Interactive elements remain focusable, contrast meets WCAG AA (4.5:1), and layouts adapt without clipping.',
    scenarios: [
      'All buttons, inputs, and links are reachable via Tab/Shift+Tab with visible focus rings.',
      'Text and badge colour combinations satisfy WCAG AA contrast checks.',
    ],
  },
  {
    test: (r) => /deadline|timeline/i.test(r.title),
    given: 'All confirmed v1 deliverables pass QA checks on staging',
    when: 'The agreed launch date arrives',
    then: 'Production cutover completes with agreed smoke checks passing and handover checklist reviewed.',
    scenarios: [
      'Staging sign-off is captured prior to production release.',
      'Post-deploy smoke test verifies primary user journey on the live URL.',
    ],
  },
  {
    test: (r) => /multi-language|localisation/i.test(r.title),
    given: 'A user switches the active language selector',
    when: 'The UI reloads labels and navigation',
    then: 'All confirmed UI strings display in the selected language without layout overflow or missing keys.',
    scenarios: [
      'Switching languages updates navigation, buttons, and validation messages consistently.',
      'No raw translation keys (e.g. `nav.home_title`) are visible in the UI.',
    ],
  },
  {
    test: (r) => /role|permission/i.test(r.title),
    given: 'Test accounts exist for each confirmed role',
    when: 'Each role attempts authorised and restricted actions',
    then: 'Permitted actions succeed and restricted routes/mutations are denied server-side as well as hidden in UI.',
    scenarios: [
      'Lower-privilege user receives explicit denial when requesting restricted data directly.',
      'Higher-privilege role can perform all scoped management tasks cleanly.',
    ],
  },
];

/**
 * Innovation 03: Generates measurable Definition of Done acceptance criteria
 * strictly from CONFIRMED requirements with verified source quotes.
 * Never fabricates acceptance criteria for Missing or Unclear items.
 */
export function generateDefinitionOfDone(requirements: RequirementItem[]): AcceptanceCriterion[] {
  const confirmed = requirements.filter(
    (r) =>
      r.status === 'Confirmed' &&
      r.evidenceVerified &&
      Boolean(r.sourceQuote) &&
      !['Budget', 'Scope'].includes(r.category),
  );

  const criteria: AcceptanceCriterion[] = [];
  for (const req of confirmed) {
    const matched = DOD_TEMPLATES.find((t) => t.test(req));
    if (matched) {
      criteria.push({
        id: `DOD-${String(criteria.length + 1).padStart(2, '0')}`,
        requirementId: req.id,
        requirementTitle: req.title,
        given: matched.given,
        when: matched.when,
        then: matched.then,
        testScenarios: matched.scenarios,
        sourceQuote: req.sourceQuote ?? '',
      });
    } else {
      criteria.push({
        id: `DOD-${String(criteria.length + 1).padStart(2, '0')}`,
        requirementId: req.id,
        requirementTitle: req.title,
        given: `The confirmed requirement "${req.title}" is implemented in staging`,
        when: 'The reviewer verifies it against the original client phrase',
        then: `Behaviour matches the confirmed statement without relying on unverified assumptions.`,
        testScenarios: [
          `Demonstrate "${req.title}" working end to end on the staging build.`,
          'Verify error/empty states fail gracefully with actionable user feedback.',
          'Obtain explicit stakeholder sign-off before marking complete.',
        ],
        sourceQuote: req.sourceQuote ?? '',
      });
    }
  }
  return criteria;
}
