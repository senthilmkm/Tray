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

async function postOnce(bytes, headers) {
  const response = await fetch(CALL_URL, { method: "POST", headers, body: bytes });
  return readAnswer(await response.json());
}

async function sendCall({ kind, mode, bytes, sets, tone }) {
  if (!bytes || !bytes.length) return readAnswer(null);
  const requestId = kind === "describe" ? describeRequestId(bytes) : outfitKey(bytes, sets || []);
  const headers = {
    "Content-Type": "image/jpeg",
    "x-tray-kind": kind === "describe" ? "describe" : "match",
    "x-tray-mode": mode || "",
    "x-tray-request-id": requestId,
    "x-tray-tone": tone || "",
    "x-tray-sets": JSON.stringify((sets || []).slice(0, 8)),
    "x-tray-app-user": await appUserId(),
    "x-tray-assertion": "",
    "x-tray-key-id": "",
    "x-tray-device": ""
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
