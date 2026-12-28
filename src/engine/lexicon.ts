import type { RequirementCategory } from '../types/brief';

export interface VagueTermEntry {
  term: string;
  pattern: RegExp;
  reason: string;
  clarificationHint: string;
}

export const VAGUE_TERMS: VagueTermEntry[] = [
  {
    term: 'modern',
    pattern: /\bmodern(?:-looking)?\b/gi,
    reason: 'Visual style is subjective — "modern" can mean minimalist, brutalist, editorial, dark-mode SaaS, or glassmorphic.',
    clarificationHint: 'Share 2–3 reference sites you like (and one you dislike) plus brand colors or fonts.',
  },
  {
    term: 'simple',
    pattern: /\bsimple\b/gi,
    reason: '"Simple" hides the actual feature boundary and user flow complexity.',
    clarificationHint: 'List the exact actions a user must complete and any features that are explicitly out of scope.',
  },
  {
    term: 'minimal',
    pattern: /\bminimal(?:ist|istic)?\b/gi,
    reason: 'Minimal visual design does not specify how many sections, screens, or states are needed.',
    clarificationHint: 'Confirm the target page/screen count and mandatory content blocks per screen.',
  },
  {
    term: 'clean',
    pattern: /\bclean(?:\s+design|\s+look|\s+ui)?\b/gi,
    reason: 'Subjective aesthetic adjective without measurable design guidelines.',
    clarificationHint: 'Provide brand guidelines, Figma references, or preferred layout density.',
  },
  {
    term: 'sleek',
    pattern: /\bsleek\b/gi,
    reason: 'Subjective aesthetic wording without concrete visual or motion specifications.',
    clarificationHint: 'Clarify whether custom illustrations, animations, or dark/light themes are expected.',
  },
  {
    term: 'professional',
    pattern: /\bprofessional(?:-looking)?\b/gi,
    reason: 'Broad quality expectation that differs across industries and budgets.',
    clarificationHint: 'Share examples of competitor sites that feel right for your audience.',
  },
  {
    term: 'premium',
    pattern: /\bpremium\b/gi,
    reason: '"Premium" often implies custom photography, bespoke motion, or copywriting not priced in the request.',
    clarificationHint: 'Confirm whether custom assets, photography, or motion design are included or client-supplied.',
  },
  {
    term: 'intuitive',
    pattern: /\bintuitive\b/gi,
    reason: 'Subjective usability label with no measurable test criterion.',
    clarificationHint: 'Define 2–3 key user tasks and how usability will be reviewed (e.g., 5-user walkthrough).',
  },
  {
    term: 'user-friendly',
    pattern: /\buser[- ]friendly\b/gi,
    reason: 'Cannot be objectively signed off without target user persona and task criteria.',
    clarificationHint: 'Describe your primary users and whether mobile-first or WCAG AA accessibility is required.',
  },
  {
    term: 'easy to use',
    pattern: /\beasy(?:\s+to\s+use|\s+to\s+manage)\b/gi,
    reason: 'Does not specify admin workflows, CMS requirements, or onboarding expectations.',
    clarificationHint: 'Clarify who will update the site day-to-day and whether they need a visual CMS.',
  },
  {
    term: 'quickly',
    pattern: /\bquickly\b/gi,
    reason: 'Urgency adverb with no calendar date, milestone, or definition of ready.',
    clarificationHint: 'State the exact target launch date and whether a phased MVP launch is acceptable.',
  },
  {
    term: 'quick',
    pattern: /\bquick\b/gi,
    reason: 'Does not define delivery duration or performance threshold.',
    clarificationHint: 'Specify either the target delivery window in weeks/dates or page-load time targets.',
  },
  {
    term: 'asap',
    pattern: /\basap\b/gi,
    reason: '"ASAP" means anything from 48 hours to 4 weeks and prevents realistic scheduling.',
    clarificationHint: 'Give a firm target date and explain any hard external event driving it.',
  },
  {
    term: 'urgent',
    pattern: /\burgent(?:ly)?\b/gi,
    reason: 'Indicates high priority without quantifying the deadline or rush budget.',
    clarificationHint: 'Confirm the exact launch cutoff date and if scope can be trimmed to meet it.',
  },
  {
    term: 'soon',
    pattern: /\bsoon\b/gi,
    reason: 'Open-ended timeframe with no verifiable delivery milestone.',
    clarificationHint: 'Replace "soon" with a specific target date or week.',
  },
  {
    term: 'right away',
    pattern: /\bright away\b/gi,
    reason: 'Signals immediate start, not kickoff prerequisites or launch date.',
    clarificationHint: 'Confirm when content, approvals, and kickoff deposit will be ready.',
  },
  {
    term: 'fast',
    pattern: /\bfast\b/gi,
    reason: 'Could mean either fast development turnaround or fast runtime page performance.',
    clarificationHint: 'Clarify whether "fast" refers to launch schedule, load time (e.g. LCP < 2.5s), or both.',
  },
  {
    term: 'cheap',
    pattern: /\bcheap(?:ly)?\b/gi,
    reason: 'Subjective cost expectation with no numerical budget range.',
    clarificationHint: 'Share a realistic budget range and which features are must-have vs nice-to-have.',
  },
  {
    term: 'affordable',
    pattern: /\baffordable\b/gi,
    reason: 'No budget ceiling is stated, risking mismatched proposals.',
    clarificationHint: 'Provide a target budget band and currency.',
  },
  {
    term: 'reasonable budget',
    pattern: /\breasonable\s+(?:budget|cost|price)\b/gi,
    reason: 'Unbounded commercial expectation without a currency figure.',
    clarificationHint: 'Specify an estimated budget ceiling or preferred engagement model (fixed vs hourly).',
  },
  {
    term: 'scalable',
    pattern: /\bscalable\b/gi,
    reason: 'Scaling for 500 users vs 500,000 users drives completely different architectures and costs.',
    clarificationHint: 'Estimate expected traffic/users at launch and at 12 months.',
  },
  {
    term: 'robust',
    pattern: /\brobust\b/gi,
    reason: 'Does not specify uptime SLA, error handling, automated test coverage, or failover targets.',
    clarificationHint: 'List required uptime, backup policy, and error monitoring expectations.',
  },
  {
    term: 'secure',
    pattern: /\bsecure(?:ly)?\b/gi,
    reason: 'Security expectations range from HTTPS defaults to MFA, SOC2, or penetration testing.',
    clarificationHint: 'Specify compliance standards (GDPR, HIPAA, PCI) and auth requirements.',
  },
  {
    term: 'seamless',
    pattern: /\bseamless(?:ly)?\b/gi,
    reason: 'Aspirational term that hides integration contracts, edge cases, and error states.',
    clarificationHint: 'Confirm the exact external systems, APIs, and failure-fallback expectations.',
  },
  {
    term: 'basic',
    pattern: /\bbasic\b/gi,
    reason: '"Basic" hides exact feature depth (e.g. basic login: email/password only, or reset + verification + OAuth?).',
    clarificationHint: 'Break down the minimum sub-features required inside this item.',
  },
  {
    term: 'standard',
    pattern: /\bstandard\b/gi,
    reason: 'What feels "standard" to a client often includes extra pages, SEO, or legal templates.',
    clarificationHint: 'List every expected item explicitly rather than relying on "standard".',
  },
  {
    term: 'advanced',
    pattern: /\badvanced\b/gi,
    reason: 'Open-ended complexity modifier with high scope-creep risk.',
    clarificationHint: 'Specify the exact capabilities that make this "advanced" vs v1 baseline.',
  },
  {
    term: 'full-featured',
    pattern: /\bfull[- ]featured\b/gi,
    reason: 'Unbounded feature promise that can expand indefinitely.',
    clarificationHint: 'Freeze a numbered v1 feature list and move extras to Phase 2.',
  },
  {
    term: 'etc.',
    pattern: /\betc\.?\b/gi,
    reason: 'Open-ended list terminator leaves unstated features open to dispute at handover.',
    clarificationHint: 'Replace "etc." with the complete list of included items.',
  },
  {
    term: 'and more',
    pattern: /\band\s+(?:much\s+)?more\b/gi,
    reason: 'Unbounded scope tail that creates ambiguity during acceptance review.',
    clarificationHint: 'Enumerate any remaining required items or confirm none are in v1.',
  },
  {
    term: 'similar to',
    pattern: /\bsimilar\s+to\s+[\w.-]+/gi,
    reason: 'Referencing another product rarely specifies which 10% of features are actually needed.',
    clarificationHint: 'Name the exact 3–5 flows to borrow from that reference and what to leave out.',
  },
  {
    term: 'a few',
    pattern: /\b(?:a\s+few|several|some)\s+(?:pages|screens|features|sections|users|integrations|reports)\b/gi,
    reason: 'Unquantified count prevents accurate estimation and testing.',
    clarificationHint: 'Replace with an exact count and list of names.',
  },
  {
    term: 'nice',
    pattern: /\bnice(?:-looking)?\b/gi,
    reason: 'Subjective visual descriptor without acceptance criteria.',
    clarificationHint: 'Share visual examples or existing brand assets.',
  },
  {
    term: 'smart',
    pattern: /\bsmart\b/gi,
    reason: '"Smart" may mean simple rules, analytics, or LLM/ML features — very different cost profiles.',
    clarificationHint: 'Clarify whether this needs rule-based logic or a specific AI/ML model.',
  },
  {
    term: 'flexible',
    pattern: /\bflexible\b/gi,
    reason: 'Does not specify which parameters must be configurable by non-technical admins.',
    clarificationHint: 'Identify which settings or layouts must be editable without developer help.',
  },
];

export interface ExtractionRule {
  key: string;
  title: string;
  category: RequirementCategory;
  pattern: RegExp;
  defaultStatus?: 'Confirmed' | 'Unclear';
  rationale: string;
}

export const EXTRACTION_RULES: ExtractionRule[] = [
  // Deliverables
  {
    key: 'del-website',
    title: 'Website deliverable',
    category: 'Deliverable',
    pattern: /\b(?:build|create|design|develop|launch|redesign|need)\s+(?:a|an|our|the)?\s*(?:[\w-]+\s+){0,4}(?:website|web\s*site|site|landing\s+page|web\s+app(?:lication)?|web\s+portal)\b/i,
    rationale: 'Explicitly requested web deliverable stated in client request.',
  },
  {
    key: 'del-mobile-app',
    title: 'Mobile application deliverable',
    category: 'Deliverable',
    pattern: /\b(?:mobile\s+app(?:lication)?|ios\s+(?:and|&|\/)\s+android\s+app|android\s+app|ios\s+app|flutter\s+app|react\s+native\s+app)\b/i,
    rationale: 'Explicitly requested mobile application deliverable.',
  },
  {
    key: 'del-ecommerce',
    title: 'E-commerce storefront',
    category: 'Deliverable',
    pattern: /\b(?:e-?commerce|online\s+store|shop\s+website|storefront|marketplace)\b/i,
    rationale: 'Explicitly requested commerce storefront or marketplace.',
  },
  {
    key: 'del-page-count',
    title: 'Explicit page/screen count',
    category: 'Deliverable',
    pattern: /\b(\d+)\s*(?:-|\s)?(?:pages?|screens?|views?)\b/i,
    rationale: 'Concrete numeric count of pages or screens stated by the client.',
  },
  {
    key: 'del-named-pages',
    title: 'Named pages specified',
    category: 'Deliverable',
    pattern: /\b(?:home(?:\s+page)?|about(?:\s+us)?|contact(?:\s+us)?|pricing|services|product\s+detail|shop|checkout|cart|faq|blog|portfolio|careers|terms|privacy)\b(?:[\s,/and]+(?:home(?:\s+page)?|about(?:\s+us)?|contact(?:\s+us)?|pricing|services|product\s+detail|shop|checkout|cart|faq|blog|portfolio|careers|terms|privacy))+/i,
    rationale: 'Specific page names enumerated in the client request.',
  },
  {
    key: 'del-admin-dashboard',
    title: 'Admin / analytics dashboard',
    category: 'Deliverable',
    pattern: /\b(?:admin(?:istrator)?\s+(?:dashboard|panel|portal)|analytics\s+dashboard|reporting\s+dashboard|back[- ]?office\s+dashboard|dashboard)\b/i,
    rationale: 'Explicit request for a dashboard or administration interface.',
  },
  {
    key: 'del-design-system',
    title: 'UI/UX design / Figma deliverable',
    category: 'Deliverable',
    pattern: /\b(?:wireframes?|mockups?|prototypes?|figma(?:\s+designs?)?|ui\/ux\s+design|design\s+system)\b/i,
    rationale: 'Explicitly requested design artifact.',
  },

  // Features
  {
    key: 'feat-auth',
    title: 'User authentication & login',
    category: 'Feature',
    pattern: /\b(?:user\s+)?(?:login|log\s+in|sign\s+in|sign\s+up|signup|registration|user\s+accounts?|authentication|oauth|sso|password\s+reset)\b/i,
    rationale: 'Explicit user account or authentication capability requested.',
  },
  {
    key: 'feat-guest-checkout',
    title: 'Guest checkout / no-login access',
    category: 'Feature',
    pattern: /\b(?:guest\s+checkout|no\s+login(?:\s+required)?|without\s+(?:an?\s+)?account|no\s+sign[- ]?up|anonymous\s+access)\b/i,
    rationale: 'Explicitly states users must proceed without creating an account.',
  },
  {
    key: 'feat-payments',
    title: 'Online payment processing',
    category: 'Feature',
    pattern: /\b(?:online\s+payments?|payment\s+(?:processing|gateway|integration)|pay\s+(?:invoices?|online)|stripe|paypal|razorpay|credit\s+card|debit\s+card|subscriptions?|billing)\b/i,
    rationale: 'Explicit online payment or billing capability requested.',
  },
  {
    key: 'feat-cart',
    title: 'Shopping cart & checkout flow',
    category: 'Feature',
    pattern: /\b(?:shopping\s+cart|add\s+to\s+cart|checkout(?:\s+flow|\s+page)?|wishlist|promo\s+codes?)\b/i,
    rationale: 'Explicit cart or checkout capability mentioned.',
  },
  {
    key: 'feat-search',
    title: 'Search & filtering',
    category: 'Feature',
    pattern: /\b(?:search(?:\s+bar|\s+and\s+(?:category\s+)?filters?)?|category\s+filters?|filter(?:ing)?(?:\s+by)?|sorting)\b/i,
    rationale: 'Explicit search, filter, or sort feature requested.',
  },
  {
    key: 'feat-notifications',
    title: 'Notifications & automated emails',
    category: 'Feature',
    pattern: /\b(?:order\s+confirmation\s+emails?|email\s+notifications?|push\s+notifications?|sms\s+alerts?|in-app\s+notifications?|alerts?|reminders?)\b/i,
    rationale: 'Explicit notification or transactional message feature requested.',
  },
  {
    key: 'feat-forms',
    title: 'Forms / inquiry / booking flow',
    category: 'Feature',
    pattern: /\b(?:contact\s+form|inquiry\s+form|lead\s+form|booking\s+(?:system|form|flow)|appointment\s+scheduling|calendar\s+booking|rsvp\s+form)\b/i,
    rationale: 'Explicit form submission or booking workflow stated.',
  },
  {
    key: 'feat-cms',
    title: 'CMS / editable content management',
    category: 'Feature',
    pattern: /\b(?:cms|content\s+management|blog\s+editor|wordpress|strapi|sanity|webflow|edit\s+content\s+(?:themselves|ourselves|without\s+code))\b/i,
    rationale: 'Explicit requirement for self-service content editing.',
  },
  {
    key: 'feat-ai-chat',
    title: 'AI / chatbot capability',
    category: 'Feature',
    pattern: /\b(?:ai\s+chat(?:bot)?|chatbot|llm|generative\s+ai|ai\s+assistant|ai[- ]powered\s+[\w-]+|smart\s+recommendations?)\b/i,
    rationale: 'Explicit AI or conversational feature requested.',
  },
  {
    key: 'feat-multilang',
    title: 'Multi-language / localisation',
    category: 'Feature',
    pattern: /\b(?:multi[- ]?language|multilingual|localis(?:ation|ed)|localiz(?:ation|ed)|i18n|translation|english\s+and\s+(?:spanish|french|german|hindi|tamil|arabic))\b/i,
    rationale: 'Explicit multi-language or localisation requirement.',
  },
  {
    key: 'feat-roles',
    title: 'Role-based permissions',
    category: 'Feature',
    pattern: /\b(?:role[- ]based|multiple\s+roles|permissions?|staff\s+and\s+admin|manager\s+and\s+staff|rbac|user\s+roles)\b/i,
    rationale: 'Explicit multi-role access control mentioned.',
  },
  {
    key: 'feat-realtime',
    title: 'Real-time live updates / sync',
    category: 'Feature',
    pattern: /\b(?:real[- ]?time(?:\s+push|\s+sync|\s+updates?|\s+chat|\s+tracking)?|live\s+(?:sync|updates?|tracking|chat)|instant\s+sync|websockets?)\b/i,
    rationale: 'Explicit real-time synchronisation or live update capability.',
  },
  {
    key: 'feat-export',
    title: 'Report / file export',
    category: 'Feature',
    pattern: /\b(?:csv\s+export|pdf\s+(?:export|invoice|report)|export\s+(?:to|as)\s+(?:csv|excel|pdf|json)|download\s+reports?)\b/i,
    rationale: 'Explicit data or document export capability.',
  },
  {
    key: 'feat-inventory',
    title: 'Inventory / order management',
    category: 'Feature',
    pattern: /\b(?:inventory\s+(?:tracking|management)|stock\s+alerts?|order\s+(?:management|tracking|history)|invoice\s+management)\b/i,
    rationale: 'Explicit operational tracking requirement.',
  },
  {
    key: 'feat-reviews',
    title: 'Reviews & ratings',
    category: 'Feature',
    pattern: /\b(?:reviews?\s+and\s+ratings?|customer\s+reviews?|star\s+ratings?|testimonials?)\b/i,
    rationale: 'Explicit reviews or testimonials component mentioned.',
  },

  // Constraints
  {
    key: 'con-offline',
    title: 'Offline-only operation constraint',
    category: 'Constraint',
    pattern: /\b(?:completely\s+offline(?:-only)?|strictly\s+offline|offline[- ]only|zero\s+internet(?:\s+dependency)?|no\s+internet(?:\s+connection|\s+required|\s+dependency)?|must\s+work\s+without\s+internet)\b/i,
    rationale: 'Hard operational constraint forbidding network dependency.',
  },
  {
    key: 'con-static',
    title: 'Static / no-backend constraint',
    category: 'Constraint',
    pattern: /\b(?:static\s+(?:only|website|site|html)|no\s+backend|no\s+server|no\s+database|zero\s+maintenance)\b/i,
    rationale: 'Constraint restricting server-side infrastructure.',
  },
  {
    key: 'con-no-thirdparty',
    title: 'No third-party services / self-hosted constraint',
    category: 'Constraint',
    pattern: /\b(?:no\s+third[- ]party(?:\s+tools|\s+services|\s+apis)?|self[- ]hosted\s+only|zero\s+external\s+(?:apis|services|dependencies)|in-house\s+only)\b/i,
    rationale: 'Constraint prohibiting external SaaS or third-party integrations.',
  },
  {
    key: 'con-accessibility',
    title: 'Accessibility compliance',
    category: 'Constraint',
    pattern: /\b(?:wcag(?:\s*2\.\d)?(?:\s*aa|\s*aaa)?|accessibility\s+complian(?:t|ce)|ada\s+complian(?:t|ce)|screen\s+reader(?:\s+friendly|\s+support)?|keyboard\s+navigab(?:le|ility))\b/i,
    rationale: 'Explicit accessibility standard requested.',
  },
  {
    key: 'con-responsive',
    title: 'Mobile responsiveness',
    category: 'Constraint',
    pattern: /\b(?:mobile[- ]first|mobile[- ]responsive|responsive\s+(?:design|layout|on\s+mobile)|works?\s+on\s+(?:mobile|phones?|tablets?))\b/i,
    rationale: 'Explicit device responsiveness requirement.',
  },
  {
    key: 'con-compliance',
    title: 'Regulatory / privacy compliance',
    category: 'Constraint',
    pattern: /\b(?:gdpr|hipaa|pci[- ]?dss|soc\s*2|iso\s*27001|data\s+residency|on[- ]premise|eu[- ]hosted)\b/i,
    rationale: 'Explicit legal or security compliance mandate.',
  },
  {
    key: 'con-public-private',
    title: 'Access visibility constraint',
    category: 'Constraint',
    pattern: /\b(?:public(?:ly)?\s+(?:accessible|open)|open\s+to\s+everyone|internal[- ]only|private\s+access|employees[- ]only|confidential\s+portal)\b/i,
    rationale: 'Explicit visibility boundary stating who may access the system.',
  },
  {
    key: 'con-tech-stack',
    title: 'Preferred technology stack',
    category: 'Constraint',
    pattern: /\b(?:built\s+(?:with|in|using)|must\s+use|using)\s+(?:react|next\.?js|vue|angular|tailwind|wordpress|shopify|webflow|django|fastapi|node\.?js|flutter|react\s+native|firebase|supabase|postgresql|sqlite)\b/i,
    rationale: 'Explicit technology constraint mandated by client.',
  },
  {
    key: 'con-seo-perf',
    title: 'Performance / SEO target',
    category: 'Constraint',
    pattern: /\b(?:lighthouse\s*(?:score)?\s*(?:>=?|above|over|of)?\s*\d+|load\s+under\s+\d+\s*(?:s|sec|seconds|ms)|seo[- ]optimised|seo[- ]optimized|core\s+web\s+vitals)\b/i,
    rationale: 'Explicit performance or SEO target stated.',
  },

  // Timeline
  {
    key: 'time-explicit',
    title: 'Delivery deadline / timeline',
    category: 'Timeline',
    pattern: /\b(?:(?:by|before|on|launch(?:ing)?(?:\s+on|\s+by)?|(?:target\s+)?(?:launch|release|delivery|go[- ]?live)\s+date(?:\s+is|\s+of|\s*:)?|deadline(?:\s+is|\s*:)?|due(?:\s+on|\s+by|\s*:)?)\s+(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+\d{4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|next\s+(?:monday|tuesday|wednesday|thursday|friday|week|month)|this\s+(?:friday|week)|q[1-4]\s+\d{4}|end\s+of\s+(?:the\s+)?(?:week|month|quarter|year))|(?:in|within)\s+\d+\s*(?:days?|weeks?|months?))\b/i,
    rationale: 'Concrete target date or delivery duration stated in request.',
  },
  {
    key: 'time-vague',
    title: 'Urgency stated without firm date',
    category: 'Timeline',
    pattern: /\b(?:quickly|asap|urgent(?:ly)?|soon|right away|immediately|yesterday|as soon as possible)\b/i,
    defaultStatus: 'Unclear',
    rationale: 'Urgency expressed using subjective wording without a firm calendar date.',
  },

  // Budget
  {
    key: 'bud-explicit',
    title: 'Explicit budget / commercial cap',
    category: 'Budget',
    pattern: /(?:[$£€₹]\s?\d[\d,]*(?:\.\d{1,2})?\s*(?:k|m)?\b|\b\d[\d,]*\s*(?:usd|eur|gbp|inr|dollars?|pounds?|euros?|rupees?)\b(?:\s*(?:fixed|max|cap|budget|total))?)/i,
    rationale: 'Numeric budget amount stated in client request.',
  },
  {
    key: 'bud-vague',
    title: 'Unquantified budget expectation',
    category: 'Budget',
    pattern: /\b(?:cheap(?:ly)?|affordable|low[- ]budget|reasonable\s+(?:budget|cost|price)|tight\s+budget|budget[- ]friendly)\b/i,
    defaultStatus: 'Unclear',
    rationale: 'Cost expectation stated without a numeric currency figure.',
  },

  // Responsibilities & Content
  {
    key: 'resp-content-client',
    title: 'Client supplies content & assets',
    category: 'Content',
    pattern: /\b(?:(?:our|my)\s+(?:marketing\s+)?team\s+will\s+(?:supply|provide|share|deliver|write)|we\s+will\s+(?:supply|provide|share|deliver|send)\s+(?:all\s+)?(?:product\s+)?(?:content|copy|text|photos?|images?|logos?|brand\s+assets?|videos?|branding)|client\s+(?:will\s+)?provides?\s+(?:the\s+)?(?:content|copy|images?|assets?|branding))\b/i,
    rationale: 'Explicitly assigns content and asset provision to the client.',
  },
  {
    key: 'resp-content-builder',
    title: 'Builder creates copy / assets',
    category: 'Content',
    pattern: /\b(?:you\s+(?:will\s+)?(?:need\s+to\s+)?(?:write|create|provide|design|supply)\s+(?:all\s+)?(?:the\s+)?(?:content|copy|text|images?|photos?|logos?|brand\s+assets?)|include\s+copywriting|write\s+all\s+copy)\b/i,
    rationale: 'Explicitly assigns copywriting or media creation to the builder.',
  },
  {
    key: 'resp-hosting',
    title: 'Hosting & deployment ownership',
    category: 'Responsibility',
    pattern: /\b(?:(?:we|our\s+team|client)\s+(?:will\s+)?(?:host|manage\s+hosting|handle\s+deployment|own\s+the\s+domain)|(?:deploy|host)\s+(?:on|to)\s+(?:vercel|netlify|render|aws|gcp|azure|digitalocean|shopify|our\s+server))\b/i,
    rationale: 'Explicitly assigns hosting or deployment platform responsibility.',
  },
  {
    key: 'resp-approver',
    title: 'Named approver / decision-maker',
    category: 'Responsibility',
    pattern: /\b(?:final\s+(?:approval|sign[- ]?off)\s+(?:by|from|with)\s+[\w\s]{2,30}|single\s+point\s+of\s+contact|approved\s+by\s+(?:our\s+)?(?:founder|ceo|director|pm|product\s+manager|manager|marketing\s+lead))\b/i,
    rationale: 'Explicitly identifies who owns sign-off or approvals.',
  },

  // Acceptance / Definition of Done
  {
    key: 'acc-explicit',
    title: 'Explicit acceptance / sign-off criteria',
    category: 'Acceptance',
    pattern: /\b(?:definition\s+of\s+done|acceptance\s+criteria|sign[- ]?off\s+when|complete\s+when|ready\s+when|zero\s+critical\s+bugs|uat\s+(?:sign[- ]?off|passing)|all\s+tests\s+pass(?:ing)?)\b/i,
    rationale: 'Explicit measurable completion or sign-off criterion stated.',
  },

  // Target Audience / Users
  {
    key: 'scope-audience',
    title: 'Target user group specified',
    category: 'Scope',
    pattern: /\bfor\s+(?:our\s+)?(?:field\s+team|sales\s+team|customers?|patients?|students?|teachers?|retail\s+buyers?|b2b\s+clients?|internal\s+staff|employees?|freelancers?|small\s+businesses?|parents?|members?|subscribers?)\b/i,
    rationale: 'Explicit target audience named in the project request.',
  },
  {
    key: 'scope-maintenance',
    title: 'Post-launch maintenance / handover',
    category: 'Responsibility',
    pattern: /\b(?:maintenance|ongoing\s+support|post[- ]launch\s+support|handover\s+(?:docs?|documentation|session|training)|source\s+code\s+handover|warranty\s+period|\d+[- ]?(?:day|month)\s+support)\b/i,
    rationale: 'Explicitly mentions post-launch support or handover expectations.',
  },
];

export interface CompletenessCheck {
  id: string;
  key: string;
  title: string;
  category: RequirementCategory;
  satisfiedByKeys: string[];
  satisfiedByCategories?: RequirementCategory[];
  missingReason: string;
  question: string;
  priority: 'P1' | 'P2' | 'P3';
  whyItMatters: string;
}

export const COMPLETENESS_CHECKS: CompletenessCheck[] = [
  {
    id: 'cmp-deliverables',
    key: 'cmp-page-count',
    title: 'Page count / screen inventory',
    category: 'Deliverable',
    satisfiedByKeys: ['del-page-count', 'del-named-pages'],
    missingReason: 'No specific page count, screen list, or sitemap is defined in the request.',
    question: 'Which exact pages or screens are included in v1 (e.g., Home, About, Pricing, Contact, Checkout)?',
    priority: 'P1',
    whyItMatters: 'Prevents surprise pages from creeping into scope after kickoff.',
  },
  {
    id: 'cmp-features',
    key: 'cmp-features',
    title: 'Core functional features',
    category: 'Feature',
    satisfiedByKeys: [],
    satisfiedByCategories: ['Feature'],
    missingReason: 'No explicit functional features or user actions are specified.',
    question: 'What are the top 3–5 concrete actions users must be able to perform on the site/app at launch?',
    priority: 'P1',
    whyItMatters: 'Separates a static brochure site from a full interactive product.',
  },
  {
    id: 'cmp-content',
    key: 'cmp-content-owner',
    title: 'Content & media asset ownership',
    category: 'Content',
    satisfiedByKeys: ['resp-content-client', 'resp-content-builder'],
    missingReason: 'Request does not state who provides text copy, images, logo, and branding assets.',
    question: 'Will your team provide the final copy, photos, and branding assets, or should we include content creation?',
    priority: 'P1',
    whyItMatters: 'Content delays are the #1 cause of missed freelance launch dates.',
  },
  {
    id: 'cmp-timeline',
    key: 'cmp-timeline',
    title: 'Firm launch deadline',
    category: 'Timeline',
    satisfiedByKeys: ['time-explicit'],
    missingReason: 'No firm calendar deadline or delivery window is confirmed.',
    question: 'What is the target launch date, and is there a hard external deadline or phased MVP option?',
    priority: 'P1',
    whyItMatters: 'Enables accurate scheduling, milestones, and scope-vs-time trade-offs.',
  },
  {
    id: 'cmp-dod',
    key: 'cmp-dod',
    title: 'Definition of Done & acceptance criteria',
    category: 'Acceptance',
    satisfiedByKeys: ['acc-explicit'],
    missingReason: 'No objective sign-off criteria or acceptance test expectations are stated.',
    question: 'What conditions must be met for you to sign off on the project as complete?',
    priority: 'P2',
    whyItMatters: 'Protects both client and builder from open-ended revision loops.',
  },
  {
    id: 'cmp-budget',
    key: 'cmp-budget',
    title: 'Budget range & commercial model',
    category: 'Budget',
    satisfiedByKeys: ['bud-explicit'],
    missingReason: 'No numeric budget ceiling or commercial model (fixed vs hourly) is provided.',
    question: 'What budget range have you allocated for v1, and do you prefer fixed-scope or milestone billing?',
    priority: 'P2',
    whyItMatters: 'Aligns architecture and polish level before investing time in detailed estimates.',
  },
  {
    id: 'cmp-audience',
    key: 'cmp-audience',
    title: 'Target audience & user roles',
    category: 'Scope',
    satisfiedByKeys: ['scope-audience', 'feat-roles'],
    missingReason: 'Request does not name the primary target users or user roles.',
    question: 'Who are the primary users of this product, and are there separate admin or staff roles?',
    priority: 'P2',
    whyItMatters: 'Drives UX priorities, device targets, and permission design.',
  },
  {
    id: 'cmp-platform',
    key: 'cmp-platform',
    title: 'Hosting, deployment & device targets',
    category: 'Responsibility',
    satisfiedByKeys: ['resp-hosting', 'con-responsive', 'con-tech-stack'],
    missingReason: 'Hosting ownership, deployment platform, and device/browser targets are not specified.',
    question: 'Where should this be hosted, who owns domain/cloud accounts, and which devices must be prioritised?',
    priority: 'P2',
    whyItMatters: 'Avoids late deployment blockers and account-access bottlenecks.',
  },
  {
    id: 'cmp-approver',
    key: 'cmp-approver',
    title: 'Decision-maker & approval SLA',
    category: 'Responsibility',
    satisfiedByKeys: ['resp-approver'],
    missingReason: 'No single decision-maker or feedback turnaround expectation is identified.',
    question: 'Who has final sign-off on designs and deliverables, and what review turnaround time works for your team?',
    priority: 'P3',
    whyItMatters: 'Prevents contradictory stakeholder feedback during delivery.',
  },
  {
    id: 'cmp-maintenance',
    key: 'cmp-maintenance',
    title: 'Post-launch handover & maintenance',
    category: 'Responsibility',
    satisfiedByKeys: ['scope-maintenance'],
    missingReason: 'No handover, training, bug-fix window, or ongoing maintenance expectation is defined.',
    question: 'After launch, do you need only source handover/documentation or an ongoing support/maintenance window?',
    priority: 'P3',
    whyItMatters: 'Sets clear boundaries around post-launch fixes vs new feature requests.',
  },
];
