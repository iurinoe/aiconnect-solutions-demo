import {
  WalletRequestError,
  type ChatEvent,
  type ChatMessage,
  type ChatResponse,
  type ToolCall,
  type WalletChatParams,
  type WalletLink,
  type WalletProvider,
} from '@tensorpass/aiconnect';
import type { Scenario } from './demo-config';

/*
 * A scripted stand-in for AI Wallet, built on the SDK's public `WalletProvider` type and the
 * `window.aiwallet` contract. It calls no model and makes no network request.
 *
 * It follows the wallet protocol as of @tensorpass/aiconnect 0.1.26 (dictation left out):
 * https://tensorpass.app/docs/protocol/wallet-provider
 * The SDK ships no test wallet, so re-run the tests before upgrading it.
 */

export const SIMULATED_NOTE = 'Scripted by the simulated wallet: no AI model was called.';

const ACCOUNT = { providerName: 'Simulated account', model: 'scripted-model' };

export interface FakeWalletOptions {
  /** Delay between streamed words. Tests pass 0. */
  chunkDelayMs?: number;
}

/** Returns null for the scenario where the visitor has no wallet at all. */
export function createFakeWallet(scenario: Scenario, { chunkDelayMs = 30 }: FakeWalletOptions = {}) {
  if (scenario === 'no-wallet') return null;

  let connected = scenario === 'connected' || scenario === 'provider-error' || scenario === 'timeout';
  const link = (): WalletLink => (connected ? { connected: true, ...ACCOUNT } : { connected: false });

  async function chat(
    params: WalletChatParams,
    onEvent?: (event: ChatEvent) => void,
    signal?: AbortSignal,
  ): Promise<ChatResponse> {
    if (scenario === 'timeout') return untilAborted(signal);

    onEvent?.({ kind: 'start', ...ACCOUNT });
    if (scenario === 'provider-error') {
      onEvent?.({ kind: 'text', delta: 'Let me check that' });
      throw new WalletRequestError('The provider could not be reached', 502, undefined, 'provider_unreachable');
    }

    const reply = scriptReply(params);
    for (const delta of reply.content.match(/\S+\s*/g) ?? []) {
      await pause(chunkDelayMs, signal);
      onEvent?.({ kind: 'text', delta });
    }
    return {
      message: { role: 'assistant', ...reply },
      finishReason: reply.toolCalls ? 'toolCalls' : 'stop',
      model: ACCOUNT.model,
    };
  }

  const wallet: WalletProvider = {
    isAIWallet: true,
    onLink: () => () => {},
    async request(method, params, onEvent, signal) {
      switch (method) {
        case 'status':
          return link();
        case 'connect':
          if (scenario === 'declined') {
            throw new WalletRequestError('The visitor declined this site', 403, 'declined', 'site_declined');
          }
          if (scenario === 'locked') {
            throw new WalletRequestError('The wallet is locked', 403, undefined, 'wallet_locked');
          }
          connected = true;
          return link();
        case 'disconnect':
          connected = false;
          return { connected: false };
        case 'chat':
          if (!connected) {
            throw new WalletRequestError('This site is not connected', 401, undefined, 'site_not_connected');
          }
          return chat(params as WalletChatParams, onEvent, signal);
        default:
          throw new WalletRequestError(`Unsupported method: ${method}`, 400);
      }
    },
  };
  return wallet;
}

/** Puts the fake on the page. It never replaces a wallet that is already there. */
export function installFakeWallet(
  target: Window,
  wallet: WalletProvider,
): { ok: true; uninstall: () => void } | { ok: false } {
  const page = target as Window & { aiwallet?: WalletProvider };
  if (page.aiwallet) return { ok: false };
  Object.defineProperty(page, 'aiwallet', { configurable: true, value: wallet });
  return { ok: true, uninstall: () => void delete page.aiwallet };
}

function scriptReply({ messages, tools }: WalletChatParams): { content: string; toolCalls?: ToolCall[] } {
  const last = messages.at(-1);
  if (last?.role === 'tool') {
    return { content: `${answerFromTool(last)}\n\n${SIMULATED_NOTE}` };
  }

  const question = textOf(last);
  const offered = new Set(tools?.map((tool) => tool.name));
  const id = `call_${messages.length}`;
  if (offered.has('quote_plan') && /price|cost|how much|plan|seat|agent|team/i.test(question)) {
    const seats = Number(question.match(/\d+/)?.[0] ?? 5);
    return { content: '', toolCalls: [{ id, name: 'quote_plan', arguments: { seats } }] };
  }
  if (offered.has('search_docs')) {
    return { content: '', toolCalls: [{ id, name: 'search_docs', arguments: { query: question.slice(0, 300) } }] };
  }
  return { content: `This script only answers from the site tools.\n\n${SIMULATED_NOTE}` };
}

function answerFromTool(message: Extract<ChatMessage, { role: 'tool' }>): string {
  const raw = typeof message.content === 'string' ? unwrap(message.content) : '';
  try {
    const data = JSON.parse(raw);
    if (message.name === 'quote_plan') {
      return `For ${data.seats} agents, the ${data.plan} plan costs $${data.monthlyUsd} per month ` +
        `($${data.perSeatUsd} per agent).`;
    }
    const [first] = data.results ?? [];
    return first ? `${first.title}: ${first.text}` : 'I did not find that in the docs. Please contact sales.';
  } catch {
    return `The site tool could not answer: ${raw}`;
  }
}

// With guards on, the SDK hands the model each tool result inside `<tool-result-SALT>` tags. A model reads
// what is inside and must not repeat the tags: the answer guard stops an answer that does.
function unwrap(content: string): string {
  return content.match(/^<tool-result-(\w+)>\n([\s\S]*)\n<\/tool-result-\1>$/)?.[2] ?? content;
}

function textOf(message: ChatMessage | undefined): string {
  if (message?.role !== 'user') return '';
  if (typeof message.content === 'string') return message.content;
  return message.content.map((part) => (part.type === 'text' ? part.text : '')).join(' ');
}

function untilAborted(signal?: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    if (signal?.aborted) reject(signal.reason);
    signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
}

function pause(ms: number, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
