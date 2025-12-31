import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import db from '@/lib/db';
import { scrapeAllSubreddits } from '@/lib/reddit';
import { classifySignal } from '@/lib/nlp';
import {
  calculateDemandScore,
  calculateTAMScore,
  calculateCompetitiveScore,
  calculateCompositeScore,
  getAddressableRate,
  getAvgAnnualSpend,
  matchSignalToBusinessModel,
} from '@/lib/scoring';
import { Signal, BusinessModel, MARKET_POPULATIONS } from '@/lib/types';

export const maxDuration = 300; // 5 minutes max execution time

export async function POST(request: Request) {
  const scrapeId = uuidv4();
  const startedAt = new Date();

  try {
    // Log scrape start
    db.prepare(`
      INSERT INTO scrape_log (id, started_at, signals_collected, opportunities_updated)
      VALUES (?, ?, 0, 0)
    `).run(scrapeId, startedAt.toISOString());

    // Step 1: Collect signals from Reddit
    console.log('Step 1: Collecting signals from Reddit...');
    const signals = await scrapeAllSubreddits('week'); // Get last week's data
    console.log(`Collected ${signals.length} raw signals`);

    // Step 2: Classify and store signals
    console.log('Step 2: Classifying and storing signals...');
    let signalsStored = 0;

    const insertSignal = db.prepare(`
      INSERT INTO signals (
        id, source, market, subreddit, post_id, post_url, title, body,
        author, upvotes, comments_count, category, sentiment_score, urgency_score, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const signal of signals) {
      // Classify signal
      const classification = await classifySignal(signal.body);

      // Check if signal already exists (by post_id)
      const existing = db.prepare('SELECT id FROM signals WHERE post_id = ?').get(signal.post_id);

      if (!existing) {
        insertSignal.run(
          signal.id,
          signal.source,
          signal.market,
          signal.subreddit || null,
          signal.post_id || null,
          signal.post_url || null,
          signal.title || null,
          signal.body,
          signal.author || null,
          signal.upvotes || 0,
          signal.comments_count || 0,
          classification.category,
          classification.sentiment_score,
          classification.urgency_score,
          signal.created_at ? signal.created_at.toISOString() : new Date().toISOString()
        );
        signalsStored++;
      }

      // Add small delay to avoid overwhelming OpenAI API
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`Stored ${signalsStored} new signals`);

    // Step 3: Match signals to business models and score opportunities
    console.log('Step 3: Matching signals to business models...');

    // Get all business models
    const businessModels = db.prepare('SELECT * FROM business_models').all() as BusinessModel[];

    // Get all signals from the database (last 90 days)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const allSignals = db.prepare(`
      SELECT * FROM signals
      WHERE created_at >= ?
    `).all(ninetyDaysAgo.toISOString()) as Signal[];

    let opportunitiesUpdated = 0;

    // For each business model and market combination
    const markets: Array<'raleigh_durham' | 'bergen_county'> = ['raleigh_durham', 'bergen_county'];

    for (const model of businessModels) {
      for (const market of markets) {
        // Parse keywords
        const keywords = typeof model.keywords === 'string'
          ? JSON.parse(model.keywords)
          : model.keywords;

        // Find matching signals
        const matchingSignals = allSignals.filter(signal => {
          if (signal.market !== market) return false;

          const matchScore = matchSignalToBusinessModel(
            signal.body + (signal.title || ''),
            keywords
          );

          return matchScore > 0;
        });

        if (matchingSignals.length === 0) continue;

        // Calculate scores
        const demandScore = calculateDemandScore(matchingSignals);

        const tamInput = {
          target_population: MARKET_POPULATIONS[market],
          addressable_rate: getAddressableRate(model.category),
          avg_annual_spend: getAvgAnnualSpend(model.category),
        };
        const { tam, score: tamScore } = calculateTAMScore(tamInput);

        // For now, use a simple competitive estimate (can be enhanced with Google Maps API)
        const competitiveInput = {
          competitor_count: 10, // Default estimate
          avg_competitor_rating: undefined,
        };
        const { density, score: competitiveScore } = calculateCompetitiveScore(competitiveInput);

        const compositeScore = calculateCompositeScore(demandScore, tamScore, competitiveScore);

        // Get top 5 sample complaints (highest upvotes)
        const sampleComplaints = matchingSignals
          .sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0))
          .slice(0, 5)
          .map(s => s.id);

        // Check if opportunity already exists
        const opportunityId = `${model.id}_${market}`;
        const existingOpp = db.prepare('SELECT id FROM opportunities WHERE id = ?').get(opportunityId);

        if (existingOpp) {
          // Update existing opportunity
          db.prepare(`
            UPDATE opportunities
            SET demand_score = ?,
                complaint_count = ?,
                tam_estimate = ?,
                tam_score = ?,
                competitive_density = ?,
                competitive_score = ?,
                composite_score = ?,
                sample_complaints = ?,
                last_updated = ?
            WHERE id = ?
          `).run(
            demandScore,
            matchingSignals.length,
            tam,
            tamScore,
            density,
            competitiveScore,
            compositeScore,
            JSON.stringify(sampleComplaints),
            new Date().toISOString(),
            opportunityId
          );
        } else {
          // Create new opportunity
          db.prepare(`
            INSERT INTO opportunities (
              id, business_model_id, market, demand_score, complaint_count,
              tam_estimate, tam_score, competitive_density, competitive_score,
              composite_score, sample_complaints, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')
          `).run(
            opportunityId,
            model.id,
            market,
            demandScore,
            matchingSignals.length,
            tam,
            tamScore,
            density,
            competitiveScore,
            compositeScore,
            JSON.stringify(sampleComplaints)
          );
        }

        opportunitiesUpdated++;
      }
    }

    console.log(`Updated ${opportunitiesUpdated} opportunities`);

    // Update scrape log
    const completedAt = new Date();
    db.prepare(`
      UPDATE scrape_log
      SET completed_at = ?,
          signals_collected = ?,
          opportunities_updated = ?
      WHERE id = ?
    `).run(
      completedAt.toISOString(),
      signalsStored,
      opportunitiesUpdated,
      scrapeId
    );

    return NextResponse.json({
      success: true,
      scrapeId,
      signalsCollected: signalsStored,
      opportunitiesUpdated,
      duration: completedAt.getTime() - startedAt.getTime(),
    });

  } catch (error) {
    console.error('Scrape error:', error);

    // Log error
    db.prepare(`
      UPDATE scrape_log
      SET completed_at = ?,
          errors = ?
      WHERE id = ?
    `).run(
      new Date().toISOString(),
      JSON.stringify([String(error)]),
      scrapeId
    );

    return NextResponse.json({
      success: false,
      error: String(error),
    }, { status: 500 });
  }
}

// Allow GET for testing
export async function GET() {
  return NextResponse.json({
    message: 'Scrape endpoint ready. POST to trigger scrape.',
  });
}
