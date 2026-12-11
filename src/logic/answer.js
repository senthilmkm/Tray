const { cleanLine } = require("./contract");

const CATEGORIES = ["Earrings", "Necklace", "Bangles", "Ring", "Nose pin"];
const METALS = ["Gold", "Silver", "Rose gold"];
const WEIGHTS = ["Delicate", "Everyday", "Festive", "Statement"];

function listed(values, value, fallback) {
  return values.indexOf(value) >= 0 ? value : fallback;
}

function describedPiece(set) {
  if (!set || typeof set !== "object") return null;
  const line = cleanLine(set.line || "");
  if (!line) return null;
  return {
    name: line,
    line,
    category: listed(CATEGORIES, set.category, "Earrings"),
    metal: listed(METALS, set.metal, "Gold"),
    weight: listed(WEIGHTS, set.weight, "Everyday")
  };
}

function spokenLine(text) {
  const line = cleanLine(text);
  if (!line) return "";
  const lower = line.toLowerCase();
  const banned = ["gemini", "server", "stylist", "devicecheck", "transaction", "sandbox", "ota", "runtime", "bits", "girls", "bestie"];
  if (banned.some((word) => lower.includes(word))) return "";
  return line;
}

function readAnswer(body) {
  if (!body || body.ok !== true) {
    return {
      ok: false,
      reason: body && body.reason ? String(body.reason) : "unproven",
      sets: null,
      ids: null,
      left: null,
      line: null
    };
  }
  const sets = Array.isArray(body.sets) ? body.sets : null;
  const ids = Array.isArray(body.ids) ? body.ids.map(String).slice(0, 2) : null;
  if (!sets && !ids) {
    return { ok: false, reason: "unproven", sets: null, ids: null, left: null, line: null };
  }
  const left = typeof body.left === "number" && Number.isFinite(body.left) ? body.left : null;
  return { ok: true, reason: "", sets, ids, left, line: spokenLine(body.line) };
}

module.exports = { describedPiece, readAnswer };
