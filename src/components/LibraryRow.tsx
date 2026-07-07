import React from 'react';
import { Link } from 'react-router-dom';
import { CollectionItem } from '../types/spotify';
import { getItemRoute } from './PlaylistGrid';

const LibraryRow: React.FC<{ item: CollectionItem }> = ({ item }) => (
  <Link
    to={getItemRoute(item)}
    className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-[#282828] transition"
  >
    {item.images[0] ? (
      <img src={item.images[0].url} alt="" className="w-12 h-12 rounded-sm object-cover shrink-0" />
    ) : (
      <div className="w-12 h-12 rounded-sm bg-[#282828] flex items-center justify-center text-lg shrink-0">
        {item.type === 'liked' ? '💚' : '🎵'}
      </div>
    )}
    <div className="min-w-0">
      <p className="text-white text-sm font-medium truncate">{item.name}</p>
      <p className="text-gray-400 text-xs truncate">
        {item.isOwned ? 'You' : item.ownerName} · {item.trackCount} tracks
      </p>
    </div>
  </Link>
);

export default LibraryRow;
