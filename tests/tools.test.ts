import { describe, expect, it } from 'vitest';
import { siteTools } from '../lib/tools';

const call = async (name: string, args: Record<string, unknown>) =>
  JSON.parse((await siteTools.callTool(name, args)) as string);

describe('site tools', () => {
  it('lists two read-only tools', async () => {
    const tools = await siteTools.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(['quote_plan', 'search_docs']);
    expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true);
  });

  it('quotes the smallest plan that fits the team', async () => {
    expect(await call('quote_plan', { seats: 12 })).toMatchObject({ plan: 'Team', seats: 12, monthlyUsd: 468 });
    expect(await call('quote_plan', { seats: 3 })).toMatchObject({ plan: 'Starter', monthlyUsd: 57 });
  });

  it('rejects arguments the model got wrong', async () => {
    for (const seats of [-1, 0, 2.5, 'ten', undefined]) {
      await expect(siteTools.callTool('quote_plan', { seats })).rejects.toThrow(/seats/);
    }
    await expect(siteTools.callTool('search_docs', { query: 7 })).rejects.toThrow(/query/);
  });

  it('finds the docs entry a question is about', async () => {
    expect((await call('search_docs', { query: 'Do you support SSO?' })).results[0].id).toBe('sso');
  });

  it('returns no result instead of guessing', async () => {
    expect((await call('search_docs', { query: 'quantum toaster' })).results).toEqual([]);
  });

  it('refuses a tool the site never offered', async () => {
    await expect(siteTools.callTool('delete_account', {})).rejects.toThrow(/Unknown tool/);
  });
});
