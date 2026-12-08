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

async function confirmInstall(headers) {
  const source = headers || {};
  if (!source["x-tray-assertion"] || !source["x-tray-key-id"]) return false;
  if (!process.env.APPLE_TEAM_ID || process.env.APPLE_BUNDLE_ID !== "app.tray.jewelry") return false;
  return verifyAttestation(String(source["x-tray-assertion"]), String(source["x-tray-key-id"])) === true;
}

function verifyAttestation() {
  return false;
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

module.exports = { askApple, confirmInstall, writeDeviceBits, deviceCheckReady };
