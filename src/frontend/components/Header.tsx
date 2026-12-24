import React from 'react';

interface HeaderProps {
  user: {
    fullName: string;
    office: string;
    roles: string[];
  };
  asOfDate: Date;
  onLogout: () => void;
}

export default function Header({ user, asOfDate, onLogout }: HeaderProps): JSX.Element {
  const dateStr = asOfDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header
      className="bg-gradient-to-r from-white to-pink-50 border-b-2 border-pink-200 sticky top-0 z-50"
      role="banner"
    >
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Brand */}
          <div className="border-l-4 border-tugon-rose pl-4">
            <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight">
              TUGON
            </h1>
            <p className="text-sm md:text-base font-semibold text-gray-600 mt-1">
              Legal Services Monitoring Dashboard
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            {/* As of date selector */}
            <div className="bg-white rounded-lg px-4 py-2 shadow-sm border border-gray-200">
              <label htmlFor="as-of-date" className="block text-xs font-medium text-gray-600 mb-1">
                As of
              </label>
              <input
                id="as-of-date"
                type="date"
                defaultValue={asOfDate.toISOString().split('T')[0]}
                className="text-sm font-semibold text-gray-900 border-0 focus:ring-2 focus:ring-tugon-rose"
                aria-label="View cases as of this date"
              />
            </div>

            {/* User menu */}
            <div className="bg-white rounded-lg px-4 py-2 shadow-sm border border-gray-200">
              <div className="text-xs font-medium text-gray-600">
                {user.fullName}
                <span className="block text-gray-500">{user.office}</span>
              </div>
              <div className="text-xs font-semibold text-tugon-rose mt-1">
                {user.roles.join(', ')}
              </div>
            </div>

            {/* Logout button */}
            <button
              onClick={onLogout}
              className="px-4 py-2 bg-tugon-rose text-white rounded-lg font-semibold hover:opacity-90 transition-opacity"
              aria-label="Sign out"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
