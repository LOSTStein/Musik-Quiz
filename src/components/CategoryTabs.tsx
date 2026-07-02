import React from 'react';
import { CategoryKey, PlaylistCategories } from '../hooks/usePlaylists';

export type CategorySelection = 'all' | CategoryKey;

const TABS: { key: CategorySelection; label: string }[] = [
  { key: 'all', label: 'All Playlists' },
  { key: 'featured', label: 'Featured' },
  { key: 'owned', label: 'Your Playlists' },
  { key: 'followed', label: 'Followed' },
  { key: 'collaborative', label: 'Collaborative' },
];

interface CategoryTabsProps {
  categories: PlaylistCategories;
  active: CategorySelection;
  onChange: (category: CategorySelection) => void;
}

const CategoryTabs: React.FC<CategoryTabsProps> = ({ categories, active, onChange }) => {
  const getCount = (key: CategorySelection): number =>
    key === 'all'
      ? Object.values(categories).reduce((sum, items) => sum + items.length, 0)
      : categories[key].length;

  return (
    <div className="mb-6 border-b border-gray-700">
      <div className="flex overflow-x-auto">
        {TABS.filter(({ key }) => key === 'all' || getCount(key) > 0).map(({ key, label }) => (
          <button
            key={key}
            className={`px-4 py-2 font-medium whitespace-nowrap ${
              active === key
                ? 'text-[#18d860] border-b-2 border-[#18d860]'
                : 'text-gray-400 hover:text-white'
            }`}
            onClick={() => onChange(key)}
          >
            {label} ({getCount(key)})
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategoryTabs;
