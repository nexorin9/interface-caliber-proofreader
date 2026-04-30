import { parseString, isLikelyCsv, toCSV, CsvParserError } from './csv.js';

describe('CSV Parser', () => {
  describe('parseString', () => {
    it('should parse a simple CSV string', () => {
      const csv = 'name,age,city\n张三,25,北京';
      const result = parseString(csv);
      expect(result.headers).toEqual(['name', 'age', 'city']);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('张三');
    });

    it('should handle semicolon delimiter', () => {
      const csv = 'name;age\n张三;25';
      const result = parseString(csv, undefined, { autoDetect: true });
      expect(result.headers).toEqual(['name', 'age']);
    });

    it('should throw error for empty content', () => {
      expect(() => parseString('')).toThrow(CsvParserError);
    });

    it('should skip empty lines by default', () => {
      const csv = 'name,age\n张三,25\n\n李四,30';
      const result = parseString(csv, undefined, { skipEmpty: true });
      expect(result.data).toHaveLength(2);
    });

    it('should handle tab delimiter', () => {
      const csv = 'name\tage\n张三\t25';
      const result = parseString(csv, undefined, { autoDetect: true });
      expect(result.headers).toEqual(['name', 'age']);
    });

    it('should generate column names when hasHeader is false', () => {
      const csv = '张三,25';
      const result = parseString(csv, undefined, { hasHeader: false });
      expect(result.headers).toEqual(['column1', 'column2']);
    });

    it('should handle extra columns', () => {
      const csv = 'name,age\n张三,25,北京';
      const result = parseString(csv);
      expect(result.data[0].name).toBe('张三');
      expect(result.data[0].age).toBe('25');
    });
  });

  describe('isLikelyCsv', () => {
    it('should return true for comma-delimited content', () => {
      expect(isLikelyCsv('a,b,c\n1,2,3')).toBe(true);
    });

    it('should return false for single column content', () => {
      expect(isLikelyCsv('just one value')).toBe(false);
    });

    it('should return false for non-CSV content', () => {
      expect(isLikelyCsv('{"key": "value"}')).toBe(false);
    });
  });

  describe('toCSV', () => {
    it('should convert data back to CSV', () => {
      const data = [{ name: '张三', age: '25' }];
      const result = toCSV(data);
      expect(result).toBe('name,age\n张三,25');
    });
  });

  describe('error handling', () => {
    it('should throw specific error codes', () => {
      try {
        parseString('');
      } catch (error) {
        expect(error).toBeInstanceOf(CsvParserError);
        expect((error as CsvParserError).code).toBe('EMPTY_FILE');
      }
    });
  });
});