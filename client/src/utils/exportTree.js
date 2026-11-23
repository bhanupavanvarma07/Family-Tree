import { toPng, toSvg } from 'html-to-image';

function downloadFile(dataUrl, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

/**
 * Exports the React Flow viewport element as a high-resolution PNG image
 * @param {string} filename - Download file name
 * @param {number} scale - Pixel ratio scale (e.g. 2 for 2x, 3 for 3x print)
 */
export async function exportTreeAsPNG(filename = 'family-tree.png', scale = 2) {
  const viewportElem = document.querySelector('.react-flow__viewport');
  if (!viewportElem) {
    throw new Error('Canvas viewport element not found.');
  }

  const dataUrl = await toPng(viewportElem, {
    backgroundColor: '#f8fafc', // match slate-50 background
    pixelRatio: scale,
    quality: 0.95,
    filter: (node) => {
      // Exclude handles or temporary selection controls if necessary
      return true;
    },
  });

  downloadFile(dataUrl, filename);
}

/**
 * Exports the React Flow viewport element as an SVG vector
 * @param {string} filename - Download file name
 */
export async function exportTreeAsSVG(filename = 'family-tree.svg') {
  const viewportElem = document.querySelector('.react-flow__viewport');
  if (!viewportElem) {
    throw new Error('Canvas viewport element not found.');
  }

  const dataUrl = await toSvg(viewportElem, {
    backgroundColor: '#f8fafc',
  });

  downloadFile(dataUrl, filename);
}
