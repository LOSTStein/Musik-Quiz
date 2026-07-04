import React from 'react';
import { Link } from 'react-router-dom';
import { CollectionItem } from '../types/spotify';

export const getItemRoute = (item: CollectionItem): string => {
  switch (item.type) {
    case 'liked':
      return '/liked-songs';
    case 'album':
      return `/album/${item.id}`;
    default:
      return `/playlist/${item.id}`;
  }
};

const AlbumBadge: React.FC = () => (
  <div className="absolute top-2 left-2 bg-blue-500 text-white rounded-full p-1">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 2a8 8 0 100 16 8 8 0 000-16zM8 8a1 1 0 112 0v4a1 1 0 11-2 0V8zm4-1a1 1 0 100 2v3a1 1 0 100 2 3 3 0 003-3V9a5 5 0 00-3-4.6z" />
    </svg>
  </div>
);

const CollaborativeBadge: React.FC = () => (
  <div className="absolute top-2 right-2 bg-purple-500 text-white rounded-full p-1">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
    </svg>
  </div>
);

const PlaylistGrid: React.FC<{ items: CollectionItem[] }> = ({ items }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
    {items.map((item) => (
      <Link
        to={getItemRoute(item)}
        key={`${item.type}-${item.id}`}
        className="bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition duration-200 shadow-lg"
      >
        <div className="aspect-w-1 aspect-h-1">
          {item.images[0] ? (
            <img src={item.images[0].url} alt={item.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gray-700 flex items-center justify-center text-4xl">
              {item.type === 'album' ? '💿' : '🎵'}
            </div>
          )}
          {item.type === 'album' && <AlbumBadge />}
          {item.collaborative && <CollaborativeBadge />}
        </div>
        <div className="p-4">
          <h3 className="font-bold text-white truncate">{item.name}</h3>
          <p className="text-gray-400 text-sm">{item.trackCount} tracks</p>
          <p className="text-gray-500 text-xs mt-1">
            {item.isOwned && item.type !== 'album' ? 'Your playlist' : `By ${item.ownerName}`}
          </p>
        </div>
      </Link>
    ))}
  </div>
);

export default PlaylistGrid;
