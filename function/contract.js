const CATEGORIES = ["Earrings", "Necklace", "Bangles", "Ring", "Nose pin"];
const METALS = ["Gold", "Silver", "Rose gold"];
const WEIGHTS = ["Delicate", "Everyday", "Festive", "Statement"];
const MAX_BODY = 400 * 1024;
const DAY = 24 * 60 * 60 * 1000;
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr(x, n) {
  return (x >>> n) | (x << (32 - n));
}

function toBytes(message) {
  if (message instanceof Uint8Array) return message;
  const text = String(message == null ? "" : message);
  const bytes = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        i += 1;
        const point = 0x10000 + ((code & 0x3ff) << 10) + (next & 0x3ff);
        bytes.push(0xf0 | (point >> 18), 0x80 | ((point >> 12) & 0x3f), 0x80 | ((point >> 6) & 0x3f), 0x80 | (point & 0x3f));
      } else {
        bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return Uint8Array.from(bytes);
}

function sha256(message) {
  const bytes = toBytes(message);
  const bitLength = bytes.length * 8;
  const withOne = bytes.length + 1;
  const zeros = (64 - ((withOne + 8) % 64)) % 64;
  const data = new Uint8Array(bytes.length + 1 + zeros + 8);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  view.setUint32(data.length - 8, Math.floor(bitLength / 0x100000000));
  view.setUint32(data.length - 4, bitLength >>> 0);
  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let offset = 0; offset < data.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + s1 + ch + K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((word) => word.toString(16).padStart(8, "0")).join("");
}

function cleanLine(text) {
  return String(text == null ? "" : text).replace(/[|\r\n]+/g, " ").trim().split(/\s+/).filter(Boolean).slice(0, 8).join(" ");
}

function describeRequestId(bytes) {
  return sha256(bytes);
}

function outfitMaterial(sets) {
  return (sets || []).map((set) => [set.id, set.category, set.metal, set.weight, cleanLine(set.line)].join("|")).sort().join("\n");
}

function outfitKey(bytes, sets) {
  const prefix = toBytes(bytes);
  const suffix = toBytes("\n" + outfitMaterial(sets));
  const all = new Uint8Array(prefix.length + suffix.length);
  all.set(prefix, 0);
  all.set(suffix, prefix.length);
  return sha256(all);
}

function modelLines(tone, sets) {
  const word = tone === "warm" || tone === "cool" ? tone : "neutral";
  return [word].concat((sets || []).slice(0, 8).map((set) => [
    set && set.id,
    set && set.category,
    set && set.metal,
    set && set.weight,
    cleanLine(set && set.name),
    cleanLine(set && set.line),
    cleanLine(set && set.note)
  ].join("|"))).join("\n");
}

function describeAllowed(stamps, now) {
  const time = Number(now) || 0;
  const recent = (stamps || []).filter((stamp) => time - stamp < DAY && time - stamp >= 0);
  if (recent.length >= 40) return { ok: false, reason: "limited", stamps: recent };
  return { ok: true, stamps: recent.concat(time) };
}

function acceptDescribe(mode, sets) {
  const raw = Array.isArray(sets) ? sets : [];
  const cleaned = [];
  raw.forEach((item) => {
    if (!item || typeof item !== "object") return;
    const line = cleanLine(item.line);
    if (!line) return;
    cleaned.push({
      slot: Number.isFinite(Number(item.slot)) ? Number(item.slot) : cleaned.length + 1,
      category: CATEGORIES.includes(item.category) ? item.category : "Earrings",
      metal: METALS.includes(item.metal) ? item.metal : "Gold",
      weight: WEIGHTS.includes(item.weight) ? item.weight : "Everyday",
      line
    });
  });
  const capped = cleaned.slice(0, 12);
  if (mode === "one") {
    if (raw.length !== 1 || capped.length !== 1) return { ok: false, reason: "empty" };
    return { ok: true, sets: capped };
  }
  if (mode !== "all" || !capped.length) return { ok: false, reason: "empty" };
  return { ok: true, sets: capped };
}

function acceptMatch(ids, sentSets) {
  const list = Array.isArray(ids) ? ids : [];
  if (list.length !== 1 && list.length !== 2) return { ok: false, reason: "refunded" };
  const sent = new Map();
  (sentSets || []).forEach((set) => {
    if (set && set.id) sent.set(String(set.id), set);
  });
  if (list.some((id) => !sent.has(String(id)))) return { ok: false, reason: "refunded" };
  if (list.length === 2 && (String(list[0]) === String(list[1]) || sent.get(String(list[0])).category === sent.get(String(list[1])).category)) {
    return { ok: false, reason: "refunded" };
  }
  return { ok: true, ids: list.map(String) };
}

function stored(row) {
  if (!row || !row.status) return null;
  if (row.status === "done") {
    return { ok: true, reused: true, callModel: false, row, sets: row.sets, ids: row.ids, left: row.left };
  }
  if (row.status === "reserved") return { ok: false, reason: "reserved", callModel: false, row };
  if (row.status === "refunded") return { ok: false, reason: row.reason || "refunded", callModel: false, row };
  return null;
}

function gate(input) {
  const request = input || {};
  if (request.attested !== true) return { ok: false, reason: "unproven", callModel: false, row: request.row || null };
  const prior = stored(request.row);
  if (prior) return prior;
  const images = request.imageCount;
  const size = request.byteLength;
  if (images !== 1 || typeof size !== "number" || size < 1 || size > MAX_BODY) {
    return { ok: false, reason: "too-large", callModel: false, row: null };
  }
  if (request.kind === "describe") {
    const allowance = describeAllowed(request.stamps, request.now);
    if (!allowance.ok) return { ok: false, reason: "limited", callModel: false, stamps: allowance.stamps, row: null };
    if (request.armed !== true) return { ok: false, reason: "unproven", callModel: false, stamps: allowance.stamps, row: null };
    return { ok: true, callModel: true, reserve: false, stamps: allowance.stamps, row: null };
  }
  if (request.kind !== "match") return { ok: false, reason: "unproven", callModel: false, row: null };
  if ((request.sets || []).length > 8 || (request.sets || []).length < 1) {
    return { ok: false, reason: "limited", callModel: false, row: null };
  }
  const apple = request.apple;
  const plan = apple && (apple.plan === "year" || apple.plan === "month");
  if (!apple) return { ok: false, reason: "unproven", callModel: false, row: null };
  if (!plan && !(apple.freeLeft > 0)) {
    return { ok: false, reason: "denied", callModel: false, row: null };
  }
  if (request.armed !== true) return { ok: false, reason: "unproven", callModel: false, row: null };
  if (!plan) {
    return {
      ok: true,
      callModel: true,
      reserve: true,
      row: { status: "reserved", requestId: request.requestId, freeLeft: apple.freeLeft }
    };
  }
  return { ok: true, callModel: true, reserve: false, row: null };
}

function finishDescribe(mode, sets) {
  const accepted = acceptDescribe(mode, sets);
  if (!accepted.ok) {
    return { ok: false, reason: "empty", callModel: false, row: { status: "refunded", reason: "empty" } };
  }
  return { ok: true, sets: accepted.sets, callModel: false, row: { status: "done", sets: accepted.sets } };
}

function finishMatch(ids, sentSets, decision, line) {
  const accepted = acceptMatch(ids, sentSets);
  const reserved = !!(decision && decision.reserve === true);
  if (!accepted.ok) {
    return {
      ok: false,
      reason: "refunded",
      callModel: false,
      refund: reserved,
      writeBits: false,
      row: { status: "refunded", reason: "refunded" }
    };
  }
  const body = { ok: true, ids: accepted.ids, callModel: false, refund: false, writeBits: reserved };
  const sentence = cleanLine(line);
  if (sentence) body.line = sentence;
  if (reserved) {
    const remaining = Number(decision.row && decision.row.freeLeft);
    const whole = Number.isFinite(remaining) ? Math.floor(remaining) : 0;
    body.left = Math.max(0, whole - 1);
  }
  body.row = { status: "done", ids: accepted.ids, left: body.left };
  return body;
}

function failCall(input, decision) {
  if (input.kind === "match") {
    return {
      ok: false,
      reason: "refunded",
      callModel: false,
      refund: !!(decision && decision.reserve),
      writeBits: false,
      row: { status: "refunded", reason: "refunded", requestId: input.requestId }
    };
  }
  return {
    ok: false,
    reason: "empty",
    callModel: false,
    stamps: decision.stamps,
    row: { status: "refunded", reason: "empty", requestId: input.requestId }
  };
}

async function run(input) {
  const decision = gate(input || {});
  if (!decision.callModel) return decision;
  if (decision.reserve === true && typeof input.hold === "function") {
    try {
      const held = await input.hold(decision);
      if (held) return held;
    } catch (error) {
      return { ok: false, reason: "unproven", callModel: false, row: null };
    }
  }
  let model = null;
  try {
    model = await input.vertex(input);
  } catch (error) {
    return failCall(input, decision);
  }
  if (input.kind === "describe") {
    const done = finishDescribe(input.mode, model && model.sets);
    done.stamps = decision.stamps;
    return done;
  }
  return finishMatch(model && model.ids, input.sets, decision, model && model.line);
}

module.exports = {
  cleanLine,
  sha256,
  describeRequestId,
  outfitKey,
  modelLines,
  describeAllowed,
  acceptDescribe,
  acceptMatch,
  gate,
  finishDescribe,
  finishMatch,
  stored,
  run,
  MAX_BODY
};
