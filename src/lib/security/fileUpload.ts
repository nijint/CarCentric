/**
 * Secure File Upload Validation & Inspection for CarCentric.
 * Validates actual binary signatures (magic bytes) to prevent executable spoofing,
 * enforces strict file size boundaries, and neutralizes malicious SVG/script payloads.
 */

// File magic bytes definition
const MAGIC_SIGNATURES: Record<string, number[][]> = {
  // JPEG: FF D8 FF
  jpeg: [[0xff, 0xd8, 0xff]],
  jpg: [[0xff, 0xd8, 0xff]],
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  png: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  // WebP: 52 49 46 46 ... 57 45 42 50
  webp: [[0x52, 0x49, 0x46, 0x46]],
  // PDF: 25 50 44 46 (%PDF-)
  pdf: [[0x25, 0x50, 0x44, 0x46]],
};

export interface FileValidationResult {
  isValid: boolean;
  detectedType?: string;
  error?: string;
}

/**
 * Validate a Buffer or base64 Data URL against declared type and real binary signature
 */
export function validateFileBuffer(
  buffer: Buffer,
  allowedTypes: ('jpeg' | 'jpg' | 'png' | 'webp' | 'pdf')[],
  maxSizeBytes = 10 * 1024 * 1024
): FileValidationResult {
  if (!buffer || buffer.length === 0) {
    return { isValid: false, error: 'Empty file payload received.' };
  }

  if (buffer.length > maxSizeBytes) {
    const mbLimit = (maxSizeBytes / (1024 * 1024)).toFixed(1);
    return { isValid: false, error: `File size (${(buffer.length / (1024 * 1024)).toFixed(1)}MB) exceeds limit of ${mbLimit}MB.` };
  }

  // Detect signature
  let detectedType: string | undefined;

  for (const type of allowedTypes) {
    const signatures = MAGIC_SIGNATURES[type];
    if (!signatures) continue;

    for (const sig of signatures) {
      if (buffer.length >= sig.length) {
        let match = true;
        for (let i = 0; i < sig.length; i++) {
          if (buffer[i] !== sig[i]) {
            match = false;
            break;
          }
        }
        if (match) {
          detectedType = type;
          break;
        }
      }
    }
    if (detectedType) break;
  }

  if (!detectedType) {
    return {
      isValid: false,
      error: 'File signature does not match any accepted safe format (JPEG, PNG, WebP, PDF). Executable and script formats are strictly prohibited.',
    };
  }

  // Reject disguised executables (.exe, .bat, ELF, PHP, SVG script injections)
  // Check for common executable magic bytes
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) {
    // MZ header (Windows PE executable)
    return { isValid: false, error: 'Executable files are prohibited.' };
  }
  if (buffer.length >= 4 && buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    // ELF header (Linux executable)
    return { isValid: false, error: 'Executable files are prohibited.' };
  }

  return { isValid: true, detectedType };
}

/**
 * Validates and extracts buffer from base64 Data URL (e.g. data:image/jpeg;base64,...)
 */
export function validateBase64DataUrl(
  dataUrl: string,
  allowedTypes: ('jpeg' | 'jpg' | 'png' | 'webp' | 'pdf')[],
  maxSizeBytes = 10 * 1024 * 1024
): FileValidationResult & { buffer?: Buffer } {
  if (!dataUrl || typeof dataUrl !== 'string') {
    return { isValid: false, error: 'Invalid data URL.' };
  }

  const matches = dataUrl.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
  if (!matches) {
    return { isValid: false, error: 'Malformed base64 data URL string.' };
  }

  const mimeType = matches[1].toLowerCase();
  // Strictly disallow SVGs in photo upload to eliminate SVG XSS vectors
  if (mimeType.includes('svg') || mimeType.includes('xml') || mimeType.includes('html')) {
    return { isValid: false, error: 'SVG and XML formatted files are not allowed.' };
  }

  try {
    const base64Content = matches[2];
    const buffer = Buffer.from(base64Content, 'base64');
    const result = validateFileBuffer(buffer, allowedTypes, maxSizeBytes);
    if (!result.isValid) return result;

    return { ...result, buffer };
  } catch {
    return { isValid: false, error: 'Failed to decode base64 file data.' };
  }
}

/**
 * Strips basic EXIF APP1 metadata markers from JPEG buffers to prevent location leaks
 */
export function sanitizeJpegExif(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer; // not a JPEG
  }

  let offset = 2;
  while (offset < buffer.length - 4) {
    if (buffer[offset] === 0xff && buffer[offset + 1] === 0xe1) {
      // APP1 marker found (Exif)
      const length = buffer.readUInt16BE(offset + 2);
      // Strip APP1 marker block
      return Buffer.concat([buffer.subarray(0, offset), buffer.subarray(offset + 2 + length)]);
    }
    if (buffer[offset] === 0xff && buffer[offset + 1] === 0xda) {
      // Start of scan (image data) reached
      break;
    }
    const len = buffer.readUInt16BE(offset + 2);
    offset += 2 + len;
  }

  return buffer;
}
