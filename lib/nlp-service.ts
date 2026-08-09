import nlp from 'compromise';
import OpenAI from 'openai';

type Department = 'Education' | 'Healthcare' | 'Transportation' | 'Municipal Services' | 'Police' | 'Revenue' | 'Agriculture' | 'Environment' | 'Other';
type Category = 'Infrastructure' | 'Service Delivery' | 'Corruption' | 'Delay in Services' | 'Quality Issues' | 'Billing Problems' | 'Other';
type Rule = { label: string; terms: string[] };

const departmentRules: Rule[] = [
  { label: 'Police', terms: ['police', 'crime', 'theft', 'stolen', 'assault', 'harassment', 'threat', 'violence', 'fraud', 'cybercrime', 'fir', 'law and order'] },
  { label: 'Healthcare', terms: ['hospital', 'clinic', 'doctor', 'nurse', 'medical', 'medicine', 'ambulance', 'health centre', 'healthcare', 'treatment', 'patient'] },
  { label: 'Education', terms: ['school', 'college', 'university', 'teacher', 'student', 'scholarship', 'exam', 'admission', 'classroom', 'education'] },
  { label: 'Transportation', terms: ['road', 'pothole', 'traffic', 'bus', 'train', 'metro', 'vehicle', 'transport', 'street light', 'footpath', 'bridge', 'parking'] },
  { label: 'Municipal Services', terms: ['water supply', 'water', 'drain', 'drainage', 'sewage', 'sewer', 'garbage', 'waste collection', 'sanitation', 'electricity', 'power cut', 'streetlight', 'municipal', 'stray dog'] },
  { label: 'Revenue', terms: ['property tax', 'tax', 'land record', 'land registration', 'registration', 'certificate', 'ration card', 'income certificate', 'billing', 'bill', 'payment', 'refund'] },
  { label: 'Agriculture', terms: ['farmer', 'farm', 'crop', 'irrigation', 'fertilizer', 'seed', 'harvest', 'agriculture', 'cattle'] },
  { label: 'Environment', terms: ['pollution', 'air quality', 'smoke', 'illegal dumping', 'deforestation', 'tree cutting', 'river', 'lake', 'environment', 'chemical waste'] },
];

const categoryRules: Rule[] = [
  { label: 'Corruption', terms: ['bribe', 'corruption', 'fraud', 'illegal payment', 'demanded money', 'commission'] },
  { label: 'Delay in Services', terms: ['delay', 'delayed', 'pending', 'waiting', 'not received', 'no response', 'still waiting', 'months', 'weeks'] },
  { label: 'Billing Problems', terms: ['bill', 'billing', 'overcharged', 'wrong charge', 'payment', 'refund', 'fee', 'invoice'] },
  { label: 'Infrastructure', terms: ['pothole', 'road damage', 'broken road', 'drain', 'drainage', 'sewer', 'street light', 'streetlight', 'bridge', 'footpath', 'building', 'water leakage', 'electricity pole'] },
  { label: 'Quality Issues', terms: ['poor quality', 'bad quality', 'dirty', 'unclean', 'damaged', 'defective', 'spoiled', 'unsanitary'] },
  { label: 'Service Delivery', terms: ['staff', 'service', 'not working', 'refused', 'denied', 'misbehaviour', 'rude', 'negligence', 'unavailable'] },
];

const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'my', 'our', 'their', 'please']);

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()} `;
}

function tokenize(text: string): string[] {
  return normalize(text).trim().split(' ').filter(Boolean);
}

function scoreRules(text: string, rules: Rule[]): { label: string; score: number; matched: string[] } {
  const normalized = normalize(text);
  return rules.reduce((best, rule) => {
    const matched = rule.terms.filter((term) => normalized.includes(` ${term} `));
    const score = matched.reduce((total, term) => total + (term.includes(' ') ? 3 : 1), 0);
    return score > best.score ? { label: rule.label, score, matched } : best;
  }, { label: 'Other', score: 0, matched: [] as string[] });
}

export interface NLPAnalysis {
  sentiment: 'positive' | 'negative' | 'neutral';
  keywords: string[];
  urgency: number;
  complexity: number;
  tags: string[];
  suggestedDepartment: Department;
  category: Category;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  confidence: number;
}

export class NLPService {
  private static instance: NLPService;
  private readonly openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  public static getInstance(): NLPService { return this.instance ||= new NLPService(); }

  /**
   * Returns a usable routing decision for every complaint. Local rules resolve
   * common civic issues immediately; OpenAI classifies unfamiliar wording.
   */
  public async classifyComplaint(text: string): Promise<NLPAnalysis> {
    const localAnalysis = this.analyzeComplaint(text);

    try {
      const response = await this.openai.chat.completions.create({
        // This is AI-first intentionally. Keyword rules are only a resilience
        // fallback and must not decide a citizen's final routing by themselves.
        model: process.env.OPENAI_CLASSIFIER_MODEL || 'gpt-5-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are the final routing expert for a government grievance portal. Classify the citizen's complaint accurately into exactly one department and exactly one category.

Allowed departments: Education, Healthcare, Transportation, Municipal Services, Police, Revenue, Agriculture, Environment.
Allowed categories: Infrastructure, Service Delivery, Corruption, Delay in Services, Quality Issues, Billing Problems.

Category decision rules:
- Infrastructure: a physical public asset is damaged, missing, blocked, or unsafe (road, pothole, drain, sewer, streetlight, bridge, public building, water line).
- Service Delivery: a government office, staff member, or service failed, refused, was unavailable, or behaved improperly. Do NOT use this as a generic default.
- Corruption: bribe, illegal payment, fraud, extortion, or misuse of authority.
- Delay in Services: an application, benefit, repair, collection, or official action has been pending or delayed.
- Quality Issues: the delivered public service, food, water, medicine, work, or material is below an acceptable standard.
- Billing Problems: incorrect bill, charge, meter reading, payment, fee, refund, or tax amount.

Department decision rules:
- Transportation owns roads, potholes, traffic, buses, trains, public transport, bridges, parking, and footpaths.
- Municipal Services owns garbage, drainage, sewerage, water supply, sanitation, local streetlights, and civic utilities.
- Police owns crime, threats, harassment, theft, safety incidents, and law-and-order matters.
- Revenue owns land/property records, registration, certificates, tax, government payments, and refunds.
- Choose the department responsible for resolving the issue, not merely a word mentioned in the complaint.

Never output "Other". If details are incomplete, choose the closest responsible department and category based on the available evidence. Return only valid JSON in this exact shape: {"department":"one allowed value","category":"one allowed value","reason":"short reason based only on the complaint"}.`,
          },
          { role: 'user', content: text },
        ],
      });
      const result = JSON.parse(response.choices[0]?.message?.content || '{}') as { department?: Department; category?: Category; reason?: string };
      const departments = departmentRules.map((rule) => rule.label);
      const categories = categoryRules.map((rule) => rule.label);

      if (!result.department || !departments.includes(result.department) || !result.category || !categories.includes(result.category)) {
        throw new Error('AI returned an invalid complaint route');
      }

      return {
        ...localAnalysis,
        suggestedDepartment: result.department,
        category: result.category,
        tags: [...new Set([...localAnalysis.tags, result.reason || 'ai-classified'])].slice(0, 10),
        confidence: 0.95,
      };
    } catch (error) {
      // Classification must still be complete if the AI service is unavailable.
      console.error('AI complaint classification failed:', error);
      return {
        ...localAnalysis,
        suggestedDepartment: localAnalysis.suggestedDepartment === 'Other' ? 'Municipal Services' : localAnalysis.suggestedDepartment,
        category: localAnalysis.category === 'Other' ? 'Service Delivery' : localAnalysis.category,
        confidence: Math.max(localAnalysis.confidence, 0.5),
      };
    }
  }

  public analyzeComplaint(text: string): NLPAnalysis {
    const cleanText = text.trim();
    const department = scoreRules(cleanText, departmentRules);
    const category = scoreRules(cleanText, categoryRules);
    const sentiment = this.analyzeSentiment(cleanText);
    const urgency = this.analyzeUrgency(cleanText);
    const complexity = this.analyzeComplexity(cleanText);
    const priority = this.calculatePriority(urgency, complexity, sentiment);
    const keywords = this.extractKeywords(cleanText);
    const tags = [...new Set([...department.matched, ...category.matched, ...keywords.slice(0, 5)])].slice(0, 10);
    const confidence = Math.min(0.98, Math.max(0.35, 0.35 + (department.score + category.score) * 0.12));

    return { sentiment, keywords, urgency, complexity, tags, suggestedDepartment: department.label as Department, category: category.label as Category, priority, confidence };
  }

  private extractKeywords(text: string): string[] {
    const terms = nlp(text).terms().out('array') as string[];
    const frequency = new Map<string, number>();
    for (const term of terms.map((term) => term.toLowerCase().replace(/[^a-z]/g, '')).filter((term) => term.length > 2 && !stopWords.has(term))) {
      frequency.set(term, (frequency.get(term) || 0) + 1);
    }
    return [...frequency.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10).map(([term]) => term);
  }

  private analyzeSentiment(text: string): 'positive' | 'negative' | 'neutral' {
    const positive = new Set(['good', 'great', 'excellent', 'satisfied', 'happy', 'thank']);
    const negative = new Set(['bad', 'terrible', 'angry', 'frustrated', 'problem', 'issue', 'broken', 'damaged', 'poor', 'unsafe']);
    const words = tokenize(text);
    const score = words.filter((word) => positive.has(word)).length - words.filter((word) => negative.has(word)).length;
    return score > 0 ? 'positive' : score < 0 ? 'negative' : 'neutral';
  }

  private analyzeUrgency(text: string): number {
    const normalized = normalize(text);
    const words: Record<string, number> = { emergency: 10, urgent: 9, critical: 9, immediate: 8, dangerous: 8, unsafe: 8, accident: 8, fire: 10, 'life threatening': 10, 'not working': 6, broken: 6, today: 6, asap: 8 };
    return Math.max(1, ...Object.entries(words).filter(([term]) => normalized.includes(` ${term} `)).map(([, score]) => score));
  }

  private analyzeComplexity(text: string): number {
    const words = tokenize(text).length;
    const sentences = Math.max(1, text.split(/[.!?]+/).filter(Boolean).length);
    const technical = (normalize(text).match(/\b(system|server|network|infrastructure|database|procedure|documentation)\b/g) || []).length;
    return Math.min(10, 1 + (words > 100 ? 2 : words > 40 ? 1 : 0) + (words / sentences > 20 ? 1 : 0) + Math.min(3, technical));
  }

  private calculatePriority(urgency: number, complexity: number, sentiment: string): 'Low' | 'Medium' | 'High' | 'Critical' {
    const score = urgency + complexity + (sentiment === 'negative' ? 1 : 0);
    return score >= 13 ? 'Critical' : score >= 10 ? 'High' : score >= 6 ? 'Medium' : 'Low';
  }
}
