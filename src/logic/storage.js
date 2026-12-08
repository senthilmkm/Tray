const { cleanLine } = require("./contract");

const CATEGORIES = ["Earrings", "Necklace", "Bangles", "Ring", "Nose pin"];
const METALS = ["Gold", "Silver", "Rose gold"];
const WEIGHTS = ["Delicate", "Everyday", "Festive", "Statement"];

function emptyData() {
  return {
    schema: 1,
    pieces: [],
    looks: [],
    disclosure: false,
    faceId: false,
    seenWelcome: false,
    plan: "",
    remembered: []
  };
}

function normalizePiece(raw) {
  if (!raw || typeof raw !== "object" || !raw.id || !raw.photo) return null;
  return {
    id: String(raw.id),
    name: String(raw.name || "Piece"),
    note: String(raw.note || ""),
    category: CATEGORIES.includes(raw.category) ? raw.category : "Earrings",
    metal: METALS.includes(raw.metal) ? raw.metal : "Gold",
    weight: WEIGHTS.includes(raw.weight) ? raw.weight : "Everyday",
    photo: String(raw.photo),
    setWith: raw.setWith ? String(raw.setWith) : "",
    createdAt: String(raw.createdAt || ""),
    line: cleanLine(raw.line || raw.name || "Piece")
  };
}

function normalizeMemory(raw) {
  if (!raw || typeof raw !== "object" || !raw.key || !Array.isArray(raw.ids) || !raw.ids.length) return null;
  return {
    key: String(raw.key),
    ids: raw.ids.map(String).slice(0, 2),
    sentence: String(raw.sentence || "")
  };
}

function normalizeLook(raw) {
  if (!raw || typeof raw !== "object" || !raw.id || !raw.savedOn) return null;
  if (!Array.isArray(raw.pieceIds) || !raw.pieceIds.length) return null;
  return {
    id: String(raw.id),
    title: String(raw.title || "Look"),
    pieceIds: raw.pieceIds.map(String),
    sentence: String(raw.sentence || ""),
    savedOn: String(raw.savedOn),
    onPhone: raw.onPhone !== false
  };
}

function migrate(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, preserved: true, data: null };
  }
  const hadPieces = Array.isArray(raw.pieces) && raw.pieces.length > 0;
  const pieces = Array.isArray(raw.pieces) ? raw.pieces.map(normalizePiece).filter(Boolean) : [];
  if (hadPieces && pieces.length === 0) {
    return { ok: false, preserved: true, data: null };
  }
  const looks = Array.isArray(raw.looks) ? raw.looks.map(normalizeLook).filter(Boolean) : [];
  return {
    ok: true,
    preserved: false,
    data: {
      schema: 1,
      pieces,
      looks,
      disclosure: raw.disclosure === true,
      faceId: raw.faceId === true,
      seenWelcome: raw.seenWelcome === true,
      plan: raw.plan === "year" || raw.plan === "month" ? raw.plan : "",
      remembered: Array.isArray(raw.remembered) ? raw.remembered.map(normalizeMemory).filter(Boolean) : []
    }
  };
}

function eraseBox(data) {
  return {
    schema: 1,
    pieces: [],
    looks: [],
    disclosure: data.disclosure === true,
    faceId: data.faceId === true,
    seenWelcome: true,
    plan: data.plan === "year" || data.plan === "month" ? data.plan : "",
    remembered: []
  };
}

function remember(list, row) {
  const next = normalizeMemory(row);
  if (!next) return list || [];
  return [next].concat((list || []).filter((item) => item.key !== next.key));
}

function savedMatch(data, key) {
  if (!data || !key) return null;
  const row = (data.remembered || []).find((item) => item.key === key);
  if (!row) return null;
  const pieces = row.ids.map((id) => (data.pieces || []).find((item) => item.id === id));
  if (pieces.some((item) => !item)) return null;
  return {
    pieces,
    onePiece: pieces.length === 1 && data.pieces.length === 1,
    alt: null,
    sentence: row.sentence,
    onPhone: false
  };
}

function saveLook(looks, look) {
  if ((looks || []).some((item) => item.id === look.id)) return looks;
  return [look].concat(looks || []);
}

function removeLook(looks, id) {
  return (looks || []).filter((look) => look.id !== id);
}

module.exports = {
  CATEGORIES,
  METALS,
  WEIGHTS,
  emptyData,
  normalizePiece,
  migrate,
  eraseBox,
  saveLook,
  removeLook,
  remember,
  savedMatch
};
