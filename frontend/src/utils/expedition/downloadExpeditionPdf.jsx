import React from 'react';
import { pdf } from '@react-pdf/renderer';
import QRCode from 'qrcode';
import ExpeditionPdf from '../../components/pdf/ExpeditionPdf';
import { loadExpeditionFonts } from '../../components/pdf/pdfThemes';

async function toDataUrl(url) {
  if (!url) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  let objectUrl;
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!/^image\/(jpeg|png|webp|avif)$/.test(blob.type) || blob.size > 12 * 1024 * 1024) return null;
    objectUrl = URL.createObjectURL(blob);
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 430;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
    context.drawImage(image, (canvas.width - image.width * scale) / 2,
      (canvas.height - image.height * scale) / 2, image.width * scale, image.height * scale);
    return canvas.toDataURL('image/jpeg', 0.79);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

function makeQr(url) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const commands = [];
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (modules.get(row, column)) commands.push(`M${column + 4} ${row + 4}h1v1h-1z`);
    }
  }
  return { size: modules.size + 8, path: commands.join(' ') };
}

export async function createExpeditionPdf(data, options) {
  const url = new URL('/sentinel', window.location.origin);
  url.searchParams.set('fort', data.forts[0].id);
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname);
  const [hero] = await Promise.all([
    toDataUrl(data.forts[0].image),
    loadExpeditionFonts(/[\u0900-\u097F]/.test(JSON.stringify(data))),
  ]);
  const directionsQr = Object.fromEntries(data.forts.map(fort => [fort.id, makeQr(fort.guide.access.url)]));
  const assets = { url: url.href, local, qr: makeQr(url.href), hero, directionsQr };
  return pdf(<ExpeditionPdf data={data} options={options} assets={assets} />).toBlob();
}
