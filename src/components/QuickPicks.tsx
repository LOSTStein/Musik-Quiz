import React from 'react';
import { Link } from 'react-router-dom';
import { CollectionItem } from '../types/spotify';
import { getItemRoute } from './PlaylistGrid';

/** Spotify-style wide tiles for the most relevant collections. */
const QuickPicks: React.FC<{ items: CollectionItem[] }> = ({ items }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
    {items.map((item) => (
      <Link
        key={`${item.type}-${item.id}`}
        to={getItemRoute(item)}
        className="flex items-center bg-[#181818] hover:bg-[#282828] rounded-lg overflow-hidden transition h-16"
      >
        {item.images[0] ? (
          <img src={item.images[0].url} alt="" className="w-16 h-16 object-cover shrink-0" />
        ) : (
          <div className="w-16 h-16 bg-[#282828] flex items-center justify-center text-xl shrink-0">🎵</div>
        )}
        <span className="text-white font-semibold text-sm px-4 truncate">{item.name}</span>
      </Link>
    ))}
  </div>
);

export default QuickPicks;
