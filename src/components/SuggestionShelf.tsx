import React from 'react';

// Curated deck ideas for a Hitster night — clicking one runs the global
// search for it (Spotify's recommendations API is retired for newer apps,
// so honest suggestions are curated, not personalized).
const DECKS: { label: string; query: string; gradient: string }[] = [
  { label: '80s Hits', query: '80s hits', gradient: 'from-pink-500 to-orange-400' },
  { label: '90s Hits', query: '90s hits', gradient: 'from-purple-500 to-indigo-400' },
  { label: '2000s Hits', query: '2000s hits', gradient: 'from-sky-500 to-cyan-300' },
  { label: '2010s Hits', query: '2010s hits', gradient: 'from-emerald-500 to-lime-300' },
  { label: 'Party Classics', query: 'party classics', gradient: 'from-red-500 to-yellow-400' },
  { label: 'One Hit Wonders', query: 'one hit wonders', gradient: 'from-fuchsia-500 to-rose-400' },
];

const SuggestionShelf: React.FC<{ onPick: (query: string) => void }> = ({ onPick }) => (
  <section>
    <h2 className="text-white text-xl font-bold mb-3">Suggested game decks</h2>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {DECKS.map(({ label, query, gradient }) => (
        <button
          key={label}
          onClick={() => onPick(query)}
          className={`bg-gradient-to-br ${gradient} rounded-lg h-24 p-3 flex items-end text-left font-bold text-white shadow-lg hover:scale-105 transition transform`}
        >
          {label}
        </button>
      ))}
    </div>
  </section>
);

export default SuggestionShelf;
