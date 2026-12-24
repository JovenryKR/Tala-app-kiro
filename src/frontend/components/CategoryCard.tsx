import React from 'react';

export interface CategoryCardProps {
  code: string;
  number: number;
  name: string;
  icon: string; // emoji or icon name
  openCount: number;
  overdueCount: number;
  isSelected: boolean;
  isRestricted?: boolean;
  onClick: () => void;
}

/**
 * Category card for W1-W7 services and Task Tracker
 * Shows open/overdue counts and selection state
 */
export default function CategoryCard({
  code,
  number,
  name,
  icon,
  openCount,
  overdueCount,
  isSelected,
  isRestricted = false,
  onClick,
}: CategoryCardProps): JSX.Element {
  const isTaskTracker = code === 'tracker';
  const bgColor = isSelected
    ? 'bg-tugon-rose text-white'
    : isTaskTracker
      ? 'bg-tugon-mint-bg hover:bg-tugon-mint/10 text-gray-900'
      : 'bg-tugon-pink hover:bg-pink-200 text-gray-900';

  return (
    <button
      onClick={onClick}
      className={`
        flex flex-col items-center justify-center gap-2 p-3 md:p-4
        rounded-2xl border-2 ${isSelected ? 'border-tugon-rose' : 'border-transparent'}
        transition-all duration-200 hover:shadow-lg
        ${bgColor}
        min-h-32 md:min-h-24 aspect-square md:aspect-auto
        focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-tugon-rose
      `}
      role="tab"
      aria-selected={isSelected}
      aria-label={`${name}: ${openCount} open, ${overdueCount} overdue`}
      title={isRestricted ? 'Restricted Access' : undefined}
    >
      <div className="text-4xl md:text-3xl">{icon}</div>

      {/* Card number */}
      <div className="font-black text-2xl md:text-xl leading-tight">{number}</div>

      {/* Service name */}
      <div className="font-semibold text-sm md:text-xs text-center leading-tight line-clamp-2">
        {name}
        {isRestricted && <span className="block text-xs opacity-75">🔒 Restricted</span>}
      </div>

      {/* Counts */}
      <div className="text-xs md:text-xs font-semibold mt-1 text-center">
        <div>{openCount} open</div>
        {overdueCount > 0 && <div className="text-status-red">{overdueCount} overdue</div>}
      </div>
    </button>
  );
}
