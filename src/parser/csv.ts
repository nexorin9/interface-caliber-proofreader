export interface CsvParseResult {
  data: Record<string, string>[];
  headers: string[];
  path?: string;
}

export interface CsvParserConfig {
  /** Auto-detect delimiter (default: true) */
  autoDetect?: boolean;
  /** Custom delimiter (default: auto-detect) */
  delimiter?: string;
  /** Has header row (default: true) */
  hasHeader?: boolean;
  /** Skip empty lines (default: true) */
  skipEmpty?: boolean;
}

/**
 * Check if content is likely CSV
 */
export function isLikelyCsv(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) return false;

  // Check for common CSV patterns: comma/semicolon/tab separated values
  const lines = trimmed.split('\n');
  if (lines.length < 1) return false;

  // Check if line has multiple delimiters
  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;

  // At least 2 delimiters suggests CSV
  return commaCount >= 2 || semicolonCount >= 2 || tabCount >= 2;
}

/**
 * Auto-detect delimiter from content
 */
function detectDelimiter(content: string): string {
  const firstLines = content.split('\n').slice(0, 5);

  const delimiters = [
    { char: ',', name: 'comma' },
    { char: ';', name: 'semicolon' },
    { char: '\t', name: 'tab' },
    { char: '|', name: 'pipe' },
  ];

  let bestDelimiter = ',';
  let bestCount = 0;

  for (const { char, name } of delimiters) {
    const counts = firstLines.map(line => (line.match(new RegExp(`\\${char}`, 'g')) || []).length);
    const totalCount = counts.reduce((a, b) => a + b, 0);
    const consistentCount = counts.filter(c => c > 0).length;

    // Prefer delimiter with most occurrences and most consistent usage
    if (totalCount > bestCount && consistentCount >= counts.length / 2) {
      bestDelimiter = char;
      bestCount = totalCount;
    }
  }

  return bestDelimiter;
}

/**
 * Escape a CSV field
 */
function escapeField(value: string, delimiter: string): string {
  // If field contains delimiter, quotes, or newlines, wrap in quotes
  if (value.includes(delimiter) || value.includes('"') || value.includes('\n')) {
    // Escape existing quotes by doubling them
    const escaped = value.replace(/"/g, '""');
    return `"${escaped}"`;
  }
  return value;
}

/**
 * Parse a CSV string
 * @param content - CSV string content
 * @param path - Optional path for error reporting
 * @param config - Parser configuration
 * @returns Parsed CSV data
 */
export function parseString(content: string, path?: string, config: CsvParserConfig = {}): CsvParseResult {
  const cfg = {
    autoDetect: true,
    delimiter: ',',
    hasHeader: true,
    skipEmpty: true,
    ...config,
  };

  // Check for empty content
  const trimmed = content.trim();
  if (trimmed === '') {
    throw new CsvParserError(
      'CSV 内容为空',
      'EMPTY_FILE',
      path
    );
  }

  // Auto-detect delimiter if enabled
  if (cfg.autoDetect) {
    cfg.delimiter = detectDelimiter(content);
  }

  const delimiter = cfg.delimiter;
  const lines: string[] = [];

  // Parse lines manually to handle proper CSV escaping
  let currentLine = '';
  let inQuotes = false;

  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];

    if (char === '"') {
      if (inQuotes && trimmed[i + 1] === '"') {
        // Escaped quote
        currentLine += '"';
        i++;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === '\n' && !inQuotes) {
      // End of line
      if (currentLine.trim() || !cfg.skipEmpty) {
        lines.push(currentLine);
      }
      currentLine = '';
    } else if (char === '\r') {
      // Skip carriage return
      if (trimmed[i + 1] === '\n') {
        i++; // Skip LF after CR
      }
    } else {
      currentLine += char;
    }
  }

  // Don't forget the last line
  if (currentLine.trim() || !cfg.skipEmpty) {
    lines.push(currentLine);
  }

  if (lines.length === 0) {
    throw new CsvParserError(
      'CSV 内容为空或格式无效',
      'INVALID_INPUT',
      path
    );
  }

  // Parse header
  let headers: string[];
  let dataStartIndex = 0;

  if (cfg.hasHeader) {
    headers = parseLine(lines[0], delimiter);
    dataStartIndex = 1;
  } else {
    // Generate column names
    const firstLine = parseLine(lines[0], delimiter);
    headers = firstLine.map((_, i) => `column${i + 1}`);
  }

  // Parse data rows
  const data: Record<string, string>[] = [];
  for (let i = dataStartIndex; i < lines.length; i++) {
    const values = parseLine(lines[i], delimiter);

    // Handle case where data row has different number of columns than header
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });

    // Include extra columns if present
    if (values.length > headers.length) {
      for (let j = headers.length; j < values.length; j++) {
        row[`_extra_${j - headers.length + 1}`] = values[j];
      }
    }

    data.push(row);
  }

  return {
    data,
    headers,
    path,
  };
}

/**
 * Parse a single CSV line respecting quoted fields
 */
function parseLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        currentField += '"';
        i++;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      // End of field
      fields.push(currentField.trim());
      currentField = '';
    } else {
      currentField += char;
    }
  }

  // Don't forget the last field
  fields.push(currentField.trim());

  return fields;
}

/**
 * Parse a CSV file from a file path
 */
export async function parseFile(filePath: string, config: CsvParserConfig = {}): Promise<CsvParseResult> {
  try {
    const { readFile } = await import('fs/promises');
    const content = await readFile(filePath, 'utf-8');
    return parseString(content, filePath, config);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new CsvParserError(
        `文件不存在: ${filePath}`,
        'FILE_NOT_FOUND',
        filePath
      );
    }
    if (error instanceof CsvParserError) {
      throw error;
    }
    throw new CsvParserError(
      `读取文件失败: ${(error as Error).message}`,
      'INVALID_INPUT',
      filePath
    );
  }
}

/**
 * Convert data back to CSV string
 */
export function toCSV(data: Record<string, string>[], headers?: string[]): string {
  if (data.length === 0) return '';

  const headerList = headers || Object.keys(data[0]);
  const lines: string[] = [];

  // Header line
  lines.push(headerList.map(h => escapeField(h, ',')).join(','));

  // Data lines
  for (const row of data) {
    const values = headerList.map(h => escapeField(row[h] || '', ','));
    lines.push(values.join(','));
  }

  return lines.join('\n');
}

/**
 * Custom error type for CSV parsing operations
 */
export class CsvParserError extends Error {
  constructor(
    message: string,
    public readonly code: 'FILE_NOT_FOUND' | 'PARSE_ERROR' | 'INVALID_INPUT' | 'EMPTY_FILE',
    public readonly path?: string
  ) {
    super(message);
    this.name = 'CsvParserError';
  }
}