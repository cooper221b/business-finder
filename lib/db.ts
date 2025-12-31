import Database from 'better-sqlite3';
import path from 'path';
import { businessModels } from './seed-data';

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'business-finder.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

export function initializeDatabase() {
  // Create business_models table
  db.exec(`
    CREATE TABLE IF NOT EXISTS business_models (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      typical_startup_cost INTEGER,
      requires_storefront BOOLEAN DEFAULT 0,
      involves_animals BOOLEAN DEFAULT 0,
      involves_food BOOLEAN DEFAULT 0,
      involves_snakes BOOLEAN DEFAULT 0,
      service_business BOOLEAN DEFAULT 1,
      estimated_revenue_year1_low INTEGER,
      estimated_revenue_year1_high INTEGER,
      seasonality TEXT,
      keywords TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create signals table
  db.exec(`
    CREATE TABLE IF NOT EXISTS signals (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      market TEXT NOT NULL,
      subreddit TEXT,
      post_id TEXT,
      post_url TEXT,
      title TEXT,
      body TEXT NOT NULL,
      author TEXT,
      upvotes INTEGER DEFAULT 0,
      comments_count INTEGER DEFAULT 0,
      category TEXT,
      sentiment_score REAL,
      urgency_score REAL,
      created_at TIMESTAMP,
      scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create opportunities table
  db.exec(`
    CREATE TABLE IF NOT EXISTS opportunities (
      id TEXT PRIMARY KEY,
      business_model_id TEXT REFERENCES business_models(id),
      market TEXT NOT NULL,
      demand_score REAL,
      complaint_count INTEGER,
      tam_estimate INTEGER,
      tam_score REAL,
      competitor_count INTEGER,
      competitive_density TEXT,
      competitive_score REAL,
      composite_score REAL,
      sample_complaints TEXT,
      status TEXT DEFAULT 'new',
      notes TEXT,
      last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create validations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS validations (
      id TEXT PRIMARY KEY,
      opportunity_id TEXT REFERENCES opportunities(id),
      channel TEXT NOT NULL,
      responses INTEGER DEFAULT 0,
      conversions INTEGER DEFAULT 0,
      notes TEXT,
      status TEXT DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create scrape_log table
  db.exec(`
    CREATE TABLE IF NOT EXISTS scrape_log (
      id TEXT PRIMARY KEY,
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      signals_collected INTEGER,
      opportunities_updated INTEGER,
      errors TEXT
    )
  `);

  // Seed business models if table is empty
  const count = db.prepare('SELECT COUNT(*) as count FROM business_models').get() as { count: number };

  if (count.count === 0) {
    console.log('Seeding business models...');
    const insert = db.prepare(`
      INSERT INTO business_models (
        id, name, category, typical_startup_cost, requires_storefront,
        involves_animals, involves_food, involves_snakes, service_business,
        estimated_revenue_year1_low, estimated_revenue_year1_high, seasonality, keywords
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((models: typeof businessModels) => {
      for (const model of models) {
        insert.run(
          model.id,
          model.name,
          model.category,
          model.typical_startup_cost,
          model.requires_storefront ? 1 : 0,
          model.involves_animals ? 1 : 0,
          model.involves_food ? 1 : 0,
          model.involves_snakes ? 1 : 0,
          model.service_business ? 1 : 0,
          model.estimated_revenue_year1_low,
          model.estimated_revenue_year1_high,
          model.seasonality,
          JSON.stringify(model.keywords)
        );
      }
    });

    insertMany(businessModels);
    console.log(`Seeded ${businessModels.length} business models`);
  }
}

// Initialize database on module load
initializeDatabase();

export default db;
