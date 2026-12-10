const YEAR = "tray.stylist.yearly";
const MONTH = "tray.stylist.monthly";

function sameProduct(identifier, productId) {
  const id = String(identifier || "");
  return id === productId || id.indexOf(productId + ":") === 0;
}

function askApple(appUserId) {
  const secret = process.env.REVENUECAT_SECRET;
  if (!secret || !appUserId) return null;
  return readEntitlement(secret, String(appUserId));
}

async function readEntitlement(secret, appUserId) {
  const response = await fetch("https://api.revenuecat.com/v1/subscribers/" + encodeURIComponent(appUserId), {
    headers: { Authorization: "Bearer " + secret, Accept: "application/json" }
  });
  if (!response.ok) return null;
  const body = await response.json();
  const choose = body && body.subscriber && body.subscriber.entitlements && body.subscriber.entitlements.choose;
  if (!choose) return null;
  if (choose.expires_date) {
    const expires = Date.parse(choose.expires_date);
    if (!Number.isFinite(expires) || expires <= Date.now()) return null;
  }
  if (sameProduct(choose.product_identifier, YEAR)) return { plan: "year" };
  if (sameProduct(choose.product_identifier, MONTH)) return { plan: "month" };
  return null;
}

const APP_ATTEST_ROOT = "-----BEGIN CERTIFICATE-----\nMIICITCCAaegAwIBAgIQC/O+DvHN0uD7jG5yH2IXmDAKBggqhkjOPQQDAzBSMSYw\nJAYDVQQDDB1BcHBsZSBBcHAgQXR0ZXN0YXRpb24gUm9vdCBDQTETMBEGA1UECgwK\nQXBwbGUgSW5jLjETMBEGA1UECAwKQ2FsaWZvcm5pYTAeFw0yMDAzMTgxODMyNTNa\nFw00NTAzMTUwMDAwMDBaMFIxJjAkBgNVBAMMHUFwcGxlIEFwcCBBdHRlc3RhdGlv\nbiBSb290IENBMRMwEQYDVQQKDApBcHBsZSBJbmMuMRMwEQYDVQQIDApDYWxpZm9y\nbmlhMHYwEAYHKoZIzj0CAQYFK4EEACIDYgAERTHhmLW07ATaFQIEVwTtT4dyctdh\nNbJhFs/Ii2FdCgAHGbpphY3+d8qjuDngIN3WVhQUBHAoMeQ/cLiP1sOUtgjqK9au\nYen1mMEvRq9Sk3Jm5X8U62H+xTD3FE9TgS41o0IwQDAPBgNVHRMBAf8EBTADAQH/\nMB0GA1UdDgQWBBSskRBTM72+aEH/pwyp5frq5eWKoTAOBgNVHQ8BAf8EBAMCAQYw\nCgYIKoZIzj0EAwMDaAAwZQIwQgFGnByvsiVbpTKwSga0kP0e8EeDS4+sQmTvb7vn\n53O5+FRXgeLhpJ06ysC5PrOyAjEAp5U4xDgEgllF7En3VcE3iexZZtKeYnpqtijV\noyFraWVIyd/dganmrduC1bmTBGwD\n-----END CERTIFICATE-----\n";
const NONCE_OID = Buffer.from("06092a864886f763640802", "hex");
const PRODUCTION_AAGUID = Buffer.from("appattest\u0000\u0000\u0000\u0000\u0000\u0000\u0000");
const DEVELOPMENT_AAGUID = Buffer.from("appattestdevelop");

const attestedKeys = new Map();
let memoryOnly = false;
let attestDb = null;

function useMemoryStore() {
  memoryOnly = true;
  attestedKeys.clear();
}

function resetAttest() {
  memoryOnly = false;
  attestedKeys.clear();
}

function rememberKey(keyId, record) {
  const id = String(keyId);
  if (attestedKeys.has(id)) attestedKeys.delete(id);
  attestedKeys.set(id, record);
  if (memoryOnly || attestedKeys.size <= 32) return;
  const oldest = attestedKeys.keys().next().value;
  if (oldest != null && oldest !== id) attestedKeys.delete(oldest);
}

function noteKey(keyId, publicKey, counter) {
  rememberKey(keyId, { publicKey: String(publicKey), counter: Number(counter) || 0 });
}

function cacheSize() {
  return attestedKeys.size;
}

function hasKey(keyId) {
  return attestedKeys.has(String(keyId));
}

function readDer(buf, offset) {
  if (!buf || offset < 0 || offset >= buf.length) return null;
  let pos = offset + 1;
  if (pos >= buf.length) return null;
  let len = buf[pos];
  pos += 1;
  if (len & 0x80) {
    const count = len & 0x7f;
    if (!count || pos + count > buf.length) return null;
    len = 0;
    for (let index = 0; index < count; index += 1) len = (len * 256) + buf[pos + index];
    pos += count;
  }
  if (pos + len > buf.length) return null;
  return { tag: buf[offset], start: pos, end: pos + len, next: pos + len };
}

function octet32(buf, node) {
  if (!node) return null;
  if (node.tag === 0x04 && node.end - node.start === 32) return Buffer.from(buf.subarray(node.start, node.end));
  if (node.tag === 0x81 && node.end - node.start === 32) return Buffer.from(buf.subarray(node.start, node.end));
  if (node.tag === 0xa1 && node.end - node.start === 32) return Buffer.from(buf.subarray(node.start, node.end));
  if (node.tag === 0xa1) return octet32(buf, readDer(buf, node.start));
  return null;
}

function certificateNonce(der) {
  const bytes = Buffer.isBuffer(der) ? der : Buffer.from(der || []);
  const at = bytes.indexOf(NONCE_OID);
  if (at < 0) return null;
  let node = readDer(bytes, at + NONCE_OID.length);
  if (node && node.tag === 0x04) node = readDer(bytes, node.start) || node;
  if (node && node.tag === 0x30) {
    let cursor = node.start;
    while (cursor < node.end) {
      const child = readDer(bytes, cursor);
      if (!child) break;
      const found = octet32(bytes, child);
      if (found) return found;
      cursor = child.next;
    }
  }
  const direct = octet32(bytes, node);
  if (direct) return direct;
  const marker = Buffer.from([0x04, 0x20]);
  const nonceAt = bytes.indexOf(marker, at + NONCE_OID.length);
  if (nonceAt < 0 || nonceAt + 34 > bytes.length) return null;
  return Buffer.from(bytes.subarray(nonceAt + 2, nonceAt + 34));
}

function readCbor(buf, offset) {
  if (!buf || offset < 0 || offset >= buf.length) return null;
  const info = buf[offset] & 0x1f;
  const major = buf[offset] >> 5;
  let pos = offset + 1;
  let length = info;
  if (info === 24) {
    if (pos >= buf.length) return null;
    length = buf[pos];
    pos += 1;
  } else if (info === 25) {
    if (pos + 2 > buf.length) return null;
    length = buf.readUInt16BE(pos);
    pos += 2;
  } else if (info === 26) {
    if (pos + 4 > buf.length) return null;
    length = buf.readUInt32BE(pos);
    pos += 4;
  } else if (info > 23) return null;
  if (major === 0) return { value: length, offset: pos };
  if (major === 1) return { value: -1 - length, offset: pos };
  if (major === 6) return readCbor(buf, pos);
  if (major === 7 && info < 24) return { value: info === 21 ? true : info === 20 ? false : null, offset: pos };
  if (major === 2 || major === 3) {
    if (pos + length > buf.length) return null;
    const slice = buf.subarray(pos, pos + length);
    return { value: major === 2 ? Buffer.from(slice) : slice.toString("utf8"), offset: pos + length };
  }
  if (major === 4) {
    const items = [];
    for (let index = 0; index < length; index += 1) {
      const item = readCbor(buf, pos);
      if (!item) return null;
      items.push(item.value);
      pos = item.offset;
    }
    return { value: items, offset: pos };
  }
  if (major === 5) {
    const map = {};
    for (let index = 0; index < length; index += 1) {
      const key = readCbor(buf, pos);
      if (!key || (typeof key.value !== "string" && !Buffer.isBuffer(key.value))) return null;
      const val = readCbor(buf, key.offset);
      if (!val) return null;
      map[String(key.value)] = val.value;
      pos = val.offset;
    }
    return { value: map, offset: pos };
  }
  return null;
}

function decodeCbor(encoded) {
  const bytes = decode64(encoded);
  if (!bytes || !bytes.length) return null;
  const item = readCbor(bytes, 0);
  if (!item || item.offset !== bytes.length) return null;
  return item.value;
}

function decode64(value) {
  const text = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  if (!text) return Buffer.alloc(0);
  const pad = text.length % 4 === 0 ? "" : "=".repeat(4 - (text.length % 4));
  try {
    const bytes = Buffer.from(text + pad, "base64");
    return bytes.length ? bytes : Buffer.alloc(0);
  } catch (error) {
    return Buffer.alloc(0);
  }
}

function appIdHash() {
  const crypto = require("crypto");
  const appId = String(process.env.APPLE_TEAM_ID || "") + "." + String(process.env.APPLE_BUNDLE_ID || "");
  return crypto.createHash("sha256").update(appId).digest();
}

function authenticatorFields(authData, credential) {
  if (!authData || authData.length < 37) return null;
  const fields = {
    rpIdHash: authData.subarray(0, 32),
    counter: authData.readUInt32BE(33),
    credentialId: null
  };
  // A real assertion is 37 bytes and still sets the attested-credential flag.
  if (!credential) return fields;
  if (authData.length < 55) return null;
  const idLength = authData.readUInt16BE(53);
  const end = 55 + idLength;
  if (!idLength || end > authData.length) return null;
  fields.credentialId = authData.subarray(55, end);
  fields.aaguid = authData.subarray(37, 53);
  return fields;
}

function derFromRaw(raw) {
  function piece(offset) {
    let slice = raw.subarray(offset, offset + 32);
    let start = 0;
    while (start < slice.length - 1 && slice[start] === 0) start += 1;
    slice = slice.subarray(start);
    if (slice[0] & 0x80) slice = Buffer.concat([Buffer.from([0x00]), slice]);
    return Buffer.concat([Buffer.from([0x02, slice.length]), slice]);
  }
  const body = Buffer.concat([piece(0), piece(32)]);
  return Buffer.concat([Buffer.from([0x30, body.length]), body]);
}

function signatureMatches(payload, publicKey, signature) {
  const crypto = require("crypto");
  const attempts = [
    { key: publicKey, dsaEncoding: "ieee-p1363" },
    publicKey
  ];
  const signatures = [signature];
  if (signature.length === 64) signatures.push(derFromRaw(signature));
  for (let keyIndex = 0; keyIndex < attempts.length; keyIndex += 1) {
    for (let index = 0; index < signatures.length; index += 1) {
      try {
        if (crypto.verify("sha256", payload, attempts[keyIndex], signatures[index])) return true;
      } catch (error) {}
    }
  }
  return false;
}

function certificateCurrent(cert) {
  const from = Date.parse(cert.validFrom);
  const to = Date.parse(cert.validTo);
  const now = Date.now();
  return Number.isFinite(from) && Number.isFinite(to) && from <= now && to > now;
}

function attestationKey(source, keyId) {
  const crypto = require("crypto");
  const attestation = decodeCbor(source["x-tray-attestation"]);
  const challenge = String(source["x-tray-attest-challenge"] || "");
  if (!attestation) return { reason: "decode" };
  if (attestation.fmt !== "apple-appattest") return { reason: "format" };
  if (!challenge) return { reason: "challenge" };
  const stmt = attestation.attStmt;
  const authData = attestation.authData;
  const chain = stmt && stmt.x5c;
  if (!Buffer.isBuffer(authData) || !Array.isArray(chain) || chain.length < 2) return { reason: "decode" };
  if (!Buffer.isBuffer(chain[0]) || !Buffer.isBuffer(chain[1])) return { reason: "decode" };
  const fields = authenticatorFields(authData, true);
  if (!fields || !fields.credentialId || !fields.aaguid) return { reason: "auth" };
  if (fields.counter !== 0) return { reason: "counter" };
  if (!fields.rpIdHash.equals(appIdHash())) return { reason: "app" };
  if (!fields.aaguid.equals(PRODUCTION_AAGUID) && !fields.aaguid.equals(DEVELOPMENT_AAGUID)) return { reason: "environment" };
  const expectedId = decode64(keyId);
  if (!expectedId.length || !expectedId.equals(fields.credentialId)) return { reason: "key" };
  let leaf;
  let mid;
  let root;
  try {
    leaf = new crypto.X509Certificate(chain[0]);
    mid = new crypto.X509Certificate(chain[1]);
    root = new crypto.X509Certificate(APP_ATTEST_ROOT);
  } catch (error) {
    return { reason: "chain" };
  }
  if (!certificateCurrent(leaf) || !certificateCurrent(mid) || !certificateCurrent(root)) return { reason: "date" };
  if (leaf.verify(mid.publicKey) !== true || mid.verify(root.publicKey) !== true) return { reason: "chain" };
  const clientDataHash = crypto.createHash("sha256").update(Buffer.from(challenge, "utf8")).digest();
  const nonce = crypto.createHash("sha256").update(Buffer.concat([authData, clientDataHash])).digest();
  const embedded = certificateNonce(chain[0]);
  if (!embedded || !embedded.equals(nonce)) return { reason: "nonce" };
  return { publicKey: leaf.publicKey.export({ type: "spki", format: "pem" }) };
}

function docId(keyId) {
  const crypto = require("crypto");
  return crypto.createHash("sha256").update(String(keyId)).digest("hex");
}

function firestore() {
  if (!attestDb) {
    const { Firestore } = require("@google-cloud/firestore");
    attestDb = new Firestore();
  }
  return attestDb;
}

async function loadRecord(keyId) {
  if (attestedKeys.has(keyId)) return attestedKeys.get(keyId);
  if (memoryOnly) return null;
  try {
    const snap = await firestore().collection("attest").doc(docId(keyId)).get();
    if (!snap.exists) return null;
    const data = snap.data() || {};
    if (!data.publicKey) return null;
    const record = { publicKey: String(data.publicKey), counter: Number(data.counter) || 0 };
    rememberKey(keyId, record);
    return record;
  } catch (error) {
    return null;
  }
}

async function saveRecord(keyId, record) {
  const stored = { publicKey: record.publicKey, counter: record.counter };
  rememberKey(keyId, stored);
  if (memoryOnly) return true;
  try {
    await firestore().collection("attest").doc(docId(keyId)).set(stored);
    return true;
  } catch (error) {
    attestedKeys.delete(keyId);
    return false;
  }
}

async function explainInstall(headers) {
  const source = headers || {};
  if (!source["x-tray-assertion"] || !source["x-tray-key-id"]) return "missing";
  if (!process.env.APPLE_TEAM_ID || process.env.APPLE_BUNDLE_ID !== "app.tray.jewelry") return "config";
  const requestId = String(source["x-tray-request-id"] || "");
  if (!requestId) return "request";
  const assertion = decodeCbor(source["x-tray-assertion"]);
  if (!assertion || !Buffer.isBuffer(assertion.signature) || !Buffer.isBuffer(assertion.authenticatorData)) return "decode";
  const fields = authenticatorFields(assertion.authenticatorData, false);
  if (!fields) return "auth";
  if (!fields.rpIdHash.equals(appIdHash())) return "app";
  const keyId = String(source["x-tray-key-id"]);
  let record = await loadRecord(keyId);
  if (!record) {
    const attested = attestationKey(source, keyId);
    if (!attested || !attested.publicKey) return attested && attested.reason ? attested.reason : "decode";
    record = { publicKey: attested.publicKey, counter: 0 };
    if (!(await saveRecord(keyId, record))) return "save";
  }
  if (!(fields.counter > record.counter)) return "counter";
  const crypto = require("crypto");
  let publicKey;
  try {
    publicKey = crypto.createPublicKey(record.publicKey);
  } catch (error) {
    return "key";
  }
  const clientDataHash = crypto.createHash("sha256").update(Buffer.from(requestId, "utf8")).digest();
  const nonce = crypto.createHash("sha256").update(Buffer.concat([assertion.authenticatorData, clientDataHash])).digest();
  if (!signatureMatches(nonce, publicKey, assertion.signature)) return "signature";
  if (!(await saveRecord(keyId, { publicKey: record.publicKey, counter: fields.counter }))) return "save";
  return "ok";
}

async function confirmInstall(headers) {
  return (await explainInstall(headers)) === "ok";
}

function deviceCheckReady() {
  return !!(process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_DEVICECHECK_KEY);
}

function signAppleJwt() {
  const crypto = require("crypto");
  const header = Buffer.from(JSON.stringify({ alg: "ES256", kid: process.env.APPLE_KEY_ID })).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ iss: process.env.APPLE_TEAM_ID, iat: now, exp: now + 300 })).toString("base64url");
  const key = crypto.createPrivateKey(process.env.APPLE_DEVICECHECK_KEY);
  const signature = crypto.sign("sha256", Buffer.from(header + "." + payload), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return header + "." + payload + "." + signature;
}

function usedFromBits(bit0, bit1) {
  if (bit0 && bit1) return 3;
  if (bit1) return 2;
  if (bit0) return 1;
  return 0;
}

function normalizeDeviceToken(value) {
  return String(value || "").replace(/[\r\n\t]/g, "").trim().replace(/ /g, "+");
}

function missingBitState(text) {
  const line = String(text || "").trim().toLowerCase();
  if (!line || line.length > 80) return false;
  return line.indexOf("failed to find bit state") !== -1 || line.indexOf("bit state not found") !== -1;
}

function bitsFromText(text, ok) {
  const line = String(text || "").trim();
  if (missingBitState(line)) return { freeLeft: 3 };
  if (ok !== true) return null;
  if (!line) return { freeLeft: 3 };
  let body = null;
  try {
    body = JSON.parse(line);
  } catch (error) {
    return null;
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || body.error) return null;
  if (!("bit0" in body) && !("bit1" in body)) {
    return Object.keys(body).length ? null : { freeLeft: 3 };
  }
  return { freeLeft: 3 - usedFromBits(body.bit0 === true, body.bit1 === true) };
}

async function readDeviceBits(token) {
  const ready = normalizeDeviceToken(token);
  if (!deviceCheckReady() || !ready) {
    if (deviceCheckReady() && !ready) console.error("bits 0 empty");
    return null;
  }
  try {
    const response = await fetch("https://api.devicecheck.apple.com/v1/query_two_bits", {
      method: "POST",
      headers: { Authorization: "Bearer " + signAppleJwt(), "Content-Type": "application/json" },
      body: JSON.stringify({
        device_token: ready,
        timestamp: Date.now(),
        transaction_id: "tray-read-" + Date.now()
      })
    });
    const text = await response.text();
    const counted = bitsFromText(text, response.ok === true);
    if (counted) return counted;
    const status = Number(response.status) || (response.ok ? 200 : 0);
    const note = String(text || "").replace(/\s+/g, " ").trim().slice(0, 80);
    console.error("bits " + ready.length + " " + status + " " + note);
    return null;
  } catch (error) {
    console.error("bits " + ready.length + " throw");
    return null;
  }
}

async function writeDeviceBits(token, used) {
  if (!deviceCheckReady() || !token) return false;
  const count = Math.max(0, Math.min(3, Number(used) || 0));
  const bit0 = count === 1 || count === 3;
  const bit1 = count >= 2;
  try {
    const response = await fetch("https://api.devicecheck.apple.com/v1/update_two_bits", {
      method: "POST",
      headers: { Authorization: "Bearer " + signAppleJwt(), "Content-Type": "application/json" },
      body: JSON.stringify({
        device_token: String(token),
        timestamp: Date.now(),
        transaction_id: "tray-" + Date.now(),
        bit0,
        bit1
      })
    });
    return response.ok === true;
  } catch (error) {
    return false;
  }
}

module.exports = {
  askApple,
  confirmInstall,
  explainInstall,
  readDeviceBits,
  writeDeviceBits,
  deviceCheckReady,
  certificateNonce,
  docId,
  useMemoryStore,
  resetAttest,
  noteKey,
  cacheSize,
  hasKey
};
