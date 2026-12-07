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
    plan: ""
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
    createdAt: String(raw.createdAt || "")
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
      plan: raw.plan === "year" || raw.plan === "month" ? raw.plan : ""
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
    plan: data.plan === "year" || data.plan === "month" ? data.plan : ""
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
  removeLook
};
