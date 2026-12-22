import { AiConnect, finalAnswer, runConversation, type ConnectionState } from '@tensorpass/aiconnect';
import { toolResultEnvelope } from '@tensorpass/aiconnect/guards';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Scenario } from '../lib/demo-config';
import { createFakeWallet, installFakeWallet } from '../lib/fake-wallet';
import { siteTools } from '../lib/tools';

// The real SDK client, talking to the fake wallet through the same `window.aiwallet` contract as the extension.
let uninstall = () => {};

function start(scenario: Scenario): AiConnect {
  const wallet = createFakeWallet(scenario, { chunkDelayMs: 0 });
  if (wallet) {
    const installed = installFakeWallet(window, wallet);
    if (installed.ok) uninstall = installed.uninstall;
  }
  return new AiConnect();
}

async function reach(client: AiConnect, status: ConnectionState['status']) {
  await vi.waitFor(() => expect(client.state.status).toBe(status));
  return client.state;
}

async function connectedSession(client: AiConnect) {
  const state = await reach(client, 'connected');
  if (state.status !== 'connected') throw new Error('not connected');
  return state.session;
}

afterEach(() => {
  uninstall();
  uninstall = () => {};
});

describe('fake wallet driving the real SDK', () => {
  it('no-wallet: the SDK reports noWallet', async () => {
    await reach(start('no-wallet'), 'noWallet');
  });

  it('first-run: disconnected until the visitor approves the site', async () => {
    const client = start('first-run');
    await reach(client, 'disconnected');
    await client.connect();
    expect(client.state.status).toBe('connected');
  });

  it('declined: surfaces the refusal reason and code', async () => {
    const client = start('declined');
    await reach(client, 'disconnected');
    await client.connect();
    expect(client.state).toMatchObject({ status: 'error', reason: 'declined', code: 'site_declined' });
  });

  it('locked: surfaces wallet_locked', async () => {
    const client = start('locked');
    await reach(client, 'disconnected');
    await client.connect();
    expect(client.state).toMatchObject({ status: 'error', code: 'wallet_locked' });
  });

  it('connected: the SDK runs the site tool and the answer quotes its result', async () => {
    const session = await connectedSession(start('connected'));
    const messages = await runConversation({
      session,
      messages: [{ role: 'user', content: 'How much for 12 agents?' }],
      tools: siteTools,
    });
    expect(messages.some((message) => message.role === 'tool' && message.name === 'quote_plan')).toBe(true);
    expect(finalAnswer(messages)?.content).toContain('$468');
  });

  // With guards on, the default in `useAiChat`, a tool result reaches the model inside a salted envelope.
  it('reads an enveloped tool result without repeating the envelope', async () => {
    const session = await connectedSession(start('connected'));
    const response = await session.chat({
      messages: [{
        role: 'tool',
        toolCallId: 'call_1',
        name: 'quote_plan',
        content: toolResultEnvelope('5a2c00efbb66', '{"plan":"Team","seats":12,"monthlyUsd":468,"perSeatUsd":39}'),
      }],
    });
    expect(response.message.content).toContain('$468');
    expect(response.message.content).not.toContain('tool-result');
  });

  it('provider-error: the chat rejects with provider_unreachable', async () => {
    const session = await connectedSession(start('provider-error'));
    await expect(session.chat({ messages: [{ role: 'user', content: 'Hi' }] })).rejects.toMatchObject({
      code: 'provider_unreachable',
    });
  });

  it('timeout: the chat stays pending until the page aborts it', async () => {
    const session = await connectedSession(start('timeout'));
    const controller = new AbortController();
    const settled = vi.fn();
    const answer = session.chat({ messages: [{ role: 'user', content: 'Hi' }], signal: controller.signal });
    answer.then(settled, settled);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(settled).not.toHaveBeenCalled();
    controller.abort(new Error('gave up'));
    await expect(answer).rejects.toThrow('gave up');
  });

  it('never replaces a wallet that is already on the page', () => {
    const real = { isAIWallet: true };
    Object.defineProperty(window, 'aiwallet', { configurable: true, value: real });
    expect(installFakeWallet(window, createFakeWallet('connected')!)).toEqual({ ok: false });
    expect((window as { aiwallet?: unknown }).aiwallet).toBe(real);
    delete (window as { aiwallet?: unknown }).aiwallet;
  });
});
