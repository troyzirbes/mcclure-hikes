export const photoTypes = ["image/jpeg", "image/png", "image/webp"];
export const maxPhotoSize = 10 * 1024 * 1024;
export function validatePhoto(file: { type: string; size: number }) {
  if (!photoTypes.includes(file.type)) return "Choose a JPEG, PNG or WebP image.";
  if (file.size > maxPhotoSize) return "Each photo must be 10 MB or smaller.";
  if (file.size === 0) return "This image is empty. Choose another photo.";
  return "";
}
