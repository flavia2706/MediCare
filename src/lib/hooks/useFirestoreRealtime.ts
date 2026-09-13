import { useState, useEffect } from 'react';
import type { Unsubscribe } from 'firebase/firestore';

/**
 * Generic hook for Firestore real-time listeners.
 * Automatically unsubscribes on unmount.
 */
export function useFirestoreRealtime<T>(
  subscribeFn: (
    onData: (data: T) => void,
    onError: (err: Error) => void,
  ) => Unsubscribe,
  deps: unknown[] = [],
): { data: T | null; loading: boolean; error: Error | null } {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    const unsub = subscribeFn(
      (result) => {
        setData(result);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error };
}
