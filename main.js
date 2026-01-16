"use strict";

const dropZone = document.getElementById('drop-zone');
const input = document.getElementById('image-input');
const resultsSection = document.getElementById('results-section');
const resultsGrid = document.getElementById('results-grid');
const downloadZipBtn = document.getElementById('download-zip-btn');
const resetBtn = document.getElementById('reset-btn');

let generatedImages = [];

const PALETTE = [
  '#bf00ff','#39ff14','#00ffff','#ff69b4','#ff5f1f',
  '#ffff00','#00bfff','#dc143c','#ff91a4','#ff7f50',
  '#ff4e50','#ffd700','#fff44f','#ccff00','#00ff7f',
  '#93ffe8','#87ceeb','#007fff','#da70d6','#ff00ff'
];

const MAX_SIDE = 900;

/* ---------------- Utils ---------------- */
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clearResults() {
  resultsGrid.innerHTML = '';
  generatedImages = [];
}

function showResults() {
  resultsSection.classList.remove('hidden');
}

function hideResults() {
  resultsSection.classList.add('hidden');
}

/* ---------------- File Handler ---------------- */
function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    alert('Please upload a valid image');
    return;
  }

  const img = new Image();
  img.onload = () => {
    clearResults();
    showResults();
    generateVariations(img, 100);
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
}

/* ---------------- Core Generator ---------------- */
function generateVariations(img, count) {
  const ratio = img.width / img.height;

  let baseW, baseH;
  if (ratio >= 1) {
    baseW = MAX_SIDE;
    baseH = Math.round(MAX_SIDE / ratio);
  } else {
    baseH = MAX_SIDE;
    baseW = Math.round(MAX_SIDE * ratio);
  }

  for (let i = 0; i < count; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = baseW;
    canvas.height = baseH;
    const ctx = canvas.getContext('2d');

    const borderWidth = 12 + Math.floor(Math.random() * 18);
    const borderColor = pickRandom(PALETTE);

    /* ---- DRAW IMAGE FIRST (FULL BLEED) ---- */
    const scale = Math.max(baseW / img.width, baseH / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    const ix = (baseW - iw) / 2;
    const iy = (baseH - ih) / 2;

    ctx.drawImage(img, ix, iy, iw, ih);

    /* ---- DRAW BORDER ON TOP (NO GAP, NO OVERFLOW) ---- */
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(
      borderWidth / 2,
      borderWidth / 2,
      baseW - borderWidth,
      baseH - borderWidth
    );

    const dataURL = canvas.toDataURL('image/png');
    generatedImages.push(dataURL);

    const item = document.createElement('div');
    item.className = 'result-item';

    const im = document.createElement('img');
    im.src = dataURL;
    im.alt = `frame-${i + 1}`;
    im.addEventListener('click', () => openPreview(dataURL));

    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = `#${i + 1}`;

    item.appendChild(im);
    item.appendChild(label);
    resultsGrid.appendChild(item);
  }
}

/* ---------------- Preview Modal ---------------- */
function openPreview(src) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.9);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    cursor: zoom-out;
  `;

  const img = document.createElement('img');
  img.src = src;
  img.style.cssText = `
    max-width: 95%;
    max-height: 95%;
    box-shadow: 0 30px 70px rgba(0,0,0,0.6);
  `;

  overlay.appendChild(img);
  overlay.addEventListener('click', () => overlay.remove());
  document.body.appendChild(overlay);
}

/* ---------------- Events ---------------- */
dropZone.addEventListener('click', () => input.click());
input.addEventListener('change', e => handleFile(e.target.files[0]));

/* Download ZIP */
downloadZipBtn.addEventListener('click', async () => {
  if (!generatedImages.length) return;

  const zip = new JSZip();
  generatedImages.forEach((img, i) => {
    zip.file(
      `frame-${String(i + 1).padStart(3, '0')}.png`,
      img.split(',')[1],
      { base64: true }
    );
  });

  const blob = await zip.generateAsync({ type: 'blob' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'frames.zip';
  a.click();
});

/* Reset */
resetBtn.addEventListener('click', () => {
  clearResults();
  hideResults();
  input.value = '';
});
