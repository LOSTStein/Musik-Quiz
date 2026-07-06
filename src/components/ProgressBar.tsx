import React from 'react';
import { formatMs } from '../utils/time';

/** Read-only playback progress: elapsed time, filled bar, total length. */
const ProgressBar: React.FC<{ positionMs: number; durationMs: number }> = ({
  positionMs,
  durationMs,
}) => {
  const percent = durationMs > 0 ? Math.min(100, (positionMs / durationMs) * 100) : 0;

  return (
    <div className="flex items-center gap-3 w-full max-w-md mx-auto mt-4 px-4">
      <span className="text-gray-400 text-xs tabular-nums w-10 text-right">
        {formatMs(positionMs)}
      </span>
      <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
        {/* Width transition smooths the 500ms position ticks into a steady crawl */}
        <div
          className="h-full rounded-full bg-[#18d860] transition-[width] duration-500 ease-linear"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-gray-400 text-xs tabular-nums w-10">{formatMs(durationMs)}</span>
    </div>
  );
};

export default ProgressBar;
