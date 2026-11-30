// MapMyDay · client/src/utils/image.js
// Shrinks a chosen photo in the browser (canvas, about 256 px, JPEG) so it can be saved as small text.
// Step 5.5 · Week 5 · docs/FILE-STRUCTURE.md

// WHY IN THE BROWSER: a phone photo is often 3-8 MB. Sending it would be slow on mobile data, and
// the server refuses anything over 200 KB anyway (server/src/utils/photo.js). Drawn again at 256 px
// on a <canvas> and saved as JPEG, the same photo is about 10-40 KB. The original never leaves the device.

export const PHOTO_SIZE = 256; // the longest side, in pixels. A profile photo is shown much smaller.
export const MAX_PHOTO_CHARS = 200 * 1024; // the same limit as the server, on the whole text
const QUALITIES = [0.85, 0.7, 0.55, 0.4]; // try good quality first; lower it only if still too big

// The new width and height: the longest side becomes `max`, the shape stays the same.
// A photo that is already small is never made bigger. Pure, so it is tested in image.test.js.
export const fitSize = (width, height, max = PHOTO_SIZE) => {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
};

// Reads the picture. imageOrientation 'from-image' turns phone photos the right way up (a phone
// often saves a portrait photo lying on its side, with a note saying "rotate me").
const readImage = async (file) => {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This image cannot be read. Try a JPEG or PNG photo.');
  }
};

// file: from <input type="file">. -> { dataUrl, width, height, chars }
// Throws an Error with a message for the user when it is not an image or cannot be made small enough.
export const shrinkPhoto = async (file) => {
  if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file, such as a JPEG or PNG photo.');
  const image = await readImage(file);
  const { width, height } = fitSize(image.width, image.height);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  // JPEG has no see-through parts. Without this, the clear parts of a PNG would turn black.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  image.close?.(); // free the full-size picture's memory now, not later

  for (const quality of QUALITIES) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality); // 'data:image/jpeg;base64,...'
    if (dataUrl.length <= MAX_PHOTO_CHARS) return { dataUrl, width, height, chars: dataUrl.length };
  }
  // At 256 px this never really happens; it is here so the server's limit is never a surprise.
  throw new Error('This photo cannot be made small enough. Try another one.');
};

// 18432 -> '18 KB'. For "Saved: 256 × 192, 18 KB".
export const formatKb = (chars) => `${Math.max(1, Math.round(chars / 1024))} KB`;
