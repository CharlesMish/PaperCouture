import type { Card } from './album';

export function png(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG unavailable'))), 'image/png');
  });
}

/** Two photographs on one sheet, retaining both complete frames. */
export async function printSpread(pages: { card: Card; photo: HTMLImageElement }[]) {
  await Promise.all([document.fonts.ready, ...pages.map((p) => p.photo.decode())]);
  const sheet = document.createElement('canvas');
  sheet.width = 2592;
  sheet.height = 1250;
  const c = sheet.getContext('2d')!;
  c.fillStyle = '#f5f1e7';
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.fillStyle = '#173b39';
  c.font = '700 53px signature, Georgia, serif';
  c.fillText('Paper Couture', 70, 85);
  c.fillStyle = '#9c4528';
  c.font = '700 23px cloth, sans-serif';
  c.textAlign = 'right';
  c.fillText('L O O K B O O K', 2522, 80);
  c.fillStyle = '#bdbaa9';
  c.fillRect(70, 112, 2452, 2);
  c.textAlign = 'left';
  for (const [i, { card, photo }] of pages.entries()) {
    const x = 70 + i * 1252;
    const scale = Math.min(1200 / photo.naturalWidth, 900 / photo.naturalHeight);
    const width = scale * photo.naturalWidth,
      height = scale * photo.naturalHeight;
    c.drawImage(photo, x + (1200 - width) / 2, 155 + (900 - height) / 2, width, height);
    c.fillStyle = '#173b39';
    c.font = '700 55px signature, Georgia, serif';
    c.fillText(card.name, x, 1134, 1200);
    c.fillStyle = '#55675f';
    c.font = '28px cloth, sans-serif';
    c.fillText(card.title, x, 1185, 1200);
  }
  return png(sheet);
}
