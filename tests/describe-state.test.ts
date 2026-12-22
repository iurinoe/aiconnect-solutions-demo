import type { ConnectionState, ProviderSession } from '@tensorpass/aiconnect';
import { describe, expect, it } from 'vitest';
import { describeState } from '../lib/describe-state';

const session = {} as ProviderSession;

describe('describeState', () => {
  const cases: [ConnectionState, string, RegExp][] = [
    [{ status: 'checking' }, 'info', /looking for/i],
    [{ status: 'noWallet' }, 'warn', /not installed/i],
    [{ status: 'disconnected' }, 'info', /not connected/i],
    [{ status: 'connecting' }, 'info', /approve/i],
    [{ status: 'signingIn', account: 'openrouter' }, 'info', /signing in/i],
    [{ status: 'connected', providerName: 'Simulated', session }, 'ok', /connected/i],
    [{ status: 'error', message: 'm', reason: 'declined' }, 'error', /declined/i],
    [{ status: 'error', message: 'm', code: 'wallet_locked' }, 'error', /locked/i],
    [{ status: 'error', message: 'boom' }, 'error', /could not connect/i],
  ];

  it.each(cases)('words %o for the visitor', (state, tone, title) => {
    const view = describeState(state);
    expect(view.tone).toBe(tone);
    expect(view.title).toMatch(title);
    expect(view.hint).not.toBe('');
  });
});
