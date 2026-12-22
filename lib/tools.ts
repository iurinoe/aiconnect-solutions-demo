import type { ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { quotePlan, searchDocs } from './catalog';

const DEFINITIONS: ToolDefinition[] = [
  {
    name: 'quote_plan',
    title: 'Quote a plan',
    description: 'The Acme Desk plan and monthly price for a team with this many agents.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: { seats: { type: 'integer', minimum: 1, maximum: 10000 } },
      required: ['seats'],
      additionalProperties: false,
    },
  },
  {
    name: 'search_docs',
    title: 'Search the docs',
    description: 'Search the Acme Desk documentation. Returns an empty list when nothing matches.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', maxLength: 300 } },
      required: ['query'],
      additionalProperties: false,
    },
  },
];

/**
 * Tools that run in the page. The arguments are written by the visitor's model, which the site
 * does not control, so every call is validated like any other untrusted input.
 */
export const siteTools: ToolSource = {
  async listTools() {
    return DEFINITIONS;
  },
  async callTool(name, args) {
    if (name === 'quote_plan') {
      const { seats } = args;
      if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1 || seats > 10000) {
        throw new Error('seats must be a whole number between 1 and 10000');
      }
      return JSON.stringify(quotePlan(seats));
    }
    if (name === 'search_docs') {
      const { query } = args;
      if (typeof query !== 'string' || query.length > 300) {
        throw new Error('query must be a string of at most 300 characters');
      }
      return JSON.stringify(searchDocs(query));
    }
    throw new Error(`Unknown tool: ${name}`);
  },
};
