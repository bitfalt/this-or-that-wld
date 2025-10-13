'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useWldPayment } from '../lib/payment';

interface PaywallPanelProps {
  onPaymentSuccess: (opTxHash: string) => void;
}

export function PaywallPanel({ onPaymentSuccess }: PaywallPanelProps) {
  const { startWldPayment, isProcessing, error } = useWldPayment();
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const handlePayment = async () => {
    try {
      setPaymentError(null);
      const opTxHash = await startWldPayment();
      onPaymentSuccess(opTxHash);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Payment failed';
      setPaymentError(errorMsg);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-gray-50">
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full text-center">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            You finished the free questions!
          </h2>
          <p className="text-gray-600 text-sm">
            Continue with 15 more premium questions
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={handlePayment}
            disabled={isProcessing}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isProcessing ? 'Processing...' : 'Answer more (1 WLD)'}
          </button>

          <Link
            href="/stats"
            className="block w-full text-gray-600 py-3 px-6 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
          >
            See today&apos;s results
          </Link>
        </div>

        {(error || paymentError) && (
          <div className="mt-4 text-red-600 text-sm">
            {error || paymentError}
          </div>
        )}
      </div>
    </div>
  );
}