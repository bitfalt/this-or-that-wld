'use client';

import Link from 'next/link';

interface ProgressHeaderProps {
  progress: number;
  maxProgress: number;
  isPremium: boolean;
}

export function ProgressHeader({ progress, maxProgress, isPremium }: ProgressHeaderProps) {
  const progressText = isPremium 
    ? `${progress}/25`
    : `${Math.min(progress, 10)}/10 free`;

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 px-4 py-3 safe-area-top">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-gray-900">
          Today
        </div>
        
        <div className="text-sm font-medium text-gray-600">
          {progressText}
        </div>
        
        <Link 
          href="/stats" 
          className="text-blue-600 font-medium text-sm hover:text-blue-700 transition-colors"
        >
          Stats
        </Link>
      </div>
    </header>
  );
}