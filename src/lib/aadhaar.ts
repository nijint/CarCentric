/**
 * Official Verhoeff Checksum Algorithm Implementation for Indian UIDAI Aadhaar Validation
 *
 * UIDAI uses the Verhoeff dihedral group D5 algorithm for calculating the checksum
 * digit (12th digit) of all Aadhaar numbers.
 */

// Multiplication table (d table)
const d: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

// Permutation table (p table)
const p: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

// Inverse table
const inv: number[] = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

/**
 * Validates a number string using the Verhoeff algorithm
 */
export function validateVerhoeff(numStr: string): boolean {
  let c = 0;
  const invertedArray = numStr.split('').map(Number).reverse();

  for (let i = 0; i < invertedArray.length; i++) {
    c = d[c][p[i % 8][invertedArray[i]]];
  }

  return c === 0;
}

/**
 * Computes the Verhoeff checksum digit for an 11-digit string
 */
export function generateVerhoeffCheckDigit(numStr: string): number {
  let c = 0;
  const invertedArray = numStr.split('').map(Number).reverse();

  for (let i = 0; i < invertedArray.length; i++) {
    c = d[c][p[(i + 1) % 8][invertedArray[i]]];
  }

  return inv[c];
}

/**
 * Validates an Indian Aadhaar number:
 * 1. Must be exactly 12 digits
 * 2. Cannot start with '0' or '1' (UIDAI specification)
 * 3. Must pass the official Verhoeff Checksum Algorithm
 */
export function validateAadhaarNumber(aadhaarInput: string): { isValid: boolean; error?: string } {
  const clean = aadhaarInput.replace(/\s+/g, '').replace(/-/g, '');

  if (!/^\d+$/.test(clean)) {
    return { isValid: false, error: 'Aadhaar must contain numeric digits only.' };
  }

  if (clean.length !== 12) {
    return { isValid: false, error: `Aadhaar must be exactly 12 digits (currently ${clean.length} digits).` };
  }

  if (clean.startsWith('0') || clean.startsWith('1')) {
    return { isValid: false, error: 'Valid UIDAI Aadhaar numbers cannot begin with 0 or 1.' };
  }

  if (!validateVerhoeff(clean)) {
    return { isValid: false, error: 'Invalid Aadhaar checksum (failed UIDAI Verhoeff validation).' };
  }

  return { isValid: true };
}

/**
 * Format string as XXXX XXXX XXXX
 */
export function formatAadhaar(val: string): string {
  const clean = val.replace(/\D/g, '').slice(0, 12);
  const parts: string[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    parts.push(clean.substring(i, i + 4));
  }
  return parts.join(' ');
}

/**
 * Mask Aadhaar string as •••• •••• 1234
 */
export function maskAadhaar(val: string): string {
  const clean = val.replace(/\D/g, '');
  if (clean.length < 4) return clean;
  const lastFour = clean.slice(-4);
  return `•••• •••• ${lastFour}`;
}

/**
 * Generate a guaranteed valid sample 12-digit Aadhaar for testing/demo purposes
 */
export function generateSampleValidAadhaar(): string {
  // Generate 11 random digits starting with 2-9
  const firstDigit = Math.floor(Math.random() * 8) + 2; // 2-9
  let digits = firstDigit.toString();
  for (let i = 0; i < 10; i++) {
    digits += Math.floor(Math.random() * 10).toString();
  }
  const checkDigit = generateVerhoeffCheckDigit(digits);
  return formatAadhaar(digits + checkDigit.toString());
}
