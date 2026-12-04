import nlp from 'compromise';
import OpenAI from 'openai';

type Department =
  | 'Water Supply'
  | 'Electricity'
  | 'Roads & Public Works'
  | 'Sanitation'
  | 'Public Safety'
  | 'Healthcare'
  | 'Transport'
  | 'General Civic Services';

type Category =
  | 'Infrastructure'
  | 'Service Delivery'
  | 'Corruption'
  | 'Delay in Services'
  | 'Quality Issues'
  | 'Billing Problems'
  | 'Other';

type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

type Rule = {
  label: Department | Category;
  terms: string[];
  weight: number;
};

const DEPARTMENTS: Department[] = [
  'Water Supply',
  'Electricity',
  'Roads & Public Works',
  'Sanitation',
  'Public Safety',
  'Healthcare',
  'Transport',
  'General Civic Services',
];

const CATEGORIES: Category[] = [
  'Infrastructure',
  'Service Delivery',
  'Corruption',
  'Delay in Services',
  'Quality Issues',
  'Billing Problems',
  'Other',
];

/*
 * Department rules.
 *
 * More specific phrases have higher weights.
 * This helps prevent a generic word such as "water"
 * from overpowering a more specific phrase.
 */
const departmentRules: Rule[] = [
  {
    label: 'Public Safety',
    weight: 2,
    terms: [
      'police',
      'crime',
      'public safety',
      'theft',
      'stolen',
      'robbery',
      'assault',
      'harassment',
      'threat',
      'violence',
      'fraud',
      'cybercrime',
      'cyber crime',
      'fir',
      'law and order',
      'criminal',
      'molestation',
      'domestic violence',
      'missing person',
      'safety incident',
      'unsafe area',
      'exposed live wire',
      'electric shock',
      'electrocution',
      'animal attack',
    ],
  },

  {
    label: 'Healthcare',
    weight: 2,
    terms: [
      'hospital',
      'clinic',
      'doctor',
      'nurse',
      'medical',
      'medicine',
      'ambulance',
      'health centre',
      'health center',
      'healthcare',
      'treatment',
      'patient',
      'pharmacy',
      'diagnosis',
      'health department',
      'medical treatment',
      'public hospital',
      'government hospital',
      'primary health centre',
      'primary health center',
      'health facility',
      'vaccination',
      'medicine shortage',
      'medical negligence',
    ],
  },

  {
    label: 'General Civic Services',
    weight: 1,
    terms: [
      'school',
      'college',
      'university',
      'teacher',
      'student',
      'scholarship',
      'exam',
      'admission',
      'classroom',
      'education',
      'principal',
      'school building',
      'school fees',
      'college fees',
      'student certificate',
    ],
  },

  {
    label: 'Roads & Public Works',
    weight: 2,
    terms: [
      'road',
      'highway',
      'roadway',
      'pothole',
      'road crack',
      'crater',
      'traffic',
      'street light',
      'streetlight',
      'street lamp',
      'street lighting',
      'footpath',
      'footpath damage',
      'sidewalk',
      'pavement',
      'bridge',
      'flyover',
      'culvert',
      'parking',
      'road damage',
      'broken road',
      'traffic signal',
      'speed breaker',
      'speed bump',
      'road construction',
    ],
  },

  {
    label: 'Water Supply',
    weight: 2,
    terms: [
      'water supply',
      'drinking water',
      'water connection',
      'water leakage',
      'water leak',
      'leaking water pipe',
      'water pipe',
      'water shortage',
      'no water',
      'water cut',
      'water outage',
      'water pipeline',
      'contaminated water',
      'tap water',
      'low water pressure',
      'water tanker',
      'water bill',
    ],
  },

  {
    label: 'Electricity',
    weight: 2,
    terms: [
      'electricity',
      'electric supply',
      'electric bill',
      'electricity bill',
      'electricity outage',
      'no electricity',
      'power outage',
      'power cut',
      'no power',
      'blackout',
      'transformer',
      'electric meter',
      'electric pole',
      'electrical wire',
      'power line',
      'voltage',
    ],
  },

  {
    label: 'Transport',
    weight: 2,
    terms: [
      'bus',
      'train',
      'metro',
      'vehicle',
      'transport',
      'public transport',
      'bus stop',
      'bus route',
      'bus service',
      'railway',
      'railway station',
      'transit',
      'public bus',
      'metro station',
      'train service',
    ],
  },

  {
    label: 'Sanitation',
    weight: 2,
    terms: [
      'drain',
      'drainage',
      'sewage',
      'sewer',
      'sewerage',
      'garbage',
      'trash',
      'rubbish',
      'litter',
      'garbage collection',
      'garbage pickup',
      'waste collection',
      'solid waste',
      'waste management',
      'sanitation',
      'stray dog',
      'public toilet',
      'public restroom',
      'blocked drain',
      'overflowing drain',
      'septic tank',
      'mosquito breeding',
      'stagnant water',
    ],
  },

  {
    label: 'General Civic Services',
    weight: 1,
    terms: [
      'property tax',
      'property registration',
      'land record',
      'land records',
      'land registration',
      'registration',
      'property',
      'tax',
      'certificate',
      'ration card',
      'income certificate',
      'caste certificate',
      'residence certificate',
      'billing',
      'bill',
      'payment',
      'refund',
      'government payment',
      'revenue',
      'property document',
      'land document',
      'trade license',
      'birth certificate',
      'death certificate',
      'government scheme',
    ],
  },

  {
    label: 'General Civic Services',
    weight: 1,
    terms: [
      'farmer',
      'farm',
      'crop',
      'irrigation',
      'fertilizer',
      'seed',
      'harvest',
      'agriculture',
      'agricultural',
      'cattle',
      'livestock',
      'pesticide',
      'farming',
      'farmer subsidy',
      'crop damage',
      'crop insurance',
    ],
  },

  {
    label: 'General Civic Services',
    weight: 1,
    terms: [
      'pollution',
      'air pollution',
      'water pollution',
      'air quality',
      'smoke',
      'illegal dumping',
      'deforestation',
      'tree cutting',
      'river',
      'lake',
      'environment',
      'environmental',
      'chemical waste',
      'industrial pollution',
      'noise pollution',
      'plastic waste',
    ],
  },
];

/*
 * Category rules.
 */
const categoryRules: Rule[] = [
  {
    label: 'Corruption',
    weight: 1,
    terms: [
      'bribe',
      'bribery',
      'corruption',
      'corrupt',
      'illegal payment',
      'demanded money',
      'demanding money',
      'commission',
      'kickback',
      'extortion',
      'under the table',
      'money demanded',
    ],
  },

  {
    label: 'Delay in Services',
    weight: 1,
    terms: [
      'delay',
      'delayed',
      'pending',
      'waiting',
      'not received',
      'not yet received',
      'no response',
      'still waiting',
      'months',
      'weeks',
      'long time',
      'taking too long',
      'application pending',
      'service delayed',
      'not processed',
    ],
  },

  {
    label: 'Billing Problems',
    weight: 1,
    terms: [
      'wrong bill',
      'incorrect bill',
      'billing problem',
      'billing issue',
      'overcharged',
      'wrong charge',
      'incorrect charge',
      'payment problem',
      'payment issue',
      'electric bill',
      'electricity bill',
      'water bill',
      'utility bill',
      'incorrect bill amount',
      'incorrect amount',
      'wrong amount',
      'amount is incorrect',
      'incorrect electric bill',
      'incorrect electricity bill',
      'refund',
      'fee charged',
      'invoice',
      'wrong amount',
      'excess amount',
      'tax amount',
      'wrong tax',
      'meter reading',
      'incorrect meter',
    ],
  },

  {
    label: 'Infrastructure',
    weight: 1,
    terms: [
      'pothole',
      'potholes',
      'road damage',
      'broken road',
      'damaged road',
      'drain',
      'drainage',
      'blocked drain',
      'sewer',
      'sewer damage',
      'street light',
      'streetlight',
      'street lamp',
      'sidewalk',
      'pavement',
      'broken streetlight',
      'bridge',
      'footpath',
      'damaged footpath',
      'building damage',
      'damaged building',
      'water leakage',
      'water leak',
      'leaking pipe',
      'water pipeline damage',
      'electricity pole',
      'broken pole',
      'traffic signal',
      'broken signal',
      'public infrastructure',
      'infrastructure damage',
      'road crack',
      'bridge damage',
      'broken footpath',
      'damaged sidewalk',
    ],
  },

  {
    label: 'Quality Issues',
    weight: 1,
    terms: [
      'poor quality',
      'bad quality',
      'low quality',
      'dirty',
      'unclean',
      'damaged',
      'defective',
      'spoiled',
      'unsanitary',
      'unsafe quality',
      'poor service quality',
      'substandard',
      'contaminated',
      'bad material',
      'contaminated water',
      'unsafe water',
      'unsafe food',
      'poor construction',
      'poor workmanship',
    ],
  },

  {
    label: 'Service Delivery',
    weight: 1,
    terms: [
      'staff',
      'service',
      'not working',
      'refused',
      'denied',
      'misbehaviour',
      'misbehavior',
      'rude',
      'negligence',
      'unavailable',
      'service not available',
      'service refused',
      'office refused',
      'staff refused',
      'government service',
      'no water',
      'water supply stopped',
      'water supply has stopped',
      'water supply has been stopped',
      'water supply cut',
      'water outage',
      'water not available',
      'no electricity',
      'power outage',
      'power cut',
      'electricity supply stopped',
      'garbage not collected',
      'garbage has not been collected',
      'waste not collected',
      'waste has not been collected',
      'not been collected',
      'missed garbage collection',
      'service interruption',
      'supply interruption',
      'service unavailable',
    ],
  },
];

const stopWords = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'by',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'have',
  'has',
  'had',
  'do',
  'does',
  'did',
  'will',
  'would',
  'could',
  'should',
  'may',
  'might',
  'can',
  'this',
  'that',
  'these',
  'those',
  'i',
  'you',
  'he',
  'she',
  'it',
  'we',
  'they',
  'me',
  'my',
  'our',
  'their',
  'please',
]);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsTerm(text: string, term: string): boolean {
  const words = normalize(text).split(' ');
  const phrase = normalize(term).split(' ');

  for (let start = 0; start <= words.length - phrase.length; start += 1) {
    if (
      phrase.every((word, index) =>
        matchesInflection(words[start + index], word)
      )
    ) {
      return true;
    }
  }

  return false;
}

function matchesInflection(word: string, term: string): boolean {
  if (word === term) return true;

  const variants = [term + 's', term + 'es', term + 'ed'];
  if (term.endsWith('y')) {
    variants.push(`${term.slice(0, -1)}ies`, `${term.slice(0, -1)}ied`);
  }
  if (term.endsWith('e')) {
    variants.push(`${term.slice(0, -1)}ing`);
  } else {
    variants.push(`${term}ing`);
  }

  return variants.includes(word);
}

function tokenize(text: string): string[] {
  return normalize(text).split(' ').filter(Boolean);
}

function scoreRules(
  text: string,
  rules: Rule[]
): {
  label: string;
  score: number;
  matched: string[];
} {
  const scores = new Map<string, { score: number; matched: Set<string> }>();

  for (const rule of rules) {
    const matched = Array.from(
      new Set(rule.terms.filter((term) => containsTerm(text, term)))
    );
    if (!matched.length) continue;

    const score = matched.reduce((total, term) => {
      const words = normalize(term).split(' ').length;
      return total + (words >= 3 ? 5 : words === 2 ? 3 : 1) * rule.weight;
    }, 0);

    const current = scores.get(rule.label) ?? {
      score: 0,
      matched: new Set<string>(),
    };
    current.score += score;
    matched.forEach((term) => current.matched.add(term));
    scores.set(rule.label, current);
  }

  let best = {
    label: 'Other',
    score: 0,
    matched: [] as string[],
  };

  for (const [label, result] of scores) {
    if (
      result.score > best.score ||
      (result.score === best.score && result.matched.size > best.matched.length)
    ) {
      best = {
        label,
        score: result.score,
        matched: Array.from(result.matched),
      };
    }
  }

  return best;
}

function isDepartment(value: string): value is Department {
  return DEPARTMENTS.includes(value as Department);
}

function isCategory(value: string): value is Category {
  return CATEGORIES.includes(value as Category);
}

export interface NLPAnalysis {
  sentiment: 'Positive' | 'Neutral' | 'Negative' | 'Urgent';
  keywords: string[];
  urgency: number;
  complexity: number;
  tags: string[];
  suggestedDepartment: Department;
  category: Category;
  priority: Priority;
  priorityScore: number;
  expectedSla: string;
  confidence: number;
  reason?: string;
}

type AIClassification = {
  department?: string;
  category?: string;
  sentiment?: string;
  keywords?: unknown;
  priorityScore?: number;
  priorityLevel?: string;
  confidence?: number;
  reason?: string;
};

export class NLPService {
  private static instance: NLPService;

  public static getInstance(): NLPService {
    if (!NLPService.instance) {
      NLPService.instance = new NLPService();
    }

    return NLPService.instance;
  }

  /**
   * Main complaint classification.
   *
   * AI is used for understanding the complete meaning.
   * Local rules are used as an independent fallback and
   * consistency check.
   */
  public async classifyComplaint(
    text: string
  ): Promise<NLPAnalysis> {
    const cleanText = text.trim();

    if (!cleanText) {
      return this.getEmptyAnalysis();
    }

    const localAnalysis = this.analyzeComplaint(cleanText);
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return {
        ...localAnalysis,
        reason: 'OpenAI is not configured. Analysis was generated using local rules.',
      };
    }

    try {
      const openai = new OpenAI({
        apiKey,
        ...(process.env.OPENAI_BASE_URL
          ? { baseURL: process.env.OPENAI_BASE_URL }
          : {}),
      });
      const response = await openai.chat.completions.create({
        model:
          process.env.OPENAI_MODEL ||
          process.env.OPENAI_CLASSIFIER_MODEL ||
          'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `Classify the primary issue in this civic complaint. Return only JSON with:
{"department": one of ${JSON.stringify(DEPARTMENTS)}, "category": one of ${JSON.stringify(CATEGORIES)}, "sentiment": "Positive"|"Neutral"|"Negative"|"Urgent", "keywords": 3-5 concise strings, "priorityScore": integer 1-100, "priorityLevel": "Low"|"Medium"|"High"|"Critical", "confidence": number 0-1, "reason": short string}.
Use Urgent only for immediate safety/health risks. Align priorityLevel with priorityScore: 1-25 Low, 26-50 Medium, 51-75 High, 76-100 Critical. Do not invent facts.`,
          },
          { role: 'user', content: cleanText },
        ],
      });

      const raw =
        response.choices[0]?.message?.content || '{}';

      const parsed = JSON.parse(raw) as AIClassification;

      if (
        !parsed.department ||
        !isDepartment(parsed.department) ||
        !parsed.category ||
        !isCategory(parsed.category) ||
        !isSentiment(parsed.sentiment) ||
        !Array.isArray(parsed.keywords) ||
        !Number.isFinite(parsed.priorityScore) ||
        !isPriority(parsed.priorityLevel)
      ) {
        throw new Error('AI returned an invalid complaint analysis');
      }

      const keywords = Array.from(
        new Set(
          parsed.keywords
            .filter((keyword): keyword is string => typeof keyword === 'string')
            .map((keyword) => keyword.trim())
            .filter(Boolean)
        )
      ).slice(0, 5);
      if (keywords.length < 3) {
        throw new Error('AI returned fewer than three complaint keywords');
      }

      const modelPriorityScore = Math.max(
        1,
        Math.min(100, Math.round(parsed.priorityScore as number))
      );
      const priorityScore = Math.max(
        modelPriorityScore,
        localAnalysis.priorityScore
      );
      const suggestedDepartment =
        parsed.department === 'General Civic Services' &&
        localAnalysis.suggestedDepartment !== 'General Civic Services'
          ? localAnalysis.suggestedDepartment
          : parsed.department;
      const category =
        parsed.category === 'Other' && localAnalysis.category !== 'Other'
          ? localAnalysis.category
          : parsed.category;
      const confidence =
        typeof parsed.confidence === 'number'
          ? Math.max(0, Math.min(1, parsed.confidence))
          : 0.7;

      return {
        ...localAnalysis,
        suggestedDepartment,
        category,
        sentiment:
          localAnalysis.sentiment === 'Urgent'
            ? 'Urgent'
            : parsed.sentiment,
        keywords,
        priorityScore,
        priority: priorityFromScore(priorityScore),
        expectedSla: expectedSlaFromPriority(priorityFromScore(priorityScore)),
        confidence: Number(confidence.toFixed(2)),
        reason: parsed.reason || `AI classified this as ${parsed.category}.`,
        tags: keywords,
      };
    } catch (error) {
      console.error('AI complaint classification failed; using local rules:', error);
      return {
        ...localAnalysis,
        reason: 'AI analysis was unavailable. The result was generated using local complaint classification rules.',
      };
    }
  }

  /**
   * Rule-based fallback classification.
   */
  public analyzeComplaint(
    text: string
  ): NLPAnalysis {
    const cleanText = text.trim();

    const department =
      scoreRules(cleanText, departmentRules);

    const category =
      scoreRules(cleanText, categoryRules);

    const sentiment = this.analyzeSentiment(cleanText);

    const urgency =
      this.analyzeUrgency(cleanText);

    const complexity =
      this.analyzeComplexity(cleanText);

    const priorityScore = localPriorityScore(
      urgency,
      complexity,
      sentiment,
      cleanText
    );
    const priority = priorityFromScore(priorityScore);

    const suggestedDepartment =
      department.score > 0 ? department.label as Department : 'General Civic Services';
    const keywords = Array.from(
      new Set([
        ...this.extractKeywords(cleanText),
        ...department.matched,
        ...category.matched,
        suggestedDepartment,
        category.label,
      ])
    ).slice(0, 5);
    for (const fallbackKeyword of ['civic service', 'public concern', 'local issue']) {
      if (keywords.length >= 3) break;
      keywords.push(fallbackKeyword);
    }

    const tags = Array.from(
      new Set([
        ...department.matched,
        ...category.matched,
        ...keywords.slice(0, 5),
      ])
    ).slice(0, 10);

    /*
     * Local confidence is based on actual rule evidence.
     * It is NOT artificially set to 0.95.
     */
    let confidence = 0.35;

    if (department.score > 0) {
      confidence += Math.min(
        0.35,
        department.score * 0.08
      );
    }

    if (category.score > 0) {
      confidence += Math.min(
        0.25,
        category.score * 0.07
      );
    }

    confidence = Math.min(
      0.90,
      Number(confidence.toFixed(2))
    );

    return {
      sentiment,

      keywords,

      urgency,

      complexity,

      tags,

      suggestedDepartment:
        suggestedDepartment,

      category:
        category.label as Category,

      priority,
      priorityScore,
      expectedSla: expectedSlaFromPriority(priority),

      confidence,
    };
  }

  private getEmptyAnalysis(): NLPAnalysis {
    return {
      sentiment: 'Neutral',
      keywords: [],
      urgency: 1,
      complexity: 1,
      tags: [],
      suggestedDepartment: 'General Civic Services',
      category: 'Other',
      priority: 'Low',
      priorityScore: 1,
      expectedSla: '7 days',
      confidence: 0,
      reason: 'No complaint description was provided.',
    };
  }

  private extractKeywords(
    text: string
  ): string[] {
    const terms = nlp(text)
      .terms()
      .out('array') as string[];

    const frequency =
      new Map<string, number>();

    for (
      const term of terms
        .map((value) =>
          value
            .toLowerCase()
            .replace(/[^a-z]/g, '')
        )
        .filter(
          (value) =>
            value.length > 2 &&
            !stopWords.has(value)
        )
    ) {
      frequency.set(
        term,
        (frequency.get(term) || 0) + 1
      );
    }

    return Array.from(frequency.entries())
      .sort(
        (a, b) =>
          b[1] - a[1] ||
          a[0].localeCompare(b[0])
      )
      .slice(0, 10)
      .map(([term]) => term);
  }

  private analyzeSentiment(
    text: string
  ): NLPAnalysis['sentiment'] {
    const positive = new Set([
      'good',
      'great',
      'excellent',
      'satisfied',
      'happy',
      'thank',
      'thanks',
    ]);

    const negative = new Set([
      'bad',
      'terrible',
      'angry',
      'frustrated',
      'problem',
      'issue',
      'broken',
      'damaged',
      'poor',
      'unsafe',
      'dangerous',
      'worst',
      'wrong',
      'incorrect',
      'delayed',
      'late',
      'failed',
      'failure',
      'missing',
      'stopped',
      'outage',
      'leaking',
      'contaminated',
      'overcharged',
      'dirty',
      'insufficient',
      'shortage',
      'unavailable',
      'ignored',
      'damaging',
    ]);

    const words = tokenize(text);

    const score =
      words.filter((word) =>
        positive.has(word)
      ).length -
      words.filter((word) =>
        negative.has(word)
      ).length;

    if (this.analyzeUrgency(text) >= 9) return 'Urgent';
    if (score > 0) return 'Positive';

    if (score < 0) return 'Negative';

    return 'Neutral';
  }

  private analyzeUrgency(
    text: string
  ): number {
    const normalized = normalize(text);

    const urgencyWords: Record<
      string,
      number
    > = {
      emergency: 10,
      urgent: 9,
      critical: 9,
      immediate: 8,
      dangerous: 8,
      unsafe: 8,
      accident: 8,
      fire: 10,
      'life threatening': 10,
      'life threatening situation': 10,
      'electric shock': 10,
      electrocution: 10,
      'exposed live wire': 10,
      'building collapse': 10,
      'contaminated water': 9,
      'unsafe water': 9,
      'not working': 6,
      'not functioning': 6,
      'not coming': 6,
      'no water': 6,
      'no electricity': 6,
      'water supply stopped': 6,
      'water supply has stopped': 6,
      'water supply has been stopped': 6,
      'water supply cut': 6,
      'power outage': 6,
      'power cut': 6,
      'garbage not collected': 6,
      'garbage has not been collected': 6,
      'waste not collected': 6,
      'waste has not been collected': 6,
      'blocked drain': 7,
      'overflowing drain': 7,
      'sewage overflow': 8,
      pothole: 4,
      outage: 6,
      stopped: 6,
      broken: 6,
      today: 6,
      'for days': 5,
      'for weeks': 7,
      'for months': 8,
      'since yesterday': 5,
      'incorrect bill': 3,
      'wrong bill': 3,
      'overcharged': 3,
      'incorrect amount': 3,
      'amount is incorrect': 3,
      'wrong amount': 3,
      asap: 8,
      death: 10,
      injured: 9,
      injury: 9,
      risk: 8,
      'many households': 7,
      'entire neighborhood': 7,
      'whole ward': 7,
      'affects children': 7,
      'affects patients': 7,
    };

    let highest = 1;

    for (const [term, score] of Object.entries(
      urgencyWords
    )) {
      if (containsTerm(normalized, term)) {
        highest = Math.max(highest, score);
      }
    }

    return highest;
  }

  private analyzeComplexity(
    text: string
  ): number {
    const words = tokenize(text).length;

    const sentences = Math.max(
      1,
      text
        .split(/[.!?]+/)
        .filter(Boolean).length
    );

    const technical =
      (
        normalize(text).match(
          /\b(system|server|network|infrastructure|database|procedure|documentation|application|registration)\b/g
        ) || []
      ).length;

    return Math.min(
      10,
      1 +
        (words > 100
          ? 2
          : words > 40
          ? 1
          : 0) +
        (words / sentences > 20 ? 1 : 0) +
        Math.min(3, technical)
    );
  }

}

const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'Critical'];
const SENTIMENTS: NLPAnalysis['sentiment'][] = ['Positive', 'Neutral', 'Negative', 'Urgent'];

function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && PRIORITIES.includes(value as Priority);
}

function isSentiment(value: unknown): value is NLPAnalysis['sentiment'] {
  return typeof value === 'string' && SENTIMENTS.includes(value as NLPAnalysis['sentiment']);
}

function priorityFromScore(score: number): Priority {
  if (score >= 76) return 'Critical';
  if (score >= 51) return 'High';
  if (score >= 26) return 'Medium';
  return 'Low';
}

export function expectedSlaFromPriority(priority: Priority): string {
  switch (priority) {
    case 'Critical':
      return '24 hours';
    case 'High':
      return '48 hours';
    case 'Medium':
      return '5 days';
    case 'Low':
      return '7 days';
  }
}

function localPriorityScore(
  urgency: number,
  complexity: number,
  sentiment: NLPAnalysis['sentiment'],
  text: string
): number {
  const normalized = normalize(text);
  const prolonged =
    /\b(?:for|since|over)\s+(?:\d+|several|many|a|an)\s+(?:hours?|days?|weeks?|months?)\b/.test(normalized) ||
    containsTerm(normalized, 'for weeks') ||
    containsTerm(normalized, 'for months');
  const widespread = [
    'many households',
    'entire neighborhood',
    'whole ward',
    'affects children',
    'affects patients',
    'multiple streets',
  ].some((term) => containsTerm(normalized, term));

  const score =
    15 +
    urgency * 7 +
    complexity * 2 +
    (sentiment === 'Negative' ? 8 : 0) +
    (sentiment === 'Urgent' ? 20 : 0) +
    (prolonged ? 8 : 0) +
    (widespread ? 8 : 0);
  return Math.max(1, Math.min(100, Math.round(score)));
}