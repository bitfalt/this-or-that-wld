'use client';

import { Question } from '@/lib/types';

interface QuestionViewportProps {
  question: Question;
  onAnswer: (choice: 'A' | 'B') => void;
  disabled?: boolean;
}

export function QuestionViewport({ question, onAnswer, disabled = false }: QuestionViewportProps) {
  return (
    <div className="flex-1 flex flex-col">
      {/* Blue half - Option A */}
      <button
        className="flex-1 bg-blue-600 flex items-center justify-center p-6 disabled:opacity-75 transition-opacity"
        onClick={() => onAnswer('A')}
        disabled={disabled}
        style={{ minHeight: '50vh' }}
      >
        <div className="text-center">
          <div className="text-white text-2xl md:text-3xl font-bold leading-tight">
            {question.optionA}
          </div>
        </div>
      </button>

      {/* Red half - Option B */}
      <button
        className="flex-1 bg-red-600 flex items-center justify-center p-6 disabled:opacity-75 transition-opacity"
        onClick={() => onAnswer('B')}
        disabled={disabled}
        style={{ minHeight: '50vh' }}
      >
        <div className="text-center">
          <div className="text-white text-2xl md:text-3xl font-bold leading-tight">
            {question.optionB}
          </div>
        </div>
      </button>
    </div>
  );
}