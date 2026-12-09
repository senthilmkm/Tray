require("../io/bytes").installBuffer();
const jpeg = require("jpeg-js");

function clothingCrop(width, height) {
  if (width < 1 || height < 2) return null;
  const y = Math.round(height * 0.28);
  return { x: 0, y, width, height: height - y };
}

function toneFromAverage(red, green, blue) {
  if (red + green + blue < 54) return "dark";
  if (red > blue + 12) return "warm";
  if (blue > red + 12) return "cool";
  return "neutral";
}

function inspectJpeg(buffer) {
  try {
    const decoded = jpeg.decode(buffer, { useTArray: true, formatAsRGBA: true });
    const crop = clothingCrop(decoded.width, decoded.height);
    if (!crop || !decoded.data) return { ok: false, reason: "bad" };
    let red = 0;
    let green = 0;
    let blue = 0;
    let count = 0;
    const step = 16;
    for (let y = crop.y; y < crop.y + crop.height; y += step) {
      for (let x = 0; x < crop.width; x += step) {
        const index = (y * decoded.width + x) * 4;
        red += decoded.data[index];
        green += decoded.data[index + 1];
        blue += decoded.data[index + 2];
        count += 1;
      }
    }
    const tone = toneFromAverage(red / count, green / count, blue / count);
    if (tone === "dark") return { ok: false, reason: "dark", tone };
    return { ok: true, tone, crop };
  } catch (error) {
    return { ok: false, reason: "bad" };
  }
}

function jpegSize(buffer) {
  try {
    const data = buffer instanceof Uint8Array ? buffer : Buffer.from(buffer || []);
    if (data.length < 11 || data[0] !== 0xff || data[1] !== 0xd8) return null;
    let offset = 2;
    while (offset + 8 < data.length && data[offset] === 0xff) {
      const marker = data[offset + 1];
      const length = (data[offset + 2] << 8) | data[offset + 3];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = (data[offset + 5] << 8) | data[offset + 6];
        const width = (data[offset + 7] << 8) | data[offset + 8];
        return width && height ? { width, height } : null;
      }
      if (length < 2) return null;
      offset += 2 + length;
    }
    return null;
  } catch (error) {
    return null;
  }
}

function fitJpeg(buffer) {
  try {
    const size = jpegSize(buffer);
    if (size && Math.max(size.width, size.height) <= 768) return buffer;
    const decoded = jpeg.decode(buffer, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 1024, maxResolutionInMP: 80 });
    const long = Math.max(decoded.width, decoded.height);
    if (long <= 768) return buffer;
    const scale = 768 / long;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));
    const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      const fromY = Math.min(decoded.height - 1, Math.floor(y / scale));
      for (let x = 0; x < width; x += 1) {
        const fromX = Math.min(decoded.width - 1, Math.floor(x / scale));
        const from = (fromY * decoded.width + fromX) * 4;
        const to = (y * width + x) * 4;
        data[to] = decoded.data[from];
        data[to + 1] = decoded.data[from + 1];
        data[to + 2] = decoded.data[from + 2];
        data[to + 3] = decoded.data[from + 3];
      }
    }
    return jpeg.encode({ data, width, height }, 60).data;
  } catch (error) {
    return null;
  }
}

module.exports = { clothingCrop, toneFromAverage, inspectJpeg, fitJpeg };
