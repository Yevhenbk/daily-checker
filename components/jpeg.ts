const LONGEST_SIDE = 1600; // enough to read small print, small enough to send quickly
const THUMB_SIDE = 480;

/** Draws an image or video frame into a JPEG data URL no larger than needed. */
export function toJpeg(source: CanvasImageSource, width: number, height: number, longest = LONGEST_SIDE) {
  const scale = Math.min(1, longest / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

/** A picked photo as a JPEG data URL, turned upright and shrunk, with a small copy for lists. */
export async function fileToPhoto(file: File) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const photo = toJpeg(image, image.width, image.height);
  const thumb = toJpeg(image, image.width, image.height, THUMB_SIDE);
  image.close();
  return { photo, thumb };
}

export async function fileToJpeg(file: File) {
  return (await fileToPhoto(file)).photo;
}
