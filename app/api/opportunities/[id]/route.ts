import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { Opportunity, BusinessModel, OpportunityWithModel, Signal } from '@/lib/types';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Get opportunity with business model
    const row = db.prepare(`
      SELECT
        o.*,
        bm.id as bm_id,
        bm.name as bm_name,
        bm.category as bm_category,
        bm.typical_startup_cost as bm_startup_cost,
        bm.requires_storefront as bm_requires_storefront,
        bm.estimated_revenue_year1_low as bm_revenue_low,
        bm.estimated_revenue_year1_high as bm_revenue_high,
        bm.seasonality as bm_seasonality,
        bm.keywords as bm_keywords
      FROM opportunities o
      JOIN business_models bm ON o.business_model_id = bm.id
      WHERE o.id = ?
    `).get(id) as any;

    if (!row) {
      return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 });
    }

    // Get sample signal texts
    const sampleComplaintIds = JSON.parse(row.sample_complaints || '[]');
    let sampleSignalTexts: string[] = [];

    if (sampleComplaintIds.length > 0) {
      const placeholders = sampleComplaintIds.map(() => '?').join(',');
      const signals = db.prepare(`
        SELECT body, title, post_url FROM signals WHERE id IN (${placeholders})
      `).all(...sampleComplaintIds) as any[];

      sampleSignalTexts = signals.map(s => s.title || s.body);
    }

    const opportunity: OpportunityWithModel = {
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
      sample_complaints: sampleComplaintIds,
      status: row.status,
      notes: row.notes,
      last_updated: new Date(row.last_updated),
      sample_signal_texts: sampleSignalTexts,
      business_model: {
        id: row.bm_id,
        name: row.bm_name,
        category: row.bm_category,
        typical_startup_cost: row.bm_startup_cost,
        requires_storefront: row.bm_requires_storefront === 1,
        estimated_revenue_year1_low: row.bm_revenue_low,
        estimated_revenue_year1_high: row.bm_revenue_high,
        seasonality: row.bm_seasonality,
        keywords: JSON.parse(row.bm_keywords || '[]'),
      } as BusinessModel,
    };

    return NextResponse.json({ opportunity });
  } catch (error) {
    console.error('Error fetching opportunity:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, notes } = body;

    const updates: string[] = [];
    const values: any[] = [];

    if (status) {
      updates.push('status = ?');
      values.push(status);
    }

    if (notes !== undefined) {
      updates.push('notes = ?');
      values.push(notes);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No updates provided' }, { status: 400 });
    }

    updates.push('last_updated = ?');
    values.push(new Date().toISOString());

    values.push(id);

    db.prepare(`
      UPDATE opportunities
      SET ${updates.join(', ')}
      WHERE id = ?
    `).run(...values);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating opportunity:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
