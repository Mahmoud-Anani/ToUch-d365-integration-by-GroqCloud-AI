import { randomUUID } from 'node:crypto';
import { ValidationError } from '../errors';

/**
 * Images travel from the browser as data URLs. Only the raw base64 payload is
 * handed to the local model; the canonical data URL is kept on the message so
 * the user can still see what was sent after a reload.
 */
export type ChatImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

export interface ChatImage {
  id: string;
  mediaType: ChatImageMediaType;
  /** Canonical `data:<mediaType>;base64,...` string. */
  url: string;
  name?: string;
  bytes: number;
}

export interface ChatImageConfig {
  maxBytes: number;
  maxPerMessage: number;
  maxPerConversation: number;
}

const DATA_URL_PATTERN = /^data:image\/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/i;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const MAX_NAME_CHARS = 120;

const SIGNATURES: Record<ChatImageMediaType, (bytes: Buffer) => boolean> = {
  'image/png': (bytes) =>
    bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/jpeg': (bytes) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/webp': (bytes) =>
    bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP',
  'image/gif': (bytes) =>
    bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii')),
};

function normaliseMediaType(raw: string): ChatImageMediaType {
  const value = raw.toLowerCase();
  if (value === 'jpg' || value === 'jpeg') return 'image/jpeg';
  if (value === 'png' || value === 'webp' || value === 'gif') return `image/${value}`;
  throw new ValidationError('Unsupported image type. Use PNG, JPEG, WebP or GIF.');
}

function decodeImage(value: unknown, maxBytes: number): ChatImage {
  if (typeof value === 'string') {
    return decodeDataUrl(value, maxBytes);
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const item = value as Record<string, unknown>;
    if (typeof item.url !== 'string') {
      throw new ValidationError('Each image must include a data URL.');
    }
    const image = decodeDataUrl(item.url, maxBytes);
    if (typeof item.name === 'string') {
      const name = item.name.replace(CONTROL_CHARS, '').trim().slice(0, MAX_NAME_CHARS);
      if (name) image.name = name;
    }
    return image;
  }
  throw new ValidationError('Each image must be a data URL.');
}

function decodeDataUrl(value: string, maxBytes: number): ChatImage {
  const match = DATA_URL_PATTERN.exec(value.trim());
  if (!match) {
    throw new ValidationError('Unsupported image format. Use a PNG, JPEG, WebP or GIF data URL.');
  }
  const mediaType = normaliseMediaType(match[1]!);
  const bytes = Buffer.from(match[2]!, 'base64');
  if (bytes.length === 0) throw new ValidationError('An attached image is empty.');
  if (bytes.length > maxBytes) {
    throw new ValidationError(`Each image must be at most ${Math.floor(maxBytes / 1024 / 1024)} MB.`);
  }
  if (!SIGNATURES[mediaType](bytes)) {
    throw new ValidationError('An attached image does not match its declared type.');
  }
  return {
    id: randomUUID(),
    mediaType,
    url: `data:${mediaType};base64,${bytes.toString('base64')}`,
    bytes: bytes.length,
  };
}

/**
 * Validates untrusted input from the chat endpoint. Malformed or oversized
 * images fail the whole turn rather than being silently dropped.
 */
export function normalizeImages(raw: unknown, config: ChatImageConfig): ChatImage[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new ValidationError('"images" must be an array.');
  if (raw.length > config.maxPerMessage) {
    throw new ValidationError(`You can attach at most ${config.maxPerMessage} images per message.`);
  }
  return raw.map((item) => decodeImage(item, config.maxBytes));
}

/** Ollama expects raw base64 (no data URL prefix) in its `images` field. */
export function toModelImages(images: ChatImage[] | undefined): string[] | undefined {
  if (!images || images.length === 0) return undefined;
  return images.map((image) => image.url.slice(image.url.indexOf(',') + 1));
}

/**
 * Chat history is bounded, but a few large images can still dominate the store.
 * Keep the newest attachments and strip the payload from older messages.
 */
export function pruneStoredImages<T extends { images?: ChatImage[] }>(
  messages: T[],
  maxImages: number,
): void {
  let seen = 0;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const images = messages[index]?.images;
    if (!images || images.length === 0) continue;
    seen += images.length;
    if (seen > maxImages) {
      const keep = Math.max(0, images.length - (seen - maxImages));
      if (keep === 0) delete messages[index]!.images;
      else messages[index]!.images = images.slice(-keep);
    }
  }
}
