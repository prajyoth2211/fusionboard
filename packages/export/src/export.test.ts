import { describe, it, expect } from 'vitest';
import { exportToCsv, exportToJson } from './index';

describe('exportToCsv', () => {
  const data = [
    { name: 'Alice', age: 30, city: 'NYC' },
    { name: 'Bob', age: 25, city: 'LA' },
    { name: 'Charlie', age: 35, city: 'Chicago' },
  ];

  it('should generate CSV with headers', () => {
    const csv = exportToCsv(data);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('name,age,city');
    expect(lines[1]).toBe('Alice,30,NYC');
    expect(lines).toHaveLength(4);
  });

  it('should generate CSV without headers', () => {
    const csv = exportToCsv(data, { includeHeaders: false });
    const lines = csv.split('\n');
    expect(lines[0]).toBe('Alice,30,NYC');
    expect(lines).toHaveLength(3);
  });

  it('should use custom delimiter', () => {
    const csv = exportToCsv(data, { delimiter: ';' });
    const lines = csv.split('\n');
    expect(lines[0]).toBe('name;age;city');
    expect(lines[1]).toBe('Alice;30;NYC');
  });

  it('should filter columns', () => {
    const csv = exportToCsv(data, { columns: ['name', 'city'] });
    const lines = csv.split('\n');
    expect(lines[0]).toBe('name,city');
    expect(lines[1]).toBe('Alice,NYC');
  });

  it('should handle empty data', () => {
    const csv = exportToCsv([]);
    expect(csv).toBe('');
  });

  it('should escape fields with commas', () => {
    const dataWithComma = [{ name: 'Smith, John', age: 40 }];
    const csv = exportToCsv(dataWithComma);
    expect(csv).toContain('"Smith, John"');
  });

  it('should escape fields with quotes', () => {
    const dataWithQuote = [{ name: 'He said "hello"', age: 30 }];
    const csv = exportToCsv(dataWithQuote);
    expect(csv).toContain('"He said ""hello"""');
  });

  it('should handle null and undefined values', () => {
    const dataWithNulls = [{ name: null, age: undefined, city: 'NYC' }];
    const csv = exportToCsv(dataWithNulls as unknown as Record<string, unknown>[]);
    const lines = csv.split('\n');
    expect(lines[1]).toBe(',,NYC');
  });
});

describe('exportToJson', () => {
  it('should return formatted JSON string', () => {
    const data = { name: 'test', values: [1, 2, 3] };
    const json = exportToJson(data);
    expect(JSON.parse(json)).toEqual(data);
  });

  it('should handle arrays', () => {
    const data = [1, 2, 3];
    const json = exportToJson(data);
    expect(JSON.parse(json)).toEqual(data);
  });

  it('should handle nested objects', () => {
    const data = { a: { b: { c: 'deep' } } };
    const json = exportToJson(data);
    expect(JSON.parse(json)).toEqual(data);
  });
});
