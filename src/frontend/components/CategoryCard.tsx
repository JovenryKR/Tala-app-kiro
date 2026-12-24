import React from 'react';
import { LockIcon } from './ui/Icons';

export interface CategoryCardProps {
  code: string;
  number: number;
  name: string;
  icon?: string;
  openCount: number;
  overdueCount: number;
  isSelected: boolean;
  isRestricted?: boolean;
  onClick: () => void;
}

/**
 * Refined accessible CategoryCard matching the TUGON semantic token system.
 */
export default function CategoryCard({
  code,
  name,
  openCount,
  overdueCount,
  isSelected,
  isRestricted = false,
  onClick,
}: CategoryCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      role="tab"
      aria-selected={isSelected}
      aria-label={`${name}: ${openCount} open, ${overdueCount} overdue`}
      className={`flex flex-col items-start justify-between gap-1.5 p-3 rounded-card border text-left transition-colors min-h-[84px] ${
        isSelected
          ? 'bg-accent text-accent-ink border-accent shadow-subtle'
          : 'bg-surface hover:bg-subtle text-ink border-line'
      }`}
    >
      <div className="w-full flex items-center justify-between gap-1">
        <span className="text-2xs font-semibold tracking-wide uppercase">
          {code}
        </span>
        {isRestricted && (
          <LockIcon
            className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-accent-ink' : 'text-status-restricted'}`}
          />
        )}
      </div>
      <div className="text-xs font-medium leading-tight line-clamp-2">{name}</div>
      <div className="text-2xs font-medium tabular-nums flex items-center gap-2 mt-0.5">
        <span>{openCount} open</span>
        {overdueCount > 0 && (
          <span className={isSelected ? 'underline' : 'text-status-red'}>
            {overdueCount} overdue
          </span>
        )}
      </div>
    </button>
  );
}
