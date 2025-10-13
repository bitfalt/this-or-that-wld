import { useCallback, useState } from 'react';
import { MiniKit } from '@worldcoin/minikit-js';
import { useAuthStore } from '@/store/auth';

export function useWorldcoinAuth() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setUser } = useAuthStore();

  const signInWithWorldcoin = useCallback(async () => {
    if (!MiniKit.isInstalled()) {
      setError('MiniKit is not installed');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { finalPayload } = await MiniKit.commandsAsync.walletAuth({
        nonce: 'sign-in-with-worldcoin',
        statement: 'Sign in to This or That',
      });

      if (finalPayload.status === 'success') {
        // Get user info from MiniKit
        const user = await MiniKit.getUserByAddress(finalPayload.address);
        
        setUser({
          walletAddress: finalPayload.address,
          username: user.username || undefined,
          profilePictureUrl: user.profilePictureUrl || undefined,
        });
      } else {
        setError('Authentication failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setIsLoading(false);
    }
  }, [setUser]);

  return {
    signInWithWorldcoin,
    isLoading,
    error,
  };
}