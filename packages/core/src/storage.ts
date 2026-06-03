import type { StorageAdapter } from './types';

const isBrowser = typeof window !== 'undefined' && typeof window.document !== 'undefined';

/**
 * Persists data to localStorage with a configurable key prefix.
 * Subject to the ~5MB browser storage limit.
 * Falls back to no-op behavior in SSR/Node environments.
 *
 * @example
 * const adapter = new LocalStorageAdapter('my-app');
 * await adapter.set('key', { count: 42 });
 */
export class LocalStorageAdapter implements StorageAdapter {
  private prefix: string;

  constructor(prefix = 'fusionboard') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return `${this.prefix}:${key}`;
  }

  private getStorage(): Storage | null {
    if (!isBrowser) return null;
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    const storage = this.getStorage();
    if (!storage) return null;
    const raw = storage.getItem(this.getKey(key));
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    storage.setItem(this.getKey(key), JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    storage.removeItem(this.getKey(key));
  }

  async keys(): Promise<string[]> {
    const storage = this.getStorage();
    if (!storage) return [];
    const result: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k?.startsWith(`${this.prefix}:`)) {
        result.push(k.slice(this.prefix.length + 1));
      }
    }
    return result;
  }

  async clear(): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    const allKeys = await this.keys();
    for (const key of allKeys) {
      storage.removeItem(this.getKey(key));
    }
  }
}

/**
 * In-memory storage backed by a Map. Data is lost when the process exits.
 * Useful for tests and SSR environments.
 */
export class MemoryStorageAdapter implements StorageAdapter {
  private store = new Map<string, string>();

  async get<T>(key: string): Promise<T | null> {
    const raw = this.store.get(key);
    if (raw === undefined) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.store.set(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    this.store.delete(key);
  }

  async keys(): Promise<string[]> {
    return Array.from(this.store.keys());
  }

  async clear(): Promise<void> {
    this.store.clear();
  }
}

/**
 * Persists data to sessionStorage. Data is scoped to the browser tab
 * and cleared when the tab closes. Same ~5MB limit as localStorage.
 * Falls back to no-op behavior in SSR/Node environments.
 */
export class SessionStorageAdapter implements StorageAdapter {
  private prefix: string;

  constructor(prefix = 'fusionboard') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return `${this.prefix}:${key}`;
  }

  private getStorage(): Storage | null {
    if (!isBrowser) return null;
    try {
      return window.sessionStorage;
    } catch {
      return null;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    const storage = this.getStorage();
    if (!storage) return null;
    const raw = storage.getItem(this.getKey(key));
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    storage.setItem(this.getKey(key), JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    storage.removeItem(this.getKey(key));
  }

  async keys(): Promise<string[]> {
    const storage = this.getStorage();
    if (!storage) return [];
    const result: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k?.startsWith(`${this.prefix}:`)) {
        result.push(k.slice(this.prefix.length + 1));
      }
    }
    return result;
  }

  async clear(): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    const allKeys = await this.keys();
    for (const key of allKeys) {
      storage.removeItem(this.getKey(key));
    }
  }
}

/**
 * Persists data to IndexedDB. No practical size limit (~hundreds of MB).
 * Use this for large dashboard states that exceed localStorage's 5MB cap.
 * Falls back to MemoryStorageAdapter in SSR/Node environments.
 *
 * @example
 * const adapter = new IndexedDBStorageAdapter('my-app');
 * await adapter.set('bigState', largeObject);
 */
export class IndexedDBStorageAdapter implements StorageAdapter {
  private dbName: string;
  private storeName: string;
  private dbPromise: Promise<IDBDatabase> | null = null;
  private fallback: MemoryStorageAdapter | null = null;

  constructor(dbName = 'fusionboard', storeName = 'kv') {
    this.dbName = dbName;
    this.storeName = storeName;
    if (!isBrowser || typeof indexedDB === 'undefined') {
      this.fallback = new MemoryStorageAdapter();
    }
  }

  private openDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  private async tx(
    mode: IDBTransactionMode,
    fn: (store: IDBObjectStore) => IDBRequest,
  ): Promise<unknown> {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, mode);
      const store = transaction.objectStore(this.storeName);
      const request = fn(store);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.fallback) return this.fallback.get(key);
    const result = await this.tx('readonly', (store) => store.get(key));
    return (result as T) ?? null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    if (this.fallback) return this.fallback.set(key, value);
    await this.tx('readwrite', (store) => store.put(value, key));
  }

  async remove(key: string): Promise<void> {
    if (this.fallback) return this.fallback.remove(key);
    await this.tx('readwrite', (store) => store.delete(key));
  }

  async keys(): Promise<string[]> {
    if (this.fallback) return this.fallback.keys();
    const result = await this.tx('readonly', (store) => store.getAllKeys());
    return (result as IDBValidKey[]).map(String);
  }

  async clear(): Promise<void> {
    if (this.fallback) return this.fallback.clear();
    await this.tx('readwrite', (store) => store.clear());
  }
}
