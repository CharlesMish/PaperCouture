// Imported pixels never enter a board or a DOM fragment. Treat even a Pattern
// Lab SVG as an image, then keep just a bounded still PNG. Ignore edit links.
export const FILE_LIMIT = 24 * 1024 * 1024;
const EDGE = 2048;
const MAX_PIXELS = 50_000_000;
export const FORMAT = 'paper-couture.paper';

export interface PaperImageSource {
  name: string;
  ratio: number;
  pixel: boolean;
  single: boolean;
}

function imageName(value: unknown) {
  return (
    (typeof value === 'string' &&
      value
        .replace(/[<>\u0000-\u001f]/g, '')
        .trim()
        .slice(0, 60)
        .trimEnd()) ||
    'My picture'
  );
}
export function checkSource(image: PaperImageSource) {
  if (
    !image ||
    imageName(image.name) !== image.name ||
    !Number.isFinite(image.ratio) ||
    image.ratio < 1 / 40 ||
    image.ratio > 40 ||
    typeof image.pixel !== 'boolean' ||
    typeof image.single !== 'boolean'
  )
    throw new Error('Use a picture or tile with an aspect ratio between 1:40 and 40:1.');
}

// Wait for dimensions before asking the browser for the full pixel buffer.
// Never place the supplied source directly in a live document.
async function decode(src: string, retained: boolean): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  try {
    if (!image.complete)
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = reject;
      });
    const w = image.naturalWidth,
      h = image.naturalHeight;
    if (!w || !h) throw new Error('The image could not be read.');
    if (w * h > MAX_PIXELS || (retained && Math.max(w, h) > EDGE))
      throw new Error('Try a smaller photo or a tile below 50 megapixels.');
    await image.decode();
    return image;
  } catch (e) {
    if (e instanceof Error && !(e instanceof DOMException)) throw e;
    throw new Error('The image could not be read. Try a PNG, JPEG or WebP.');
  } finally {
    image.onload = image.onerror = null;
  }
}

function isPNG(b: Uint8Array) {
  return [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => b[i] === v);
}

export async function decodeRetained(blob: Blob): Promise<HTMLImageElement> {
  if (
    !(blob instanceof Blob) ||
    blob.type !== 'image/png' ||
    blob.size > FILE_LIMIT ||
    !isPNG(new Uint8Array(await blob.slice(0, 8).arrayBuffer()))
  )
    throw new Error('The saved picture is damaged.');
  const url = URL.createObjectURL(blob);
  try {
    return await decode(url, true);
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

async function rasterize(src: string, pixel: boolean) {
  const image = await decode(src, false);
  const w = image.naturalWidth,
    h = image.naturalHeight;
  const size = Math.min(1, EDGE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * size));
  canvas.height = Math.max(1, Math.round(h * size));
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('There is too little memory to prepare this paper.');
    ctx.imageSmoothingEnabled = !pixel;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('The image could not be saved as a PNG.'))),
        'image/png',
      ),
    );
    return { png, ratio: w / h };
  } finally {
    canvas.width = canvas.height = 0;
  }
}

function pngData(src: string) {
  const prefix = 'data:image/png;base64,';
  if (typeof src !== 'string' || !src.startsWith(prefix)) throw new Error('The paper needs an embedded PNG.');
  const bytes = atob(src.slice(prefix.length));
  const raw = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) raw[i] = bytes.charCodeAt(i);
  // Keep the PNG byte-for-byte for stable IDs across browser engines. Only
  // bounded, static PNGs can be authored by the exporter and accepted here.
  const header = new DataView(raw.buffer);
  if (!isPNG(raw) || raw.length < 33 || header.getUint32(16) > EDGE || header.getUint32(20) > EDGE)
    throw new Error('The paper needs a PNG no larger than 2048 pixels on either side.');
  for (let i = 8; i + 12 <= raw.length; i += header.getUint32(i) + 12) {
    if (header.getUint32(i + 4) === 0x6163544c) throw new Error('This paper needs a still image.');
  }
  return new Blob([raw], { type: 'image/png' });
}

export async function readPaperFile(
  file: File,
): Promise<{ png: Blob; source: PaperImageSource; recipe?: unknown }> {
  if (!file.size || file.size > FILE_LIMIT) throw new Error('Choose a non-empty file up to 24 MB.');
  if (file.name.toLowerCase().endsWith('.json') || file.type === 'application/json') {
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error('This JSON file is unreadable.');
    }
    if (data?.format === FORMAT && data.version === 1) {
      const { name, ratio, pixel, single, src } = data.image ?? {};
      const source = { name, ratio, pixel, single };
      checkSource(source);
      if (!data.recipe) throw new Error('Missing paper settings.');
      return { png: pngData(src), source, recipe: data.recipe };
    }
    const src = data?.image?.src,
      w = data?.repeat?.width,
      h = data?.repeat?.height;
    if (
      data?.format !== 'pattern-lab.tile' ||
      data.version !== 1 ||
      typeof src !== 'string' ||
      !/^data:image\/(?:png|webp|svg\+xml)(?:;[^,]*)?,/i.test(src) ||
      !Number.isFinite(w) ||
      !Number.isFinite(h) ||
      w <= 0 ||
      h <= 0
    )
      throw new Error('Choose a Pattern Lab tile or a Paper Couture paper with the picture inside.');
    const source = {
      name: imageName(data.name),
      ratio: w / h,
      pixel: data.rendering === 'pixelated',
      single: false,
    };
    checkSource(source);
    return { png: (await rasterize(src, source.pixel)).png, source };
  }
  const magic = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const tag = String.fromCharCode(...magic);
  const type = isPNG(magic)
    ? 'image/png'
    : magic[0] === 255 && magic[1] === 216 && magic[2] === 255
      ? 'image/jpeg'
      : tag.startsWith('RIFF') && tag.endsWith('WEBP')
        ? 'image/webp'
        : undefined;
  if (!type) throw new Error('Choose a PNG, JPEG, WebP, Pattern Lab tile or saved paper.');
  const url = URL.createObjectURL(file.slice(0, file.size, type));
  try {
    const { png, ratio } = await rasterize(url, false);
    const source = { name: imageName(file.name.replace(/\.[^.]+$/, '')), ratio, pixel: false, single: true };
    checkSource(source);
    return { png, source };
  } finally {
    URL.revokeObjectURL(url);
  }
}
