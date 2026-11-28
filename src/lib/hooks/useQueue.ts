import { useFirestoreRealtime } from './useFirestoreRealtime';
import { onQueueSnapshot } from '@/lib/repositories/queueRepository';
import type { QueueEntry } from '@/types';

/**
 * Real-time queue hook — updates automatically when any queue entry changes.
 */
export function useQueue() {
  const { data, loading, error } = useFirestoreRealtime<QueueEntry[]>(
    (onData, onError) => onQueueSnapshot(onData, onError),
    [],
  );

  return {
    queue: data ?? [],
    loading,
    error,
    refetch: () => {},
  };
}
