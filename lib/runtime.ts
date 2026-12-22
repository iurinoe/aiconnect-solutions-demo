import { AiConnect } from '@tensorpass/aiconnect';
import type { DemoConfig } from './demo-config';
import { createFakeWallet, installFakeWallet } from './fake-wallet';

const SYSTEM_PROMPT =
  'You are the pre-sales assistant of Acme Desk, a fictional helpdesk product used in a demo. ' +
  'Answer in a few sentences. Use quote_plan for prices and search_docs for product questions. ' +
  'Never invent a price or a feature: when the tools do not answer, suggest contacting sales.';

export interface DemoRuntime {
  client: AiConnect;
  system: string;
  /** True when simulated mode found a wallet it must not talk to. */
  simulatorBlocked: boolean;
}

/** Call once per page load, before rendering: the SDK looks for the wallet as soon as it is built. */
export function createDemoRuntime({ mode, scenario }: DemoConfig, page: Window, siteKey?: string): DemoRuntime {
  let simulatorBlocked = false;
  if (mode === 'simulated') {
    const wallet = createFakeWallet(scenario);
    simulatorBlocked = wallet ? !installFakeWallet(page, wallet).ok : 'aiwallet' in page;
  }

  // The site key is live mode only, so the simulation never reports to TensorPass. Free answers stay
  // off: they read a device fingerprint and may be used by providers for training (SDK README).
  const client = new AiConnect(mode === 'live' && siteKey ? { siteKey, freeAnswers: false } : {});

  return {
    client,
    // The SDK keeps a conversation per system prompt, so each scenario starts its own.
    system: mode === 'simulated' ? `${SYSTEM_PROMPT}\nDemo scenario: ${scenario}.` : SYSTEM_PROMPT,
    simulatorBlocked,
  };
}
