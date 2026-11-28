// MapMyDay · server/src/utils/photo.js
// Checks a profile photo sent as text (a data URL): JPEG or PNG only, at most 200 KB, really an image.
// Step 5.5 · Week 5 · docs/FILE-STRUCTURE.md

// The browser shrinks the photo before it is sent (client/src/utils/image.js), so a real photo is
// about 10-40 KB. 200 KB is the most the server keeps, counted on the WHOLE text, prefix included:
// that is exactly what is stored in the database.
const MAX_PHOTO_CHARS = 200 * 1024;

// data:image/jpeg;base64,/9j/4AAQ...  Only these two types. Base64 is A-Z a-z 0-9 + / and up to two '='.
// No SVG on purpose: an SVG is a document that can carry a script.
const DATA_URL = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/;

// Every JPEG starts with the bytes FF D8 FF, every PNG with 89 'PNG' 0D 0A 1A 0A.
// Checking them means a file only NAMED image/png, but holding something else, is refused.
const SIGNATURES = {
  jpeg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

// null when the photo is fine, otherwise the message to show.
const photoProblem = (value) => {
  if (typeof value !== 'string') return 'The photo must be sent as text';
  if (value.length > MAX_PHOTO_CHARS) return 'The photo is too large (200 KB at most)';
  const match = DATA_URL.exec(value);
  if (!match) return 'The photo must be a JPEG or PNG image';
  const [, type, base64] = match;
  const bytes = Buffer.from(base64.slice(0, 16), 'base64'); // the first few bytes are enough
  if (!SIGNATURES[type].every((byte, i) => bytes[i] === byte)) return 'The photo is not a real JPEG or PNG image';
  return null;
};

module.exports = { MAX_PHOTO_CHARS, photoProblem };
