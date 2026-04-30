import { parseString, isLikelyXml, XmlParserError } from './xml.js';

type XmlData = Record<string, unknown>;

describe('XML Parser', () => {
  describe('parseString', () => {
    it('should parse a simple XML string', () => {
      const xml = '<patient><patientId>12345</patientId><name>张三</name></patient>';
      const result = parseString(xml);
      const data = result.data as XmlData;
      expect(data['patient.patientId']).toBe(12345);
      expect(data['patient.name']).toBe('张三');
    });

    it('should throw error for empty content', () => {
      expect(() => parseString('')).toThrow(XmlParserError);
      expect(() => parseString('')).toThrow('XML 内容为空');
    });

    it('should throw error for invalid XML', () => {
      expect(() => parseString('not xml')).toThrow(XmlParserError);
      expect(() => parseString('not xml')).toThrow('内容不像是有效的 XML');
    });

    it('should handle nested elements', () => {
      const xml = '<root><parent><child1>value1</child1></parent></root>';
      const result = parseString(xml);
      const data = result.data as XmlData;
      expect(data['root.parent.child1']).toBe('value1');
    });

    it('should flatten nested structures for easier comparison', () => {
      const xml = '<root><hospital><department><doctor>赵六</doctor></department></hospital></root>';
      const result = parseString(xml);
      const data = result.data as XmlData;
      expect(data['root.hospital.department.doctor']).toBe('赵六');
    });
  });

  describe('isLikelyXml', () => {
    it('should return true for valid XML', () => {
      expect(isLikelyXml('<root></root>')).toBe(true);
      expect(isLikelyXml('<root><child></child></root>')).toBe(true);
    });

    it('should return false for non-XML content', () => {
      expect(isLikelyXml('not xml')).toBe(false);
      expect(isLikelyXml('{"key": "value"}')).toBe(false);
      expect(isLikelyXml('')).toBe(false);
    });

    it('should return false for incomplete XML', () => {
      expect(isLikelyXml('<root')).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should throw specific error codes', () => {
      try {
        parseString('');
      } catch (error) {
        expect(error).toBeInstanceOf(XmlParserError);
        expect((error as XmlParserError).code).toBe('EMPTY_FILE');
      }

      try {
        parseString('invalid');
      } catch (error) {
        expect((error as XmlParserError).code).toBe('INVALID_INPUT');
      }
    });
  });
});