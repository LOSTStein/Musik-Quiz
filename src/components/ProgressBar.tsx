import React from 'react';

/**
 * Read-only playback progress. Deliberately no time labels: the song length
 * would be a recognizable fingerprint before the reveal.
 */
const ProgressBar: React.FC<{ positionMs: number; durationMs: number }> = ({
  positionMs,
  durationMs,
}) => {
  const percent = durationMs > 0 ? Math.min(100, (positionMs / durationMs) * 100) : 0;

  return (
    <div className="w-full max-w-md mx-auto mt-4 px-4">
      <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
        {/* Width transition smooths the 500ms position ticks into a steady crawl */}
        <div
          className="h-full rounded-full bg-[#18d860] transition-[width] duration-500 ease-linear"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
