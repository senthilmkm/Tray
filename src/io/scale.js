require("./bytes").installBuffer();
const jpeg = require("jpeg-js");

const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63
];

function bytesOf(buffer) {
  if (!buffer || !buffer.length) return null;
  return buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
}

function buildTree(counts, values) {
  const root = {};
  let code = 0;
  let index = 0;
  for (let length = 1; length <= 16; length += 1) {
    for (let count = 0; count < counts[length - 1]; count += 1) {
      let node = root;
      for (let bit = length - 1; bit >= 0; bit -= 1) {
        const one = (code >> bit) & 1;
        const key = one ? "one" : "zero";
        if (bit === 0) node[key] = { value: values[index] };
        else {
          if (!node[key]) node[key] = {};
          node = node[key];
        }
      }
      index += 1;
      code += 1;
    }
    code <<= 1;
  }
  return root;
}

function readTables(data) {
  const quant = [];
  const dc = [];
  const ac = [];
  let frame = null;
  let restart = 0;
  let offset = 2;
  while (offset + 4 < data.length) {
    if (data[offset] !== 0xff) {
      const found = seekMarker(data, offset);
      if (found < 0) return null;
      offset = found;
    }
    while (data[offset] === 0xff) offset += 1;
    const marker = data[offset];
    offset += 1;
    if (marker === 0xd8 || marker === 0xd9) continue;
    if (marker >= 0xd0 && marker <= 0xd7) continue;
    if (marker === 0xda) {
      return { quant, dc, ac, frame, restart, scan: offset - 1 };
    }
    const length = (data[offset] << 8) | data[offset + 1];
    const start = offset + 2;
    const end = offset + length;
    if (length < 2 || end > data.length) return null;
    if (marker === 0xdb) {
      let at = start;
      while (at < end) {
        const info = data[at];
        at += 1;
        const wide = info >> 4;
        if (wide > 1) return null;
        const table = new Uint16Array(64);
        if (!wide) {
          for (let i = 0; i < 64; i += 1) table[ZIGZAG[i]] = data[at + i];
          at += 64;
        } else {
          for (let i = 0; i < 64; i += 1) {
            table[ZIGZAG[i]] = (data[at] << 8) | data[at + 1];
            at += 2;
          }
        }
        quant[info & 15] = table;
      }
    } else if (marker === 0xc4) {
      let at = start;
      while (at < end) {
        const info = data[at];
        at += 1;
        const counts = data.subarray(at, at + 16);
        at += 16;
        let total = 0;
        for (let i = 0; i < 16; i += 1) total += counts[i];
        const values = data.subarray(at, at + total);
        at += total;
        const tree = buildTree(counts, values);
        if (info >> 4) ac[info & 15] = tree;
        else dc[info & 15] = tree;
      }
    } else if (marker === 0xc0) {
      const height = (data[start + 1] << 8) | data[start + 2];
      const width = (data[start + 3] << 8) | data[start + 4];
      const count = data[start + 5];
      const components = [];
      let maxH = 1;
      let maxV = 1;
      for (let i = 0; i < count; i += 1) {
        const at = start + 6 + i * 3;
        const sampling = data[at + 1];
        const component = {
          id: data[at],
          h: sampling >> 4,
          v: sampling & 15,
          q: data[at + 2]
        };
        if (!component.h || !component.v) return null;
        if (component.h > maxH) maxH = component.h;
        if (component.v > maxV) maxV = component.v;
        components.push(component);
      }
      frame = { width, height, precision: data[start], components, maxH, maxV };
    } else if (marker === 0xc1 || marker === 0xc2) {
      return null;
    } else if (marker === 0xdd) {
      restart = (data[start] << 8) | data[start + 1];
    }
    offset = end;
  }
  return null;
}

function seekMarker(data, offset) {
  const limit = Math.min(data.length - 1, offset + 65535);
  for (let i = offset; i < limit; i += 1) {
    if (data[i] !== 0xff) continue;
    let at = i;
    while (at < limit && data[at] === 0xff) at += 1;
    const marker = data[at];
    if (
      marker === 0xc0 || marker === 0xc4 || marker === 0xda || marker === 0xdb || marker === 0xdd ||
      marker === 0xfe || (marker >= 0xe0 && marker <= 0xef)
    ) return i;
  }
  return -1;
}

function Scan(data, offset) {
  this.data = data;
  this.offset = offset;
  this.bit = 0;
  this.current = 0;
}

Scan.prototype.align = function align() {
  this.bit = 0;
};

Scan.prototype.nextBit = function nextBit() {
  if (!this.bit) {
    if (this.offset >= this.data.length) return -1;
    this.current = this.data[this.offset];
    this.offset += 1;
    if (this.current === 0xff) {
      if (this.offset >= this.data.length) return -1;
      const next = this.data[this.offset];
      this.offset += 1;
      if (next !== 0) {
        this.offset -= 2;
        return -1;
      }
    }
    this.bit = 8;
  }
  this.bit -= 1;
  return (this.current >> this.bit) & 1;
};

function symbol(scan, tree) {
  let node = tree;
  while (node && node.value === undefined) {
    const bit = scan.nextBit();
    if (bit < 0) return -1;
    node = bit ? node.one : node.zero;
  }
  return node ? node.value : -1;
}

function receive(scan, length) {
  let value = 0;
  for (let i = 0; i < length; i += 1) {
    const bit = scan.nextBit();
    if (bit < 0) return null;
    value = (value << 1) | bit;
  }
  if (length && value < (1 << (length - 1))) value -= (1 << length) - 1;
  return value;
}

function blockDC(scan, dcTable, acTable) {
  const category = symbol(scan, dcTable);
  if (category < 0) return null;
  const diff = receive(scan, category);
  if (diff === null) return null;
  let k = 1;
  while (k < 64) {
    const run = symbol(scan, acTable);
    if (run < 0) return null;
    if (run === 0) break;
    if (run === 0xf0) {
      k += 16;
      continue;
    }
    k += (run >> 4) + 1;
    if (receive(scan, run & 15) === null) return null;
  }
  return diff;
}

function level(dc, quant) {
  const sample = (dc * quant[0]) / 8 + 128;
  if (sample < 0) return 0;
  if (sample > 255) return 255;
  return sample;
}

function color(y, cb, cr) {
  const red = y + 1.402 * (cr - 128);
  const green = y - 0.344136 * (cb - 128) - 0.714136 * (cr - 128);
  const blue = y + 1.772 * (cb - 128);
  return [
    red < 0 ? 0 : red > 255 ? 255 : red,
    green < 0 ? 0 : green > 255 ? 255 : green,
    blue < 0 ? 0 : blue > 255 ? 255 : blue
  ];
}

function shrink(data) {
  const tables = readTables(data);
  if (!tables || !tables.frame || tables.frame.precision !== 8) return null;
  const frame = tables.frame;
  const pixels = frame.width * frame.height;
  if (pixels <= 1500000) return null;
  const length = (data[tables.scan + 1] << 8) | data[tables.scan + 2];
  const scanStart = tables.scan + 1 + length;
  const count = data[tables.scan + 3];
  const order = [];
  for (let i = 0; i < count; i += 1) {
    const id = data[tables.scan + 4 + i * 2];
    const tablespec = data[tables.scan + 5 + i * 2];
    const component = frame.components.find((item) => item.id === id);
    if (!component || !tables.dc[tablespec >> 4] || !tables.ac[tablespec & 15] || !tables.quant[component.q]) return null;
    order.push({
      component,
      dc: tables.dc[tablespec >> 4],
      ac: tables.ac[tablespec & 15]
    });
  }
  const scan = new Scan(data, scanStart);
  const predictors = {};
  frame.components.forEach((component) => { predictors[component.id] = 0; });
  const across = Math.ceil(frame.width / (frame.maxH * 8));
  const down = Math.ceil(frame.height / (frame.maxV * 8));
  const width = across * frame.maxH;
  const height = down * frame.maxV;
  const rgba = new Uint8Array(width * height * 4);
  let seen = 0;
  for (let my = 0; my < down; my += 1) {
    for (let mx = 0; mx < across; mx += 1) {
      if (tables.restart && seen === tables.restart) {
        scan.align();
        if (scan.offset + 1 >= data.length || data[scan.offset] !== 0xff) return null;
        scan.offset += 2;
        frame.components.forEach((component) => { predictors[component.id] = 0; });
        seen = 0;
      }
      const samples = {};
      for (let i = 0; i < order.length; i += 1) {
        const item = order[i];
        const blocks = [];
        const total = item.component.h * item.component.v;
        for (let block = 0; block < total; block += 1) {
          const diff = blockDC(scan, item.dc, item.ac);
          if (diff === null) return null;
          predictors[item.component.id] += diff;
          blocks.push(level(predictors[item.component.id], tables.quant[item.component.q]));
        }
        samples[item.component.id] = blocks;
      }
      for (let by = 0; by < frame.maxV; by += 1) {
        for (let bx = 0; bx < frame.maxH; bx += 1) {
          const parts = order.map((item) => {
            const sx = Math.min(item.component.h - 1, Math.floor(bx * item.component.h / frame.maxH));
            const sy = Math.min(item.component.v - 1, Math.floor(by * item.component.v / frame.maxV));
            return samples[item.component.id][sy * item.component.h + sx];
          });
          const y = parts[0];
          const cb = parts.length > 1 ? parts[1] : 128;
          const cr = parts.length > 2 ? parts[2] : 128;
          const rgb = color(y, cb, cr);
          const at = ((my * frame.maxV + by) * width + (mx * frame.maxH + bx)) * 4;
          rgba[at] = rgb[0];
          rgba[at + 1] = rgb[1];
          rgba[at + 2] = rgb[2];
          rgba[at + 3] = 255;
        }
      }
      seen += 1;
    }
  }
  return jpeg.encode({ data: rgba, width, height }, 60).data;
}

function readyJpeg(buffer) {
  try {
    const data = bytesOf(buffer);
    if (!data || data[0] !== 0xff || data[1] !== 0xd8) return null;
    const tables = readTables(data);
    if (!tables || !tables.frame || tables.frame.precision !== 8) return null;
    const pixels = tables.frame.width * tables.frame.height;
    if (!pixels || pixels > 80000000) return null;
    if (pixels <= 1500000) return data;
    return shrink(data);
  } catch (error) {
    return null;
  }
}

function scalePhoto(buffer) {
  try {
    const data = bytesOf(buffer);
    if (!data || data[0] !== 0xff || data[1] !== 0xd8) return null;
    return shrink(data);
  } catch (error) {
    return null;
  }
}

module.exports = { scalePhoto, readyJpeg };
