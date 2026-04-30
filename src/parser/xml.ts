import { XMLParser, XMLBuilder } from 'fast-xml-parser';

/**
 * Custom error type for XML parsing operations
 */
export class XmlParserError extends Error {
  constructor(
    message: string,
    public readonly code: 'FILE_NOT_FOUND' | 'PARSE_ERROR' | 'INVALID_INPUT' | 'EMPTY_FILE' | 'NAMESPACE_ERROR',
    public readonly path?: string
  ) {
    super(message);
    this.name = 'XmlParserError';
  }
}

/**
 * Result type for XML parsing operations
 */
export interface XmlParseResult {
  data: Record<string, unknown>;
  isArray: boolean;
  path?: string;
}

/**
 * Configuration options for XML parser
 */
export interface XmlParserConfig {
  /** Whether to parse attributes (default: true) */
  parseAttributes?: boolean;
  /** Whether to parse tag value (default: true) */
  parseTagValue?: boolean;
  /** Whether to trim values (default: true) */
  trimValues?: boolean;
  /** How to handle namespace prefixes: 'keep' | 'strip' | 'replace' (default: 'strip') */
  namespaceHandling?: 'keep' | 'strip' | 'replace';
  /** Replacement character for namespace prefix (when namespaceHandling is 'replace') */
  namespaceReplacement?: string;
  /** Whether to allow numeric parsing (default: true) */
  parseNumeric?: boolean;
  /** Whether to parse boolean values (default: true) */
  parseBoolean?: boolean;
}

/**
 * Default parser configuration
 */
const DEFAULT_CONFIG: Required<XmlParserConfig> = {
  parseAttributes: true,
  parseTagValue: true,
  trimValues: true,
  namespaceHandling: 'strip',
  namespaceReplacement: '_',
  parseNumeric: true,
  parseBoolean: true,
};

/**
 * Creates parser options based on configuration
 */
function createParserOptions(config: XmlParserConfig): Record<string, unknown> {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  return {
    parseAttributeValue: cfg.parseNumeric,
    parseTagValue: cfg.parseTagValue,
    trimValues: cfg.trimValues,
    parseNumericValue: cfg.parseNumeric,
    parseBooleanValue: cfg.parseBoolean,
    allowBooleanAttributes: true,
    attributesGroupName: '@_',
    ignoreAttributes: !cfg.parseAttributes,
    removeNSPrefix: cfg.namespaceHandling === 'strip',
    attributeNamePrefix: '@_',
    textNodeName: '#text',
    cdataPropName: '__cdata',
    convertTagValue: true,
    arrayMode: false,
  };
}

/**
 * Strips or transforms namespace prefixes from keys
 */
function processKeys(obj: unknown, config: XmlParserConfig): unknown {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => processKeys(item, cfg));
  }

  const result: Record<string, unknown> = {};
  const keys = Object.keys(obj as Record<string, unknown>);

  for (const key of keys) {
    const value = (obj as Record<string, unknown>)[key];
    let newKey = key;

    if (cfg.namespaceHandling === 'strip' && key.includes(':')) {
      // Strip namespace prefix
      const parts = key.split(':');
      newKey = parts[parts.length - 1];
    } else if (cfg.namespaceHandling === 'replace' && key.includes(':')) {
      // Replace namespace prefix with replacement string
      const parts = key.split(':');
      newKey = `${cfg.namespaceReplacement}${parts[parts.length - 1]}`;
    }

    result[newKey] = processKeys(value, cfg);
  }

  return result;
}

/**
 * Flattens nested XML structure for easier comparison
 */
function flattenObject(obj: unknown, prefix = ''): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  if (obj === null || obj === undefined) {
    return result;
  }

  if (typeof obj !== 'object') {
    if (prefix) {
      result[prefix] = obj;
    }
    return result;
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      const itemPrefix = prefix ? `${prefix}[${index}]` : `[${index}]`;
      Object.assign(result, flattenObject(item, itemPrefix));
    });
    return result;
  }

  const keys = Object.keys(obj as Record<string, unknown>);

  for (const key of keys) {
    const value = (obj as Record<string, unknown>)[key];
    const newPrefix = prefix ? `${prefix}.${key}` : key;

    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      // Check if it's a simple text node wrapped in an object
      const textVal = (value as Record<string, unknown>)['#text'];
      if (textVal !== undefined && Object.keys(value).length === 1) {
        result[newPrefix] = textVal;
      } else {
        Object.assign(result, flattenObject(value, newPrefix));
      }
    } else {
      result[newPrefix] = value;
    }
  }

  return result;
}

/**
 * Parse XML content from a string
 * @param content - XML string content
 * @param path - Optional path for error reporting
 * @param config - Parser configuration
 * @returns Parsed XML data as flattened record
 */
export function parseString(content: string, path?: string, config: XmlParserConfig = {}): XmlParseResult {
  // Check for empty content
  const trimmed = content.trim();
  if (trimmed === '') {
    throw new XmlParserError(
      'XML 内容为空',
      'EMPTY_FILE',
      path
    );
  }

  // Check if it looks like XML
  if (!trimmed.startsWith('<') || !trimmed.includes('>')) {
    throw new XmlParserError(
      '内容不像是有效的 XML',
      'INVALID_INPUT',
      path
    );
  }

  try {
    const options = createParserOptions(config);
    const parser = new XMLParser(options);
    const parsed = parser.parse(content);

    // Process keys to handle namespaces
    const processed = processKeys(parsed, config);

    // Flatten the structure for easier comparison with JSON data
    const flattened = flattenObject(processed);

    // Determine if original was an array
    const isArray = Array.isArray(parsed) ||
      Object.keys(parsed).some(k => k.startsWith('[')) ||
      (Array.isArray(Object.values(parsed)[0]));

    return {
      data: flattened,
      isArray,
      path,
    };
  } catch (error) {
    if (error instanceof XmlParserError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : '未知解析错误';
    throw new XmlParserError(
      `XML 解析失败${path ? ` (${path})` : ''}: ${message}`,
      'PARSE_ERROR',
      path
    );
  }
}

/**
 * Parse an XML file from a file path
 * @param filePath - Path to the XML file
 * @param config - Parser configuration
 * @returns Parsed XML data with metadata
 */
export async function parseFile(filePath: string, config: XmlParserConfig = {}): Promise<XmlParseResult> {
  try {
    const { readFile } = await import('fs/promises');
    const content = await readFile(filePath, 'utf-8');
    return parseString(content, filePath, config);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new XmlParserError(
        `文件不存在: ${filePath}`,
        'FILE_NOT_FOUND',
        filePath
      );
    }
    if (error instanceof XmlParserError) {
      throw error;
    }
    throw new XmlParserError(
      `读取文件失败: ${(error as Error).message}`,
      'INVALID_INPUT',
      filePath
    );
  }
}

/**
 * Check if content is likely XML
 * @param content - Content to check
 * @returns True if content appears to be XML
 */
export function isLikelyXml(content: string): boolean {
  const trimmed = content.trim();
  return trimmed.startsWith('<') && trimmed.endsWith('>') && trimmed.includes('</');
}

/**
 * Get namespace prefix from a tag name
 * @param tagName - The tag name (e.g., "hsp:patientId")
 * @returns The namespace prefix or null if no namespace
 */
export function getNamespacePrefix(tagName: string): string | null {
  const idx = tagName.indexOf(':');
  if (idx === -1) return null;
  return tagName.substring(0, idx);
}

/**
 * Remove namespace prefix from a tag name
 * @param tagName - The tag name
 * @returns The tag name without namespace prefix
 */
export function stripNamespace(tagName: string): string {
  const idx = tagName.indexOf(':');
  if (idx === -1) return tagName;
  return tagName.substring(idx + 1);
}