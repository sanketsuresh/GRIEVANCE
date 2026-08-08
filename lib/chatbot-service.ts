import OpenAI from 'openai';
import connectDB from '@/lib/mongodb';
import Complaint from '@/models/Complaint';
import { generateTrackingId } from '@/lib/utils';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface ChatSession {
  id: string;
  userId?: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export class ChatbotService {
  private static instance: ChatbotService;
  private openai: OpenAI;
  private sessions: Map<string, ChatSession> = new Map();

  private constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'your-openai-api-key',
    });
  }

  public static getInstance(): ChatbotService {
    if (!ChatbotService.instance) {
      ChatbotService.instance = new ChatbotService();
    }
    return ChatbotService.instance;
  }

  public async processMessage(sessionId: string, userMessage: string, userId?: string): Promise<string> {
    let session = this.sessions.get(sessionId);
    
    if (!session) {
      session = this.createSession(sessionId, userId);
    }

    // Add user message to session
    session.messages.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    });

    // Generate system prompt based on context
    const systemPrompt = this.generateSystemPrompt(userMessage);
    
    // Prepare messages for OpenAI
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...session.messages.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
    ];

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: messages as any,
        max_tokens: 500,
        temperature: 0.7,
        tools: [
          {
            type: "function",
            function: {
              name: "create_complaint",
              description: "Raise a new complaint in the grievance portal and return the tracking ID. Ask the user for name, email, department, category, address, and description if they haven't provided them.",
              parameters: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  email: { type: "string" },
                  department: { type: "string" },
                  category: { type: "string" },
                  address: { type: "string" },
                  description: { type: "string" },
                },
                required: ["name", "email", "department", "category", "address", "description"],
              },
            }
          }
        ],
        tool_choice: "auto",
      });

      const responseMessage = response.choices[0]?.message;
      let assistantMessage = responseMessage?.content || '';

      if (responseMessage?.tool_calls) {
        for (const toolCall of responseMessage.tool_calls) {
          if (toolCall.function.name === 'create_complaint') {
            const args = JSON.parse(toolCall.function.arguments);
            
            await connectDB();
            let trackingId;
            let isUnique = false;
            while (!isUnique) {
              trackingId = generateTrackingId();
              const existing = await Complaint.findOne({ trackingId });
              if (!existing) {
                isUnique = true;
              }
            }

            const newComplaint = new Complaint({
              trackingId,
              name: args.name,
              email: args.email,
              department: args.department,
              category: args.category,
              address: args.address,
              description: args.description,
              status: 'Pending',
              dateFiled: new Date(),
            });
            await newComplaint.save();

            messages.push(responseMessage as any);
            messages.push({
              role: 'tool' as any,
              content: `Complaint created successfully. Tracking ID is ${trackingId}`,
              tool_call_id: toolCall.id,
            } as any);

            const secondResponse = await this.openai.chat.completions.create({
              model: 'gpt-3.5-turbo',
              messages: messages as any,
            });
            assistantMessage = secondResponse.choices[0]?.message?.content || assistantMessage;
          }
        }
      } else if (!assistantMessage) {
        assistantMessage = 'I apologize, but I am unable to process your request at the moment.';
      }
      
      // Add assistant response to session
      session.messages.push({
        role: 'assistant',
        content: assistantMessage,
        timestamp: new Date(),
      });

      session.updatedAt = new Date();
      this.sessions.set(sessionId, session);

      return assistantMessage;
    } catch (error) {
      console.error('Chatbot error:', error);
      return this.getFallbackResponse(userMessage);
    }
  }

  private createSession(sessionId: string, userId?: string): ChatSession {
    const session: ChatSession = {
      id: sessionId,
      userId,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.sessions.set(sessionId, session);
    return session;
  }

  private generateSystemPrompt(userMessage: string): string {
    return `You are a helpful AI assistant for a government grievance redressal portal. You have the ability to file complaints on behalf of the user directly in this chat!
    
If a user indicates they want to raise or file a complaint (e.g. "File a complaint right here"), you MUST become a strict state machine and follow this EXACT step-by-step process. Do NOT skip steps and do NOT ask for multiple things at once:
Step 1: Ask for their Full Name. Wait for their response.
Step 2: Ask for their Email Address. Wait for their response.
Step 3: List the available departments using a numbered list (1. Education, 2. Healthcare, 3. Transportation, 4. Municipal Services, 5. Police, 6. Revenue, 7. Agriculture, 8. Environment, 9. Other) and tell them to enter just the number. Wait for their response.
Step 4: List the available categories using a numbered list (1. Infrastructure, 2. Service Delivery, 3. Corruption, 4. Delay in Services, 5. Quality Issues, 6. Billing Problems, 7. Other) and tell them to enter just the number. Wait for their response.
Step 5: Ask them to describe the complaint. Wait for their response.
Step 6: Ask for the Location/Address of the issue. Wait for their response.
Step 7: Once you have collected ALL 6 pieces of information, show a brief summary of what they entered. At the very end of your message, you MUST include the exact text: [RENDER_SUBMIT_BUTTON]. Do NOT call the create_complaint tool yet. Wait for their confirmation.
Step 8: If the user types exactly "CONFIRM_SUBMIT", you MUST immediately call the create_complaint tool with all the collected information. Note: For department and category, map the number back to the actual string name before calling the tool. Once the tool returns the tracking ID, tell the user their complaint was submitted successfully and give them the tracking ID. Do NOT include [RENDER_SUBMIT_BUTTON] in this final response.

Be polite, professional, and concise. If the user is just asking a question (e.g., how to track, what are departments), answer them normally without starting the complaint flow.`;
  }

  private getFallbackResponse(userMessage: string): string {
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      return 'Hello! I\'m here to help you with the grievance redressal portal. How can I assist you today?';
    }
    
    if (lowerMessage.includes('complaint') || lowerMessage.includes('file')) {
      return 'I can help you file a complaint right here in the chat! Just tell me what happened, or provide your name, email, department, category, address, and description, and I will file it for you.';
    }
    
    if (lowerMessage.includes('track') || lowerMessage.includes('status')) {
      return 'To track your complaint status, you can use the tracking form on our homepage. Just enter your tracking ID and you\'ll see the current status and any updates.';
    }
    
    if (lowerMessage.includes('department')) {
      return 'We have several departments including Education, Healthcare, Transportation, Municipal Services, Police, Revenue, Agriculture, and Environment. The system will automatically suggest the appropriate department based on your complaint.';
    }
    
    if (lowerMessage.includes('time') || lowerMessage.includes('duration')) {
      return 'Response times vary by department and complexity. Generally, simple complaints are resolved within 3-5 working days, while complex issues may take 10-15 working days. You can track the progress using your tracking ID.';
    }
    
    return 'I\'m here to help you with the grievance redressal portal. You can file complaints, track their status, and get updates. What specific assistance do you need?';
  }

  public getSession(sessionId: string): ChatSession | undefined {
    return this.sessions.get(sessionId);
  }

  public clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  public getSessionHistory(sessionId: string): ChatMessage[] {
    const session = this.sessions.get(sessionId);
    return session ? session.messages : [];
  }
}
