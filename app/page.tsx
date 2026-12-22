import { DemoLoader } from '../components/DemoLoader';
import { PLANS } from '../lib/catalog';

export default function Page() {
  return (
    <main>
      <header>
        <p className="eyebrow">AI Connect Go-Live Kit · Acme Desk is a fictional product</p>
        <h1>A helpdesk your team can set up this week</h1>
        <p>Compare the plans, or ask the pre-sales assistant below.</p>
      </header>

      <section aria-label="Plans" className="plans">
        {PLANS.map((plan) => (
          <article key={plan.name}>
            <h2>{plan.name}</h2>
            <p className="price">
              ${plan.perSeatUsd} <span>per agent / month</span>
            </p>
            <p>{Number.isFinite(plan.maxSeats) ? `Up to ${plan.maxSeats} agents` : 'Unlimited agents'}</p>
            <p>{plan.summary}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="ask-title">
        <h2 id="ask-title">Ask before you buy</h2>
        <DemoLoader />
      </section>
    </main>
  );
}
