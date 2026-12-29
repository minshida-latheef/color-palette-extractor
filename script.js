const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const dropText = document.getElementById("drop-text");
const canvas = document.getElementById("preview-canvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const paletteEl = document.getElementById("palette");
const pickedBar = document.getElementById("picked-bar");
const pickedSwatch = document.getElementById("picked-swatch");

function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b].map((val) => val.toString(16).padStart(2, "0")).join("").toUpperCase()
  );
}

function getContrastColor(r, g, b) {
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? "#020617" : "#f8fafc";
}

function copyHex(btn, hex) {
  navigator.clipboard.writeText(hex);
  btn.textContent = "Copied!";
  setTimeout(() => (btn.textContent = hex), 1200);
}

function extractPalette(width, height) {
  const imageData = ctx.getImageData(0, 0, width, height).data;
  const colorBuckets = {};

  for (let i = 0; i < imageData.length; i += 16) {
    const r = Math.round(imageData[i] / 24) * 24;
    const g = Math.round(imageData[i + 1] / 24) * 24;
    const b = Math.round(imageData[i + 2] / 24) * 24;
    const key = `${Math.min(r, 255)},${Math.min(g, 255)},${Math.min(b, 255)}`;
    colorBuckets[key] = (colorBuckets[key] || 0) + 1;
  }

  const topColors = Object.entries(colorBuckets)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([rgb]) => rgb.split(",").map(Number));

  paletteEl.innerHTML = "";
  topColors.forEach(([r, g, b]) => {
    const hex = rgbToHex(r, g, b);
    const btn = document.createElement("button");
    btn.className = "swatch";
    btn.style.backgroundColor = hex;
    btn.style.color = getContrastColor(r, g, b);
    btn.textContent = hex;
    btn.addEventListener("click", () => copyHex(btn, hex));
    paletteEl.appendChild(btn);
  });
}

function processImage(file) {
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();

  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 400;
      const scale = Math.min(1, maxWidth / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      dropText.classList.add("hidden");
      canvas.classList.remove("hidden");
      extractPalette(canvas.width, canvas.height);
    };
    img.src = e.target.result;
  };

  reader.readAsDataURL(file);
}

fileInput.addEventListener("change", (e) => processImage(e.target.files[0]));

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  processImage(e.dataTransfer.files[0]);
});

canvas.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopPropagation();
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
  const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
  const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
  const hex = rgbToHex(r, g, b);

  pickedSwatch.style.backgroundColor = hex;
  pickedSwatch.style.color = getContrastColor(r, g, b);
  pickedSwatch.textContent = hex;
  pickedBar.classList.remove("hidden");
});

pickedSwatch.addEventListener("click", () => {
  copyHex(pickedSwatch, pickedSwatch.textContent);
});
