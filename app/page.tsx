import Link from 'next/link';
import ScoreCard from '@/components/ScoreCard';
import db from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function Home() {
  // Get summary statistics
  const opportunityCount = db.prepare('SELECT COUNT(*) as count FROM opportunities').get() as { count: number };

  const topOpportunity = db.prepare(`
    SELECT o.*, bm.name as business_name
    FROM opportunities o
    JOIN business_models bm ON o.business_model_id = bm.id
    ORDER BY o.composite_score DESC
    LIMIT 1
  `).get() as any;

  const recentSignalsCount = db.prepare(`
    SELECT COUNT(*) as count FROM signals
    WHERE created_at >= datetime('now', '-7 days')
  `).get() as { count: number };

  const lastScrape = db.prepare(`
    SELECT completed_at FROM scrape_log
    WHERE completed_at IS NOT NULL
    ORDER BY completed_at DESC
    LIMIT 1
  `).get() as { completed_at: string } | undefined;

  // Get top 10 opportunities
  const topOpportunities = db.prepare(`
    SELECT o.*, bm.name as business_name, bm.category
    FROM opportunities o
    JOIN business_models bm ON o.business_model_id = bm.id
    ORDER BY o.composite_score DESC
    LIMIT 10
  `).all() as any[];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">
          Overview of business opportunities in your target markets
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <ScoreCard
          title="Total Opportunities"
          value={opportunityCount.count}
          color="blue"
        />
        <ScoreCard
          title="Top Score"
          value={topOpportunity ? Math.round(topOpportunity.composite_score) : 0}
          subtitle={topOpportunity ? topOpportunity.business_name : 'No data'}
          color="green"
        />
        <ScoreCard
          title="Signals (Last 7 Days)"
          value={recentSignalsCount.count}
          color="purple"
        />
        <ScoreCard
          title="Last Scrape"
          value={lastScrape ? new Date(lastScrape.completed_at).toLocaleDateString() : 'Never'}
          color="orange"
        />
      </div>

      {/* Top Opportunities Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Top 10 Opportunities</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rank
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Business Idea
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Market
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Composite Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Demand
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Competition
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {topOpportunities.map((opp, index) => (
                <tr key={opp.id} className="hover:bg-gray-50 cursor-pointer">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    #{index + 1}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link href={`/opportunities/${opp.id}`} className="text-sm font-medium text-blue-600 hover:text-blue-800">
                      {opp.business_name}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {opp.market === 'raleigh_durham' ? 'Raleigh-Durham' : 'Bergen County'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      opp.composite_score >= 70 ? 'bg-green-100 text-green-800' :
                      opp.composite_score >= 50 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {Math.round(opp.composite_score)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {Math.round(opp.demand_score)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      opp.competitive_density === 'low' ? 'bg-green-100 text-green-800' :
                      opp.competitive_density === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {opp.competitive_density}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                    {opp.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-gray-200">
          <Link href="/opportunities" className="text-sm font-medium text-blue-600 hover:text-blue-800">
            View all opportunities →
          </Link>
        </div>
      </div>
    </div>
  );
}
