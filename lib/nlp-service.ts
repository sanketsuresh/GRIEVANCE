import nlp from 'compromise';
import OpenAI from 'openai';

type Department =
  | 'Education'
  | 'Healthcare'
  | 'Transportation'
  | 'Municipal Services'
  | 'Police'
  | 'Revenue'
  | 'Agriculture'
  | 'Environment'
  | 'Other';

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
  'Education',
  'Healthcare',
  'Transportation',
  'Municipal Services',
  'Police',
  'Revenue',
  'Agriculture',
  'Environment',
  'Other',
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
    label: 'Police',
    weight: 1,
    terms: [
      'police',
      'crime',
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
    ],
  },

  {
    label: 'Healthcare',
    weight: 1,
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
    ],
  },

  {
    label: 'Education',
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
    label: 'Transportation',
    weight: 1,
    terms: [
      'road',
      'pothole',
      'traffic',
      'bus',
      'train',
      'metro',
      'vehicle',
      'transport',
      'public transport',
      'street light',
      'streetlight',
      'footpath',
      'footpath damage',
      'bridge',
      'parking',
      'road damage',
      'broken road',
      'traffic signal',
      'bus stop',
      'railway',
      'railway station',
    ],
  },

  {
    label: 'Municipal Services',
    weight: 1,
    terms: [
      'water supply',
      'drinking water',
      'water connection',
      'water leakage',
      'water leak',
      'drain',
      'drainage',
      'sewage',
      'sewer',
      'sewerage',
      'garbage',
      'garbage collection',
      'waste collection',
      'solid waste',
      'waste management',
      'sanitation',
      'municipal',
      'municipality',
      'stray dog',
      'streetlight maintenance',
      'local streetlight',
      'public toilet',
      'local civic',
    ],
  },

  {
    label: 'Revenue',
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
    ],
  },

  {
    label: 'Agriculture',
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
    label: 'Environment',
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
      'broken streetlight',
      'bridge',
      'footpath',
      'damaged footpath',
      'building damage',
      'damaged building',
      'water leakage',
      'water leak',
      'electricity pole',
      'broken pole',
      'traffic signal',
      'broken signal',
      'public infrastructure',
      'infrastructure damage',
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
  const normalizedText = ` ${normalize(text)} `;
  const normalizedTerm = ` ${normalize(term)} `;

  return normalizedText.includes(normalizedTerm);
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
  let best = {
    label: 'Other',
    score: 0,
    matched: [] as string[],
  };

  for (const rule of rules) {
    const matched = rule.terms.filter((term) =>
      containsTerm(text, term)
    );

    /*
     * Multi-word phrases are stronger evidence than
     * single generic words.
     */
    const score = matched.reduce((total, term) => {
      const words = normalize(term).split(' ').length;

      if (words >= 3) return total + 5;
      if (words === 2) return total + 3;

      return total + 1;
    }, 0);

    if (score > best.score) {
      best = {
        label: rule.label,
        score,
        matched,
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
  sentiment: 'positive' | 'negative' | 'neutral';
  keywords: string[];
  urgency: number;
  complexity: number;
  tags: string[];
  suggestedDepartment: Department;
  category: Category;
  priority: Priority;
  confidence: number;
  reason?: string;
}

type AIClassification = {
  department?: string;
  category?: string;
  confidence?: number;
  reason?: string;
};

export class NLPService {
  private static instance: NLPService;

  private readonly openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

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

    try {
      const response =
        await this.openai.chat.completions.create({
          model:
            process.env.OPENAI_CLASSIFIER_MODEL ||
            'gpt-5-mini',

          temperature: 0,

          response_format: {
            type: 'json_object',
          },

          messages: [
            {
              role: 'system',

              content: `
You are a highly precise classification engine for a government grievance redressal portal.

Your task is to identify the PRIMARY issue in the citizen's complaint.

Do NOT classify based only on individual keywords.
Understand the complete meaning and determine which department is responsible for resolving the PRIMARY problem.

========================
ALLOWED DEPARTMENTS
========================

1. Education
2. Healthcare
3. Transportation
4. Municipal Services
5. Police
6. Revenue
7. Agriculture
8. Environment
9. Other

========================
DEPARTMENT RULES
========================

Education:
Schools, colleges, universities, teachers, students, examinations, admissions, scholarships, classrooms and educational facilities.

Healthcare:
Hospitals, clinics, doctors, nurses, medicines, ambulances, patients, treatment and healthcare services.

Transportation:
Roads, potholes, traffic, buses, trains, metro, public transport, bridges, parking, footpaths and traffic signals.

Municipal Services:
Garbage collection, waste management, drainage, sewage, sewerage, water supply, sanitation, local streetlights and local civic services.

Police:
Crime, theft, assault, threats, harassment, violence, cybercrime, law-and-order and safety incidents.

Revenue:
Property tax, land records, property registration, government certificates, government payments, refunds and revenue-related matters.

Agriculture:
Farmers, crops, irrigation, seeds, fertilizer, livestock, farming, crop damage and agricultural schemes.

Environment:
Air pollution, water pollution, environmental damage, illegal dumping, deforestation, tree cutting, rivers, lakes, chemical waste and environmental protection.

Other:
Use only when the complaint genuinely does not fit the listed departments.

========================
ALLOWED CATEGORIES
========================

1. Infrastructure
2. Service Delivery
3. Corruption
4. Delay in Services
5. Quality Issues
6. Billing Problems
7. Other

========================
CATEGORY RULES
========================

Infrastructure:
A physical public asset is damaged, broken, blocked, unsafe or requires repair.

Examples:
potholes, broken roads, damaged bridges, blocked drains, broken streetlights, damaged buildings, leaking public water lines.

Service Delivery:
A government service, office, employee or facility failed, refused, became unavailable, or behaved improperly.

Examples:
service refused, staff refused to help, government service unavailable.

Corruption:
Bribe, bribery, illegal payment, extortion, kickback or misuse of authority for money.

Delay in Services:
A government application, service, repair, benefit, certificate, payment or official action is delayed or pending.

Quality Issues:
The delivered service, material, water, medicine, food, construction work or public service is poor, defective, dirty, unsafe or below the expected standard.

Billing Problems:
Wrong bill, incorrect amount, overcharging, wrong tax, wrong fee, payment problem, meter reading problem or refund issue.

Other:
Use only when none of the categories reasonably applies.

========================
IMPORTANT CLASSIFICATION RULES
========================

1. Identify the PRIMARY problem.

2. Choose the department that is responsible for solving the problem, not merely a department mentioned in the text.

3. Do not classify based on one isolated keyword.

4. Multi-word phrases are stronger evidence than generic words.

5. If a complaint says:
   "There is a pothole near the hospital"
   the department is Transportation, NOT Healthcare.

6. If a complaint says:
   "Garbage is not collected near the school"
   the department is Municipal Services, NOT Education.

7. If a complaint says:
   "The hospital is refusing to provide treatment"
   the department is Healthcare.

8. If a complaint says:
   "The hospital charged me the wrong amount"
   the department is Healthcare and the category is Billing Problems.

9. If a complaint says:
   "The road repair has been pending for six months"
   the department is Transportation and the category is Delay in Services.

10. If a complaint contains both a physical problem and a delay, determine which is the PRIMARY grievance.

11. Do not invent information that is not present in the complaint.

12. Never return a department or category outside the allowed lists.

13. Use "Other" only when there is genuinely insufficient evidence.

========================
OUTPUT
========================

Return ONLY valid JSON.

Use exactly this structure:

{
  "department": "one allowed department",
  "category": "one allowed category",
  "confidence": 0.0,
  "reason": "short explanation based only on the complaint"
}

Confidence must be a number between 0 and 1.

Confidence guidance:

0.90 - 1.00:
Very clear complaint with strong evidence.

0.75 - 0.89:
Clear complaint with minor ambiguity.

0.60 - 0.74:
Some ambiguity but reasonable classification.

Below 0.60:
Insufficient or ambiguous information.

Do not automatically use 0.95.
The confidence must reflect the actual clarity of the complaint.
`,
            },

            {
              role: 'user',
              content: cleanText,
            },
          ],
        });

      const raw =
        response.choices[0]?.message?.content || '{}';

      const parsed = JSON.parse(raw) as AIClassification;

      /*
       * Validate the AI response.
       */
      if (
        !parsed.department ||
        !isDepartment(parsed.department) ||
        !parsed.category ||
        !isCategory(parsed.category)
      ) {
        throw new Error(
          'AI returned an invalid department or category'
        );
      }

      /*
       * Validate confidence.
       */
      const aiConfidence =
        typeof parsed.confidence === 'number'
          ? Math.max(
              0,
              Math.min(1, parsed.confidence)
            )
          : 0.7;

      /*
       * Compare AI decision with local evidence.
       *
       * If both agree, confidence increases slightly.
       * If they disagree, we do NOT blindly override AI.
       */
      const departmentAgrees =
        localAnalysis.suggestedDepartment ===
        parsed.department;

      const categoryAgrees =
        localAnalysis.category === parsed.category;

      let finalConfidence = aiConfidence;

      if (departmentAgrees && categoryAgrees) {
        finalConfidence = Math.min(
          0.99,
          aiConfidence + 0.04
        );
      } else if (
        localAnalysis.suggestedDepartment !== 'Other' &&
        localAnalysis.category !== 'Other'
      ) {
        /*
         * There is disagreement between independent
         * signals, so reduce confidence instead of
         * pretending the result is certain.
         */
        finalConfidence = Math.max(
          0.55,
          aiConfidence - 0.08
        );
      }

      const reason =
        parsed.reason ||
        `AI classified the complaint as ${parsed.department} / ${parsed.category}.`;

      return {
        ...localAnalysis,

        suggestedDepartment:
          parsed.department,

        category:
          parsed.category,

        confidence:
          Number(finalConfidence.toFixed(2)),

        reason,

        tags: Array.from(
          new Set([
            ...localAnalysis.tags,
            parsed.department,
            parsed.category,
          ])
        ).slice(0, 10),
      };
    } catch (error) {
      console.error(
        'AI complaint classification failed:',
        error
      );

      /*
       * If AI is unavailable, use local rule-based
       * classification instead of inventing a department.
       */
      return {
        ...localAnalysis,

        confidence:
          localAnalysis.confidence,

        reason:
          'AI classification was unavailable. The result was generated using local complaint classification rules.',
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

    const sentiment =
      this.analyzeSentiment(cleanText);

    const urgency =
      this.analyzeUrgency(cleanText);

    const complexity =
      this.analyzeComplexity(cleanText);

    const priority =
      this.calculatePriority(
        urgency,
        complexity,
        sentiment
      );

    const keywords =
      this.extractKeywords(cleanText);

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
        department.label as Department,

      category:
        category.label as Category,

      priority,

      confidence,
    };
  }

  private getEmptyAnalysis(): NLPAnalysis {
    return {
      sentiment: 'neutral',
      keywords: [],
      urgency: 1,
      complexity: 1,
      tags: [],
      suggestedDepartment: 'Other',
      category: 'Other',
      priority: 'Low',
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
  ): 'positive' | 'negative' | 'neutral' {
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
    ]);

    const words = tokenize(text);

    const score =
      words.filter((word) =>
        positive.has(word)
      ).length -
      words.filter((word) =>
        negative.has(word)
      ).length;

    if (score > 0) return 'positive';

    if (score < 0) return 'negative';

    return 'neutral';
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
      'not working': 6,
      broken: 6,
      today: 6,
      asap: 8,
      death: 10,
      injured: 9,
      injury: 9,
      risk: 8,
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

  private calculatePriority(
    urgency: number,
    complexity: number,
    sentiment: string
  ): Priority {
    const score =
      urgency +
      complexity +
      (sentiment === 'negative' ? 1 : 0);

    if (score >= 13) {
      return 'Critical';
    }

    if (score >= 10) {
      return 'High';
    }

    if (score >= 6) {
      return 'Medium';
    }

    return 'Low';
  }
}