import { getNodesBounds, getViewportForBounds } from '@xyflow/react';
import { toPng, toSvg } from 'html-to-image';

function downloadFile(dataUrl, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

function getExportDimensions(nodes = []) {
  if (!nodes || nodes.length === 0) {
    return { width: 1400, height: 900, transform: 'translate(40px, 40px) scale(1)' };
  }
  const bounds = getNodesBounds(nodes);
  const pad = 120;
  const width = Math.max(1000, Math.ceil(bounds.width + pad * 2));
  const height = Math.max(700, Math.ceil(bounds.height + pad * 2));

  const viewport = getViewportForBounds(bounds, width, height, 0.2, 1.4, 0.08);
  return {
    width,
    height,
    transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
  };
}

/**
 * Exports the entire fitted family tree as a crisp PNG image regardless of current pan/zoom.
 */
export async function exportTreeAsPNG(
  filename = 'family-tree.png',
  scale = 2,
  { nodes = [], theme = 'light', familyName = '', memberCount = 0 } = {}
) {
  const viewportElem = document.querySelector('.react-flow__viewport');
  if (!viewportElem) {
    throw new Error('Canvas viewport element not found.');
  }

  const bgColor = theme === 'dark' ? '#07090e' : '#f8fafc';
  const { width, height, transform } = getExportDimensions(nodes);

  const treeDataUrl = await toPng(viewportElem, {
    backgroundColor: bgColor,
    width,
    height,
    pixelRatio: scale,
    quality: 0.96,
    style: {
      width: `${width}px`,
      height: `${height}px`,
      transform,
    },
  });

  if (!familyName) {
    downloadFile(treeDataUrl, filename);
    return treeDataUrl;
  }

  // Composite clean title header banner at top
  const bannerHeight = 84;
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = treeDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height + bannerHeight * scale;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header strip
  ctx.fillStyle = theme === 'dark' ? '#0f172a' : '#eef2ff';
  ctx.fillRect(0, 0, canvas.width, bannerHeight * scale);
  ctx.fillStyle = theme === 'dark' ? '#1e293b' : '#c7d2fe';
  ctx.fillRect(0, bannerHeight * scale - 2 * scale, canvas.width, 2 * scale);

  ctx.fillStyle = theme === 'dark' ? '#f8fafc' : '#1e1b4b';
  ctx.font = `bold ${28 * scale}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(`🌳 ${familyName}`, 36 * scale, 48 * scale);

  ctx.fillStyle = theme === 'dark' ? '#94a3b8' : '#4f46e5';
  ctx.font = `600 ${14 * scale}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    `${memberCount} Family Members • Exported on ${new Date().toLocaleDateString()}`,
    36 * scale,
    70 * scale
  );

  ctx.drawImage(img, 0, bannerHeight * scale);
  const finalUrl = canvas.toDataURL('image/png', 0.96);
  downloadFile(finalUrl, filename);
  return finalUrl;
}

/**
 * Exports the entire fitted family tree as a crisp SVG vector graphic.
 */
export async function exportTreeAsSVG(
  filename = 'family-tree.svg',
  { nodes = [], theme = 'light' } = {}
) {
  const viewportElem = document.querySelector('.react-flow__viewport');
  if (!viewportElem) {
    throw new Error('Canvas viewport element not found.');
  }

  const bgColor = theme === 'dark' ? '#07090e' : '#f8fafc';
  const { width, height, transform } = getExportDimensions(nodes);

  const dataUrl = await toSvg(viewportElem, {
    backgroundColor: bgColor,
    width,
    height,
    style: {
      width: `${width}px`,
      height: `${height}px`,
      transform,
    },
  });

  downloadFile(dataUrl, filename);
  return dataUrl;
}

/**
 * Generates a print-ready high-resolution poster window so users can save directly as PDF.
 */
export async function exportTreeAsPDF({ nodes = [], theme = 'light', familyName = 'Family Tree', memberCount = 0 } = {}) {
  const viewportElem = document.querySelector('.react-flow__viewport');
  if (!viewportElem) {
    throw new Error('Canvas viewport element not found.');
  }

  const bgColor = theme === 'dark' ? '#07090e' : '#f8fafc';
  const { width, height, transform } = getExportDimensions(nodes);

  const imgDataUrl = await toPng(viewportElem, {
    backgroundColor: bgColor,
    width,
    height,
    pixelRatio: 2,
    quality: 0.95,
    style: {
      width: `${width}px`,
      height: `${height}px`,
      transform,
    },
  });

  const printWin = window.open('', '_blank');
  if (!printWin) {
    throw new Error('Popup blocked! Please allow popups to print or save as PDF.');
  }

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

  const safeTitle = escapeHtml(familyName);
  printWin.document.write(`<!doctype html>
<html>
<head>
  <title>${safeTitle} — Family Tree Poster</title>
  <style>
    @page { size: landscape; margin: 12mm; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: ${bgColor}; color: ${theme === 'dark' ? '#f8fafc' : '#0f172a'}; display: flex; flex-direction: column; align-items: center; }
    .header { width: 100%; padding: 12px 18px; box-sizing: border-box; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid ${theme === 'dark' ? '#1e293b' : '#cbd5e1'}; }
    .title { font-size: 20px; font-weight: 800; }
    .meta { font-size: 12px; opacity: 0.75; }
    img { max-width: 100%; max-height: calc(100vh - 70px); object-fit: contain; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">🌳 ${safeTitle}</div>
    <div class="meta">${Number(memberCount) || 0} Members • Printed ${new Date().toLocaleDateString()}</div>
  </div>
  <img src="${imgDataUrl}" alt="${safeTitle}" />
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 250); };
  </script>
</body>
</html>`);
  printWin.document.close();
}
