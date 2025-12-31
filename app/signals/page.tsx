'use client';

import { useState, useEffect } from 'react';
import { Signal } from '@/lib/types';

export default function SignalsPage() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [marketFilter, setMarketFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [showManualForm, setShowManualForm] = useState(false);

  // Manual input form
  const [market, setMarket] = useState<'raleigh_durham' | 'bergen_county'>('raleigh_durham');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchSignals();
  }, [marketFilter, sourceFilter]);

  async function fetchSignals() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (marketFilter !== 'all') params.append('market', marketFilter);
      if (sourceFilter !== 'all') params.append('source', sourceFilter);
      params.append('limit', '50');

      const response = await fetch(`/api/signals?${params}`);
      const data = await response.json();
      setSignals(data.signals || []);
    } catch (error) {
      console.error('Error fetching signals:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ market, body }),
      });

      if (response.ok) {
        setBody('');
        setShowManualForm(false);
        fetchSignals(); // Refresh the list
        alert('Signal added successfully!');
      } else {
        alert('Error adding signal');
      }
    } catch (error) {
      console.error('Error submitting signal:', error);
      alert('Error adding signal');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Demand Signals</h1>
          <p className="mt-2 text-sm text-gray-600">
            Raw complaints and pain points from various sources
          </p>
        </div>
        <button
          onClick={() => setShowManualForm(!showManualForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          {showManualForm ? 'Hide Form' : '+ Add Manual Signal'}
        </button>
      </div>

      {/* Manual Input Form */}
      {showManualForm && (
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Add Manual Signal</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Market
              </label>
              <select
                value={market}
                onChange={(e) => setMarket(e.target.value as 'raleigh_durham' | 'bergen_county')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="raleigh_durham">Raleigh-Durham, NC</option>
                <option value="bergen_county">Bergen County, NJ</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Complaint / Observation
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Paste text from Nextdoor, Facebook, or other sources..."
                required
              />
            </div>

            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                {submitting ? 'Adding...' : 'Add Signal'}
              </button>
              <button
                type="button"
                onClick={() => setShowManualForm(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Market
            </label>
            <select
              value={marketFilter}
              onChange={(e) => setMarketFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Markets</option>
              <option value="raleigh_durham">Raleigh-Durham</option>
              <option value="bergen_county">Bergen County</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Source
            </label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Sources</option>
              <option value="reddit">Reddit</option>
              <option value="google">Google Reviews</option>
              <option value="yelp">Yelp Reviews</option>
              <option value="nextdoor_manual">Nextdoor (Manual)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setMarketFilter('all');
                setSourceFilter('all');
              }}
              className="w-full px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Signals Feed */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-600">Loading signals...</p>
        </div>
      ) : signals.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600">No signals found. Try running a scrape or adding manual signals.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {signals.map((signal) => (
            <div key={signal.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start mb-3">
                <div className="flex space-x-3">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded ${
                    signal.source === 'reddit' ? 'bg-orange-100 text-orange-800' :
                    signal.source === 'google' ? 'bg-blue-100 text-blue-800' :
                    signal.source === 'yelp' ? 'bg-red-100 text-red-800' :
                    'bg-purple-100 text-purple-800'
                  }`}>
                    {signal.source}
                  </span>
                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded bg-gray-100 text-gray-800">
                    {signal.market === 'raleigh_durham' ? 'Raleigh-Durham' : 'Bergen County'}
                  </span>
                  {signal.category && (
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded bg-green-100 text-green-800">
                      {signal.category.replace('_', ' ')}
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  {signal.created_at ? new Date(signal.created_at).toLocaleDateString() : 'Unknown date'}
                </div>
              </div>

              {signal.title && (
                <h3 className="font-semibold text-gray-900 mb-2">{signal.title}</h3>
              )}

              <p className="text-gray-700 text-sm mb-3">{signal.body}</p>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex space-x-4">
                  {signal.author && <span>by {signal.author}</span>}
                  {signal.upvotes !== undefined && <span>↑ {signal.upvotes}</span>}
                  {signal.comments_count !== undefined && <span>💬 {signal.comments_count}</span>}
                </div>
                {signal.post_url && (
                  <a
                    href={signal.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800"
                  >
                    View source →
                  </a>
                )}
              </div>

              {(signal.sentiment_score || signal.urgency_score) && (
                <div className="mt-3 pt-3 border-t border-gray-200 flex space-x-4 text-xs">
                  {signal.sentiment_score !== undefined && (
                    <span>Sentiment: {(signal.sentiment_score * 100).toFixed(0)}%</span>
                  )}
                  {signal.urgency_score !== undefined && (
                    <span>Urgency: {(signal.urgency_score * 100).toFixed(0)}%</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 text-sm text-gray-600">
        Showing {signals.length} signals
      </div>
    </div>
  );
}
