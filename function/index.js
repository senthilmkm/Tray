const { run, modelLines, MAX_BODY, stored } = require("./contract");
const { askApple, explainInstall, readDeviceBits, writeDeviceBits, docId } = require("./apple");

const DESCRIBE_INSTRUCTION = "JSON only. sets run left to right. A pair sitting together is one set. A gap is not a set. category is Earrings, Necklace, Bangles, Ring, or Nose pin. metal is Gold, Silver, or Rose gold. weight is Delicate, Everyday, Festive, or Statement. line is at most 8 words, shape and size only. slot starts at 1. No other keys.";
const MATCH_INSTRUCTION = "JSON only. ids is one id, or two ids from different categories, chosen from the list. line is at most 8 words on why these pieces suit this outfit, and it names the outfit color. No other keys.";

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
    ids: { type: "array", maxItems: 2, items: { type: "string" } },
    line: { type: "string" }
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

function oneHeader(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw == null ? "" : raw).split(",")[0].trim().toLowerCase();
}

function headerValue(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw == null ? "" : raw).trim();
}

function headerLength(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw == null ? "" : raw).length;
}

function readSets(req) {
  const value = req.headers && req.headers["x-tray-sets"];
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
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
  if (typeof decision.line === "string" && decision.line) body.line = decision.line;
  if (typeof decision.left === "number") body.left = decision.left;
  return body;
}

function reply(res, body) {
  const reason = String((body && (body.reason || (body.ok === true ? "ok" : ""))) || "unproven").replace(/[\r\n]/g, " ").trim().slice(0, 80);
  try { res.set("x-tray-reason", reason || "unproven"); } catch (error) {}
  res.status(200).json(body);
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

function callRecord(row) {
  const source = row || {};
  return {
    status: source.status || "",
    reason: source.reason || "",
    ids: Array.isArray(source.ids) ? source.ids : [],
    sets: Array.isArray(source.sets) ? source.sets : [],
    left: typeof source.left === "number" ? source.left : null
  };
}

function photoField(row) {
  return !!(row && (row.image != null || row.bytes != null || row.photo != null || row.jpeg != null));
}

function reservationWrite(existing, freeLeft) {
  const known = existing && (existing.status === "done" || existing.status === "reserved" || existing.status === "refunded");
  if (known) {
    const clean = callRecord(existing);
    return { write: photoField(existing), prior: clean, row: clean };
  }
  const left = typeof freeLeft === "number" ? freeLeft : null;
  return { write: true, prior: null, row: callRecord({ status: "reserved", left }) };
}

async function readRow(requestId) {
  if (!requestId) return null;
  const ref = store().collection("calls").doc(requestId);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const data = snap.data() || {};
  const clean = callRecord(data);
  if (photoField(data)) await ref.set(clean);
  return clean;
}

async function readStamps(identity) {
  if (!identity) return [];
  const snap = await store().collection("allowance").doc(docId(identity)).get();
  const data = snap.exists ? snap.data() : null;
  return data && Array.isArray(data.stamps) ? data.stamps : [];
}

async function saveState(requestId, identity, decision) {
  const db = store();
  if (requestId && decision.row) {
    await db.collection("calls").doc(requestId).set(callRecord(decision.row));
  }
  if (identity && Array.isArray(decision.stamps)) {
    await db.collection("allowance").doc(docId(identity)).set({ stamps: decision.stamps });
  }
}

function clearImage(input) {
  dropBuffer(input && input.image);
  if (input) input.image = null;
}

async function callVertex(input) {
  const project = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || "tray-jewelry-app";
  const location = process.env.VERTEX_LOCATION || "global";
  const model = process.env.TRAY_MODEL || "gemini-3.1-flash-lite";
  let encoded = "";
  let payload = null;
  let token = null;
  try {
    const tokenResponse = await fetch("http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token", {
      headers: { "Metadata-Flavor": "Google" }
    });
    if (!tokenResponse.ok) throw new Error("token");
    token = await tokenResponse.json();
    const text = input.kind === "describe"
      ? DESCRIBE_INSTRUCTION + "\nmode " + (input.mode === "all" ? "all" : "one")
      : MATCH_INSTRUCTION + "\n" + modelLines(input.tone, input.sets);
    const host = location === "global"
      ? "https://aiplatform.googleapis.com"
      : "https://" + location + "-aiplatform.googleapis.com";
    encoded = input && input.image && typeof input.image.toString === "function" ? input.image.toString("base64") : "";
    clearImage(input);
    payload = JSON.stringify({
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
    encoded = "";
    const access = token && token.access_token;
    token = null;
    const response = await fetch(
      host + "/v1/projects/" + project + "/locations/" + location + "/publishers/google/models/" + model + ":generateContent",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + access,
          "Content-Type": "application/json"
        },
        body: payload
      }
    );
    payload = null;
    if (!response.ok) throw new Error("vertex");
    const body = await response.json();
    const parts = body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts;
    const raw = parts && parts[0] && parts[0].text;
    if (!raw) throw new Error("empty");
    const parsed = JSON.parse(raw);
    return { sets: parsed.sets, ids: parsed.ids, line: parsed.line };
  } finally {
    encoded = "";
    payload = null;
    token = null;
    clearImage(input);
  }
}

async function holdReservation(decision) {
  const requestId = decision && decision.row && decision.row.requestId;
  if (!requestId) return null;
  const ref = store().collection("calls").doc(String(requestId));
  const freeLeft = decision.row.freeLeft;
  return store().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const existing = snap.exists ? snap.data() : null;
    const plan = reservationWrite(existing, freeLeft);
    if (plan.write) tx.set(ref, plan.row);
    return plan.prior ? stored(plan.prior) : null;
  });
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
      reply(res, { ok: false, reason: "too-large" });
      return;
    }
    const proof = await explainInstall(headers);
    const attested = proven(proof === "ok");
    const kind = oneHeader(headers["x-tray-kind"]);
    const sets = readSets(req || {});
    if (!attested) {
      const seen = [
        String(headers["x-tray-assertion"] || "").length,
        String(headers["x-tray-key-id"] || "").length,
        String(headers["x-tray-attestation"] || "").length,
        String(headers["x-tray-attest-challenge"] || "").length
      ].join(" ");
      console.error("choice " + [proof, kind || "empty", sets.length, headerLength(headers["x-tray-device"]), "early"].join(" "));
      if (proof !== "missing") console.error("proof " + proof + " " + seen);
      reply(res, { ok: false, reason: proof === "missing" ? "unproven" : proof + " " + seen });
      return;
    }
    const requestId = String(headers["x-tray-request-id"] || "");
    const row = attested ? await readRow(requestId) : null;
    const identity = attested ? String(headers["x-tray-key-id"] || "") : "";
    const stamps = attested ? await readStamps(identity) : [];
    const pending = attested ? askApple(headerValue(headers["x-tray-app-user"])) : null;
    let apple = pending && typeof pending.then === "function" ? await pending : pending;
    const paid = apple && (apple.plan === "year" || apple.plan === "month");
    if (attested && !paid && kind === "match") {
      const deviceHeader = headers["x-tray-device"];
      const counted = await readDeviceBits(Array.isArray(deviceHeader) ? deviceHeader[0] : deviceHeader);
      if (counted) apple = counted;
    }
    const decision = await run({
      kind,
      mode: oneHeader(headers["x-tray-mode"]),
      requestId,
      tone: oneHeader(headers["x-tray-tone"]),
      sets,
      image,
      imageCount: image.length ? 1 : 0,
      byteLength: image.length,
      attested,
      armed: armed(),
      now: Date.now(),
      stamps,
      apple,
      row,
      vertex: callVertex,
      hold: holdReservation
    });
    if (attested) await saveState(requestId, identity, decision);
    if (attested && decision.writeBits) {
      const used = typeof decision.left === "number" ? 3 - decision.left : 3;
      await writeDeviceBits(headers["x-tray-device"], used);
    }
    const left = apple && typeof apple.freeLeft === "number" ? apple.freeLeft : "none";
    const planWord = paid ? apple.plan : "none";
    console.error("choice " + [proof, kind || "empty", sets.length, headerLength(headers["x-tray-device"]), left, planWord, decision.ok ? "ok" : (decision.reason || "unproven")].join(" "));
    reply(res, publicAnswer(decision));
  } catch (error) {
    console.error("proof throw " + (error && error.message ? error.message : "unknown"));
    reply(res, { ok: false, reason: "unproven" });
  } finally {
    dropBuffer(image);
    image = null;
    dropRequest(req);
  }
}

module.exports = { tray, run, publicAnswer, proven, askApple, callRecord, reservationWrite, oneHeader };
