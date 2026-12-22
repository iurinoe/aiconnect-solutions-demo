import type { ConnectionState } from '@tensorpass/aiconnect';

export interface StateView {
  tone: 'ok' | 'info' | 'warn' | 'error';
  title: string;
  hint: string;
}

/** One visitor-facing message per SDK state. The `never` check breaks the build if a state is added. */
export function describeState(state: ConnectionState): StateView {
  switch (state.status) {
    case 'checking':
      return { tone: 'info', title: 'Looking for AI Wallet', hint: 'This takes less than a second.' };
    case 'noWallet':
      return {
        tone: 'warn',
        title: 'AI Wallet is not installed',
        hint: 'The connect button shows how to install it. The rest of this page works without it.',
      };
    case 'disconnected':
      return { tone: 'info', title: 'Not connected yet', hint: 'Connect to ask with your own AI account.' };
    case 'connecting':
      return { tone: 'info', title: 'Waiting for you to approve', hint: 'Approve this site in AI Wallet.' };
    case 'signingIn':
      return { tone: 'info', title: 'Signing in', hint: 'Finish the sign-in in the window that opened.' };
    case 'connected':
      return { tone: 'ok', title: 'Connected', hint: `Answers come from ${state.providerName}.` };
    case 'error':
      if (state.reason === 'declined') {
        return { tone: 'error', title: 'Connection declined', hint: 'Connect again if that was a mistake.' };
      }
      if (state.code === 'wallet_locked') {
        return { tone: 'error', title: 'AI Wallet is locked', hint: 'Unlock it, then connect again.' };
      }
      return { tone: 'error', title: 'Could not connect', hint: 'Try again in a moment.' };
    default: {
      const unhandled: never = state;
      return unhandled;
    }
  }
}
