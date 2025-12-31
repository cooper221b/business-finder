import { Signal, CATEGORY_WEIGHTS, MARKET_POPULATIONS, TAMScoreInput, DemandScoreInput, CompetitiveScoreInput } from './types';

/**
 * Calculate demand score based on weighted complaints, recency, and engagement
 */
export function calculateDemandScore(signals: Signal[]): number {
  if (signals.length === 0) return 0;

  let weightedComplaintCount = 0;
  let totalEngagement = 0;

  const now = new Date();

  for (const signal of signals) {
    // Get category weight (default to 1.0)
    const categoryWeight = signal.category ? (CATEGORY_WEIGHTS[signal.category] || 1.0) : 1.0;

    // Calculate recency factor
    let recencyFactor = 1.0;
    if (signal.created_at) {
      const ageInDays = (now.getTime() - new Date(signal.created_at).getTime()) / (1000 * 60 * 60 * 24);
      if (ageInDays <= 30) {
        recencyFactor = 2.0;
      } else if (ageInDays <= 90) {
        recencyFactor = 1.5;
      }
    }

    // Calculate engagement factor
    const upvotes = signal.upvotes || 0;
    const comments = signal.comments_count || 0;
    const engagementFactor = Math.min((upvotes + comments) / 10, 3.0) || 1.0;

    // Add to weighted count
    weightedComplaintCount += categoryWeight * recencyFactor;
    totalEngagement += engagementFactor;
  }

  // Average engagement factor
  const avgEngagementFactor = totalEngagement / signals.length;

  // Calculate demand score (normalize to 0-100)
  // Assume max possible weighted count is around 50 signals with max weights
  const maxPossible = 50 * 1.5 * 2.0 * 3.0; // max weight * max recency * max engagement
  const rawScore = (weightedComplaintCount * avgEngagementFactor) / maxPossible * 100;

  return Math.min(Math.round(rawScore * 10) / 10, 100);
}

/**
 * Calculate TAM (Total Addressable Market) score
 */
export function calculateTAMScore(input: TAMScoreInput): { tam: number; score: number } {
  const { target_population, addressable_rate, avg_annual_spend } = input;

  const tam = target_population * addressable_rate * avg_annual_spend;
  const score = Math.min((tam / 1000000) * 100, 100);

  return {
    tam: Math.round(tam),
    score: Math.round(score * 10) / 10,
  };
}

/**
 * Get default addressable rate for a business category
 */
export function getAddressableRate(category: string): number {
  const rates: Record<string, number> = {
    'home_services': 0.4, // 40% of households
    'professional_services': 0.15, // 15% of households
    'specialty_services': 0.2, // 20% of households
  };

  return rates[category] || 0.2;
}

/**
 * Get default average annual spend for a business category
 */
export function getAvgAnnualSpend(category: string): number {
  const spends: Record<string, number> = {
    'home_services': 300, // $300/year average
    'professional_services': 500, // $500/year average
    'specialty_services': 400, // $400/year average
  };

  return spends[category] || 300;
}

/**
 * Calculate competitive density score
 */
export function calculateCompetitiveScore(input: CompetitiveScoreInput): { density: 'low' | 'medium' | 'high'; score: number } {
  const { competitor_count, avg_competitor_rating } = input;

  let score = 100 - (competitor_count * 5);

  // Adjust for average rating
  if (avg_competitor_rating !== undefined) {
    if (avg_competitor_rating > 4.5) {
      score -= 20; // Saturated quality market
    } else if (avg_competitor_rating < 3.5) {
      score += 10; // Opportunity for better service
    }
  }

  // Ensure score is between 0 and 100
  score = Math.max(0, Math.min(100, score));

  // Determine density category
  let density: 'low' | 'medium' | 'high';
  if (competitor_count < 5) {
    density = 'low';
  } else if (competitor_count < 15) {
    density = 'medium';
  } else {
    density = 'high';
  }

  return {
    density,
    score: Math.round(score * 10) / 10,
  };
}

/**
 * Calculate composite opportunity score
 */
export function calculateCompositeScore(
  demandScore: number,
  tamScore: number,
  competitiveScore: number
): number {
  const composite = (demandScore * 0.4) + (tamScore * 0.3) + (competitiveScore * 0.3);
  return Math.round(composite * 10) / 10;
}

/**
 * Match signals to business model based on keywords
 */
export function matchSignalToBusinessModel(signalText: string, keywords: string[]): number {
  const lowerText = signalText.toLowerCase();
  let matchCount = 0;

  for (const keyword of keywords) {
    if (lowerText.includes(keyword.toLowerCase())) {
      matchCount++;
    }
  }

  return matchCount;
}

/**
 * Filter high-signal phrases from text
 */
export const HIGH_SIGNAL_PHRASES = [
  "can anyone recommend",
  "looking for a reliable",
  "tired of",
  "why is it so hard to find",
  "does anyone know someone who",
  "bad experience with",
  "never using them again",
  "wish there was",
  "is there a service that",
  "ghosted me",
  "no-showed",
  "no showed",
  "overcharged",
  "anyone know a good",
  "need help finding",
  "can't find anyone",
  "cannot find anyone",
];

export function hasHighSignalPhrase(text: string): boolean {
  const lowerText = text.toLowerCase();
  return HIGH_SIGNAL_PHRASES.some(phrase => lowerText.includes(phrase));
}
