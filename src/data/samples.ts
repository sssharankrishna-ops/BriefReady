export interface SampleRequest {
  id: string;
  label: string;
  badge: string;
  description: string;
  text: string;
  revisedText?: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'vague-website',
    label: 'Vague One-Liner',
    badge: 'Classic PDF Demo',
    description: 'The exact example from the problem statement — exposes vague terms and missing decisions.',
    text: 'Build a modern website quickly.',
    revisedText:
      'Build a 5-page website (Home, About, Services, Pricing, Contact) with a contact form and mobile-responsive layout by 20 March 2027. Our marketing team will supply all text copy and images.',
  },
  {
    id: 'contradictory-field-app',
    label: 'Contradictory App',
    badge: 'Conflict Demo',
    description: 'Offline-only constraint colliding with Stripe online payments, live push sync, and tight fixed budget.',
    text: 'We need a mobile app for our field team that works completely offline-only with zero internet dependency. Users must be able to pay invoices via Stripe online payment processing and receive live real-time push sync whenever a manager updates an order. Also build a simple admin dashboard asap. Budget is $5,000 fixed, launch next Friday, and include custom AI chat too.',
    revisedText:
      'We need a mobile app for our field team that works offline-first and syncs orders automatically once reconnected. Users pay invoices via Stripe online payment processing when online and receive push notifications on order updates. Phase 1 skips AI chat and focuses on core order tracking and a role-based admin dashboard. Budget is $12,000, target launch 30 April 2027, and our operations lead has final sign-off.',
  },
  {
    id: 'ecommerce-email',
    label: 'E-Commerce Email',
    badge: 'Rich + Gaps',
    description: 'Realistic client email with confirmed items, clear ownership, DoD candidates, and scope gaps.',
    text: `Hi team,

We need an e-commerce storefront for retail buyers selling organic teas. Pages required: Home, Shop, Product Detail, Cart, Checkout and Contact. Must include user login, search and category filters, shopping cart, guest checkout, and order confirmation emails.

We want a clean, modern design that feels premium and is mobile-responsive. Our marketing team will supply product photos and copy. Target launch date is 15 February 2027 with a budget of $12,000 total.

Thanks,
Maya`,
    revisedText: `Hi team,

We need an e-commerce storefront for retail buyers selling organic teas. Pages required: Home, Shop, Product Detail, Cart, Checkout, Contact and a new Administrator Dashboard. Must include user login, search and category filters, shopping cart, order confirmation emails, multi-language support (English and Spanish), and CSV export for sales reports. We removed guest checkout so every customer creates an account.

We want a clean, modern design that is mobile-responsive and WCAG AA accessible. Our marketing team will supply product photos and copy. Target launch date is 15 February 2027 with a budget of $12,000 total.

Thanks,
Maya`,
  },
  {
    id: 'static-portal-conflict',
    label: 'Static vs Auth Conflict',
    badge: 'Architecture Demo',
    description: 'Static no-backend request asking for logins, admin dashboard, and strict privacy compliance.',
    text: 'Please build a simple static only website with no backend and no database for our employees-only confidential portal. It should be publicly accessible for SEO, let staff sign up with user login, manage bookings inside an admin dashboard, and keep costs affordable.',
  },
];
