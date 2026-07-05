import React from 'react';

const STEPS = [
  { n: '1', title: 'Pick a deck', text: 'Choose a playlist, an album or your Liked Songs.' },
  { n: '2', title: 'Listen', text: 'Press play and listen.' },
  { n: '3', title: 'Guess', text: 'Guess the release year and place it on a timeline.' },
  {
    n: '4',
    title: 'Flip the card',
    text:
      'Reveal the cover to check your answer. If you are correct, add the song to your ' +
      'timeline — if not, it stays off.',
  },
];

const COIN_RULES = [
  {
    icon: '🪙',
    title: 'Bet on the song',
    text:
      "If it's your turn and you know the artist and the name of the song being played, you can bet one coin. " +
      "If you're right, you get another one. If you're wrong, you lose the coin.",
  },
  {
    icon: '⚔️',
    title: 'Challenge a guess',
    text:
      "If your opponent guesses a year that you think is wrong, you can bet a coin and place " +
      "that year on your own timeline. If your opponent is wrong and you're right, you win " +
      "the song. You can keep it in your timeline. But if your opponent is right, you lose your coin either way.",
  },
];

const HowToPlay: React.FC = () => (
  <section className="bg-[#181818] rounded-lg p-6">
    <h2 className="text-white text-xl font-bold mb-2">How to play</h2>

    {/* The goal */}
    <p className="text-gray-300 mb-2">
      Build a timeline with the songs you guess. Players take turns —{' '}
      <span className="text-[#18d860] font-semibold">
        the first with ten songs on their timeline wins.
      </span>
    </p>
    <p className="text-gray-400 text-sm mb-6">
      Tip: turn on <span className="text-white font-medium">Game Mode</span> inside a deck and the
      app tracks timelines and coins for two teams — no physical cards needed.
    </p>

    {/* One round, step by step — a vertical numbered list keeps every rule
        aligned with its bullet at any screen width */}
    <div className="space-y-4 mb-6">
      {STEPS.map(({ n, title, text }) => (
        <div key={n} className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-[#18d860] text-black font-bold flex items-center justify-center shrink-0">
            {n}
          </div>
          <div className="min-w-0">
            <p className="text-white font-semibold">{title}</p>
            <p className="text-gray-400 text-sm">{text}</p>
          </div>
        </div>
      ))}
    </div>

    {/* Betting rules */}
    <h3 className="text-white font-semibold mb-1">Betting with coins</h3>
    <p className="text-gray-400 text-sm mb-3">You start the game with two coins.</p>
    <div className="grid sm:grid-cols-2 gap-4">
      {COIN_RULES.map(({ icon, title, text }) => (
        <div key={title} className="bg-[#242424] rounded-lg p-4">
          <p className="text-white font-semibold mb-1">
            <span className="mr-2">{icon}</span>
            {title}
          </p>
          <p className="text-gray-400 text-sm">{text}</p>
        </div>
      ))}
    </div>
  </section>
);

export default HowToPlay;
