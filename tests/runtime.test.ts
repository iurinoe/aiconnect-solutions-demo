import { afterEach, describe, expect, it } from 'vitest';
import { createDemoRuntime } from '../lib/runtime';

// Stands for the extension: enough of the wallet contract for the SDK to talk to it.
const realWallet = { isAIWallet: true, onLink: () => () => {}, request: async () => ({ connected: false }) };

type Page = Window & { aiwallet?: object & { isAIWallet?: boolean } };
const page = window as Page;

afterEach(() => {
  delete page.aiwallet;
});

describe('createDemoRuntime', () => {
  it('puts the fake wallet on the page in simulated mode', () => {
    const runtime = createDemoRuntime({ mode: 'simulated', scenario: 'connected' }, window);
    expect(page.aiwallet?.isAIWallet).toBe(true);
    expect(runtime.simulatorBlocked).toBe(false);
  });

  it('installs nothing in live mode', () => {
    createDemoRuntime({ mode: 'live', scenario: 'connected' }, window);
    expect(page.aiwallet).toBeUndefined();
  });

  // Otherwise a page labelled "simulated" would talk to the visitor's real account.
  it.each(['connected', 'no-wallet'] as const)('blocks the %s simulation when a real wallet is present', (scenario) => {
    Object.defineProperty(page, 'aiwallet', { configurable: true, value: realWallet });
    expect(createDemoRuntime({ mode: 'simulated', scenario }, window).simulatorBlocked).toBe(true);
  });

  it('keeps a separate conversation per simulated scenario', () => {
    const first = createDemoRuntime({ mode: 'simulated', scenario: 'timeout' }, window).system;
    delete page.aiwallet;
    const second = createDemoRuntime({ mode: 'simulated', scenario: 'connected' }, window).system;
    expect(first).not.toBe(second);
  });
});
