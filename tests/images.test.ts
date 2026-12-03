import { describe, expect, it } from 'vitest';
import { normalizeImages, pruneStoredImages, toModelImages, type ChatImage } from '../src/chat/images';
import { ValidationError } from '../src/errors';

const config = { maxBytes: 2 * 1024 * 1024, maxPerMessage: 3, maxPerConversation: 2 };

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02]);
const pngUrl = `data:image/png;base64,${PNG_BYTES.toString('base64')}`;

function image(bytes = 10, id = 'img'): ChatImage {
  return { id, mediaType: 'image/png', url: pngUrl, bytes };
}

describe('normalizeImages', () => {
  it('accepts a canonical image data URL', () => {
    const images = normalizeImages([pngUrl], config);
    expect(images).toHaveLength(1);
    expect(images[0]).toMatchObject({ mediaType: 'image/png', bytes: PNG_BYTES.length });
    expect(images[0]!.url).toBe(pngUrl);
    expect(images[0]!.id).toEqual(expect.any(String));
  });

  it('accepts an object with a sanitised name', () => {
    const images = normalizeImages([{ url: pngUrl, name: '  defect\u0007.png  ' }], config);
    expect(images[0]!.name).toBe('defect.png');
  });

  it('normalises jpg to jpeg', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    const images = normalizeImages([`data:image/jpg;base64,${jpeg.toString('base64')}`], config);
    expect(images[0]!.mediaType).toBe('image/jpeg');
    expect(images[0]!.url).toMatch(/^data:image\/jpeg;base64,/);
  });

  it('rejects non-array input and too many images', () => {
    expect(() => normalizeImages('image', config)).toThrow(ValidationError);
    expect(() => normalizeImages([pngUrl, pngUrl, pngUrl, pngUrl], config)).toThrow(/at most 3 images/);
  });

  it('rejects unsupported types, oversized payloads and magic-byte mismatches', () => {
    expect(() => normalizeImages(['data:image/svg+xml;base64,AAAA'], config)).toThrow(/Unsupported image/);
    const big = Buffer.alloc(config.maxBytes + 1, 1);
    expect(() => normalizeImages([`data:image/png;base64,${big.toString('base64')}`], config)).toThrow(/at most 2 MB/);
    expect(() => normalizeImages(['data:image/png;base64,AAAA'], config)).toThrow(/does not match/);
  });

  it('extracts raw base64 for the model', () => {
    expect(toModelImages([image()])).toEqual([PNG_BYTES.toString('base64')]);
    expect(toModelImages([])).toBeUndefined();
  });
});

describe('pruneStoredImages', () => {
  it('keeps the newest images and strips older payloads', () => {
    const messages = [
      { images: [image(1, 'old-1'), image(1, 'old-2')] },
      { images: [] },
      { images: [image(1, 'new-1'), image(1, 'new-2')] },
    ];
    pruneStoredImages(messages, 2);
    expect(messages[0]!.images).toBeUndefined();
    expect(messages[2]!.images!.map((item) => item.id)).toEqual(['new-1', 'new-2']);
  });
});
