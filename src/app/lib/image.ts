export interface PreparedImage {
  dataUrl: string;
  previewDataUrl?: string;
  width: number;
  height: number;
  name: string;
}

type Point = { x: number; y: number };
type Rect = { x: number; y: number; width: number; height: number };
type Detection = { rect: Rect; quad: [Point, Point, Point, Point]; confidence: number };
type ImageSource = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement;
export type CropBox = { x: number; y: number; width: number; height: number };

const MAX_SCAN_FILE_BYTES = 24 * 1024 * 1024;
const MAX_STICKER_FILE_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 48_000_000;

export async function prepareImage(file: File, maxSize = 1600, quality = 0.86): Promise<PreparedImage> {
  assertImageFile(file, MAX_STICKER_FILE_BYTES);
  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  assertImageDimensions(image.naturalWidth, image.naturalHeight);
  const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    return { dataUrl, width: image.naturalWidth, height: image.naturalHeight, name: file.name };
  }

  context.drawImage(image, 0, 0, width, height);
  return {
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    width,
    height,
    name: file.name,
  };
}

export async function prepareScannedImage(file: File, maxSize = 1800, quality = 0.9): Promise<PreparedImage> {
  assertImageFile(file, MAX_SCAN_FILE_BYTES);
  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  assertImageDimensions(image.naturalWidth, image.naturalHeight);
  const detection = detectDocumentRegion(image);

  if (detection && detection.confidence >= 0.42) {
    return {
      ...cropDetectedDocument(image, detection, file.name, maxSize, quality),
      previewDataUrl: drawDetectionPreview(image, detection),
    };
  }

  return enhanceFullImage(image, file.name, dataUrl, maxSize, quality);
}

export async function prepareManualCropImage(file: File, maxSize = 1800, quality = 0.9): Promise<PreparedImage> {
  assertImageFile(file, MAX_SCAN_FILE_BYTES);
  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  assertImageDimensions(image.naturalWidth, image.naturalHeight);
  return enhanceFullImage(image, file.name, dataUrl, maxSize, quality);
}

export async function cropDataUrlByBox(dataUrl: string, box: CropBox, name = "A moment on paper", maxSize = 1800, quality = 0.92): Promise<PreparedImage> {
  const image = await loadImage(dataUrl);
  return cropSourceByBox(image, box, name, maxSize, quality);
}

export function cropCanvasByBox(canvas: HTMLCanvasElement, box: CropBox, name = "A moment through the lens", maxSize = 1800, quality = 0.92): PreparedImage {
  return cropSourceByBox(canvas, box, name, maxSize, quality);
}

export function prepareScannedCanvas(source: HTMLCanvasElement, name = "A moment through the lens", maxSize = 1800, quality = 0.9): PreparedImage {
  const detection = detectDocumentRegion(source);
  if (detection && detection.confidence >= 0.42) {
    return {
      ...cropDetectedDocument(source, detection, name, maxSize, quality),
      previewDataUrl: drawDetectionPreview(source, detection),
    };
  }

  return enhanceFullImage(source, name, source.toDataURL("image/jpeg", quality), maxSize, quality);
}

function cropSourceByBox(source: ImageSource, box: CropBox, name: string, maxSize: number, quality: number): PreparedImage {
  const dimensions = getSourceDimensions(source);
  const sourceRect = {
    x: clampNumber(box.x, 0, 0.98) * dimensions.width,
    y: clampNumber(box.y, 0, 0.98) * dimensions.height,
    width: clampNumber(box.width, 0.02, 1) * dimensions.width,
    height: clampNumber(box.height, 0.02, 1) * dimensions.height,
  };
  const rect = clampRect(sourceRect, dimensions.width, dimensions.height);
  const scale = Math.min(1, maxSize / Math.max(rect.width, rect.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(rect.width * scale));
  canvas.height = Math.max(1, Math.round(rect.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    return { dataUrl: "", width: canvas.width, height: canvas.height, name };
  }

  context.fillStyle = "#fffaf2";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.filter = "contrast(1.04) saturate(1.06) brightness(1.02)";
  context.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height);
  context.filter = "none";
  enhanceColorScan(canvas);
  return {
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    width: canvas.width,
    height: canvas.height,
    name,
  };
}

export function detectDocumentPreviewFromCanvas(source: HTMLCanvasElement) {
  const detection = detectDocumentRegion(source);
  if (!detection || detection.confidence < 0.32) return null;
  const dimensions = getSourceDimensions(source);
  return {
    confidence: detection.confidence,
    quad: detection.quad.map((point) => ({
      x: point.x / dimensions.width,
      y: point.y / dimensions.height,
    })) as [Point, Point, Point, Point],
  };
}

export function titleFromFileName(fileName: string) {
  const withoutExt = fileName.replace(/\.[^.]+$/, "");
  const cleaned = withoutExt.replace(/[_-]+/g, " ").trim();
  return cleaned || "Untitled memory";
}

function enhanceFullImage(image: ImageSource, fileName: string, fallbackDataUrl: string, maxSize: number, quality: number): PreparedImage {
  const dimensions = getSourceDimensions(image);
  const scale = Math.min(1, maxSize / Math.max(dimensions.width, dimensions.height));
  const width = Math.max(1, Math.round(dimensions.width * scale));
  const height = Math.max(1, Math.round(dimensions.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    return { dataUrl: fallbackDataUrl, width: dimensions.width, height: dimensions.height, name: fileName };
  }

  context.fillStyle = "#fffaf2";
  context.fillRect(0, 0, width, height);
  context.filter = "contrast(1.08) saturate(0.92) brightness(1.04)";
  context.drawImage(image, 0, 0, width, height);
  context.filter = "none";

  return {
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    width,
    height,
    name: fileName,
  };
}

function enhanceColorScan(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  enhanceScanPixels(imageData.data);
  context.putImageData(imageData, 0, 0);
  sharpenCanvas(canvas, 0.42);
}

export function enhanceScanPixels(data: Uint8ClampedArray) {
  const stats = getScanStats(data);
  // A uniform paper/photo region is not a black point. Bound the stretch to
  // preserve its original brightness, especially after a tight manual crop.
  const low = Math.min(32, stats.p10);
  const high = Math.max(220, stats.p96);
  const range = high - low;
  const warm = stats.avgB - stats.avgR;

  for (let index = 0; index < data.length; index += 4) {
    let r = data[index];
    let g = data[index + 1];
    let b = data[index + 2];
    const luminance = r * 0.299 + g * 0.587 + b * 0.114;
    const normalized = clampNumber((luminance - low) / range, 0, 1);
    const curve = smoothContrast(normalized);
    const targetLuminance = luminance * 0.65 + curve * 255 * 0.35;
    const gain = targetLuminance / Math.max(1, luminance);

    r = clampNumber(r * gain + warm * 0.035, 0, 255);
    g = clampNumber(g * gain, 0, 255);
    b = clampNumber(b * gain - warm * 0.025, 0, 255);

    const gray = r * 0.299 + g * 0.587 + b * 0.114;
    const saturation = gray < 88 ? 0.92 : gray > 225 ? 0.86 : 1.14;
    data[index] = clampNumber(gray + (r - gray) * saturation, 0, 255);
    data[index + 1] = clampNumber(gray + (g - gray) * saturation, 0, 255);
    data[index + 2] = clampNumber(gray + (b - gray) * saturation, 0, 255);
  }

}

function getScanStats(data: Uint8ClampedArray) {
  const histogram = new Uint32Array(256);
  let r = 0;
  let g = 0;
  let b = 0;
  const count = data.length / 4;

  for (let index = 0; index < data.length; index += 4) {
    const luminance = Math.round(data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114);
    histogram[luminance] += 1;
    r += data[index];
    g += data[index + 1];
    b += data[index + 2];
  }

  return {
    p10: percentileFromHistogram(histogram, count * 0.1),
    p96: percentileFromHistogram(histogram, count * 0.96),
    avgR: r / count,
    avgG: g / count,
    avgB: b / count,
  };
}

function percentileFromHistogram(histogram: Uint32Array, target: number) {
  let total = 0;
  for (let value = 0; value < histogram.length; value += 1) {
    total += histogram[value];
    if (total >= target) return value;
  }
  return 255;
}

function smoothContrast(value: number) {
  const lifted = value < 0.5 ? Math.pow(value * 2, 0.92) / 2 : 1 - Math.pow((1 - value) * 2, 1.08) / 2;
  return clampNumber((lifted - 0.02) / 0.96, 0, 1);
}

function sharpenCanvas(canvas: HTMLCanvasElement, amount: number) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || canvas.width < 3 || canvas.height < 3) return;
  const source = context.getImageData(0, 0, canvas.width, canvas.height);
  const output = context.createImageData(canvas.width, canvas.height);
  const data = source.data;
  const result = output.data;
  const width = canvas.width;
  const height = canvas.height;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        result[offset] = data[offset];
        result[offset + 1] = data[offset + 1];
        result[offset + 2] = data[offset + 2];
        result[offset + 3] = data[offset + 3];
        continue;
      }

      const left = offset - 4;
      const right = offset + 4;
      const top = offset - width * 4;
      const bottom = offset + width * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        const blurred = (data[left + channel] + data[right + channel] + data[top + channel] + data[bottom + channel]) / 4;
        result[offset + channel] = clampNumber(data[offset + channel] + (data[offset + channel] - blurred) * amount, 0, 255);
      }
      result[offset + 3] = data[offset + 3];
    }
  }

  context.putImageData(output, 0, 0);
}

function detectDocumentRegion(image: ImageSource): Detection | null {
  const analysisMax = 640;
  const dimensions = getSourceDimensions(image);
  if (!dimensions.width || !dimensions.height) return null;
  const scale = Math.min(1, analysisMax / Math.max(dimensions.width, dimensions.height));
  const width = Math.max(1, Math.round(dimensions.width * scale));
  const height = Math.max(1, Math.round(dimensions.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  context.drawImage(image, 0, 0, width, height);
  const imageData = context.getImageData(0, 0, width, height);
  const data = imageData.data;
  const gray = new Uint8ClampedArray(width * height);
  for (let index = 0; index < gray.length; index += 1) {
    const offset = index * 4;
    gray[index] = Math.round(data[offset] * 0.299 + data[offset + 1] * 0.587 + data[offset + 2] * 0.114);
  }

  const paperDetection = detectBrightPaperRegion(data, gray, width, height, scale);
  if (paperDetection) return paperDetection;

  const background = sampleBorderColor(data, width, height);
  const mask = createDocumentMask(data, gray, width, height, background);
  closeMask(mask, width, height);

  const component = findBestComponent(mask, width, height);
  if (!component) return null;

  const rect = expandRect(component.rect, width, height, 0.035);
  const pixels = component.pixels;
  const quad = estimateQuadFromPixels(pixels, width, scale);
  const rectArea = rect.width * rect.height;
  const imageArea = width * height;
  const fillRatio = component.area / Math.max(1, rectArea);
  const sizeRatio = rectArea / imageArea;
  const confidence = clampNumber(fillRatio * 0.55 + Math.min(0.45, sizeRatio), 0, 1);

  if (sizeRatio < 0.04 || sizeRatio > 0.92 || rect.width < 40 || rect.height < 40) return null;

  return {
    rect: {
      x: rect.x / scale,
      y: rect.y / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    },
    quad,
    confidence,
  };
}

function detectBrightPaperRegion(data: Uint8ClampedArray, gray: Uint8ClampedArray, width: number, height: number, scale: number): Detection | null {
  const mask = new Uint8Array(width * height);
  const border = Math.max(2, Math.round(Math.min(width, height) * 0.01));

  for (let y = border; y < height - border; y += 1) {
    for (let x = border; x < width - border; x += 1) {
      const index = y * width + x;
      const offset = index * 4;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const maxChannel = Math.max(r, g, b);
      const minChannel = Math.min(r, g, b);
      const saturation = maxChannel - minChannel;
      const isPaper = gray[index] > 132 && saturation < 72;
      const isNearlyWhite = gray[index] > 170 && saturation < 94;
      if (isPaper || isNearlyWhite) mask[index] = 1;
    }
  }

  expandMask(mask, width, height, 2);
  closeMask(mask, width, height);

  const components = findComponents(mask, width, height)
    .filter((component) => {
      const rectArea = component.rect.width * component.rect.height;
      const sizeRatio = rectArea / (width * height);
      const aspect = component.rect.width / Math.max(1, component.rect.height);
      const fillRatio = component.area / Math.max(1, rectArea);
      return (
        sizeRatio > 0.012 &&
        sizeRatio < 0.62 &&
        aspect > 0.45 &&
        aspect < 3.2 &&
        fillRatio > 0.08 &&
        component.rect.width > 32 &&
        component.rect.height > 28
      );
    })
    .sort((a, b) => scorePaperComponent(b, width, height) - scorePaperComponent(a, width, height));

  const component = components[0];
  if (!component) return null;

  const rect = expandRect(component.rect, width, height, 0.018);
  const rectArea = rect.width * rect.height;
  const sizeRatio = rectArea / (width * height);
  const confidence = clampNumber(0.48 + Math.min(0.34, sizeRatio * 1.8) + Math.min(0.18, component.area / Math.max(1, rectArea)), 0, 0.98);

  return {
    rect: {
      x: rect.x / scale,
      y: rect.y / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    },
    quad: estimateQuadFromPixels(component.pixels, width, scale),
    confidence,
  };
}

function scorePaperComponent(component: { rect: Rect; area: number }, width: number, height: number) {
  const rectArea = component.rect.width * component.rect.height;
  const sizeRatio = rectArea / (width * height);
  const fillRatio = component.area / Math.max(1, rectArea);
  const aspect = component.rect.width / Math.max(1, component.rect.height);
  const polaroidAspectScore = aspect > 0.9 && aspect < 1.95 ? 1.3 : 1;
  const centerX = component.rect.x + component.rect.width / 2;
  const centerY = component.rect.y + component.rect.height / 2;
  const centered = 1 - Math.min(0.35, Math.hypot(centerX - width / 2, centerY - height / 2) / Math.max(width, height));
  return rectArea * (0.45 + fillRatio) * centered * polaroidAspectScore * Math.min(1.35, 0.55 + sizeRatio * 7);
}

function cropDetectedDocument(image: ImageSource, detection: Detection, fileName: string, maxSize: number, quality: number): PreparedImage {
  const warped = warpDocument(image, detection.quad, maxSize);
  if (warped) {
    return {
      dataUrl: warped.canvas.toDataURL("image/jpeg", quality),
      width: warped.canvas.width,
      height: warped.canvas.height,
      name: fileName,
    };
  }

  const canvas = document.createElement("canvas");
  const dimensions = getSourceDimensions(image);
  const rect = clampRect(detection.rect, dimensions.width, dimensions.height);
  const scale = Math.min(1, maxSize / Math.max(rect.width, rect.height));
  canvas.width = Math.max(1, Math.round(rect.width * scale));
  canvas.height = Math.max(1, Math.round(rect.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    return { dataUrl: "", width: canvas.width, height: canvas.height, name: fileName };
  }

  context.fillStyle = "#fffaf2";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.filter = "contrast(1.1) saturate(0.9) brightness(1.04)";
  context.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height);
  context.filter = "none";
  return {
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    width: canvas.width,
    height: canvas.height,
    name: fileName,
  };
}

function drawDetectionPreview(image: ImageSource, detection: Detection) {
  const dimensions = getSourceDimensions(image);
  const scale = Math.min(1, 900 / Math.max(dimensions.width, dimensions.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(dimensions.width * scale));
  canvas.height = Math.max(1, Math.round(dimensions.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return undefined;

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  context.fillStyle = "rgba(74,55,40,0.28)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.beginPath();
  detection.quad.forEach((point, index) => {
    const x = point.x * scale;
    const y = point.y * scale;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
  context.clip();
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  context.restore();

  context.beginPath();
  detection.quad.forEach((point, index) => {
    const x = point.x * scale;
    const y = point.y * scale;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
  context.lineWidth = 4;
  context.strokeStyle = "#21E34A";
  context.setLineDash([12, 8]);
  context.stroke();
  return canvas.toDataURL("image/jpeg", 0.86);
}

function sampleBorderColor(data: Uint8ClampedArray, width: number, height: number) {
  const step = Math.max(4, Math.round(Math.min(width, height) / 80));
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;

  const add = (x: number, y: number) => {
    const offset = (y * width + x) * 4;
    r += data[offset];
    g += data[offset + 1];
    b += data[offset + 2];
    count += 1;
  };

  for (let x = 0; x < width; x += step) {
    add(x, 0);
    add(x, height - 1);
  }
  for (let y = 0; y < height; y += step) {
    add(0, y);
    add(width - 1, y);
  }

  return { r: r / count, g: g / count, b: b / count };
}

function createDocumentMask(data: Uint8ClampedArray, gray: Uint8ClampedArray, width: number, height: number, background: { r: number; g: number; b: number }) {
  const mask = new Uint8Array(width * height);
  const border = Math.max(2, Math.round(Math.min(width, height) * 0.012));
  const backgroundGray = background.r * 0.299 + background.g * 0.587 + background.b * 0.114;

  for (let y = border; y < height - border; y += 1) {
    for (let x = border; x < width - border; x += 1) {
      const index = y * width + x;
      const offset = index * 4;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const colorDistance = Math.hypot(data[offset] - background.r, data[offset + 1] - background.g, data[offset + 2] - background.b);
      const maxChannel = Math.max(r, g, b);
      const minChannel = Math.min(r, g, b);
      const saturation = maxChannel - minChannel;
      const paperCandidate = gray[index] > 138 && saturation < 62 && (colorDistance > 20 || gray[index] > backgroundGray + 18);
      const darkInkOnPaper = gray[index] < 115 && colorDistance > 42;
      const gx = gray[index + 1] - gray[index - 1];
      const gy = gray[index + width] - gray[index - width];
      const edge = Math.abs(gx) + Math.abs(gy);
      const localContrast = Math.abs(gray[index] - gray[Math.max(0, index - width * 3)]) + Math.abs(gray[index] - gray[Math.min(gray.length - 1, index + width * 3)]);
      if (paperCandidate || darkInkOnPaper || colorDistance > 44 || edge > 54 || localContrast > 68) {
        mask[index] = 1;
      }
    }
  }

  return mask;
}

function closeMask(mask: Uint8Array, width: number, height: number) {
  const dilated = new Uint8Array(mask.length);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      if (
        mask[index] ||
        mask[index - 1] ||
        mask[index + 1] ||
        mask[index - width] ||
        mask[index + width] ||
        mask[index - width - 1] ||
        mask[index - width + 1] ||
        mask[index + width - 1] ||
        mask[index + width + 1]
      ) {
        dilated[index] = 1;
      }
    }
  }

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      mask[index] =
        dilated[index] &&
        (dilated[index - 1] || dilated[index + 1]) &&
        (dilated[index - width] || dilated[index + width])
          ? 1
          : 0;
    }
  }
}

function findBestComponent(mask: Uint8Array, width: number, height: number) {
  const components = findComponents(mask, width, height);
  let best: { rect: Rect; area: number; pixels: number[]; score: number } | null = null;

  for (const component of components) {
    const rect = component.rect;
    const area = component.area;
    const rectArea = rect.width * rect.height;
    const fillRatio = area / Math.max(1, rectArea);
    const aspect = rect.width / Math.max(1, rect.height);
    const aspectScore = aspect > 0.35 && aspect < 2.8 ? 1 : 0.45;
    const centerX = rect.x + rect.width / 2;
    const centerY = rect.y + rect.height / 2;
    const centered = 1 - Math.min(0.45, Math.hypot(centerX - width / 2, centerY - height / 2) / Math.max(width, height));
    const score = area * (0.35 + fillRatio) * aspectScore * centered;
    if (area > width * height * 0.015 && (!best || score > best.score)) {
      best = { ...component, score };
    }
  }

  return best;
}

function findComponents(mask: Uint8Array, width: number, height: number) {
  const visited = new Uint8Array(mask.length);
  const queue: number[] = [];
  const components: { rect: Rect; area: number; pixels: number[] }[] = [];

  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || visited[start]) continue;
    let head = 0;
    let area = 0;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    const pixels: number[] = [];

    queue.length = 0;
    queue.push(start);
    visited[start] = 1;

    while (head < queue.length) {
      const index = queue[head];
      head += 1;
      const x = index % width;
      const y = Math.floor(index / width);
      area += 1;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      pixels.push(index);

      const neighbors = [index - 1, index + 1, index - width, index + width];
      for (const next of neighbors) {
        if (next < 0 || next >= mask.length || visited[next] || !mask[next]) continue;
        const nextX = next % width;
        if (Math.abs(nextX - x) > 1) continue;
        visited[next] = 1;
        queue.push(next);
      }
    }

    components.push({ rect: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }, area, pixels });
  }

  return components;
}

function expandMask(mask: Uint8Array, width: number, height: number, iterations: number) {
  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const copy = new Uint8Array(mask);
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const index = y * width + x;
        if (copy[index]) continue;
        if (copy[index - 1] || copy[index + 1] || copy[index - width] || copy[index + width]) mask[index] = 1;
      }
    }
  }
}

function estimateQuadFromPixels(pixels: number[], analysisWidth: number, scale: number): [Point, Point, Point, Point] {
  if (pixels.length === 0) {
    return [
      { x: 0, y: 0 },
      { x: 1 / scale, y: 0 },
      { x: 1 / scale, y: 1 / scale },
      { x: 0, y: 1 / scale },
    ];
  }

  let topLeft = { value: Number.POSITIVE_INFINITY, point: { x: 0, y: 0 } };
  let topRight = { value: Number.NEGATIVE_INFINITY, point: { x: 0, y: 0 } };
  let bottomRight = { value: Number.NEGATIVE_INFINITY, point: { x: 0, y: 0 } };
  let bottomLeft = { value: Number.POSITIVE_INFINITY, point: { x: 0, y: 0 } };

  for (const index of pixels) {
    const x = index % analysisWidth;
    const y = Math.floor(index / analysisWidth);
    const sum = x + y;
    const diff = x - y;
    if (sum < topLeft.value) topLeft = { value: sum, point: { x, y } };
    if (diff > topRight.value) topRight = { value: diff, point: { x, y } };
    if (sum > bottomRight.value) bottomRight = { value: sum, point: { x, y } };
    if (diff < bottomLeft.value) bottomLeft = { value: diff, point: { x, y } };
  }

  return [topLeft.point, topRight.point, bottomRight.point, bottomLeft.point].map((point) => ({
    x: point.x / scale,
    y: point.y / scale,
  })) as [Point, Point, Point, Point];
}

function warpDocument(image: ImageSource, quad: [Point, Point, Point, Point], maxSize: number) {
  const [topLeft, topRight, bottomRight, bottomLeft] = quad;
  const topWidth = pointDistance(topLeft, topRight);
  const bottomWidth = pointDistance(bottomLeft, bottomRight);
  const leftHeight = pointDistance(topLeft, bottomLeft);
  const rightHeight = pointDistance(topRight, bottomRight);
  const sourceWidth = Math.max(topWidth, bottomWidth);
  const sourceHeight = Math.max(leftHeight, rightHeight);
  if (sourceWidth < 20 || sourceHeight < 20) return null;

  const outputScale = Math.min(1, maxSize / Math.max(sourceWidth, sourceHeight));
  const outputWidth = Math.max(1, Math.round(sourceWidth * outputScale));
  const outputHeight = Math.max(1, Math.round(sourceHeight * outputScale));
  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;

  const sourceCanvas = document.createElement("canvas");
  const dimensions = getSourceDimensions(image);
  sourceCanvas.width = dimensions.width;
  sourceCanvas.height = dimensions.height;
  const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true });
  const targetContext = canvas.getContext("2d", { willReadFrequently: true });
  if (!sourceContext || !targetContext) return null;

  sourceContext.drawImage(image, 0, 0);
  const sourceData = sourceContext.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  const targetData = targetContext.createImageData(outputWidth, outputHeight);

  for (let y = 0; y < outputHeight; y += 1) {
    const v = outputHeight <= 1 ? 0 : y / (outputHeight - 1);
    for (let x = 0; x < outputWidth; x += 1) {
      const u = outputWidth <= 1 ? 0 : x / (outputWidth - 1);
      const top = lerpPoint(topLeft, topRight, u);
      const bottom = lerpPoint(bottomLeft, bottomRight, u);
      const source = lerpPoint(top, bottom, v);
      const color = sampleBilinear(sourceData, source.x, source.y);
      const offset = (y * outputWidth + x) * 4;
      targetData.data[offset] = color.r;
      targetData.data[offset + 1] = color.g;
      targetData.data[offset + 2] = color.b;
      targetData.data[offset + 3] = 255;
    }
  }

  targetContext.putImageData(targetData, 0, 0);
  targetContext.globalCompositeOperation = "source-over";
  targetContext.filter = "contrast(1.08) saturate(0.9) brightness(1.04)";
  targetContext.drawImage(canvas, 0, 0);
  targetContext.filter = "none";
  return { canvas };
}

function getSourceDimensions(source: ImageSource) {
  if (source instanceof HTMLImageElement) {
    return { width: source.naturalWidth, height: source.naturalHeight };
  }
  if (source instanceof HTMLVideoElement) {
    return { width: source.videoWidth, height: source.videoHeight };
  }
  return { width: source.width, height: source.height };
}

function sampleBilinear(imageData: ImageData, x: number, y: number) {
  const width = imageData.width;
  const height = imageData.height;
  const clampedX = clampNumber(x, 0, width - 1);
  const clampedY = clampNumber(y, 0, height - 1);
  const x0 = Math.floor(clampedX);
  const y0 = Math.floor(clampedY);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = clampedX - x0;
  const ty = clampedY - y0;
  const c00 = readRgb(imageData, x0, y0);
  const c10 = readRgb(imageData, x1, y0);
  const c01 = readRgb(imageData, x0, y1);
  const c11 = readRgb(imageData, x1, y1);
  return {
    r: lerpNumber(lerpNumber(c00.r, c10.r, tx), lerpNumber(c01.r, c11.r, tx), ty),
    g: lerpNumber(lerpNumber(c00.g, c10.g, tx), lerpNumber(c01.g, c11.g, tx), ty),
    b: lerpNumber(lerpNumber(c00.b, c10.b, tx), lerpNumber(c01.b, c11.b, tx), ty),
  };
}

function readRgb(imageData: ImageData, x: number, y: number) {
  const offset = (y * imageData.width + x) * 4;
  return {
    r: imageData.data[offset],
    g: imageData.data[offset + 1],
    b: imageData.data[offset + 2],
  };
}

function expandRect(rect: Rect, width: number, height: number, ratio: number): Rect {
  const pad = Math.round(Math.max(rect.width, rect.height) * ratio);
  return {
    x: Math.max(0, rect.x - pad),
    y: Math.max(0, rect.y - pad),
    width: Math.min(width - Math.max(0, rect.x - pad), rect.width + pad * 2),
    height: Math.min(height - Math.max(0, rect.y - pad), rect.height + pad * 2),
  };
}

function clampRect(rect: Rect, width: number, height: number): Rect {
  const x = clampNumber(rect.x, 0, width - 1);
  const y = clampNumber(rect.y, 0, height - 1);
  return {
    x,
    y,
    width: clampNumber(rect.width, 1, width - x),
    height: clampNumber(rect.height, 1, height - y),
  };
}

function pointDistance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lerpPoint(a: Point, b: Point, amount: number): Point {
  return { x: lerpNumber(a.x, b.x, amount), y: lerpNumber(a.y, b.y, amount) };
}

function lerpNumber(a: number, b: number, amount: number) {
  return a + (b - a) * amount;
}

function clampNumber(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The image could not be loaded. Please choose it again."));
    image.src = src;
  });
}

function assertImageFile(file: File, maxBytes: number) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }
  if (file.size > maxBytes) {
    throw new Error(`The image is too large. Choose a file smaller than ${Math.round(maxBytes / 1024 / 1024)} MB.`);
  }
}

function assertImageDimensions(width: number, height: number) {
  if (width * height > MAX_IMAGE_PIXELS) {
    throw new Error("The image dimensions are too large. Choose a smaller photo.");
  }
}
