import { useCallback, useState } from 'react';
import { MiniKit, Tokens, tokenToDecimals } from '@worldcoin/minikit-js';

export function useWldPayment() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startWldPayment = useCallback(async (): Promise<string> => {
    if (!MiniKit.isInstalled()) {
      throw new Error('MiniKit is not installed');
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Initiate payment on backend
      const res = await fetch('/api/initiate-payment', {
        method: 'POST',
      });
      const { id } = await res.json();

      if (!id) {
        throw new Error('Failed to initiate payment');
      }

      // Create payment payload
      const payload = {
        reference: id,
        to: process.env.NEXT_PUBLIC_WALLET_ADDRESS || '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', // Test address
        tokens: [
          {
            symbol: Tokens.WLD,
            token_amount: tokenToDecimals(1, Tokens.WLD).toString(),
          },
        ],
        description: 'Premium access to This or That questions',
      };

      // Send payment command
      const { finalPayload } = await MiniKit.commandsAsync.pay(payload);

      if (finalPayload.status === 'error') {
        throw new Error('Payment failed');
      }

      // Confirm payment on backend
      const confirmRes = await fetch('/api/confirm-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload: finalPayload,
          // We'll need to get userId and dayId from context or pass them in
          userId: '', // TODO: Get from auth context
          dayId: '', // TODO: Get from current game state
        }),
      });

      const result = await confirmRes.json();

      if (!result.success) {
        throw new Error(result.error || 'Payment verification failed');
      }

      return result.transactionHash || finalPayload.transaction_id;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Payment error';
      setError(errorMsg);
      throw err;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  return {
    startWldPayment,
    isProcessing,
    error,
  };
}