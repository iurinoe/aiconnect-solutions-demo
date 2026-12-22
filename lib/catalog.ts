/** "Acme Desk" is a fictional helpdesk product. All prices and policies below are made up. */
export const PLANS = [
  { name: 'Starter', perSeatUsd: 19, maxSeats: 5, summary: 'Shared inbox and help center' },
  { name: 'Team', perSeatUsd: 39, maxSeats: 50, summary: 'Automations, SSO and reporting' },
  { name: 'Scale', perSeatUsd: 69, maxSeats: Number.POSITIVE_INFINITY, summary: 'Audit log and data residency' },
] as const;

export const DOCS = [
  {
    id: 'sso',
    title: 'Single sign-on',
    text: 'SAML and OIDC single sign-on are included from the Team plan.',
    keywords: ['sso', 'saml', 'oidc', 'okta', 'sign-on'],
  },
  {
    id: 'data-residency',
    title: 'Data residency',
    text: 'The Scale plan lets you keep ticket data in the EU region.',
    keywords: ['residency', 'gdpr', 'eu', 'europe', 'data', 'stored', 'hosted'],
  },
  {
    id: 'integrations',
    title: 'Integrations',
    text: 'Acme Desk offers a REST API, webhooks and a Slack integration on every plan.',
    keywords: ['api', 'webhook', 'webhooks', 'slack', 'integrate', 'integration', 'integrations'],
  },
  {
    id: 'trial',
    title: 'Free trial',
    text: 'Every plan has a 14-day trial with no credit card.',
    keywords: ['trial', 'try', 'free'],
  },
] as const;

export function quotePlan(seats: number) {
  const plan = PLANS.find((candidate) => seats <= candidate.maxSeats) ?? PLANS[2];
  return { plan: plan.name, seats, perSeatUsd: plan.perSeatUsd, monthlyUsd: seats * plan.perSeatUsd };
}

export function searchDocs(query: string) {
  const words = new Set(query.toLowerCase().match(/[a-z0-9-]+/g) ?? []);
  const results = DOCS.map((doc) => ({ doc, score: doc.keywords.filter((word) => words.has(word)).length }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ doc }) => ({ id: doc.id, title: doc.title, text: doc.text }));
  return { results };
}
