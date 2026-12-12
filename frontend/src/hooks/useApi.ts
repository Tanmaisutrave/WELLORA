/**
 * useApi – generic data-fetching hook.
 * Provides loading, error, data states and a manual refetch trigger.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { getApiErrorMessage } from '../services/apiClient';

interface UseApiOptions<T> {
  /** Initial data while loading; prevents undefined flickering */
  initialData?: T;
  /** If false, the fetch will not run automatically */
  enabled?: boolean;
}

interface UseApiResult<T> {
  data: T | undefined;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  const { initialData, enabled = true } = options;
  const [data, setData] = useState<T | undefined>(initialData);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const counter = useRef(0);

  const run = useCallback(async () => {
    if (!enabled) return;
    const id = ++counter.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      if (id === counter.current) setData(result);
    } catch (err: unknown) {
      if (id === counter.current) {
        setError(getApiErrorMessage(err));
      }
    } finally {
      if (id === counter.current) setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  useEffect(() => { run(); }, [run]);

  return { data, isLoading, error, refetch: run };
}
