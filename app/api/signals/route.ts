import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { Signal } from '@/lib/types';
import { v4 as uuidv4 } from 'uuid';
import { classifySignal } from '@/lib/nlp';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const market = searchParams.get('market');
  const category = searchParams.get('category');
  const source = searchParams.get('source');
  const limit = parseInt(searchParams.get('limit') || '100');
  const offset = parseInt(searchParams.get('offset') || '0');

  try {
    let query = 'SELECT * FROM signals WHERE 1=1';
    const params: any[] = [];

    if (market && market !== 'all') {
      query += ' AND market = ?';
      params.push(market);
    }

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (source && source !== 'all') {
      query += ' AND source = ?';
      params.push(source);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const signals = db.prepare(query).all(...params) as Signal[];

    // Get total count
    let countQuery = 'SELECT COUNT(*) as count FROM signals WHERE 1=1';
    const countParams: any[] = [];

    if (market && market !== 'all') {
      countQuery += ' AND market = ?';
      countParams.push(market);
    }

    if (category && category !== 'all') {
      countQuery += ' AND category = ?';
      countParams.push(category);
    }

    if (source && source !== 'all') {
      countQuery += ' AND source = ?';
      countParams.push(source);
    }

    const { count } = db.prepare(countQuery).get(...countParams) as { count: number };

    return NextResponse.json({
      signals,
      total: count,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Error fetching signals:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { market, body: signalBody, source = 'nextdoor_manual' } = body;

    if (!market || !signalBody) {
      return NextResponse.json(
        { error: 'Market and body are required' },
        { status: 400 }
      );
    }

    // Classify the signal
    const classification = await classifySignal(signalBody);

    // Create signal
    const signal: Signal = {
      id: uuidv4(),
      source,
      market,
      body: signalBody,
      category: classification.category,
      sentiment_score: classification.sentiment_score,
      urgency_score: classification.urgency_score,
      created_at: new Date(),
    };

    // Insert into database
    const createdAt = signal.created_at || new Date();
    db.prepare(`
      INSERT INTO signals (
        id, source, market, body, category, sentiment_score, urgency_score, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      signal.id,
      signal.source,
      signal.market,
      signal.body,
      signal.category,
      signal.sentiment_score,
      signal.urgency_score,
      createdAt.toISOString()
    );

    return NextResponse.json({ success: true, signal });
  } catch (error) {
    console.error('Error creating signal:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
