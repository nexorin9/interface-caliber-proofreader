import { readFile } from 'fs/promises';

/**
 * Custom error type for JSON parsing operations
 */
export class JsonParserError extends Error {
  constructor(
    message: string,
    public readonly code: 'FILE_NOT_FOUND' | 'PARSE_ERROR' | 'INVALID_INPUT' | 'EMPTY_FILE',
    public readonly path?: string
  ) {
    super(message);
    this.name = 'JsonParserError';
  }
}

/**
 * Result type for JSON parsing operations
 */
export interface ParseResult {
  data: Record<string, unknown> | Record<string, unknown>[];
  isArray: boolean;
  path?: string;
}

/**
 * Parse a JSON file from a file path
 * @param filePath - Path to the JSON file
 * @returns Parsed JSON data with metadata
 */
export async function parseFile(filePath: string): Promise<ParseResult> {
  try {
    const content = await readFile(filePath, 'utf-8');
    return parseString(content, filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new JsonParserError(
        `文件不存在: ${filePath}`,
        'FILE_NOT_FOUND',
        filePath
      );
    }
    throw new JsonParserError(
      `读取文件失败: ${(error as Error).message}`,
      'INVALID_INPUT',
      filePath
    );
  }
}

/**
 * Parse a JSON string
 * @param content - JSON string content
 * @param path - Optional path for error reporting
 * @returns Parsed JSON data with metadata
 */
export function parseString(content: string, path?: string): ParseResult {
  // Check for empty content
  const trimmed = content.trim();
  if (trimmed === '') {
    throw new JsonParserError(
      'JSON 内容为空',
      'EMPTY_FILE',
      path
    );
  }

  // Parse JSON
  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知解析错误';
    throw new JsonParserError(
      `JSON 解析失败${path ? ` (${path})` : ''}: ${message}`,
      'PARSE_ERROR',
      path
    );
  }

  // Validate root type
  if (data === null || typeof data !== 'object') {
    throw new JsonParserError(
      `JSON 根类型必须为对象或数组，实际为: ${typeof data}`,
      'INVALID_INPUT',
      path
    );
  }

  // Determine if it's an array
  const isArray = Array.isArray(data);

  // Handle array case - each element should be an object
  if (isArray) {
    const arr = data as unknown[];
    if (arr.length === 0) {
      return { data: [], isArray: true, path };
    }

    // If array contains objects, convert to record with indexed keys
    if (arr.length > 0 && typeof arr[0] === 'object' && arr[0] !== null) {
      const result: Record<string, unknown> = {};
      arr.forEach((item, index) => {
        result[`[${index}]`] = item;
      });
      return { data: result, isArray: true, path };
    }

    // Primitive array - wrap in object, but isArray still reflects original type
    return { data: { value: data }, isArray: true, path };
  }

  // Object case
  return { data: data as Record<string, unknown>, isArray: false, path };
}

/**
 * Check if content is likely JSON
 * @param content - Content to check
 * @returns True if content appears to be JSON
 */
export function isLikelyJson(content: string): boolean {
  const trimmed = content.trim();
  return (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
         (trimmed.startsWith('[') && trimmed.endsWith(']'));
}
