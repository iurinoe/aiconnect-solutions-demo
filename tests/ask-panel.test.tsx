import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AskPanel } from '../components/AskPanel';
import type { Scenario } from '../lib/demo-config';
import { createFakeWallet, installFakeWallet } from '../lib/fake-wallet';

// Real React hooks and real SDK client; only the wallet is scripted.
let uninstall = () => {};

function renderPanel(scenario: Scenario, idleTimeoutMs?: number) {
  const wallet = createFakeWallet(scenario, { chunkDelayMs: 0 });
  if (wallet) {
    const installed = installFakeWallet(window, wallet);
    if (installed.ok) uninstall = installed.uninstall;
  }
  render(
    <AiConnectProvider client={new AiConnect()}>
      <AskPanel system={`Test ${scenario}`} idleTimeoutMs={idleTimeoutMs} />
    </AiConnectProvider>,
  );
}

const askButton = () => screen.getByRole('button', { name: 'Ask' }) as HTMLButtonElement;

async function ask(question: string) {
  await waitFor(() => expect(askButton().disabled).toBe(false));
  fireEvent.change(screen.getByLabelText('Your question'), { target: { value: question } });
  fireEvent.click(askButton());
}

afterEach(() => {
  cleanup();
  uninstall();
  uninstall = () => {};
  localStorage.clear();
  sessionStorage.clear();
});

describe('AskPanel', () => {
  it('answers a pricing question through the site tool', async () => {
    renderPanel('connected');
    await ask('How much for 12 agents?');
    await screen.findByText(/\$468 per month/);
    expect(screen.getByText(/quote_plan/)).toBeTruthy();
  });

  it('offers to connect, and does not accept questions, without a wallet', async () => {
    renderPanel('no-wallet');
    await screen.findByText('AI Wallet is not installed');
    expect(screen.getByRole('button', { name: /connect/i })).toBeTruthy();
    expect(askButton().disabled).toBe(true);
  });

  it('shows the failure with a retry when the provider fails', async () => {
    renderPanel('provider-error');
    await ask('Do you support SSO?');
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('gives up on an answer that stays silent', async () => {
    renderPanel('timeout', 50);
    await ask('Do you support SSO?');
    expect((await screen.findByRole('alert')).textContent).toMatch(/timed out/i);
    await waitFor(() => expect(askButton().disabled).toBe(false));
  });
});
