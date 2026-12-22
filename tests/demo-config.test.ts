import { describe, expect, it } from 'vitest';
import { readDemoConfig } from '../lib/demo-config';

describe('readDemoConfig', () => {
  it('defaults to the simulated, connected demo so it runs without the extension', () => {
    expect(readDemoConfig('')).toEqual({ mode: 'simulated', scenario: 'connected' });
  });

  it('reads the mode and the scenario from the query string', () => {
    expect(readDemoConfig('?mode=live').mode).toBe('live');
    expect(readDemoConfig('?scenario=timeout').scenario).toBe('timeout');
  });

  it('falls back to the defaults on unknown values', () => {
    expect(readDemoConfig('?mode=prod&scenario=nope')).toEqual({ mode: 'simulated', scenario: 'connected' });
  });
});
