import OpenAI from 'openai';
import connectDB from '@/lib/mongodb';
import Complaint from '@/models/Complaint';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatSession {
  id: string;
  messages: ChatMessage[];
  updatedAt: Date;
}

const trackingIdPattern = /\bGRV-\d{4}-\d{4}\b/i;

export class ChatbotService {
  private static instance: ChatbotService;
  private readonly sessions = new Map<string, ChatSession>();

  public static getInstance(): ChatbotService {
    if (!ChatbotService.instance) {
      ChatbotService.instance = new ChatbotService();
    }
    return ChatbotService.instance;
  }

  public async processMessage(sessionId: string, userMessage: string): Promise<string> {
    const session = this.sessions.get(sessionId) ?? {
      id: sessionId,
      messages: [],
      updatedAt: new Date(),
    };

    session.messages.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    });

    const trackingId = userMessage.match(trackingIdPattern)?.[0].toUpperCase();
    let response: string;

    if (trackingId) {
      response = await this.getComplaintStatus(trackingId);
    } else {
      response = await this.askOpenAI(session.messages).catch((error: unknown) => {
        console.error('OpenAI chatbot request failed; using local response:', error);
        return this.getFallbackResponse(userMessage);
      });
    }

    session.messages.push({
      role: 'assistant',
      content: response,
      timestamp: new Date(),
    });
    session.updatedAt = new Date();
    session.messages = session.messages.slice(-20);
    this.sessions.set(sessionId, session);

    return response;
  }

  public getSessionHistory(sessionId: string): ChatMessage[] {
    return this.sessions.get(sessionId)?.messages ?? [];
  }

  private async getComplaintStatus(trackingId: string): Promise<string> {
    await connectDB();
    const complaint = await Complaint.findOne({ trackingId })
      .select('trackingId title category status priorityLevel priorityScore createdAt updatedAt adminReply')
      .lean();

    if (!complaint) {
      return `I couldn't find a complaint with tracking ID ${trackingId}. Please check the ID and try again.`;
    }

    const details = [
      `Tracking ID: ${complaint.trackingId}`,
      `Issue: ${complaint.title}`,
      `Category: ${complaint.category}`,
      `Status: ${String(complaint.status) === 'Escalated' ? 'In Progress' : complaint.status}`,
      `Priority: ${complaint.priorityLevel} (${complaint.priorityScore}/100)`,
      complaint.adminReply ? `Latest update: ${complaint.adminReply}` : '',
    ].filter(Boolean);

    return `Here is the latest status from the grievance database:\n${details.join('\n')}`;
  }

  private async askOpenAI(history: ChatMessage[]): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return this.getFallbackResponse(history.at(-1)?.content ?? '');

    const client = new OpenAI({
      apiKey,
      ...(process.env.OPENAI_BASE_URL
        ? { baseURL: process.env.OPENAI_BASE_URL }
        : {}),
    });
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content:
          'You are GrievanceGo, a concise and helpful civic grievance assistant. Explain how to file complaints and direct citizens to /complaint. Citizens can ask for live status by providing a tracking ID in the format GRV-YYYY-NNNN. Never invent complaint statuses, claim that you submitted a complaint, or request passwords, payment details, or sensitive identity numbers.',
      },
      ...history.slice(-10).map(({ role, content }) => ({ role, content })),
    ];

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages,
      max_tokens: 350,
      temperature: 0.4,
    });
    return (
      completion.choices[0]?.message?.content?.trim() ||
      this.getFallbackResponse(history.at(-1)?.content ?? '')
    );
  }

  private getFallbackResponse(userMessage: string): string {
    const normalized = userMessage.toLowerCase();

    if (normalized.includes('track') || normalized.includes('status')) {
      return 'Share your tracking ID (for example, GRV-2026-1234) and I can look up its current status. You can also use the Track Complaint form on the home page.';
    }
    if (normalized.includes('file') || normalized.includes('complaint')) {
      return 'I can guide you through filing a grievance. Visit /complaint to submit one and receive a tracking ID.';
    }
    if (normalized.includes('department') || normalized.includes('category')) {
      return 'Choose the category that best describes the issue when filing at /complaint. The portal also analyzes the description and suggests a relevant civic department.';
    }
    if (normalized.includes('hello') || normalized.includes('hi')) {
      return 'Hello! I can help you file a grievance or check its status. Share a tracking ID or tell me what you need.';
    }
    return 'I can help with filing a civic grievance or checking its status. Visit /complaint to file, or send a tracking ID such as GRV-2026-1234 for a live status lookup.';
  }
}
