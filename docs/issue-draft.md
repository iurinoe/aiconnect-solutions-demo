# Issue draft for tensorpass/aiconnect (not filed)

**Title:** Docs: the wallet provider page does not say that tool results arrive in `<tool-result-…>` envelopes

---

**Page:** <https://tensorpass.app/docs/protocol/wallet-provider>, section `chat`

**Sentence:** "The page runs these tools and calls `chat` again with one `tool` message for each call's `id`."

**What is missing:** with guards on, which `useAiChat` always applies, the content of that `tool`
message is not the string the tool returned. It is wrapped in a salted envelope. The
[security page](https://tensorpass.app/docs/security) describes envelopes, but the protocol page, which
the README calls the specification for implementing a wallet, does not mention them.

**Why it matters:** someone who writes a wallet or a scripted test double from the protocol page parses
the content as the raw tool result. If it then repeats that content in its answer, the answer guard holds
the answer back ("This answer was held back because it broke the site's rules"), correctly, and nothing
on the protocol page explains why.

**Reproduce** (0.1.26):

```js
import { createChatGuard } from '@tensorpass/aiconnect/guards';

const [message] = createChatGuard().forModel([
  { role: 'tool', toolCallId: 'call_1', name: 'quote_plan', content: '{"plan":"Team"}' },
]);
console.log(message.content);
// The salt is random, so yours will differ:
// <tool-result-9c00f00b76b7>
// {"plan":"Team"}
// </tool-result-9c00f00b76b7>
```

**Suggested sentence**, after the one quoted above:

> When the page runs with guards, each tool result arrives inside `<tool-result-{salt}>` tags, and the
> system message holds the site's instructions inside `<instructions-{salt}>` tags, followed by the rules
> of the conversation (see Security). Pass both to the model as they are. A scripted wallet should read
> what is inside the tags and never repeat them.

This is a documentation correction only. It does not ask for a test wallet (#403) or for any change to
the guards.

**AI disclosure:** this report was drafted with Claude Code, which also built the integration where the
behaviour showed up and ran the reproduction above.
