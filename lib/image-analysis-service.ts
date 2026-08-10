import OpenAI from 'openai';

export interface ImageAnalysis {
  issueType: string;
  department: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  description: string;
  tags: string[];
  location?: {
    latitude: number;
    longitude: number;
  };
  confidence: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  state?: string;
}

export class ImageAnalysisService {
  private static instance: ImageAnalysisService;
  private openai: OpenAI;

  private constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  public static getInstance(): ImageAnalysisService {
    if (!ImageAnalysisService.instance) {
      ImageAnalysisService.instance = new ImageAnalysisService();
    }

    return ImageAnalysisService.instance;
  }

  /**
   * Analyze an uploaded complaint image.
   */
  public async analyzeImage(
    imageUrl: string,
    locationData?: LocationData
  ): Promise<ImageAnalysis> {
    try {
      const prompt = this.generateAnalysisPrompt(locationData);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4.1-mini',
        messages: [
          {
            role: 'system',
            content: prompt,
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text:
                  'Analyze this image carefully. Identify the visible grievance, appropriate department, category, severity, and provide a detailed description. Do not invent information that cannot be seen.',
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl,
                  detail: 'high',
                },
              },
            ],
          },
        ],
        max_tokens: 700,
      });

      const analysisText =
        response.choices[0]?.message?.content || '';

      return this.parseAnalysisResponse(
        analysisText,
        locationData
      );
    } catch (error) {
      console.error('Image analysis error:', error);

      return this.getFallbackAnalysis(locationData);
    }
  }

  private generateAnalysisPrompt(
    locationData?: LocationData
  ): string {
    return `
You are an AI image-analysis assistant for a government grievance redressal portal.

Analyze the submitted image carefully.

Return ONLY valid JSON in this exact structure:

{
  "issueType": "Brief description of the visible issue",
  "department": "Education/Healthcare/Transportation/Municipal Services/Police/Revenue/Agriculture/Environment/Other",
  "category": "Infrastructure/Service Delivery/Corruption/Delay in Services/Quality Issues/Billing Problems/Other",
  "severity": "Low/Medium/High/Critical",
  "description": "Detailed description of what is visibly wrong",
  "tags": ["tag1", "tag2", "tag3"],
  "confidence": 0.95
}

Important rules:

- Analyze only what is actually visible.
- Do not invent facts that cannot be confirmed from the image.
- Identify roads, potholes, garbage, drainage, damaged buildings, streetlights, water leakage, pollution, public infrastructure problems, safety hazards and similar civic issues.
- If the issue cannot be identified reliably, use "Other".
- Choose the most appropriate department.
- Choose severity based on visible risk and damage.
- Confidence must be between 0 and 1.
${
  locationData
    ? `
Location context:
Latitude: ${locationData.latitude}
Longitude: ${locationData.longitude}
Address: ${locationData.address || 'Unknown'}
City: ${locationData.city || 'Unknown'}
State: ${locationData.state || 'Unknown'}
`
    : ''
}
`;
  }

  private parseAnalysisResponse(
    response: string,
    locationData?: LocationData
  ): ImageAnalysis {
    try {
      /*
       * Extract the JSON object from the AI response.
       * This fixes the previous incorrect regex.
       */
      const jsonMatch = response.match(/\{[\s\S]*\}/);

      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      const validSeverities = [
        'Low',
        'Medium',
        'High',
        'Critical',
      ];

      const severity = validSeverities.includes(parsed.severity)
        ? parsed.severity
        : 'Medium';

      return {
        issueType:
          parsed.issueType || 'Unknown Issue',

        department:
          parsed.department || 'Other',

        category:
          parsed.category || 'Other',

        severity,

        description:
          parsed.description ||
          'Issue detected from image.',

        tags:
          Array.isArray(parsed.tags)
            ? parsed.tags.slice(0, 10)
            : [],

        location: locationData
          ? {
              latitude: locationData.latitude,
              longitude: locationData.longitude,
            }
          : undefined,

        confidence:
          typeof parsed.confidence === 'number'
            ? Math.max(
                0,
                Math.min(1, parsed.confidence)
              )
            : 0.8,
      };
    } catch (error) {
      console.error(
        'Failed to parse image analysis:',
        error
      );

      return this.getFallbackAnalysis(locationData);
    }
  }

  private getFallbackAnalysis(
    locationData?: LocationData
  ): ImageAnalysis {
    return {
      issueType: 'Issue detected from image',

      department: 'Municipal Services',

      category: 'Infrastructure',

      severity: 'Medium',

      description:
        'An issue has been identified from the uploaded image. Please provide additional details.',

      tags: [
        'image-uploaded',
        'needs-review',
      ],

      location: locationData
        ? {
            latitude: locationData.latitude,
            longitude: locationData.longitude,
          }
        : undefined,

      confidence: 0.5,
    };
  }

  /**
   * Try to identify location clues visible in the image.
   *
   * Note:
   * An image alone cannot reliably determine GPS coordinates.
   * Actual GPS coordinates should come from the browser/device.
   */
  public async extractLocationFromImage(
    imageUrl: string
  ): Promise<LocationData | null> {
    try {
      const response =
        await this.openai.chat.completions.create({
          model: 'gpt-4.1-mini',

          messages: [
            {
              role: 'system',
              content:
                'Look for visible location clues such as road signs, landmarks, building names, shop names, street names, or other geographical indicators. Do not invent GPS coordinates. Return JSON with a location description only.',
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text:
                    'What location clues can you identify in this image?',
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: imageUrl,
                    detail: 'high',
                  },
                },
              ],
            },
          ],

          max_tokens: 250,
        });

      const locationText =
        response.choices[0]?.message?.content || '';

      return {
        latitude: 0,
        longitude: 0,
        address: locationText,
      };
    } catch (error) {
      console.error(
        'Location extraction error:',
        error
      );

      return null;
    }
  }

  /**
   * Generate a detailed complaint description from the image.
   */
  public async generateDescriptionFromImage(
    imageUrl: string
  ): Promise<string> {
    try {
      const response =
        await this.openai.chat.completions.create({
          model: 'gpt-4.1-mini',

          messages: [
            {
              role: 'system',
              content:
                'You are an assistant for a government grievance portal. Describe visible problems in submitted images clearly and factually. Focus on what can actually be seen.',
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text:
                    'Describe this image as a detailed civic complaint. Mention the visible problem, its apparent condition, and any visible safety or public-service concern.',
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: imageUrl,
                    detail: 'high',
                  },
                },
              ],
            },
          ],

          max_tokens: 400,
        });

      return (
        response.choices[0]?.message?.content ||
        'Image uploaded for complaint filing.'
      );
    } catch (error) {
      console.error(
        'Description generation error:',
        error
      );

      return 'Image uploaded for complaint filing.';
    }
  }
}