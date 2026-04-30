import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { parseFile, parseString, isLikelyJson, JsonParserError } from './json.js';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';

// Helper to create temp file
async function createTempFile(content: string, filename: string): Promise<string> {
  const dir = join(tmpdir(), 'icp-test');
  await mkdir(dir, { recursive: true });
  const filePath = join(dir, filename);
  await writeFile(filePath, content, 'utf-8');
  return filePath;
}

// Helper to cleanup temp files
async function cleanupTempDir(): Promise<void> {
  try {
    const { rmSync } = await import('fs');
    const dir = join(tmpdir(), 'icp-test');
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors
  }
}

describe('JSON Parser', () => {
  describe('parseString', () => {
    it('should parse a valid JSON object', () => {
      const content = '{"name": "test", "value": 123}';
      const result = parseString(content);
      expect(result.isArray).toBe(false);
      expect(result.data).toEqual({ name: 'test', value: 123 });
    });

    it('should parse a valid JSON array of objects', () => {
      const content = '[{"id": 1}, {"id": 2}]';
      const result = parseString(content);
      expect(result.isArray).toBe(true);
      expect(result.data).toEqual({ '[0]': { id: 1 }, '[1]': { id: 2 } });
    });

    it('should parse an empty array', () => {
      const content = '[]';
      const result = parseString(content);
      expect(result.isArray).toBe(true);
      expect(result.data).toEqual([]);
    });

    it('should parse nested objects', () => {
      const content = '{"patient": {"name": "张三", "age": 65}, "diagnosis": "肺炎"}';
      const result = parseString(content);
      expect(result.isArray).toBe(false);
      expect(result.data).toEqual({
        patient: { name: '张三', age: 65 },
        diagnosis: '肺炎'
      });
    });

    it('should parse arrays with primitive values by wrapping', () => {
      const content = '[1, 2, 3]';
      const result = parseString(content);
      expect(result.isArray).toBe(true);
      expect(result.data).toEqual({ value: [1, 2, 3] });
    });

    it('should throw JsonParserError for empty content', () => {
      expect(() => parseString('')).toThrow(JsonParserError);
      try {
        parseString('');
      } catch (e) {
        expect((e as JsonParserError).code).toBe('EMPTY_FILE');
      }
    });

    it('should throw JsonParserError for whitespace only', () => {
      expect(() => parseString('   \n\t  ')).toThrow(JsonParserError);
      try {
        parseString('   \n\t  ');
      } catch (e) {
        expect((e as JsonParserError).code).toBe('EMPTY_FILE');
      }
    });

    it('should throw JsonParserError for invalid JSON', () => {
      const content = '{name: "test"}'; // missing quotes
      expect(() => parseString(content)).toThrow(JsonParserError);
      try {
        parseString(content);
      } catch (e) {
        expect((e as JsonParserError).code).toBe('PARSE_ERROR');
      }
    });

    it('should throw JsonParserError for primitive root (number)', () => {
      expect(() => parseString('123')).toThrow(JsonParserError);
    });

    it('should throw JsonParserError for primitive root (string)', () => {
      expect(() => parseString('"hello"')).toThrow(JsonParserError);
    });

    it('should throw JsonParserError for primitive root (boolean)', () => {
      expect(() => parseString('true')).toThrow(JsonParserError);
    });

    it('should include path in error when provided', () => {
      try {
        parseString('', 'test.json');
      } catch (e) {
        expect((e as JsonParserError).path).toBe('test.json');
      }
    });
  });

  describe('parseFile', () => {
    beforeEach(async () => {
      await cleanupTempDir();
    });

    afterEach(async () => {
      await cleanupTempDir();
    });

    it('should parse a valid JSON file', async () => {
      const filePath = await createTempFile('{"id": 1, "name": "测试"}', 'test.json');
      const result = await parseFile(filePath);
      expect(result.isArray).toBe(false);
      expect(result.data).toEqual({ id: 1, name: '测试' });
    });

    it('should throw JsonParserError for non-existent file', async () => {
      await expect(parseFile('/non/existent/file.json')).rejects.toThrow(JsonParserError);
      try {
        await parseFile('/non/existent/file.json');
      } catch (e) {
        expect((e as JsonParserError).code).toBe('FILE_NOT_FOUND');
      }
    });
  });

  describe('isLikelyJson', () => {
    it('should return true for JSON object', () => {
      expect(isLikelyJson('{"key": "value"}')).toBe(true);
    });

    it('should return true for JSON array', () => {
      expect(isLikelyJson('[1, 2, 3]')).toBe(true);
    });

    it('should return false for non-JSON text', () => {
      expect(isLikelyJson('name,value\ntest,123')).toBe(false);
    });

    it('should return false for XML', () => {
      expect(isLikelyJson('<root><item>value</item></root>')).toBe(false);
    });

    it('should handle whitespace', () => {
      expect(isLikelyJson('  {"key": "value"}  ')).toBe(true);
    });
  });
});
