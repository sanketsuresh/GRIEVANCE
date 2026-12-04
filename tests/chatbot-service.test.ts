// Runtime validation coverage for Mongo-backed complaint status lookups.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { findOne } = vi.hoisted(() => ({
  findOne: vi.fn(),
}));

vi.mock('../lib/mongodb', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../models/Complaint', () => ({
  default: { findOne },
}));

import { ChatbotService } from '../lib/chatbot-service';
import connectDB from '../lib/mongodb';

describe('chatbot complaint tracking', () => {
  beforeEach(() => {
    vi.stubEnv('OPENAI_API_KEY', '');
    findOne.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('queries MongoDB and reports the current status for a tracking ID', async () => {
    const lean = vi.fn().mockResolvedValue({
      trackingId: 'GRV-2026-1234',
      title: 'Blocked storm drain',
      category: 'Infrastructure',
      status: 'In Progress',
      priorityLevel: 'High',
      priorityScore: 62,
      adminReply: 'A repair crew has been assigned.',
    });
    const select = vi.fn().mockReturnValue({ lean });
    findOne.mockReturnValue({ select });

    const response = await ChatbotService.getInstance().processMessage(
      'status-test-session',
      'Can you check GRV-2026-1234?'
    );

    expect(connectDB).toHaveBeenCalled();
    expect(findOne).toHaveBeenCalledWith({ trackingId: 'GRV-2026-1234' });
    expect(response).toContain('Status: In Progress');
    expect(response).toContain('Latest update: A repair crew has been assigned.');
  });

  it('does not claim to know a status when the tracking ID is not in MongoDB', async () => {
    const lean = vi.fn().mockResolvedValue(null);
    findOne.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean }),
    });

    const response = await ChatbotService.getInstance().processMessage(
      'missing-status-test-session',
      'What is GRV-2026-9876 status?'
    );

    expect(response).toContain("couldn't find a complaint");
  });
});
