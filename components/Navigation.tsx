import Link from 'next/link';

export default function Navigation() {
  return (
    <nav className="bg-gray-800 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-xl font-bold">
              Business Opportunity Finder
            </Link>
          </div>
          <div className="flex space-x-4">
            <Link
              href="/"
              className="px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
            >
              Dashboard
            </Link>
            <Link
              href="/opportunities"
              className="px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
            >
              Opportunities
            </Link>
            <Link
              href="/signals"
              className="px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
            >
              Signals
            </Link>
            <Link
              href="/trends"
              className="px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
            >
              Trends
            </Link>
            <Link
              href="/settings"
              className="px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
            >
              Settings
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
