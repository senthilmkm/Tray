const { readAnswer } = require("../logic/answer");
const { describeRequestId, outfitKey } = require("../logic/contract");

const CALL_URL = "https://tray-dtbybsciuq-uc.a.run.app";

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

async function postFromFile(bytes, headers) {
  let legacy = null;
  try {
    legacy = require("expo-file-system/legacy");
  } catch (error) {
    return null;
  }
  if (!legacy || typeof legacy.cacheDirectory !== "string" || !legacy.cacheDirectory || !legacy.writeAsStringAsync || !legacy.uploadAsync || !legacy.deleteAsync || !legacy.EncodingType || !legacy.FileSystemUploadType) return null;
  const path = legacy.cacheDirectory + "tray-" + Date.now() + ".jpg";
  let encoded = typeof Buffer !== "undefined" ? Buffer.from(bytes).toString("base64") : "";
  if (!encoded) return null;
  try {
    await legacy.writeAsStringAsync(path, encoded, { encoding: legacy.EncodingType.Base64 });
    encoded = null;
    const result = await legacy.uploadAsync(CALL_URL, path, {
      httpMethod: "POST",
      uploadType: legacy.FileSystemUploadType.BINARY_CONTENT,
      headers
    });
    let parsed = null;
    try {
      parsed = result && result.body ? JSON.parse(result.body) : null;
    } catch (error) {
      parsed = null;
    }
    const status = result && Number(result.status);
    if (status >= 200 && status < 300 && parsed) return readAnswer(parsed);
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
      body: bytes,
      signal: controller ? controller.signal : undefined
    });
    let parsed = null;
    try {
      parsed = await response.json();
    } catch (error) {
      parsed = null;
    }
    return readAnswer(parsed);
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

async function sendCall({ kind, mode, bytes, sets, tone }) {
  if (!bytes || !bytes.length) return readAnswer(null);
  const requestId = kind === "describe" ? describeRequestId(bytes) : outfitKey(bytes, sets || []);
  const proof = await proofHeaders(requestId);
  const headers = {
    "Content-Type": "image/jpeg",
    "x-tray-kind": kind === "describe" ? "describe" : "match",
    "x-tray-mode": mode || "",
    "x-tray-request-id": requestId,
    "x-tray-tone": tone || "",
    "x-tray-sets": JSON.stringify((sets || []).slice(0, 8)),
    "x-tray-app-user": await appUserId(),
    "x-tray-assertion": proof["x-tray-assertion"],
    "x-tray-key-id": proof["x-tray-key-id"],
    "x-tray-device": proof["x-tray-device"],
    "x-tray-attestation": proof["x-tray-attestation"],
    "x-tray-attest-challenge": proof["x-tray-attest-challenge"]
  };
  try {
    let answer = await postOnce(bytes, headers);
    if (answer.reason === "reserved") answer = await postOnce(bytes, headers);
    return answer;
  } catch (error) {
    return readAnswer(null);
  }
}

module.exports = { sendCall, CALL_URL };
