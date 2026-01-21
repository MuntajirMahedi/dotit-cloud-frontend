/**
 * useQuery Hook
 *
 * Custom hook for data fetching with caching support.
 * Implements stale-while-revalidate pattern for optimal UX.
 *
 * @validates Requirements 24.4
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { cacheService, QueryType } from '@/services/cache.service';

// ============ Types ============

export interface UseQueryOptions<T> {
  /** Query type for cache configuration */
  queryType: QueryType;
  /** Query parameters for cache key generation */
  params?: Record<string, unknown>;
  /** Whether to enable caching */
  enableCache?: boolean;
  /** Whether to fetch on mount */
  fetchOnMount?: boolean;
  /** Custom stale time override (ms) */
  staleTime?: number;
  /** Callback on success */
  onSuccess?: (data: T) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
  /** Transform response data */
  transform?: (data: unknown) => T;
  /** Dependencies that trigger refetch */
  deps?: unknown[];
}

export interface UseQueryResult<T> {
  /** The fetched data */
  data: T | null;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: Error | null;
  /** Whether data is from cache */
  isFromCache: boolean;
  /** Whether data is stale */
  isStale: boolean;
  /** Refetch data */
  refetch: () => Promise<void>;
  /** Invalidate cache and refetch */
  invalidateAndRefetch: () => Promise<void>;
}

// ============ Hook Implementation ============

export function useQuery<T>(
  fetcher: () => Promise<T>,
  options: UseQueryOptions<T>
): UseQueryResult<T> {
  const {
    queryType,
    params,
    enableCache = true,
    fetchOnMount = true,
    onSuccess,
    onError,
    transform,
    deps = [],
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);
  const [isStale, setIsStale] = useState(false);

  const cacheKey = cacheService.generateKey(queryType, params);
  const isMountedRef = useRef(true);
  const fetchingRef = useRef(false);

  /**
   * Fetch data with caching support
   */
  const fetchData = useCallback(async (skipCache = false) => {
    // Prevent concurrent fetches
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    try {
      // Check cache first (unless skipping)
      if (enableCache && !skipCache) {
        const cachedData = cacheService.get<T>(cacheKey);
        if (cachedData !== null) {
          setData(cachedData);
          setIsFromCache(true);
          setIsStale(false);
          setError(null);
          fetchingRef.current = false;
          return;
        }

        // Check for stale data (stale-while-revalidate)
        const staleData = cacheService.getStale<T>(cacheKey);
        if (staleData !== null) {
          setData(staleData);
          setIsFromCache(true);
          setIsStale(true);
          // Continue to fetch fresh data in background
        }
      }

      setIsLoading(true);
      setError(null);

      const response = await fetcher();
      const transformedData = transform ? transform(response) : response;

      if (!isMountedRef.current) return;

      // Update cache
      if (enableCache) {
        cacheService.set(cacheKey, transformedData, queryType);
      }

      setData(transformedData);
      setIsFromCache(false);
      setIsStale(false);
      onSuccess?.(transformedData);
    } catch (err) {
      if (!isMountedRef.current) return;

      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
      onError?.(error);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
      fetchingRef.current = false;
    }
  }, [cacheKey, enableCache, fetcher, onError, onSuccess, queryType, transform]);

  /**
   * Refetch data (uses cache if available)
   */
  const refetch = useCallback(async () => {
    await fetchData(false);
  }, [fetchData]);

  /**
   * Invalidate cache and refetch
   */
  const invalidateAndRefetch = useCallback(async () => {
    cacheService.invalidate(cacheKey);
    await fetchData(true);
  }, [cacheKey, fetchData]);

  // Fetch on mount
  useEffect(() => {
    isMountedRef.current = true;

    if (fetchOnMount) {
      fetchData();
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [fetchOnMount, ...deps]);

  // Refetch when deps change
  useEffect(() => {
    if (!fetchOnMount) return;
    fetchData();
  }, deps);

  return {
    data,
    isLoading,
    error,
    isFromCache,
    isStale,
    refetch,
    invalidateAndRefetch,
  };
}

// ============ Mutation Hook ============

export interface UseMutationOptions<TData, TVariables> {
  /** Query types to invalidate on success */
  invalidateQueries?: QueryType[];
  /** Callback on success */
  onSuccess?: (data: TData, variables: TVariables) => void;
  /** Callback on error */
  onError?: (error: Error, variables: TVariables) => void;
  /** Callback on settled (success or error) */
  onSettled?: (data: TData | null, error: Error | null, variables: TVariables) => void;
}

export interface UseMutationResult<TData, TVariables> {
  /** Execute the mutation */
  mutate: (variables: TVariables) => Promise<TData>;
  /** Mutation state */
  isLoading: boolean;
  /** Error state */
  error: Error | null;
  /** Last successful data */
  data: TData | null;
  /** Reset mutation state */
  reset: () => void;
}

export function useMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options: UseMutationOptions<TData, TVariables> = {}
): UseMutationResult<TData, TVariables> {
  const { invalidateQueries = [], onSuccess, onError, onSettled } = options;

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<TData | null>(null);

  const mutate = useCallback(
    async (variables: TVariables): Promise<TData> => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await mutationFn(variables);
        setData(result);

        // Invalidate related queries
        invalidateQueries.forEach((queryType) => {
          cacheService.invalidateByType(queryType);
        });

        onSuccess?.(result, variables);
        onSettled?.(result, null, variables);

        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error');
        setError(error);
        onError?.(error, variables);
        onSettled?.(null, error, variables);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [mutationFn, invalidateQueries, onSuccess, onError, onSettled]
  );

  const reset = useCallback(() => {
    setIsLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    mutate,
    isLoading,
    error,
    data,
    reset,
  };
}

// ============ Prefetch Utility ============

/**
 * Prefetch data and store in cache
 */
export async function prefetchQuery<T>(
  fetcher: () => Promise<T>,
  queryType: QueryType,
  params?: Record<string, unknown>
): Promise<void> {
  const cacheKey = cacheService.generateKey(queryType, params);

  // Skip if already cached and fresh
  if (cacheService.has(cacheKey)) {
    return;
  }

  try {
    const data = await fetcher();
    cacheService.set(cacheKey, data, queryType);
  } catch (error) {
    console.error('Prefetch failed:', error);
  }
}

export default useQuery;
