import React from 'react';
import CategoryCard, { CategoryCardProps } from './CategoryCard';

interface CategoryTabsProps {
  categories: CategoryCardProps[];
  selectedCategory: string | null;
  onCategorySelect: (code: string) => void;
}

/**
 * Tab bar with 8 category cards (W1-W7 + Task Tracker)
 * Responsive: grid on mobile, flex row on desktop
 */
export default function CategoryTabs({
  categories,
  selectedCategory,
  onCategorySelect,
}: CategoryTabsProps): JSX.Element {
  return (
    <nav
      className="bg-white border-b border-gray-200 sticky top-24 z-40"
      role="tablist"
      aria-label="Service categories"
    >
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="grid grid-cols-4 md:grid-cols-8 gap-2 md:gap-3 auto-rows-min">
          {categories.map((category) => (
            <div
              key={category.code}
              className="flex flex-col"
              role="presentation"
            >
              <CategoryCard
                {...category}
                isSelected={selectedCategory === category.code}
                onClick={() => onCategorySelect(category.code)}
              />
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}
