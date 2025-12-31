'use client';

import { useState } from 'react';

export default function SettingsPage() {
  const [triggering, setTriggering] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function triggerScrape() {
    setTriggering(true);
    setResult(null);

    try {
      const response = await fetch('/api/scrape', {
        method: 'POST',
      });

      const data = await response.json();
      setResult(data);

      if (data.success) {
        alert('Scrape completed successfully!');
      } else {
        alert('Scrape failed: ' + data.error);
      }
    } catch (error) {
      console.error('Error triggering scrape:', error);
      alert('Error triggering scrape');
    } finally {
      setTriggering(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="mt-2 text-sm text-gray-600">
          Manage your business finder configuration
        </p>
      </div>

      <div className="space-y-6">
        {/* Manual Scrape Trigger */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Manual Data Refresh</h2>
          <p className="text-sm text-gray-600 mb-4">
            Trigger a manual scrape of Reddit and other data sources. This process may take several minutes.
          </p>

          <button
            onClick={triggerScrape}
            disabled={triggering}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
          >
            {triggering ? 'Scraping... (this may take a few minutes)' : 'Trigger Manual Scrape'}
          </button>

          {result && (
            <div className={`mt-4 p-4 rounded-md ${result.success ? 'bg-green-50' : 'bg-red-50'}`}>
              <h3 className="font-semibold mb-2">{result.success ? 'Success!' : 'Error'}</h3>
              {result.success ? (
                <div className="text-sm space-y-1">
                  <p>Signals collected: {result.signalsCollected}</p>
                  <p>Opportunities updated: {result.opportunitiesUpdated}</p>
                  <p>Duration: {(result.duration / 1000).toFixed(1)}s</p>
                </div>
              ) : (
                <p className="text-sm text-red-700">{result.error}</p>
              )}
            </div>
          )}
        </div>

        {/* Environment Variables Info */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Environment Variables</h2>
          <p className="text-sm text-gray-600 mb-4">
            Configure these environment variables in Vercel:
          </p>

          <div className="bg-gray-50 rounded p-4 font-mono text-xs space-y-2">
            <div>REDDIT_CLIENT_ID=your_client_id</div>
            <div>REDDIT_CLIENT_SECRET=your_client_secret</div>
            <div>REDDIT_USERNAME=your_username</div>
            <div>REDDIT_PASSWORD=your_password</div>
            <div className="mt-3 pt-3 border-t border-gray-300">OPENAI_API_KEY=your_openai_key</div>
            <div className="mt-3 pt-3 border-t border-gray-300">DATABASE_PATH=/tmp/business-finder.db (optional)</div>
          </div>
        </div>

        {/* About */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">About</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-medium text-gray-700">Version</dt>
              <dd className="text-gray-600">1.0.0</dd>
            </div>
            <div>
              <dt className="font-medium text-gray-700">Target Markets</dt>
              <dd className="text-gray-600">Raleigh-Durham, NC • Bergen County, NJ</dd>
            </div>
            <div>
              <dt className="font-medium text-gray-700">Business Models</dt>
              <dd className="text-gray-600">15 pre-loaded service businesses</dd>
            </div>
            <div>
              <dt className="font-medium text-gray-700">Scraping Schedule</dt>
              <dd className="text-gray-600">Weekly via Vercel Cron (Sundays at 2am ET)</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
