import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryStorageAdapter } from './storage';

describe('MemoryStorageAdapter', () => {
  let adapter: MemoryStorageAdapter;

  beforeEach(() => {
    adapter = new MemoryStorageAdapter();
  });

  it('should return null for missing key', async () => {
    const result = await adapter.get('missing');
    expect(result).toBeNull();
  });

  it('should store and retrieve values', async () => {
    await adapter.set('key1', { name: 'test', value: 42 });
    const result = await adapter.get<{ name: string; value: number }>('key1');
    expect(result).toEqual({ name: 'test', value: 42 });
  });

  it('should overwrite existing values', async () => {
    await adapter.set('key1', 'first');
    await adapter.set('key1', 'second');
    const result = await adapter.get<string>('key1');
    expect(result).toBe('second');
  });

  it('should remove values', async () => {
    await adapter.set('key1', 'value');
    await adapter.remove('key1');
    const result = await adapter.get('key1');
    expect(result).toBeNull();
  });

  it('should list all keys', async () => {
    await adapter.set('a', 1);
    await adapter.set('b', 2);
    await adapter.set('c', 3);
    const keys = await adapter.keys();
    expect(keys.sort()).toEqual(['a', 'b', 'c']);
  });

  it('should clear all values', async () => {
    await adapter.set('a', 1);
    await adapter.set('b', 2);
    await adapter.clear();
    const keys = await adapter.keys();
    expect(keys).toHaveLength(0);
  });

  it('should handle complex objects', async () => {
    const complex = {
      nested: { deep: { value: [1, 2, 3] } },
      date: '2024-01-01',
      count: 99,
    };
    await adapter.set('complex', complex);
    const result = await adapter.get('complex');
    expect(result).toEqual(complex);
  });
});
