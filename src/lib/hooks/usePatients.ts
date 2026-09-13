import { useFirestoreQuery } from './useFirestoreQuery';
import { getAllPatients } from '@/lib/repositories/patientRepository';
import type { Patient } from '@/types';

/**
 * Hook to fetch all patients with loading/error states.
 */
export function usePatients() {
  const { data, loading, error, refetch } = useFirestoreQuery<Patient[]>(
    () => getAllPatients(),
    [],
  );

  return {
    patients: data ?? [],
    loading,
    error,
    refetch,
  };
}
