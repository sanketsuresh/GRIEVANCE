import { NextRequest, NextResponse } from 'next/server';
import { ChatbotService } from '@/lib/chatbot-service';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim() : '';

    if (!message || !sessionId || message.length > 2000 || sessionId.length > 100) {
      return NextResponse.json(
        { error: 'Message and a valid sessionId are required' },
        { status: 400 }
      );
    }

    const chatbotService = ChatbotService.getInstance();
    const response = await chatbotService.processMessage(sessionId, message);

    return NextResponse.json({
      success: true,
      response,
      sessionId,
    });
  } catch (error) {
    console.error('Chatbot error:', error);
    return NextResponse.json(
      { error: 'Unable to process the chat request. Please try again.' },
      { status: 503 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'SessionId is required' },
        { status: 400 }
      );
    }

    const chatbotService = ChatbotService.getInstance();
    const history = chatbotService.getSessionHistory(sessionId);

    return NextResponse.json({
      success: true,
      history,
    });
  } catch (error) {
    console.error('Chatbot history error:', error);
    return NextResponse.json(
      { error: 'Failed to get chat history' },
      { status: 500 }
    );
  }
}
