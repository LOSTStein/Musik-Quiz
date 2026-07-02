import { CollectionItem } from '../types/spotify';

export type SortOrder = 'name' | 'tracks' | 'owner';

/** Returns a sorted copy — never mutates the input (it may be React state). */
export const sortItems = (items: CollectionItem[], order: SortOrder): CollectionItem[] =>
  [...items].sort((a, b) => {
    switch (order) {
      case 'tracks':
        return b.trackCount - a.trackCount;
      case 'owner':
        return a.ownerName.localeCompare(b.ownerName);
      case 'name':
      default:
        return a.name.localeCompare(b.name);
    }
  });
