import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateIndianPhone,
  validateVehicleRegNo,
  validateVIN,
  validatePasswordStrength,
  sanitizeString,
  sanitizeText,
  isUUID,
} from '../validation.ts';
import { validateFileBuffer, validateBase64DataUrl } from '../fileUpload.ts';

const expect = (actual: unknown) => ({
  toBe: (expected: unknown) => assert.strictEqual(actual, expected),
  toEqual: (expected: unknown) => assert.deepStrictEqual(actual, expected),
});

describe('CarCentric Production Security Suite', () => {
  describe('1. Phone Number Validation', () => {
    it('accepts valid 10-digit Indian phone numbers', () => {
      expect(validateIndianPhone('9876543210').isValid).toBe(true);
      expect(validateIndianPhone('+91 98765 43210').isValid).toBe(true);
      expect(validateIndianPhone('09876543210').isValid).toBe(true);
      expect(validateIndianPhone('8123456789').normalized).toBe('8123456789');
    });

    it('rejects invalid phone numbers', () => {
      expect(validateIndianPhone('1234567890').isValid).toBe(false); // starts with 1
      expect(validateIndianPhone('98765').isValid).toBe(false); // too short
      expect(validateIndianPhone('abcdefghij').isValid).toBe(false); // non-numeric
    });
  });

  describe('2. Vehicle Registration Validation', () => {
    it('accepts standard Indian registration formats', () => {
      expect(validateVehicleRegNo('KA01AB1234').isValid).toBe(true);
      expect(validateVehicleRegNo('DL-3C-AA-1234').isValid).toBe(true);
      expect(validateVehicleRegNo('MH 12 1234').isValid).toBe(true);
      expect(validateVehicleRegNo('22BH1234AA').isValid).toBe(true); // Bharat series
    });

    it('rejects invalid vehicle registrations', () => {
      expect(validateVehicleRegNo('INVALID123').isValid).toBe(false);
      expect(validateVehicleRegNo('123456').isValid).toBe(false);
    });
  });

  describe('3. ISO 3779 VIN Validation', () => {
    it('accepts valid 17-char VIN strings without I, O, Q', () => {
      const validVin = '1HGCR2F83HA123456';
      expect(validateVIN(validVin).isValid).toBe(true);
      expect(validateVIN(validVin).normalized).toBe(validVin);
    });

    it('rejects VINs with invalid length or prohibited characters', () => {
      expect(validateVIN('1HGCR2F83HA12345').isValid).toBe(false); // 16 chars
      expect(validateVIN('1HGCR2F83IA123456').isValid).toBe(false); // contains 'I'
      expect(validateVIN('1HGCR2F83OA123456').isValid).toBe(false); // contains 'O'
      expect(validateVIN('1HGCR2F83QA123456').isValid).toBe(false); // contains 'Q'
    });
  });

  describe('4. Password Complexity Validation', () => {
    it('accepts compliant passwords', () => {
      expect(validatePasswordStrength('SecurePass123!').isValid).toBe(true);
      expect(validatePasswordStrength('CarCentric#2026').isValid).toBe(true);
    });

    it('rejects weak passwords', () => {
      expect(validatePasswordStrength('short').isValid).toBe(false); // < 8
      expect(validatePasswordStrength('alllowercase1').isValid).toBe(false); // no upper
      expect(validatePasswordStrength('ALLUPPERCASE1').isValid).toBe(false); // no lower
      expect(validatePasswordStrength('NoNumbersHere!').isValid).toBe(false); // no digit
    });
  });

  describe('5. Text Sanitization (XSS Defense)', () => {
    it('strips script tags and HTML elements', () => {
      const dirty = '<script>alert("xss")</script><b>Toyota</b> Fortuner';
      expect(sanitizeString(dirty)).toBe('Toyota Fortuner');
      expect(sanitizeText(dirty)).toBe('Toyota Fortuner');
    });

    it('removes null bytes', () => {
      const nullByteString = 'Car\0Centric';
      expect(sanitizeString(nullByteString)).toBe('CarCentric');
    });
  });

  describe('6. Binary File Signature & Upload Security', () => {
    it('identifies genuine PNG magic bytes', () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      const res = validateFileBuffer(pngBuffer, ['png']);
      expect(res.isValid).toBe(true);
      expect(res.detectedType).toBe('png');
    });

    it('identifies genuine JPEG magic bytes', () => {
      const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
      const res = validateFileBuffer(jpegBuffer, ['jpeg', 'jpg']);
      expect(res.isValid).toBe(true);
    });

    it('rejects executable headers (MZ Windows PE, ELF)', () => {
      const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00]); // MZ
      const res = validateFileBuffer(exeBuffer, ['jpeg', 'png']);
      expect(res.isValid).toBe(false);
    });

    it('rejects SVG and XML disguised uploads', () => {
      const svgDataUrl = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
      const res = validateBase64DataUrl(svgDataUrl, ['jpeg', 'png', 'webp']);
      expect(res.isValid).toBe(false);
    });
  });

  describe('7. UUID Format Validation', () => {
    it('validates genuine UUIDs and rejects invalid strings', () => {
      expect(isUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
      expect(isUUID('not-a-uuid')).toBe(false);
    });
  });
});
