// Runtime validation coverage for local complaint analysis and OpenAI fallback.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectedSlaFromPriority, NLPService } from '../lib/nlp-service';

const { createCompletion } = vi.hoisted(() => ({
  createCompletion: vi.fn(),
}));

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: { completions: { create: createCompletion } },
  })),
}));

describe('complaint analysis fallback', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    createCompletion.mockReset();
  });

  it('classifies a civic issue locally when OpenAI is not configured', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');

    const analysis = await NLPService.getInstance().classifyComplaint(
      'A deep pothole on the public road outside our school needs repair.'
    );

    expect(analysis.suggestedDepartment).toBe('Roads & Public Works');
    expect(analysis.category).toBe('Infrastructure');
    expect(analysis.keywords.length).toBeGreaterThanOrEqual(3);
    expect(analysis.keywords.length).toBeLessThanOrEqual(5);
    expect(analysis.priorityScore).toBeGreaterThanOrEqual(1);
    expect(analysis.priorityScore).toBeLessThanOrEqual(100);
    expect(analysis.expectedSla).toBe('5 days');
    expect(analysis.reason).toContain('local rules');
  });

  it('marks urgent safety issues as urgent and critical', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');

    const analysis = await NLPService.getInstance().classifyComplaint(
      'Emergency: there is a fire and people are injured near the bus station.'
    );

    expect(analysis.sentiment).toBe('Urgent');
    expect(analysis.priority).toBe('Critical');
    expect(analysis.priorityScore).toBeGreaterThanOrEqual(76);
    expect(analysis.expectedSla).toBe('24 hours');
  });

  it('uses validated OpenAI scoring and keywords when available', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    createCompletion.mockResolvedValue({
      choices: [{
        message: {
          content: JSON.stringify({
            department: 'Roads & Public Works',
            category: 'Infrastructure',
            sentiment: 'Negative',
            keywords: ['pothole', 'road repair', 'school route'],
            priorityScore: 68,
            priorityLevel: 'High',
            confidence: 0.9,
            reason: 'A damaged road is unsafe.',
          }),
        },
      }],
    });

    const analysis = await NLPService.getInstance().classifyComplaint(
      'There is a damaged road outside the school.'
    );

    expect(analysis.sentiment).toBe('Negative');
    expect(analysis.keywords).toEqual(['pothole', 'road repair', 'school route']);
    expect(analysis.priorityScore).toBe(68);
    expect(analysis.priority).toBe('High');
    expect(analysis.expectedSla).toBe('48 hours');
  });

  it('does not let a generic OpenAI result erase clear local routing or urgency', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    createCompletion.mockResolvedValue({
      choices: [{
        message: {
          content: JSON.stringify({
            department: 'General Civic Services',
            category: 'Other',
            sentiment: 'Neutral',
            keywords: ['water', 'supply', 'homes'],
            priorityScore: 15,
            priorityLevel: 'Low',
            confidence: 0.9,
          }),
        },
      }],
    });

    const analysis = await NLPService.getInstance().classifyComplaint(
      'Water supply has been stopped for 3 days in several homes.'
    );

    expect(analysis.suggestedDepartment).toBe('Water Supply');
    expect(analysis.category).toBe('Service Delivery');
    expect(analysis.priority).toBe('High');
  });

  it('falls back to local rules when OpenAI is rate-limited', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    createCompletion.mockRejectedValue(new Error('429 rate limit'));

    const analysis = await NLPService.getInstance().classifyComplaint(
      'The city garbage collection has not arrived for several days.'
    );

    expect(analysis.suggestedDepartment).toBe('Sanitation');
    expect(analysis.reason).toContain('local complaint classification rules');
    expect(analysis.keywords.length).toBeGreaterThanOrEqual(3);
  });

  it('routes water and electricity issues to their civic departments', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    const service = NLPService.getInstance();

    expect(service.analyzeComplaint('Water supply has stopped in our apartment.').suggestedDepartment)
      .toBe('Water Supply');
    expect(service.analyzeComplaint('Electricity power outage on our street.').suggestedDepartment)
      .toBe('Electricity');
  });

  it.each([
    [
      'Water supply has stopped for 3 days in several homes.',
      'Water Supply',
      'Service Delivery',
      'High',
    ],
    [
      'Potholes on our streets are damaging vehicles.',
      'Roads & Public Works',
      'Infrastructure',
      'High',
    ],
    [
      'The electric bill amount is incorrect and much higher than our usage.',
      'Electricity',
      'Billing Problems',
      'Medium',
    ],
    [
      'Garbage has not been collected from our lane for several days.',
      'Sanitation',
      'Service Delivery',
      'High',
    ],
  ] as const)(
    'classifies civic complaint "%s" with useful department, category, and priority',
    async (description, department, category, priority) => {
      vi.stubEnv('OPENAI_API_KEY', '');

      const analysis = await NLPService.getInstance().classifyComplaint(description);

      expect(analysis.suggestedDepartment).toBe(department);
      expect(analysis.category).toBe(category);
      expect(analysis.priority).toBe(priority);
    }
  );

  it('keeps severe public-health risks at critical priority', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');

    const analysis = await NLPService.getInstance().classifyComplaint(
      'Contaminated water is making children ill in our neighborhood.'
    );

    expect(analysis.category).toBe('Quality Issues');
    expect(analysis.sentiment).toBe('Urgent');
    expect(analysis.priority).toBe('Critical');
    expect(analysis.expectedSla).toBe('24 hours');
  });

  it.each([
    ['Critical', '24 hours'],
    ['High', '48 hours'],
    ['Medium', '5 days'],
    ['Low', '7 days'],
  ] as const)('maps %s priority to its service target', (priority, expectedSla) => {
    expect(expectedSlaFromPriority(priority)).toBe(expectedSla);
  });
});
