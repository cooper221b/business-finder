# Business Opportunity Finder

An interactive web application that identifies small business opportunities by matching demand signals (complaints from Reddit, reviews, etc.) with viable business models, then scoring and ranking them for actionable insights.

## Features

- **Automated Data Collection**: Weekly scraping of Reddit, Google Reviews, and Yelp
- **NLP Classification**: AI-powered categorization of complaints using OpenAI
- **Smart Scoring**: Composite scoring based on demand, TAM, and competitive density
- **Interactive Dashboard**: Real-time insights and filtering
- **Validation Tools**: Generate landing pages and outreach templates (coming soon)
- **Market Focus**: Raleigh-Durham, NC and Bergen County, NJ

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: SQLite (better-sqlite3)
- **APIs**: Reddit (snoowrap), OpenAI
- **Deployment**: Vercel

## Quick Start

### Prerequisites

- Node.js 18+ installed
- Reddit API credentials ([get them here](https://www.reddit.com/prefs/apps))
- OpenAI API key ([get it here](https://platform.openai.com/api-keys))

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/cooper221b/business-finder.git
   cd business-finder
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your API credentials
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open the app**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Deploy to Vercel

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Add environment variables in Vercel settings:
     - `REDDIT_CLIENT_ID`
     - `REDDIT_CLIENT_SECRET`
     - `REDDIT_USERNAME`
     - `REDDIT_PASSWORD`
     - `OPENAI_API_KEY`
     - `DATABASE_PATH=/tmp/business-finder.db`

3. **Enable Vercel Cron**
   The `vercel.json` file configures weekly scraping (Sundays at 2am ET)

## Getting Reddit API Credentials

1. Go to https://www.reddit.com/prefs/apps
2. Click "Create App" or "Create Another App"
3. Fill in the form:
   - **name**: business-finder
   - **type**: script
   - **description**: Business opportunity finder
   - **redirect uri**: http://localhost:3000 (not used)
4. Click "Create app"
5. Copy the **client ID** (under the app name) and **secret**
6. Use your Reddit username and password for authentication

## Project Structure

```
business-finder/
├── app/                      # Next.js app directory
│   ├── api/                  # API routes
│   │   ├── scrape/          # Data collection endpoint
│   │   ├── opportunities/   # Opportunity CRUD
│   │   └── signals/         # Signal CRUD
│   ├── opportunities/       # Opportunity pages
│   ├── signals/             # Signals feed
│   ├── trends/              # Analytics (placeholder)
│   ├── settings/            # Settings page
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Dashboard home
├── components/              # React components
│   ├── Navigation.tsx
│   └── ScoreCard.tsx
├── lib/                     # Core business logic
│   ├── db.ts               # Database client
│   ├── types.ts            # TypeScript types
│   ├── seed-data.ts        # Business model seed data
│   ├── reddit.ts           # Reddit scraper
│   ├── nlp.ts              # NLP classification
│   └── scoring.ts          # Scoring algorithms
└── vercel.json             # Vercel config (cron)
```

## How It Works

### 1. Data Collection
- **Reddit**: Scrapes posts/comments from target subreddits
- **Filters**: Excludes food, pets, snakes, and political content
- **High-signal detection**: Prioritizes phrases like "can't find anyone" and "looking for reliable"

### 2. Classification
- Uses OpenAI to categorize signals into buckets:
  - Can't find service (1.5x weight)
  - Quality/reliability complaints (1.3x)
  - Seasonal services (1.2x)
  - Home maintenance (1.0x)
  - Professional services (1.0x)
  - Convenience/errands (0.9x)
  - General complaints (0.5x)

### 3. Scoring
**Demand Score (0-100)**
- Weighted complaint count × recency factor × engagement factor
- Recent posts (< 30 days) get 2x weight
- High upvotes/comments increase score

**TAM Score (0-100)**
- Based on: population × addressable rate × avg annual spend
- Normalized to 0-100 scale

**Competitive Score (0-100)**
- Lower competition = higher score
- Adjusts for average competitor ratings

**Composite Score**
- `(Demand × 0.4) + (TAM × 0.3) + (Competitive × 0.3)`

### 4. Matching
- Keyword-based matching between signals and business models
- 15 pre-loaded service businesses (pressure washing, handyman, etc.)
- Filters applied: startup < $50K, no storefront, no animals/food

## Usage

### Dashboard
View top opportunities, summary statistics, and recent activity.

### Opportunities
Browse all opportunities with filters:
- Market (Raleigh-Durham or Bergen County)
- Status (new, investigating, pursuing, passed)
- Minimum composite score

Click on an opportunity to see:
- Detailed score breakdown
- Business model details
- Sample complaints
- Update status and notes

### Signals
View raw demand signals with filters:
- Market
- Source (Reddit, Google, Yelp, manual)

Add manual signals from Nextdoor or other sources.

### Settings
- Trigger manual scrape
- View last scrape timestamp
- Environment variable reference

## Data Pipeline

The automated pipeline runs weekly:

1. **Collect**: Fetch posts from Reddit (last 7 days)
2. **Process**: Classify with NLP, extract metadata
3. **Match**: Link signals to business models via keywords
4. **Score**: Calculate demand, TAM, competitive scores
5. **Store**: Update opportunities in database

## Hard Filters

Business ideas are automatically excluded if:
- Startup cost > $50,000
- Requires storefront
- Involves animals (or SNAKES - HARD NO)
- Involves food service
- Not a service business
- Year 1 revenue potential < $100,000

## Target Markets

### Raleigh-Durham-Cary, NC
- Population: ~2.2M metro
- Subreddits: r/raleigh, r/triangle, r/bullcity, r/cary, r/NorthCarolina

### Bergen County, NJ
- Population: ~950K county
- Subreddits: r/newjersey, r/bergencounty, r/jerseycity

## Roadmap

### Phase 1: Core Pipeline ✅
- [x] Reddit scraper
- [x] NLP classification
- [x] Scoring algorithm
- [x] Database setup

### Phase 2: Dashboard MVP ✅
- [x] Home dashboard
- [x] Opportunity leaderboard
- [x] Opportunity detail pages
- [x] Signals feed
- [x] Manual input form

### Phase 3: Validation Tools (In Progress)
- [ ] Landing page generator
- [ ] Reddit outreach templates
- [ ] Social post templates
- [ ] Validation tracking

### Phase 4: Polish
- [ ] Google/Yelp integration
- [ ] Trends/analytics page
- [ ] Competitor count via Google Maps API
- [ ] Error monitoring
- [ ] Performance optimization

## Success Criteria

- [ ] Weekly scrape completes without errors
- [ ] Dashboard loads in < 2 seconds
- [ ] At least 100 signals per market per week
- [ ] At least 10 opportunities score > 70
- [ ] One opportunity reaches "pursuing" status

## Contributing

This is a personal project, but suggestions are welcome! Open an issue or submit a pull request.

## License

MIT License - see LICENSE file for details

## Contact

For questions or feedback, open an issue on GitHub.

---

**Remember**: Any small business can be successful, but not every small business can be successful everywhere. Don't sell ice cream in winter. Solve a problem, validate it, then move forward.
