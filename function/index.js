const { run, modelLines, MAX_BODY } = require("./contract");
const { askApple, confirmInstall, readDeviceBits, writeDeviceBits } = require("./apple");

const DESCRIBE_INSTRUCTION = "JSON only. sets run left to right. A pair sitting together is one set. A gap is not a set. category is Earrings, Necklace, Bangles, Ring, or Nose pin. metal is Gold, Silver, or Rose gold. weight is Delicate, Everyday, Festive, or Statement. line is at most 8 words, shape and size only. slot starts at 1. No other keys.";
const MATCH_INSTRUCTION = "JSON only. ids is one id, or two ids from different categories, chosen from the list. No other keys.";

const DESCRIBE_SCHEMA = {
  type: "object",
  properties: {
    sets: {
      type: "array",
      maxItems: 12,
      items: {
        type: "object",
        properties: {
          slot: { type: "integer" },
          category: { type: "string" },
          metal: { type: "string" },
          weight: { type: "string" },
          line: { type: "string" }
        },
        required: ["slot", "category", "metal", "weight", "line"]
      }
    }
  },
  required: ["sets"]
};

const MATCH_SCHEMA = {
  type: "object",
  properties: {
    ids: { type: "array", maxItems: 2, items: { type: "string" } }
  },
  required: ["ids"]
};

function proven(verified) {
  return verified === true;
}

function armed() {
  return process.env.TRAY_MODEL_ARMED !== "false";
}

function readImage(req) {
  const type = String((req.headers && req.headers["content-type"]) || "");
  if (!type.includes("image/jpeg")) return Buffer.alloc(0);
  const raw = req.rawBody || req.body;
  if (Buffer.isBuffer(raw)) return raw;
  if (raw instanceof Uint8Array) return Buffer.from(raw);
  return Buffer.alloc(0);
}

function readSets(req) {
  const value = req.headers && req.headers["x-tray-sets"];
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch (error) {
    return [];
  }
}

function publicAnswer(decision) {
  const body = { ok: decision.ok === true };
  if (!body.ok) body.reason = decision.reason || "unproven";
  if (Array.isArray(decision.sets)) body.sets = decision.sets;
  if (Array.isArray(decision.ids)) body.ids = decision.ids;
  if (typeof decision.left === "number") body.left = decision.left;
  return body;
}

let database = null;

function store() {
  if (!database) {
    const { Firestore } = require("@google-cloud/firestore");
    database = new Firestore();
  }
  return database;
}

function dropBuffer(bytes) {
  if (bytes && typeof bytes.fill === "function") {
    try { bytes.fill(0); } catch (error) {}
  }
}

async function readRow(requestId) {
  if (!requestId) return null;
  const snap = await store().collection("calls").doc(requestId).get();
  return snap.exists ? snap.data() : null;
}

async function readStamps(identity) {
  if (!identity) return [];
  const snap = await store().collection("allowance").doc(identity).get();
  const data = snap.exists ? snap.data() : null;
  return data && Array.isArray(data.stamps) ? data.stamps : [];
}

async function saveState(requestId, identity, decision) {
  const db = store();
  if (requestId && decision.row) {
    await db.collection("calls").doc(requestId).set({
      status: decision.row.status,
      reason: decision.row.reason || "",
      ids: decision.row.ids || [],
      sets: decision.row.sets || [],
      left: typeof decision.row.left === "number" ? decision.row.left : null
    });
  }
  if (identity && Array.isArray(decision.stamps)) {
    await db.collection("allowance").doc(identity).set({ stamps: decision.stamps });
  }
}

async function callVertex(input) {
  const project = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || "tray-jewelry-app";
  const location = process.env.VERTEX_LOCATION || "global";
  const model = process.env.TRAY_MODEL || "gemini-3.1-flash-lite";
  const tokenResponse = await fetch("http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token", {
    headers: { "Metadata-Flavor": "Google" }
  });
  if (!tokenResponse.ok) throw new Error("token");
  const token = await tokenResponse.json();
  const text = input.kind === "describe"
    ? DESCRIBE_INSTRUCTION + "\nmode " + (input.mode === "all" ? "all" : "one")
    : MATCH_INSTRUCTION + "\n" + modelLines(input.tone, input.sets);
  const host = location === "global"
    ? "https://aiplatform.googleapis.com"
    : "https://" + location + "-aiplatform.googleapis.com";
  let encoded = input && input.image ? Buffer.from(input.image).toString("base64") : "";
  dropBuffer(input && input.image);
  if (input) input.image = null;
  let payload = JSON.stringify({
    contents: [{
      role: "user",
      parts: [
        { text },
        { inlineData: { mimeType: "image/jpeg", data: encoded } }
      ]
    }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: input && input.kind === "describe" ? (input.mode === "all" ? 560 : 120) : 32,
      responseMimeType: "application/json",
      responseSchema: input && input.kind === "describe" ? DESCRIBE_SCHEMA : MATCH_SCHEMA,
      thinkingConfig: { thinkingBudget: 0 }
    }
  });
  encoded = null;
  let response;
  try {
    response = await fetch(
      host + "/v1/projects/" + project + "/locations/" + location + "/publishers/google/models/" + model + ":generateContent",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token.access_token,
          "Content-Type": "application/json"
        },
        body: payload
      }
    );
  } finally {
    payload = null;
  }
  if (!response.ok) throw new Error("vertex");
  const body = await response.json();
  const parts = body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts;
  const raw = parts && parts[0] && parts[0].text;
  if (!raw) throw new Error("empty");
  const parsed = JSON.parse(raw);
  return { sets: parsed.sets, ids: parsed.ids };
}

function dropRequest(req) {
  if (!req) return;
  dropBuffer(req.rawBody);
  if (req.body && req.body !== req.rawBody) dropBuffer(req.body);
  req.rawBody = null;
  req.body = null;
}

async function tray(req, res) {
  let image = Buffer.alloc(0);
  try {
    const headers = (req && req.headers) || {};
    image = readImage(req || {});
    const declared = Number(headers["content-length"] || 0);
    if (image.length > MAX_BODY || declared > MAX_BODY) {
      res.status(200).json({ ok: false, reason: "too-large" });
      return;
    }
    const attested = proven(await confirmInstall(headers));
    const requestId = String(headers["x-tray-request-id"] || "");
    const row = attested ? await readRow(requestId) : null;
    const identity = attested ? String(headers["x-tray-key-id"] || "") : "";
    const stamps = attested ? await readStamps(identity) : [];
    const pending = attested ? askApple(headers["x-tray-app-user"]) : null;
    let apple = pending && typeof pending.then === "function" ? await pending : pending;
    const paid = apple && (apple.plan === "year" || apple.plan === "month");
    if (attested && !paid && String(headers["x-tray-kind"] || "") === "match") {
      const counted = await readDeviceBits(headers["x-tray-device"]);
      if (counted) apple = counted;
    }
    const decision = await run({
      kind: String(headers["x-tray-kind"] || ""),
      mode: String(headers["x-tray-mode"] || ""),
      requestId,
      tone: String(headers["x-tray-tone"] || ""),
      sets: readSets(req || {}),
      image,
      imageCount: image.length ? 1 : 0,
      byteLength: image.length,
      attested,
      armed: armed(),
      now: Date.now(),
      stamps,
      apple,
      row,
      vertex: callVertex
    });
    if (attested) await saveState(requestId, identity, decision);
    if (attested && decision.writeBits) {
      const used = typeof decision.left === "number" ? 3 - decision.left : 3;
      await writeDeviceBits(headers["x-tray-device"], used);
    }
    res.status(200).json(publicAnswer(decision));
  } catch (error) {
    res.status(200).json({ ok: false, reason: "unproven" });
  } finally {
    dropBuffer(image);
    image = null;
    dropRequest(req);
  }
}

module.exports = { tray, run, publicAnswer, proven, askApple };
