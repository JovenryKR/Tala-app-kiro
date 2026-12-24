import React from 'react';
import CategoryCard, { CategoryCardProps } from './CategoryCard';

interface CategoryTabsProps {
  categories: CategoryCardProps[];
  selectedCategory: string | null;
  onCategorySelect: (code: string) => void;
}

export default function CategoryTabs({
  categories,
  selectedCategory,
  onCategorySelect,
}: CategoryTabsProps): JSX.Element {
  return (
    <nav
      className="bg-surface border-b border-line"
      role="tablist"
      aria-label="Service categories"
    >
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {categories.map((category) => (
            <CategoryCard
              key={category.code}
              {...category}
              isSelected={selectedCategory === category.code}
              onClick={() => onCategorySelect(category.code)}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}
