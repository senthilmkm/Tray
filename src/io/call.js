const { readAnswer } = require("../logic/answer");
const { describeRequestId, outfitKey } = require("../logic/contract");

const CALL_URL = "https://tray-dtbybsciuq-uc.a.run.app";
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function asBytes(data) {
  if (!data) return null;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (data instanceof Uint8Array) return data;
  return null;
}

function encode64(data) {
  const bytes = asBytes(data);
  if (!bytes || !bytes.length) return "";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64[(triple >> 18) & 63] + B64[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? B64[(triple >> 6) & 63] : "=";
    out += i + 2 < bytes.length ? B64[triple & 63] : "=";
  }
  return out;
}

function requestBody(bytes) {
  const native = typeof navigator !== "undefined" && navigator.product === "ReactNative";
  if (native && typeof Blob === "function") {
    try { return new Blob([bytes], { type: "image/jpeg" }); } catch (error) {}
  }
  return bytes;
}

async function appUserId() {
  try {
    const mod = require("react-native-purchases");
    const Purchases = mod.default || mod;
    if (!Purchases.getAppUserID) return "";
    const id = await Purchases.getAppUserID();
    return id ? String(id) : "";
  } catch (error) {
    return "";
  }
}

function headerReason(headers) {
  if (!headers) return "";
  let value = "";
  if (typeof headers.get === "function") value = headers.get("x-tray-reason");
  else {
    const key = Object.keys(headers).find((item) => String(item).toLowerCase() === "x-tray-reason");
    value = key ? headers[key] : "";
  }
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw || "").split(",")[0].trim().toLowerCase();
}

function withHeader(parsed, headers) {
  const reason = headerReason(headers);
  if (!reason || (parsed && parsed.ok === true) || (parsed && parsed.reason)) return parsed;
  return Object.assign({}, parsed || {}, { ok: false, reason });
}

async function readResponse(response) {
  let parsed = null;
  try {
    if (response && typeof response.text === "function") {
      const text = await response.text();
      parsed = text ? JSON.parse(text) : null;
    } else if (response && typeof response.json === "function") {
      parsed = await response.json();
    }
  } catch (error) {
    parsed = null;
  }
  return readAnswer(withHeader(parsed, response && response.headers));
}

async function postFromFile(bytes, headers) {
  let legacy = null;
  try {
    legacy = require("expo-file-system/legacy");
  } catch (error) {
    return null;
  }
  if (!legacy || typeof legacy.cacheDirectory !== "string" || !legacy.cacheDirectory || !legacy.writeAsStringAsync || !legacy.uploadAsync || !legacy.deleteAsync || !legacy.EncodingType || !legacy.FileSystemUploadType) return null;
  const path = legacy.cacheDirectory + "tray-" + Date.now() + ".jpg";
  let encoded = encode64(bytes);
  if (!encoded) return null;
  try {
    await legacy.writeAsStringAsync(path, encoded, { encoding: legacy.EncodingType.Base64 });
    encoded = null;
    const session = legacy.FileSystemSessionType && legacy.FileSystemSessionType.FOREGROUND;
    const result = await legacy.uploadAsync(CALL_URL, path, {
      httpMethod: "POST",
      uploadType: legacy.FileSystemUploadType.BINARY_CONTENT,
      sessionType: session,
      headers
    });
    let parsed = null;
    try {
      parsed = result && result.body ? JSON.parse(result.body) : null;
    } catch (error) {
      parsed = null;
    }
    const status = result && Number(result.status);
    const answered = withHeader(parsed, result && result.headers);
    if (status >= 200 && status < 300 && (parsed || headerReason(result && result.headers))) return readAnswer(answered);
    return null;
  } catch (error) {
    return null;
  } finally {
    encoded = null;
    try { await legacy.deleteAsync(path, { idempotent: true }); } catch (error) {}
  }
}

async function postFromFetch(bytes, headers) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 55000) : null;
  try {
    const response = await fetch(CALL_URL, {
      method: "POST",
      headers,
      body: requestBody(bytes),
      signal: controller ? controller.signal : undefined
    });
    return readResponse(response);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function postOnce(bytes, headers) {
  const uploaded = await postFromFile(bytes, headers);
  if (uploaded) return uploaded;
  return postFromFetch(bytes, headers);
}

async function proofHeaders(requestId) {
  const empty = {
    "x-tray-assertion": "",
    "x-tray-key-id": "",
    "x-tray-device": "",
    "x-tray-attestation": "",
    "x-tray-attest-challenge": ""
  };
  try {
    const native = require("tray-attest");
    const proof = await native.proof(String(requestId || ""));
    if (!proof || !proof.assertion || !proof.keyId) return empty;
    return {
      "x-tray-assertion": String(proof.assertion),
      "x-tray-key-id": String(proof.keyId),
      "x-tray-device": proof.device ? String(proof.device) : "",
      "x-tray-attestation": proof.attestation ? String(proof.attestation) : "",
      "x-tray-attest-challenge": proof.challenge ? String(proof.challenge) : ""
    };
  } catch (error) {
    return empty;
  }
}

function noteAnswer(answer, proof, bytes, error) {
  answer.bytes = bytes && bytes.length ? bytes.length : 0;
  answer.assertion = proof ? String(proof["x-tray-assertion"] || "").length : 0;
  answer.key = proof ? String(proof["x-tray-key-id"] || "").length : 0;
  answer.attestation = proof ? String(proof["x-tray-attestation"] || "").length : 0;
  answer.challenge = proof ? String(proof["x-tray-attest-challenge"] || "").length : 0;
  if (error && error.message) answer.detail = String(error.message);
  return answer;
}

function matchSets(sets) {
  return (sets || []).slice(0, 8).map((set) => ({
    id: set && set.id,
    category: set && set.category,
    metal: set && set.metal,
    weight: set && set.weight,
    name: set && (set.name || ""),
    line: set && (set.line || ""),
    note: set && (set.note || "")
  }));
}

async function sendCall({ kind, mode, bytes, sets, tone }) {
  if (!bytes || !bytes.length) {
    const answer = readAnswer(null);
    answer.detail = "No JPEG bytes to send.";
    return noteAnswer(answer, null, null, null);
  }
  const listed = kind === "describe" ? (sets || []).slice(0, 8) : matchSets(sets);
  const requestId = kind === "describe" ? describeRequestId(bytes) : outfitKey(bytes, listed);
  const proof = await proofHeaders(requestId);
  const headers = {
    "Content-Type": "image/jpeg",
    "x-tray-kind": kind === "describe" ? "describe" : "match",
    "x-tray-mode": mode || "",
    "x-tray-request-id": requestId,
    "x-tray-tone": tone || "",
    "x-tray-sets": JSON.stringify(listed),
    "x-tray-app-user": await appUserId(),
    "x-tray-assertion": proof["x-tray-assertion"],
    "x-tray-key-id": proof["x-tray-key-id"],
    "x-tray-device": proof["x-tray-device"],
    "x-tray-attestation": proof["x-tray-attestation"],
    "x-tray-attest-challenge": proof["x-tray-attest-challenge"]
  };
  try {
    let answer = noteAnswer(await postOnce(bytes, headers), proof, bytes, null);
    if (answer.reason === "reserved") answer = noteAnswer(await postOnce(bytes, headers), proof, bytes, null);
    return answer;
  } catch (error) {
    return noteAnswer(readAnswer(null), null, bytes, error);
  }
}

module.exports = { sendCall, encode64, CALL_URL, headerReason };
