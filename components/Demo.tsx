'use client';

import type { ConnectionState } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import { useState, useSyncExternalStore } from 'react';
import { readDemoConfig, SCENARIOS, type DemoConfig } from '../lib/demo-config';
import { createDemoRuntime, type DemoRuntime } from '../lib/runtime';
import { AskPanel } from './AskPanel';

// Module level, so React Strict Mode's double render does not build a second client. Changing mode or
// scenario is a full page load, which starts over.
let cached: (DemoRuntime & { config: DemoConfig }) | undefined;

function runtime() {
  if (!cached) {
    const config = readDemoConfig(window.location.search);
    cached = { config, ...createDemoRuntime(config, window, process.env.NEXT_PUBLIC_TENSORPASS_SITE_KEY) };
  }
  return cached;
}

/** Whether an account is signed in: in use (`account`) or offered beside the wallet (`otherSource`). */
function usesRealAccount(state: ConnectionState): boolean {
  if (state.status !== 'connected') return false;
  return state.account !== undefined || (state.otherSource !== undefined && state.otherSource !== 'wallet');
}

export default function Demo() {
  const [{ config, client, system, simulatorBlocked }] = useState(runtime);
  const { mode, scenario } = config;
  // A signed in account answers with a real model, and SDK 0.1.26 has no option to turn sign in off.
  const signedIn = useSyncExternalStore(
    (onChange) => client.subscribe(onChange),
    () => usesRealAccount(client.state),
  );

  return (
    <>
      <nav className="modes" aria-label="Demo mode">
        <a href="?mode=simulated" aria-current={mode === 'simulated' ? 'page' : undefined}>
          Simulated
        </a>
        <a href="?mode=live" aria-current={mode === 'live' ? 'page' : undefined}>
          Live
        </a>
      </nav>

      {mode === 'simulated' ? (
        <>
          <p className="banner">
            <strong>Simulated wallet.</strong> Answers are scripted and no AI model is called. The SDK, its React
            hooks and the site tools are the real ones.
          </p>
          <nav className="scenarios" aria-label="Scenario">
            {SCENARIOS.map((name) => (
              <a key={name} href={`?scenario=${name}`} aria-current={name === scenario ? 'page' : undefined}>
                {name}
              </a>
            ))}
          </nav>
          {scenario === 'no-wallet' && (
            <p className="note">
              The connect window is the SDK&apos;s own. Its install and sign-in links are real and leave the
              simulation.
            </p>
          )}
        </>
      ) : (
        <p className="banner">
          <strong>Live.</strong> Uses the AI Wallet in this browser and your own AI account or credits.
        </p>
      )}

      {simulatorBlocked ? (
        <p className="alert" role="alert">
          A real AI Wallet is on this page, so the simulator stays off. <a href="?mode=live">Switch to live mode</a>.
        </p>
      ) : mode === 'simulated' && signedIn ? (
        <p className="alert" role="alert">
          You are signed in to a real AI account on this site, so the simulator stays off.{' '}
          <button type="button" onClick={() => void client.signOut()}>
            Sign out
          </button>{' '}
          or <a href="?mode=live">switch to live mode</a>.
        </p>
      ) : (
        <AiConnectProvider client={client}>
          <AskPanel system={system} idleTimeoutMs={scenario === 'timeout' && mode === 'simulated' ? 5_000 : 30_000} />
        </AiConnectProvider>
      )}
    </>
  );
}
