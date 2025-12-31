import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { Opportunity, BusinessModel, OpportunityWithModel } from '@/lib/types';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const market = searchParams.get('market');
  const status = searchParams.get('status');
  const minScore = searchParams.get('minScore');

  try {
    let query = `
      SELECT
        o.*,
        bm.id as bm_id,
        bm.name as bm_name,
        bm.category as bm_category,
        bm.typical_startup_cost as bm_startup_cost,
        bm.estimated_revenue_year1_low as bm_revenue_low,
        bm.estimated_revenue_year1_high as bm_revenue_high,
        bm.seasonality as bm_seasonality
      FROM opportunities o
      JOIN business_models bm ON o.business_model_id = bm.id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (market && market !== 'all') {
      query += ' AND o.market = ?';
      params.push(market);
    }

    if (status && status !== 'all') {
      query += ' AND o.status = ?';
      params.push(status);
    }

    if (minScore) {
      query += ' AND o.composite_score >= ?';
      params.push(parseFloat(minScore));
    }

    query += ' ORDER BY o.composite_score DESC';

    const results = db.prepare(query).all(...params) as any[];

    // Transform results to include business model
    const opportunities: OpportunityWithModel[] = results.map(row => ({
      id: row.id,
      business_model_id: row.business_model_id,
      market: row.market,
      demand_score: row.demand_score,
      complaint_count: row.complaint_count,
      tam_estimate: row.tam_estimate,
      tam_score: row.tam_score,
      competitor_count: row.competitor_count,
      competitive_density: row.competitive_density,
      competitive_score: row.competitive_score,
      composite_score: row.composite_score,
      sample_complaints: JSON.parse(row.sample_complaints || '[]'),
      status: row.status,
      notes: row.notes,
      last_updated: new Date(row.last_updated),
      business_model: {
        id: row.bm_id,
        name: row.bm_name,
        category: row.bm_category,
        typical_startup_cost: row.bm_startup_cost,
        estimated_revenue_year1_low: row.bm_revenue_low,
        estimated_revenue_year1_high: row.bm_revenue_high,
        seasonality: row.bm_seasonality,
      } as BusinessModel,
    }));

    return NextResponse.json({ opportunities });
  } catch (error) {
    console.error('Error fetching opportunities:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
