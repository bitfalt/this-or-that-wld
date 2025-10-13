'use client';

import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Question } from '@/lib/types';
import { formatPercent } from '@/lib/format';

interface StatsListProps {
  questions: Question[];
}

export function StatsList({ questions }: StatsListProps) {
  // Get live aggregates for all questions
  const allAggregates = useQuery(api.questions.getAllAggregatesToday) || {};

  return (
    <div className="space-y-3">
      {questions.map((question, index) => {
        const aggregate = allAggregates[question.id] || { countA: 0, countB: 0 };
        const total = aggregate.countA + aggregate.countB;
        const percentA = total > 0 ? Math.round((aggregate.countA / total) * 100) : 0;
        const percentB = total > 0 ? Math.round((aggregate.countB / total) * 100) : 0;

        return (
          <div key={question.id} className="bg-white rounded-lg shadow-sm border p-4">
            <div className="mb-3">
              <div className="text-sm font-medium text-gray-500 mb-1">
                Question {index + 1}
              </div>
              <div className="text-sm text-gray-700">
                {question.text}
              </div>
            </div>

            <div className="space-y-3">
              {/* Option A */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{question.optionA}</span>
                  <span className="font-medium text-blue-600">{percentA}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${percentA}%` }}
                  />
                </div>
              </div>

              {/* Option B */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{question.optionB}</span>
                  <span className="font-medium text-red-600">{percentB}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-red-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${percentB}%` }}
                  />
                </div>
              </div>
            </div>

            {total > 0 && (
              <div className="text-xs text-gray-500 mt-2">
                {total} vote{total !== 1 ? 's' : ''}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}