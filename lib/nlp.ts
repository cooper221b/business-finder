import OpenAI from 'openai';
import { ClassificationResult } from './types';

let openai: OpenAI | null = null;

function getOpenAI(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  return openai;
}

/**
 * Classify a demand signal using OpenAI
 */
export async function classifySignal(text: string): Promise<ClassificationResult> {
  const client = getOpenAI();

  if (!client) {
    // Return default classification if no API key
    return {
      category: 'general_complaint',
      sentiment_score: 0.5,
      urgency_score: 0.5,
      keywords: [],
    };
  }

  try {
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a classifier for small business opportunity signals. Analyze the given text and classify it into one of these categories:

- cant_find_service: User explicitly can't find anyone to provide a service
- quality_reliability_complaint: Complaints about existing service providers' quality or reliability
- seasonal_service: Frustrations about seasonal services (lawn, snow, holidays, etc.)
- home_maintenance: General home maintenance or repair needs
- professional_services: Professional or administrative service needs
- convenience_errand: Convenience, errand, or personal assistance needs
- general_complaint: General complaints without specific service needs

Also provide:
- sentiment_score: How negative is the sentiment? (0.0 = neutral/positive, 1.0 = very negative)
- urgency_score: How urgent is the need? (0.0 = not urgent, 1.0 = very urgent)
- keywords: Extract 3-5 relevant keywords that describe the problem or service needed

Respond in JSON format:
{
  "category": "category_name",
  "sentiment_score": 0.0-1.0,
  "urgency_score": 0.0-1.0,
  "keywords": ["keyword1", "keyword2", ...]
}`
        },
        {
          role: 'user',
          content: text
        }
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const result = completion.choices[0]?.message?.content;
    if (!result) {
      throw new Error('No classification result from OpenAI');
    }

    const parsed = JSON.parse(result) as ClassificationResult;
    return parsed;
  } catch (error) {
    console.error('Error classifying signal:', error);

    // Return default classification on error
    return {
      category: 'general_complaint',
      sentiment_score: 0.5,
      urgency_score: 0.5,
      keywords: [],
    };
  }
}

/**
 * Batch classify multiple signals (with rate limiting)
 */
export async function classifySignalsBatch(
  texts: string[],
  delayMs: number = 100
): Promise<ClassificationResult[]> {
  const results: ClassificationResult[] = [];

  for (const text of texts) {
    const result = await classifySignal(text);
    results.push(result);

    // Add delay to respect rate limits
    if (delayMs > 0 && results.length < texts.length) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  return results;
}

/**
 * Simple sentiment analysis without API (fallback)
 */
export function analyzeSentimentSimple(text: string): number {
  const negativeWords = [
    'bad', 'terrible', 'awful', 'horrible', 'worst', 'hate', 'disappointed',
    'frustrated', 'angry', 'useless', 'poor', 'never', 'can\'t', 'cannot',
    'won\'t', 'don\'t', 'unreliable', 'unprofessional', 'rude', 'incompetent',
    'overcharged', 'scam', 'avoid', 'ghosted', 'no-show'
  ];

  const lowerText = text.toLowerCase();
  let negativeCount = 0;

  for (const word of negativeWords) {
    if (lowerText.includes(word)) {
      negativeCount++;
    }
  }

  // Normalize to 0-1 scale (more negative words = higher score)
  return Math.min(negativeCount / 5, 1.0);
}

/**
 * Simple urgency detection without API (fallback)
 */
export function analyzeUrgencySimple(text: string): number {
  const urgentWords = [
    'urgent', 'asap', 'immediately', 'emergency', 'now', 'today',
    'help', 'desperate', 'anyone', 'please', 'need', 'looking for'
  ];

  const lowerText = text.toLowerCase();
  let urgentCount = 0;

  for (const word of urgentWords) {
    if (lowerText.includes(word)) {
      urgentCount++;
    }
  }

  // Normalize to 0-1 scale
  return Math.min(urgentCount / 3, 1.0);
}
