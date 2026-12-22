'use client';

import { ConnectButton, useAiChat, useAiConnect } from '@tensorpass/aiconnect-react';
import { useEffect, useState, type FormEvent } from 'react';
import { describeState } from '../lib/describe-state';
import { siteTools } from '../lib/tools';

const EXAMPLES = ['How much for 12 agents?', 'Do you support SSO?', 'Where is my data stored?'];

interface AskPanelProps {
  system: string;
  /** Give up when an answer makes no progress for this long. SDK 0.1.26 adds no limit to a wallet chat. */
  idleTimeoutMs?: number;
}

export function AskPanel({ system, idleTimeoutMs = 20_000 }: AskPanelProps) {
  const { state } = useAiConnect();
  const { turns, send, stop, busy, error, answering, dropFailedTurn } = useAiChat({ system, tools: siteTools });
  const [question, setQuestion] = useState('');
  const [timedOut, setTimedOut] = useState(false);
  const view = describeState(state);
  const last = turns.at(-1);

  // Changes whenever the answer moves forward, which restarts the idle timer.
  const progress = [
    turns.length,
    last?.answer.length,
    last?.tools.length,
    last?.tools.filter((activity) => activity.result !== null).length,
  ].join(':');

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => {
      setTimedOut(true);
      stop();
    }, idleTimeoutMs);
    return () => clearTimeout(timer);
  }, [busy, progress, idleTimeoutMs, stop]);

  function ask(text: string) {
    if (!text.trim() || busy || !answering) return;
    setTimedOut(false);
    setQuestion('');
    void send(text.trim());
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    ask(question);
  }

  function retry() {
    if (!last) return;
    dropFailedTurn();
    ask(last.question);
  }

  return (
    <div className="ask">
      <div className={`status ${view.tone}`} role="status">
        <p>
          <strong>{view.title}</strong> {view.hint}
        </p>
        <code>
          state.status = &quot;{state.status}&quot;
          {state.status === 'error' && state.code ? `, code = "${state.code}"` : ''}
        </code>
        <ConnectButton />
      </div>

      <form onSubmit={submit}>
        <label htmlFor="question">Your question</label>
        <div className="row">
          <input
            id="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about plans, security or integrations"
            maxLength={300}
            autoComplete="off"
          />
          {busy ? (
            <button type="button" onClick={stop}>
              Stop
            </button>
          ) : (
            <button type="submit" disabled={!answering}>
              Ask
            </button>
          )}
        </div>
        <div className="examples">
          {EXAMPLES.map((example) => (
            <button type="button" key={example} disabled={!answering || busy} onClick={() => ask(example)}>
              {example}
            </button>
          ))}
        </div>
      </form>

      <div aria-live="polite">
        {turns.map((turn, index) => (
          <article key={index}>
            <h3>{turn.question}</h3>
            {turn.tools.map(({ call, result }) => (
              <p className="tool" key={call.id}>
                Site tool <code>{call.name}({JSON.stringify(call.arguments)})</code> {result === null ? '…' : 'done'}
              </p>
            ))}
            {turn.answer && <p className="answer">{turn.answer}</p>}
          </article>
        ))}
      </div>

      {timedOut && (
        <p className="alert" role="alert">
          The answer timed out: nothing arrived for {Math.round(idleTimeoutMs / 1000)} seconds. You can ask again.
        </p>
      )}
      {error && !timedOut && (
        <div className="alert" role="alert">
          <p>{error}</p>
          <button type="button" onClick={retry}>
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
