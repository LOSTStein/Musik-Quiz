import React from 'react';
import { SortOrder } from '../utils/sort';

interface SortControlsProps {
  sortOrder: SortOrder;
  onChange: (order: SortOrder) => void;
  ownerLabel: string;
}

const SortControls: React.FC<SortControlsProps> = ({ sortOrder, onChange, ownerLabel }) => {
  const options: { key: SortOrder; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'tracks', label: 'Tracks' },
    { key: 'owner', label: ownerLabel },
  ];

  return (
    <div className="flex items-center space-x-2">
      <span className="text-white whitespace-nowrap">Sort by:</span>
      <div className="bg-gray-800 rounded-lg p-1">
        {options.map(({ key, label }) => (
          <button
            key={key}
            className={`px-3 py-1 rounded-md transition ${
              sortOrder === key ? 'bg-[#18d860] text-white' : 'text-gray-300 hover:bg-gray-700'
            }`}
            onClick={() => onChange(key)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SortControls;
