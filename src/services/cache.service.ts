/**
 * Cache Service
 *
 * Provides in-memory caching with configurable stale times per query type.
 * Supports automatic cache invalidation and manual cache management.
 *
 * @validates Requirements 24.4
 */

// ============ Types ============

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  staleTime: number;
}

export interface CacheConfig {
  /** Default stale time in milliseconds */
  defaultStaleTime: number;
  /** Maximum number of entries in cache */
  maxEntries: number;
  /** Enable debug logging */
  debug: boolean;
}

export type QueryType =
  | 'notifications'
  | 'projects'
  | 'tasks'
  | 'users'
  | 'invoices'
  | 'leads'
  | 'chats'
  | 'messages'
  | 'files'
  | 'reports'
  | 'analytics'
  | 'settings'
  | 'roles'
  | 'permissions'
  | 'summaries'
  | 'activity'
  | 'default';

// ============ Stale Time Configuration ============

/**
 * Stale times per query type (in milliseconds)
 * @validates Requirements 24.4
 */
export const STALE_TIMES: Record<QueryType, number> = {
  notifications: 30 * 1000,      // 30 seconds - frequently updated
  projects: 5 * 60 * 1000,       // 5 minutes
  tasks: 2 * 60 * 1000,          // 2 minutes - frequently updated
  users: 10 * 60 * 1000,         // 10 minutes - rarely changes
  invoices: 5 * 60 * 1000,       // 5 minutes
  leads: 3 * 60 * 1000,          // 3 minutes
  chats: 30 * 1000,              // 30 seconds - real-time
  messages: 30 * 1000,           // 30 seconds - real-time
  files: 5 * 60 * 1000,          // 5 minutes
  reports: 10 * 60 * 1000,       // 10 minutes - expensive queries
  analytics: 10 * 60 * 1000,     // 10 minutes - expensive queries
  settings: 30 * 60 * 1000,      // 30 minutes - rarely changes
  roles: 15 * 60 * 1000,         // 15 minutes - rarely changes
  permissions: 30 * 60 * 1000,   // 30 minutes - rarely changes
  summaries: 5 * 60 * 1000,      // 5 minutes
  activity: 1 * 60 * 1000,       // 1 minute
  default: 5 * 60 * 1000,        // 5 minutes default
};

// ============ Cache Service Class ============

class CacheService {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private config: CacheConfig = {
    defaultStaleTime: STALE_TIMES.default,
    maxEntries: 500,
    debug: process.env.NODE_ENV === 'development',
  };

  /**
   * Generate a cache key from query type and parameters
   */
  generateKey(queryType: QueryType, params?: Record<string, unknown>): string {
    const baseKey = queryType;
    if (!params || Object.keys(params).length === 0) {
      return baseKey;
    }
    const sortedParams = Object.keys(params)
      .sort()
      .map((key) => `${key}=${JSON.stringify(params[key])}`)
      .join('&');
    return `${baseKey}:${sortedParams}`;
  }

  /**
   * Get data from cache
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;

    if (!entry) {
      this.log(`Cache MISS: ${key}`);
      return null;
    }

    const isStale = Date.now() - entry.timestamp > entry.staleTime;

    if (isStale) {
      this.log(`Cache STALE: ${key}`);
      return null;
    }

    this.log(`Cache HIT: ${key}`);
    return entry.data;
  }

  /**
   * Set data in cache
   */
  set<T>(key: string, data: T, queryType: QueryType = 'default'): void {
    // Enforce max entries limit
    if (this.cache.size >= this.config.maxEntries) {
      this.evictOldest();
    }

    const staleTime = STALE_TIMES[queryType] || this.config.defaultStaleTime;

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      staleTime,
    });

    this.log(`Cache SET: ${key} (stale in ${staleTime / 1000}s)`);
  }

  /**
   * Check if cache entry exists and is fresh
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    return Date.now() - entry.timestamp <= entry.staleTime;
  }

  /**
   * Check if cache entry is stale (exists but expired)
   */
  isStale(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return true;
    return Date.now() - entry.timestamp > entry.staleTime;
  }

  /**
   * Get stale data (for stale-while-revalidate pattern)
   */
  getStale<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    return entry?.data ?? null;
  }

  /**
   * Invalidate a specific cache entry
   */
  invalidate(key: string): void {
    this.cache.delete(key);
    this.log(`Cache INVALIDATE: ${key}`);
  }

  /**
   * Invalidate all entries matching a query type
   */
  invalidateByType(queryType: QueryType): void {
    const keysToDelete: string[] = [];

    this.cache.forEach((_, key) => {
      if (key.startsWith(queryType)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => this.cache.delete(key));
    this.log(`Cache INVALIDATE TYPE: ${queryType} (${keysToDelete.length} entries)`);
  }

  /**
   * Invalidate all entries matching a pattern
   */
  invalidateByPattern(pattern: string | RegExp): void {
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
    const keysToDelete: string[] = [];

    this.cache.forEach((_, key) => {
      if (regex.test(key)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => this.cache.delete(key));
    this.log(`Cache INVALIDATE PATTERN: ${pattern} (${keysToDelete.length} entries)`);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
    this.log('Cache CLEAR: All entries removed');
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; maxEntries: number; entries: string[] } {
    return {
      size: this.cache.size,
      maxEntries: this.config.maxEntries,
      entries: Array.from(this.cache.keys()),
    };
  }

  /**
   * Update configuration
   */
  configure(config: Partial<CacheConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Evict oldest entries when cache is full
   */
  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTimestamp = Infinity;

    this.cache.forEach((entry, key) => {
      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      this.cache.delete(oldestKey);
      this.log(`Cache EVICT: ${oldestKey}`);
    }
  }

  /**
   * Debug logging
   */
  private log(message: string): void {
    if (this.config.debug) {
      console.debug(`[CacheService] ${message}`);
    }
  }
}

// ============ Singleton Export ============

export const cacheService = new CacheService();

export default cacheService;
