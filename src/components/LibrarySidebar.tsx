import React, { useState } from 'react';
import { PlaylistCategories } from '../hooks/usePlaylists';
import { CollectionItem } from '../types/spotify';
import { sortItems } from '../utils/sort';
import LibraryRow from './LibraryRow';

type LibraryFilter = 'all' | 'owned' | 'followed' | 'collaborative';

const CHIPS: { key: LibraryFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'owned', label: 'Yours' },
  { key: 'followed', label: 'Followed' },
  { key: 'collaborative', label: 'Collab' },
];

interface LibrarySidebarProps {
  categories: PlaylistCategories;
  loading: boolean;
}

const LibrarySidebar: React.FC<LibrarySidebarProps> = ({ categories, loading }) => {
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [nameFilter, setNameFilter] = useState<string>('');

  // Liked Songs (featured) stays pinned on top, the rest is alphabetical
  const pinned = filter === 'all' || filter === 'owned' ? categories.featured : [];
  const rest =
    filter === 'all'
      ? [...categories.owned, ...categories.followed, ...categories.collaborative]
      : categories[filter];

  let items: CollectionItem[] = [...pinned, ...sortItems(rest, 'name')];

  const query = nameFilter.trim().toLowerCase();
  if (query) {
    items = items.filter((item) => item.name.toLowerCase().includes(query));
  }

  const chipVisible = (key: LibraryFilter) => key === 'all' || categories[key].length > 0;

  return (
    <aside className="bg-black w-full h-full px-3 py-4 flex flex-col gap-3 text-left">
      <h2 className="text-white font-bold text-lg px-2">Your Library</h2>

      <div className="flex flex-wrap gap-2 px-2">
        {CHIPS.filter(({ key }) => chipVisible(key)).map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition ${
              filter === key ? 'bg-[#18d860] text-black' : 'bg-[#242424] text-white hover:bg-[#333]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <input
        type="text"
        value={nameFilter}
        onChange={(e) => setNameFilter(e.target.value)}
        placeholder="Filter your library…"
        className="mx-2 bg-[#242424] rounded-md px-3 py-1.5 text-sm text-white placeholder:text-gray-500 focus:outline-hidden focus:ring-1 focus:ring-[#18d860]"
      />

      <div className="overflow-y-auto flex-1 flex flex-col gap-1 pr-1">
        {loading ? (
          Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 px-2 py-2 animate-pulse">
              <div className="w-12 h-12 rounded-sm bg-[#282828] shrink-0"></div>
              <div className="flex-1">
                <div className="h-3 bg-[#282828] rounded-sm w-3/4 mb-2"></div>
                <div className="h-2 bg-[#282828] rounded-sm w-1/2"></div>
              </div>
            </div>
          ))
        ) : items.length > 0 ? (
          items.map((item) => <LibraryRow key={`${item.type}-${item.id}`} item={item} />)
        ) : (
          <p className="text-gray-500 text-sm px-2 py-4">
            {query ? 'Nothing matches your filter.' : 'No playlists here yet.'}
          </p>
        )}
      </div>
    </aside>
  );
};

export default LibrarySidebar;
