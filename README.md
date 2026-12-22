# AI Connect Go-Live Kit

A small pre-sales assistant built on [AI Connect](https://github.com/tensorpass/aiconnect) 0.1.26, plus
what a team needs to ship it: a simulated wallet for every state, offline tests and integration notes.

## The problem

With AI Connect, a site's AI runs on the visitor's own account, through the AI Wallet extension or app.
That removes the inference bill and the provider key. It also means your team, your reviewers and your CI
have to see states they cannot easily produce: no wallet, a declined connection, a locked wallet, a
provider failure, an answer that never arrives.

## Run it in two minutes

```bash
npm install && npm run dev
```

Open <http://localhost:3000>. No extension, account or key is needed. Run the checks with `npm test`,
`npm run typecheck` and `npm run build`. Tested on Node 26.

## Architecture

```
Static Next.js page (plans, copy)
└─ assistant, browser only
   ├─ AiConnect + useAiChat ─ tools: quote_plan, search_docs (in the page, read-only)
   └─ window.aiwallet
      ├─ live       → the AI Wallet extension or app
      └─ simulated  → lib/fake-wallet.ts (scripted)
```

There is no backend. A real site would swap `lib/tools.ts` for its own data, or point `McpToolSource` at
its MCP server. Acme Desk, its prices and its policies are made up.

## What works live and what is simulated

| Part | Simulated mode (default) | Live mode (`?mode=live`) |
| --- | --- | --- |
| SDK client, React hooks, connect window, guards | Real | Real |
| Site tools and their argument checks | Real | Real |
| Wallet | Scripted, in the page | Your AI Wallet, or an account you sign in to |
| Model and answers | **None. Text is scripted** | Your AI account |

- Scenarios: `?scenario=` `connected`, `first-run`, `no-wallet`, `declined`, `locked`, `provider-error`,
  `timeout`.
- In `no-wallet`, the SDK's connect window shows its real install and sign-in links.
- The simulator stays off while a real wallet is installed or an account is signed in, so a page labelled
  "simulated" never answers from a real one.
- **Live mode has not yet been verified with a real AI Wallet.**

## Integration takeaways

1. **Render the assistant in the browser only.** It talks to `window.aiwallet`. Keep the rest of the page
   static, so it works without AI.
2. **Design for all seven connection states.** `lib/describe-state.ts` fails the type check if one is
   missing.
3. **Treat tool arguments as untrusted.** The visitor's model writes them.
4. **Add your own idle timeout.** SDK 0.1.26 adds no limit to a wallet chat. This page stops after 30 s
   without progress.
5. **A test wallet is yours to maintain.** The SDK exports none
   ([a request for one](https://github.com/tensorpass/aiconnect/issues/403) was closed as not planned).
   This one follows the [wallet protocol](https://tensorpass.app/docs/protocol/wallet-provider).
6. **Tool results arrive in salted envelopes** when guards are on, as they are in `useAiChat`. A scripted
   wallet must read inside `<tool-result-…>` and never repeat the tags, or the answer is held back.
7. **Decide on free answers before adding a site key.** They read a device fingerprint, and providers may
   train on the questions. This kit passes `freeAnswers: false`. Browsers driven by automation get none,
   so CI cannot rely on them.
8. **Sign in works without the extension.** The connect window offers OpenRouter, and that account
   answers whenever the wallet does not. Plan for it in a demo or a test page.
9. **`devId` is a payout address.** Do not copy one from an example.

## Optional site key

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_TENSORPASS_SITE_KEY`. It is used in live mode
only.

Built with help from Claude Code.
