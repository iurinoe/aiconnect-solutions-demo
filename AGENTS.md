# AI Connect Go-Live Kit

A one-page pre-sales assistant built on [AI Connect](https://github.com/tensorpass/aiconnect), with a
simulated wallet that exercises every connection and failure state offline.

## Commands

- `npm run dev`: local server
- `npm test`: Vitest (jsdom), no network and no extension needed
- `npm run typecheck`
- `npm run build`

## Architecture

- `app/`: static page. `components/DemoLoader.tsx` loads the assistant in the browser only.
- `components/Demo.tsx`: mode and scenario switcher. `components/AskPanel.tsx`: states, chat, timeout.
- `lib/runtime.ts`: builds the SDK client and picks the wallet.
- `lib/fake-wallet.ts`: scripted `window.aiwallet` for simulated mode and tests.
- `lib/tools.ts`, `lib/catalog.ts`: read-only site tools over made-up data.
- `lib/describe-state.ts`: one visitor message per `ConnectionState`.

## Rules

- Write the failing test first. Tests, typecheck and build pass before a change is done.
- The SDK is pinned to an exact version. After an upgrade, re-run the tests and check the fake wallet
  against the [wallet protocol](https://tensorpass.app/docs/protocol/wallet-provider).
- Never weaken or turn off the SDK's guards or approval gates.
- Simulated mode must never talk to a real wallet or account, and never send a site key.
- Treat tool arguments as untrusted input.
- No secrets or personal data. Code, comments and docs are in English.
