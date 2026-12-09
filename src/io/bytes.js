const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64_INDEX = new Uint8Array(256);
for (let i = 0; i < B64.length; i += 1) B64_INDEX[B64.charCodeAt(i)] = i + 1;

function root() {
  return typeof globalThis !== "undefined" ? globalThis : global;
}

function installBuffer() {
  const current = root().Buffer;
  if (current && typeof current.isBuffer === "function" && typeof current.alloc === "function") return;
  const BufferLike = {
    alloc(size) {
      return new Uint8Array(size);
    },
    from(input) {
      if (input instanceof Uint8Array) return input;
      if (input instanceof ArrayBuffer) return new Uint8Array(input);
      return Uint8Array.from(input || []);
    },
    isBuffer(value) {
      return value instanceof Uint8Array;
    }
  };
  root().Buffer = BufferLike;
}

function decode64(base64) {
  if (!base64 || typeof base64 !== "string") return null;
  const cleaned = base64.replace(/\s/g, "");
  if (!cleaned || cleaned.length % 4 !== 0) return null;
  let pad = 0;
  if (cleaned.endsWith("==")) pad = 2;
  else if (cleaned.endsWith("=")) pad = 1;
  const out = new Uint8Array((cleaned.length / 4) * 3 - pad);
  let at = 0;
  for (let i = 0; i < cleaned.length; i += 4) {
    const a = B64_INDEX[cleaned.charCodeAt(i)] - 1;
    const b = B64_INDEX[cleaned.charCodeAt(i + 1)] - 1;
    const third = cleaned[i + 2];
    const fourth = cleaned[i + 3];
    const c = third === "=" ? 0 : B64_INDEX[cleaned.charCodeAt(i + 2)] - 1;
    const d = fourth === "=" ? 0 : B64_INDEX[cleaned.charCodeAt(i + 3)] - 1;
    if (a < 0 || b < 0 || (third !== "=" && c < 0) || (fourth !== "=" && d < 0)) return null;
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    out[at] = (triple >> 16) & 255;
    at += 1;
    if (at < out.length) {
      out[at] = (triple >> 8) & 255;
      at += 1;
    }
    if (at < out.length) {
      out[at] = triple & 255;
      at += 1;
    }
  }
  return out;
}

function releaseBytes(bytes) {
  if (bytes && typeof bytes.fill === "function") {
    try { bytes.fill(0); } catch (error) {}
  }
}

module.exports = { installBuffer, decode64, releaseBytes };
