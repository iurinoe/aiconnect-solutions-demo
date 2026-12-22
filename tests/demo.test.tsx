import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Where SDK 0.1.26 keeps an account the visitor signed in to on this site. The key below is made up.
const ACCOUNT_KEY = 'aiconnect:web-account';
const signedIn = JSON.stringify({ account: 'openrouter', key: 'made-up-test-key' });

// The demo builds its client once per page load, so each test loads it again.
async function renderDemo(search: string) {
  window.history.replaceState(null, '', search);
  const { default: Demo } = await import('../components/Demo');
  render(<Demo />);
}

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('tests stay offline')));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete (window as Window & { aiwallet?: unknown }).aiwallet;
  localStorage.clear();
  sessionStorage.clear();
});

const askButton = () => screen.getByRole('button', { name: 'Ask' }) as HTMLButtonElement;

describe('Demo with a signed in account', () => {
  it('runs the simulation when nobody is signed in', async () => {
    await renderDemo('?scenario=connected');

    await waitFor(() => expect(askButton().disabled).toBe(false));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  // A real account answers with a real model, which a page labelled "simulated" must never do.
  it.each(['connected', 'first-run', 'no-wallet'])('keeps the %s simulation off', async (scenario) => {
    localStorage.setItem(ACCOUNT_KEY, signedIn);
    await renderDemo(`?scenario=${scenario}`);

    expect((await screen.findByRole('alert')).textContent).toContain('signed in');
    expect(screen.queryByLabelText('Your question')).toBeNull();
  });

  it('turns the simulation back on after sign out', async () => {
    localStorage.setItem(ACCOUNT_KEY, signedIn);
    await renderDemo('?scenario=connected');

    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(screen.getByLabelText('Your question')).toBeTruthy());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(localStorage.getItem(ACCOUNT_KEY)).toBeNull();
  });

  it('leaves live mode alone', async () => {
    localStorage.setItem(ACCOUNT_KEY, signedIn);
    await renderDemo('?mode=live');

    expect(screen.getByLabelText('Your question')).toBeTruthy();
  });
});
