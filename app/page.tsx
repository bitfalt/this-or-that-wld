"use client";
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { ProgressHeader } from '@/components/ProgressHeader';
import { QuestionViewport } from '@/components/QuestionViewport';
import { ResultOverlay } from '@/components/ResultOverlay';
import { PaywallPanel } from '@/components/PaywallPanel';
import { QuestionTimer } from '@/components/QuestionTimer';
import { generateRequestId } from '../lib/format';
import { Question, Choice, Aggregate } from '../lib/types';
import { useAuthStore } from '../store/auth';
import { useWorldcoinAuth } from '../hooks/useWorldcoinAuth';
import Link from 'next/link';

export default function Home() {
  // State for current question and UI flow
  const [currentAnsweredChoice, setCurrentAnsweredChoice] = useState<Choice | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [currentAggregate, setCurrentAggregate] = useState<Aggregate | null>(null);
  const [answeredQuestion, setAnsweredQuestion] = useState<{optionA: string, optionB: string} | null>(null);

  // Get authenticated user from existing auth system
  const { user, isAuthenticated } = useAuthStore();
  const { signInWithWorldcoin, isLoading: isSigningIn, error: authError } = useWorldcoinAuth();
  
  // Fetch today's data from Convex with real userId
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
  const submitAnswer = useMutation(api.questions.submitAnswer);
  const claimPremium = useMutation(api.questions.claimPremium);
  const ensureQuestions = useMutation(api.questions.ensureTodayQuestions);

  // Auto-generate questions if they don't exist
  useEffect(() => {
    if (todaySet && todaySet.free.length === 0 && todaySet.premium.length === 0) {
      ensureQuestions().catch(console.error);
    }
  }, [todaySet, ensureQuestions]);

  // Calculate progress and current question
  const gameState = useMemo(() => {
    if (!todaySet || !progress || !entitlement) {
      return null;
    }

    const isPremium = entitlement.premiumEntitled;
    const allQuestions = [...todaySet.free, ...todaySet.premium];
    const answeredCountFree = todaySet.free.filter(q => q && progress.answeredIds.includes(q.id)).length;
    const answeredCountPremium = todaySet.premium.filter(q => q && progress.answeredIds.includes(q.id)).length;
    
    const totalProgress = isPremium ? answeredCountFree + answeredCountPremium : Math.min(10, answeredCountFree);
    const progressMax = isPremium ? 25 : 10; // 10 free + 15 premium = 25 total

    // Determine current question
    let currentQuestion: Question | null = null;
    
    if (!isPremium) {
      // Not premium - show free questions up to 25
      const unansweredFree = todaySet.free.filter(q => q && !progress.answeredIds.includes(q.id));
      currentQuestion = unansweredFree[0] || null;
    } else {
      // Premium - continue through all questions
      const unansweredAll = allQuestions.filter(q => q && !progress.answeredIds.includes(q.id));
      currentQuestion = unansweredAll[0] || null;
    }

    const isComplete = totalProgress >= progressMax;
    const showPaywall = answeredCountFree >= 10 && !isPremium && !isComplete;

    return {
      isPremium,
      totalProgress,
      progressMax,
      currentQuestion,
      isComplete,
      showPaywall,
      dayId: todaySet.dayId,
    };
  }, [todaySet, progress, entitlement]);

  // Get live aggregate for current question
  const liveAggregate = useQuery(
    api.questions.liveAggregates,
    gameState?.currentQuestion ? { questionId: gameState.currentQuestion._id as any } : 'skip'
  );

  // Handle answer submission
  const handleAnswer = async (choice: Choice) => {
    if (!gameState?.currentQuestion || !user?.walletAddress) return;
    
    try {
      const requestId = generateRequestId();
      const result = await submitAnswer({
        userId: user.walletAddress,
        questionId: gameState.currentQuestion._id as any,
        choice,
        requestId,
      });

      // Store the current question options before state changes
      setAnsweredQuestion({
        optionA: gameState.currentQuestion.optionA,
        optionB: gameState.currentQuestion.optionB
      });
      setCurrentAnsweredChoice(choice);
      setCurrentAggregate({ countA: result.countA, countB: result.countB });
      setShowResults(true);
    } catch (error) {
      console.error('Failed to submit answer:', error);
    }
  };

  // Handle next question
  const handleNext = () => {
    setCurrentAnsweredChoice(null);
    setShowResults(false);
    setCurrentAggregate(null);
    setAnsweredQuestion(null);
  };

  // Handle payment success
  const handlePaymentSuccess = async (opTxHash: string) => {
    if (!gameState?.dayId || !user?.walletAddress) return;
    
    try {
      await claimPremium({
        userId: user.walletAddress,
        opTxHash,
        dayId: gameState.dayId,
      });
    } catch (error) {
      console.error('Failed to claim premium:', error);
    }
  };

  // Authentication check - immediately prompt for WorldApp sign-in
  if (!isAuthenticated || !user?.walletAddress) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full text-center">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              This or That
            </h1>
            <p className="text-gray-600 text-sm">
              Daily questions - Make your choices!
            </p>
          </div>

          <div className="mb-6">
            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">?</span>
            </div>
            <p className="text-gray-700 mb-4">
              Answer 10 free questions daily, or get premium access for 25 total questions!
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

          <p className="text-xs text-gray-500">
            Verify your identity with World ID to start playing
          </p>
        </div>
      </div>
    );
  }

  // Loading state
  if (!gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading today's questions...</p>
        </div>
      </div>
    );
  }

  // Complete state - only show if not currently showing results
  if (gameState.isComplete && !showResults) {
    return (
      <div className="min-h-screen flex flex-col">
        <QuestionTimer />
        <ProgressHeader 
          progress={gameState.totalProgress} 
          maxProgress={gameState.progressMax}
          isPremium={gameState.isPremium}
        />
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full text-center mx-4">
            {!gameState.isPremium && gameState.totalProgress >= 25 ? (
              // Show payment option for users who finished free questions
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Free questions done! 🎯
                </h2>
                <p className="text-gray-600 mb-4">
                  You've completed all 10 free questions for today
                </p>
                <p className="text-gray-700 mb-6">
                  Pay 1 WLD to unlock 15 more premium questions!
                </p>
                <div className="space-y-3">
                  <button
                    onClick={() => handlePaymentSuccess('mock-tx-hash')} // TODO: Implement real payment
                    className="block w-full bg-green-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-green-700 transition-colors"
                  >
                    Pay 1 WLD for Premium 💎
                  </button>
                  <Link
                    href="/stats"
                    className="block w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                  >
                    See today's results
                  </Link>
                  <button className="block w-full text-gray-600 py-3 px-6 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                    Come back tomorrow
                  </button>
                </div>
              </>
            ) : (
              // Show completion for premium users or those who finished all questions
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  All done! 🎉
                </h2>
                <p className="text-gray-600 mb-6">
                  You've answered all {gameState.progressMax} questions for today
                </p>
                <div className="space-y-3">
                  <Link
                    href="/stats"
                    className="block w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                  >
                    See today's results
                  </Link>
                  <button className="block w-full text-gray-600 py-3 px-6 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                    Come back tomorrow
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Paywall state
  if (gameState.showPaywall) {
    return (
      <div className="min-h-screen flex flex-col">
        <QuestionTimer />
        <ProgressHeader 
          progress={gameState.totalProgress} 
          maxProgress={gameState.progressMax}
          isPremium={gameState.isPremium}
        />
        <PaywallPanel onPaymentSuccess={handlePaymentSuccess} />
      </div>
    );
  }

  // No current question (edge case)
  if (!gameState.currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center text-gray-600">
          <p>No more questions available</p>
        </div>
      </div>
    );
  }

  // Main question view
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <QuestionTimer />
      <ProgressHeader 
        progress={gameState.totalProgress} 
        maxProgress={gameState.progressMax}
        isPremium={gameState.isPremium}
      />
      
      <div className="flex-1 relative overflow-hidden">
        <QuestionViewport
          question={gameState.currentQuestion}
          onAnswer={handleAnswer}
          disabled={showResults}
        />
        
        {showResults && currentAnsweredChoice && currentAggregate && answeredQuestion && (
          <ResultOverlay
            aggregate={currentAggregate}
            userChoice={currentAnsweredChoice}
            optionA={answeredQuestion.optionA}
            optionB={answeredQuestion.optionB}
            onNext={handleNext}
          />
        )}
      </div>
    </div>
  );
}
