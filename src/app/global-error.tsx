'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error('FLAME For You global error boundary:', error);
  }, [error]);

  const handleHardReload = () => {
    try {
      window.localStorage.removeItem('flame_fomo_user_profile');
      window.localStorage.removeItem('flame_pending_oauth_signin');
    } catch {
      // Ignore storage errors
    }
    window.location.href = '/';
  };

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-[#0d0a11] text-white px-4 font-sans">
        <div className="w-full max-w-md bg-[#16131d] border border-white/10 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
          <h2 className="text-2xl font-bold">FLAME For You recovered from a temporary error</h2>
          <p className="text-sm text-neutral-400">
            Click below to refresh your campus view safely.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => retry()}
              className="px-5 py-2.5 rounded-full bg-[#ff2d55] text-white text-sm font-bold cursor-pointer"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={handleHardReload}
              className="px-5 py-2.5 rounded-full bg-white/10 text-neutral-200 text-sm font-semibold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
