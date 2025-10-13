'use client';

import { Aggregate } from '@/lib/types';
import { formatPercent } from '@/lib/format';

interface ResultOverlayProps {
  aggregate: Aggregate;
  userChoice: 'A' | 'B';
  optionA: string;
  optionB: string;
  onNext: () => void;
}

export function ResultOverlay({ aggregate, userChoice, optionA, optionB, onNext }: ResultOverlayProps) {
  const total = aggregate.countA + aggregate.countB;
  const percentA = formatPercent(total > 0 ? aggregate.countA / total : 0);
  const percentB = formatPercent(total > 0 ? aggregate.countB / total : 0);

  return (
    <div className="absolute inset-0 flex flex-col">
      {/* Blue half with percentage overlay */}
      <div className="flex-1 bg-blue-600 bg-opacity-90 flex items-center justify-center p-6 relative">
        <div className="text-center">
          <div className="text-white text-2xl md:text-3xl font-bold leading-tight mb-4">
            {optionA}
          </div>
          <div className="text-white text-4xl md:text-5xl font-bold">
            {percentA}
          </div>
          {userChoice === 'A' && (
            <div className="text-white text-sm mt-2 opacity-75">
              Your choice
            </div>
          )}
        </div>
      </div>

      {/* Red half with percentage overlay */}
      <div className="flex-1 bg-red-600 bg-opacity-90 flex items-center justify-center p-6 relative">
        <div className="text-center">
          <div className="text-white text-2xl md:text-3xl font-bold leading-tight mb-4">
            {optionB}
          </div>
          <div className="text-white text-4xl md:text-5xl font-bold">
            {percentB}
          </div>
          {userChoice === 'B' && (
            <div className="text-white text-sm mt-2 opacity-75">
              Your choice
            </div>
          )}
        </div>
      </div>

      {/* Next button */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10">
        <button
          onClick={onNext}
          className="bg-white text-gray-900 px-8 py-3 rounded-full font-semibold shadow-xl hover:bg-gray-50 transition-colors min-w-[120px] border-2 border-gray-200"
        >
          Next
        </button>
      </div>
    </div>
  );
}