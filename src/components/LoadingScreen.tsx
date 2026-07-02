import React from 'react';

const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => (
  <div className="flex justify-center items-center min-h-screen bg-zinc-900">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#18d860] mx-auto mb-4"></div>
      <div className="text-white text-xl">{message}</div>
    </div>
  </div>
);

export default LoadingScreen;
