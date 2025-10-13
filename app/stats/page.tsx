'use client';

import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { StatsList } from '@/components/StatsList';
import { useAuthStore } from '../../store/auth';
import { useWorldcoinAuth } from '../../hooks/useWorldcoinAuth';
import Link from 'next/link';
import { useMemo } from 'react';

export default function StatsPage() {
  // Get authenticated user
  const { user, isAuthenticated } = useAuthStore();
  const { signInWithWorldcoin, isLoading: isSigningIn, error: authError } = useWorldcoinAuth();
  
  // Get today's questions and progress
  const todaySet = useQuery(api.questions.getTodaySet, 
    user?.walletAddress ? { userId: user.walletAddress } : 'skip'
  );
  const progress = useQuery(api.questions.getProgress, 
    user?.walletAddress ? { userId: user.walletAddress } : 'skip'
  );
  const entitlement = useQuery(api.questions.getEntitlement, 
    user?.walletAddress ? { userId: user.walletAddress } : 'skip'
  );
  
  // Convex mutations
  const claimPremium = useMutation(api.questions.claimPremium);

  // Authentication check - immediately prompt for WorldApp sign-in
  if (!isAuthenticated || !user?.walletAddress) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full text-center">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              This or That Stats
            </h1>
            <p className="text-gray-600 text-sm">
              View live results from today's questions
            </p>
          </div>

          <div className="mb-6">
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">📊</span>
            </div>
            <p className="text-gray-700 mb-4">
              See how everyone voted on today's questions!
            </p>
          </div>

          <button
            onClick={signInWithWorldcoin}
            disabled={isSigningIn}
            className="w-full bg-black text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mb-4"
          >
            {isSigningIn ? 'Signing in...' : 'Sign in with World ID'}
          </button>

          {authError && (
            <div className="text-red-600 text-sm mb-4">
              {authError}
            </div>
          )}

          <div className="mt-4">
            <Link 
              href="/"
              className="text-blue-600 text-sm hover:text-blue-700 transition-colors"
            >
              ← Back to Questions
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!todaySet || !progress || !entitlement) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading stats...</p>
        </div>
      </div>
    );
  }

  // Calculate stats data
  const statsData = useMemo(() => {
    const isPremium = entitlement.premiumEntitled;
    const allQuestions = [...todaySet.free, ...todaySet.premium];
    
    // Filter to only show answered questions
    const answeredQuestions = allQuestions.filter(q => q && progress.answeredIds.includes(q.id));
    
    const answeredCountFree = todaySet.free.filter(q => q && progress.answeredIds.includes(q.id)).length;
    const answeredCountPremium = todaySet.premium.filter(q => q && progress.answeredIds.includes(q.id)).length;
    
    const showPaymentPrompt = answeredCountFree >= 10 && !isPremium;
    
    return {
      isPremium,
      answeredQuestions,
      answeredCountFree,
      answeredCountPremium,
      showPaymentPrompt,
      dayId: todaySet.dayId,
    };
  }, [todaySet, progress, entitlement]);
  
  // Handle payment success
  const handlePaymentSuccess = async (opTxHash: string) => {
    if (!statsData.dayId || !user?.walletAddress) return;
    
    try {
      await claimPremium({
        userId: user.walletAddress,
        opTxHash,
        dayId: statsData.dayId,
      });
    } catch (error) {
      console.error('Failed to claim premium:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <Link 
            href="/"
            className="text-blue-600 font-medium text-sm hover:text-blue-700 transition-colors"
          >
            ← Back
          </Link>
          
          <div className="font-semibold text-gray-900">
            Today's Results
          </div>
          
          <div className="w-12"></div> {/* Spacer for centering */}
        </div>
      </header>

      {/* Content */}
      <div className="px-4 py-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900 mb-2">
            Question Results
          </h1>
          <p className="text-gray-600 text-sm">
            {statsData.answeredQuestions.length === 0 
              ? "You haven't answered any questions yet" 
              : `Results from ${statsData.answeredQuestions.length} questions you answered`
            }
          </p>
        </div>

        {/* Payment prompt after completing free questions */}
        {statsData.showPaymentPrompt && (
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg p-6 mb-6 text-white">
            <div className="text-center">
              <h2 className="text-lg font-bold mb-2">
                🎯 Free questions completed!
              </h2>
              <p className="text-purple-100 mb-4">
                  You've answered all 10 free questions. Unlock 15 premium questions for just 1 WLD!
              </p>
              <button
                onClick={() => handlePaymentSuccess('mock-tx-hash')} // TODO: Implement real payment
                className="bg-white text-purple-600 py-3 px-6 rounded-lg font-semibold hover:bg-purple-50 transition-colors"
              >
                Pay 1 WLD for Premium 💎
              </button>
            </div>
          </div>
        )}

        {/* Show answered questions or empty state */}
        {statsData.answeredQuestions.length > 0 ? (
          <StatsList questions={statsData.answeredQuestions.filter(q => q !== null)} />
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-gray-400 text-2xl">📊</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No questions answered yet
            </h3>
            <p className="text-gray-600 mb-6">
              Answer some questions to see the results here!
            </p>
            <Link
              href="/"
              className="inline-block bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Start Answering Questions
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}