'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { OpportunityWithModel } from '@/lib/types';

export default function OpportunityDetailPage() {
  const params = useParams();
  const [opportunity, setOpportunity] = useState<OpportunityWithModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchOpportunity();
    }
  }, [params.id]);

  async function fetchOpportunity() {
    try {
      const response = await fetch(`/api/opportunities/${params.id}`);
      const data = await response.json();
      if (data.opportunity) {
        setOpportunity(data.opportunity);
        setStatus(data.opportunity.status);
        setNotes(data.opportunity.notes || '');
      }
    } catch (error) {
      console.error('Error fetching opportunity:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await fetch(`/api/opportunities/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes }),
      });
      alert('Saved successfully!');
    } catch (error) {
      console.error('Error saving:', error);
      alert('Error saving changes');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (!opportunity) {
    return <div className="text-center py-12">Opportunity not found</div>;
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <Link href="/opportunities" className="text-sm text-blue-600 hover:text-blue-800 mb-4 inline-block">
          ← Back to Opportunities
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">{opportunity.business_model.name}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {opportunity.market === 'raleigh_durham' ? 'Raleigh-Durham, NC' : 'Bergen County, NJ'} •
          {' '}{opportunity.business_model.category.replace('_', ' ')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Score Breakdown */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Score Breakdown</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Composite Score</span>
                  <span className={`text-lg font-bold ${
                    opportunity.composite_score >= 70 ? 'text-green-600' :
                    opportunity.composite_score >= 50 ? 'text-yellow-600' :
                    'text-gray-600'
                  }`}>
                    {Math.round(opportunity.composite_score)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      opportunity.composite_score >= 70 ? 'bg-green-500' :
                      opportunity.composite_score >= 50 ? 'bg-yellow-500' :
                      'bg-gray-500'
                    }`}
                    style={{ width: `${opportunity.composite_score}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4">
                <div className="border-l-4 border-blue-500 pl-4">
                  <p className="text-xs text-gray-600">Demand Score</p>
                  <p className="text-2xl font-bold text-gray-900">{Math.round(opportunity.demand_score)}</p>
                  <p className="text-xs text-gray-500">{opportunity.complaint_count} signals</p>
                </div>
                <div className="border-l-4 border-purple-500 pl-4">
                  <p className="text-xs text-gray-600">TAM Score</p>
                  <p className="text-2xl font-bold text-gray-900">{Math.round(opportunity.tam_score)}</p>
                  <p className="text-xs text-gray-500">{formatCurrency(opportunity.tam_estimate)} TAM</p>
                </div>
                <div className="border-l-4 border-orange-500 pl-4">
                  <p className="text-xs text-gray-600">Competitive</p>
                  <p className="text-2xl font-bold text-gray-900">{Math.round(opportunity.competitive_score)}</p>
                  <p className="text-xs text-gray-500 capitalize">{opportunity.competitive_density} density</p>
                </div>
              </div>
            </div>
          </div>

          {/* Business Model Details */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Business Model Details</h2>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-600">Startup Cost</dt>
                <dd className="mt-1 text-sm text-gray-900">{formatCurrency(opportunity.business_model.typical_startup_cost)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Year 1 Revenue</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatCurrency(opportunity.business_model.estimated_revenue_year1_low)} - {formatCurrency(opportunity.business_model.estimated_revenue_year1_high)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Seasonality</dt>
                <dd className="mt-1 text-sm text-gray-900 capitalize">{opportunity.business_model.seasonality.replace('_', ' ')}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Category</dt>
                <dd className="mt-1 text-sm text-gray-900 capitalize">{opportunity.business_model.category.replace('_', ' ')}</dd>
              </div>
            </dl>
          </div>

          {/* Sample Complaints */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Sample Complaints</h2>
            {opportunity.sample_signal_texts && opportunity.sample_signal_texts.length > 0 ? (
              <div className="space-y-3">
                {opportunity.sample_signal_texts.map((text, index) => (
                  <div key={index} className="border-l-4 border-gray-300 pl-4 py-2">
                    <p className="text-sm text-gray-700">{text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No sample complaints available</p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status & Notes */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Status & Notes</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="new">New</option>
                  <option value="investigating">Investigating</option>
                  <option value="pursuing">Pursuing</option>
                  <option value="passed">Passed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Add your notes here..."
                />
              </div>

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

          {/* Validation Tools */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Validation Tools</h2>
            <div className="space-y-3">
              <button className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm">
                Generate Landing Page
              </button>
              <button className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 text-sm">
                Generate Reddit Outreach
              </button>
              <button className="w-full px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 text-sm">
                Generate Social Post
              </button>
            </div>
            <p className="mt-4 text-xs text-gray-500">
              Validation tools coming soon...
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
