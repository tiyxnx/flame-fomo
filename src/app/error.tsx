'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCcw, RefreshCw } from 'lucide-react';

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error('FLAME For You runtime error boundary:', error);
  }, [error]);

  const handleResetSession = () => {
    try {
      window.localStorage.removeItem('flame_fomo_user_profile');
      window.localStorage.removeItem('flame_pending_oauth_signin');
    } catch {
      // Ignore storage errors
    }
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0d0a11] text-white px-4 py-12 text-center select-none">
      <div className="w-full max-w-md bg-[#16131d] border border-white/10 rounded-3xl p-8 shadow-2xl space-y-5">
        <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="font-editorial text-2xl font-bold text-white">
            Something went wrong
          </h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            An unexpected display issue occurred. You can retry immediately without losing your FLAME For You plan.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => retry()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-gradient-to-r from-[#ff2d55] to-[#e11d48] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg hover:brightness-110 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <button
            type="button"
            onClick={handleResetSession}
            className="w-full sm:w-auto px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reload Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
