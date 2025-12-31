// Business Model Types
export interface BusinessModel {
  id: string;
  name: string;
  category: string;
  typical_startup_cost: number;
  requires_storefront: boolean;
  involves_animals: boolean;
  involves_food: boolean;
  involves_snakes: boolean;
  service_business: boolean;
  estimated_revenue_year1_low: number;
  estimated_revenue_year1_high: number;
  seasonality: 'year_round' | 'seasonal_spring' | 'seasonal_summer' | 'seasonal_fall' | 'seasonal_winter';
  keywords: string[];
  created_at?: Date;
}

// Demand Signal Types
export interface Signal {
  id: string;
  source: 'reddit' | 'google' | 'yelp' | 'nextdoor_manual';
  market: 'raleigh_durham' | 'bergen_county';
  subreddit?: string;
  post_id?: string;
  post_url?: string;
  title?: string;
  body: string;
  author?: string;
  upvotes?: number;
  comments_count?: number;
  category?: string;
  sentiment_score?: number;
  urgency_score?: number;
  created_at?: Date;
  scraped_at?: Date;
}

// Opportunity Types
export interface Opportunity {
  id: string;
  business_model_id: string;
  market: 'raleigh_durham' | 'bergen_county';
  demand_score: number;
  complaint_count: number;
  tam_estimate: number;
  tam_score: number;
  competitor_count?: number;
  competitive_density: 'low' | 'medium' | 'high';
  competitive_score: number;
  composite_score: number;
  sample_complaints: string[]; // Array of signal IDs
  status: 'new' | 'investigating' | 'pursuing' | 'passed';
  notes?: string;
  last_updated: Date;
}

// Opportunity with Business Model details (for display)
export interface OpportunityWithModel extends Opportunity {
  business_model: BusinessModel;
  sample_signal_texts?: string[];
}

// Validation Types
export interface ValidationTest {
  id: string;
  opportunity_id: string;
  channel: 'landing_page' | 'reddit_dm' | 'social_post';
  created_at: Date;
  responses: number;
  conversions: number;
  notes?: string;
  status: 'active' | 'completed';
}

// Scrape Log Types
export interface ScrapeLog {
  id: string;
  started_at: Date;
  completed_at?: Date;
  signals_collected: number;
  opportunities_updated: number;
  errors?: string[];
}

// NLP Classification Result
export interface ClassificationResult {
  category: string;
  sentiment_score: number;
  urgency_score: number;
  keywords: string[];
}

// Scoring Types
export interface DemandScoreInput {
  weighted_complaint_count: number;
  recency_factor: number;
  engagement_factor: number;
}

export interface TAMScoreInput {
  target_population: number;
  addressable_rate: number;
  avg_annual_spend: number;
}

export interface CompetitiveScoreInput {
  competitor_count: number;
  avg_competitor_rating?: number;
}

// Category Weights
export const CATEGORY_WEIGHTS: Record<string, number> = {
  'cant_find_service': 1.5,
  'quality_reliability_complaint': 1.3,
  'seasonal_service': 1.2,
  'home_maintenance': 1.0,
  'professional_services': 1.0,
  'convenience_errand': 0.9,
  'general_complaint': 0.5,
};

// Market Data
export const MARKET_POPULATIONS: Record<string, number> = {
  'raleigh_durham': 2200000,
  'bergen_county': 950000,
};

// Subreddit Mapping
export const SUBREDDIT_TO_MARKET: Record<string, 'raleigh_durham' | 'bergen_county'> = {
  'raleigh': 'raleigh_durham',
  'triangle': 'raleigh_durham',
  'bullcity': 'raleigh_durham',
  'cary': 'raleigh_durham',
  'NorthCarolina': 'raleigh_durham',
  'newjersey': 'bergen_county',
  'bergencounty': 'bergen_county',
  'jerseycity': 'bergen_county',
};
