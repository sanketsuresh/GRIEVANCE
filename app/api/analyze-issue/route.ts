import { NextRequest, NextResponse } from 'next/server';
import { NLPService } from '@/lib/nlp-service';

export async function POST(request: NextRequest) {
  try {
    const { description } = await request.json();

    if (!description) {
      return NextResponse.json({ error: 'Description is required' }, { status: 400 });
    }

    const nlpService = NLPService.getInstance();
    const analysis = await nlpService.classifyComplaint(description);

    return NextResponse.json({
      success: true,
      analysis: {
        category: analysis.category || 'Other',
        department: analysis.suggestedDepartment || 'Other',
        priority: analysis.priority || 'Medium',
        sentiment: analysis.sentiment,
        keywords: analysis.keywords,
        priorityScore: analysis.priorityScore,
        expectedSla: analysis.expectedSla,
        confidence: analysis.confidence,
      }
    });
  } catch (error) {
    console.error('Error analyzing issue:', error);
    return NextResponse.json({ error: 'Failed to analyze issue' }, { status: 500 });
  }
}
