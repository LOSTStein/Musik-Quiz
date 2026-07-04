import React from 'react';

const STEPS = [
  { n: '1', title: 'Pick a deck', text: 'Choose a playlist, an album or your Liked Songs.' },
  { n: '2', title: 'Listen & guess', text: 'Press play and guess the year, artist and title.' },
  { n: '3', title: 'Flip the card', text: 'Reveal the cover to check your answer.' },
];

const HowToPlay: React.FC = () => (
  <section className="bg-[#181818] rounded-lg p-6">
    <h2 className="text-white text-xl font-bold mb-4">How to play</h2>
    <div className="grid sm:grid-cols-3 gap-4">
      {STEPS.map(({ n, title, text }) => (
        <div key={n} className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-[#18d860] text-black font-bold flex items-center justify-center shrink-0">
            {n}
          </div>
          <div>
            <p className="text-white font-semibold">{title}</p>
            <p className="text-gray-400 text-sm">{text}</p>
          </div>
        </div>
      ))}
    </div>
  </section>
);

export default HowToPlay;
