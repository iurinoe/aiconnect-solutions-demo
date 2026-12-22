export const SCENARIOS = [
  'connected',
  'first-run',
  'no-wallet',
  'declined',
  'locked',
  'provider-error',
  'timeout',
] as const;

export type Scenario = (typeof SCENARIOS)[number];
export type Mode = 'simulated' | 'live';

export interface DemoConfig {
  mode: Mode;
  scenario: Scenario;
}

/** Simulated is the default so the demo works for someone without the AI Wallet extension. */
export function readDemoConfig(search: string): DemoConfig {
  const query = new URLSearchParams(search);
  return {
    mode: query.get('mode') === 'live' ? 'live' : 'simulated',
    scenario: SCENARIOS.find((scenario) => scenario === query.get('scenario')) ?? 'connected',
  };
}
