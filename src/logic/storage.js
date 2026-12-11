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
    remembered: [],
    matchesLeft: null
  };
}

function wholeLeft(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const whole = Math.floor(value);
  if (whole < 0 || whole > 3) return null;
  return whole;
}

function keptPlan(stored, checked, incoming) {
  const local = stored === "year" || stored === "month" ? stored : "";
  if (checked !== true) return local;
  if (incoming === "year" || incoming === "month") return incoming;
  return local;
}

function photoFileName(id) {
  const safe = String(id || "").replace(/[^A-Za-z0-9_-]/g, "");
  return safe ? safe + ".jpg" : "";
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
    line: cleanLine(raw.line || raw.name || "Piece"),
    source: /^[a-f0-9]{64}$/.test(String(raw.source || "")) ? String(raw.source) : "",
    shared: raw.shared === true
  };
}

function alreadyAdded(pieces, source) {
  if (!/^[a-f0-9]{64}$/.test(String(source || ""))) return false;
  return (pieces || []).some((piece) => piece && piece.source === source);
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
    onPhone: raw.onPhone !== false,
    outfit: String(raw.outfit || "")
  };
}

function pieceList(raw, previous) {
  if (!Array.isArray(raw)) return previous;
  if (!raw.length) return [];
  const next = [];
  const seen = {};
  raw.forEach((item) => {
    const piece = normalizePiece(item);
    if (!piece || seen[piece.id]) return;
    seen[piece.id] = true;
    next.push(piece);
  });
  return next.length ? next : previous;
}

function linkPieces(pieces) {
  const ids = {};
  pieces.forEach((piece) => { ids[piece.id] = true; });
  return pieces.map((piece) => Object.assign({}, piece, { setWith: ids[piece.setWith] ? piece.setWith : "" }));
}

function trimLooks(looks, ids, pieces) {
  return looks.map((look) => {
    const pieceIds = look.pieceIds.filter((id) => ids[id]);
    if (!pieceIds.length) return null;
    const title = pieceIds.map((id) => pieces.find((piece) => piece.id === id).name).join(" and ");
    return Object.assign({}, look, { pieceIds, title });
  }).filter(Boolean);
}

function lookList(raw, previous, ids, pieces) {
  const source = Array.isArray(raw) ? raw : previous;
  if (!source.length) return [];
  const readable = [];
  source.forEach((item) => {
    const look = normalizeLook(item);
    if (look && !readable.some((row) => row.id === look.id)) readable.push(look);
  });
  if (!readable.length) return trimLooks(previous, ids, pieces);
  return trimLooks(readable, ids, pieces);
}

function memoryList(raw, previous) {
  const source = Array.isArray(raw) ? raw : previous;
  if (!source.length) return [];
  const next = [];
  source.forEach((item) => {
    const row = normalizeMemory(item);
    if (!row || next.some((kept) => kept.key === row.key)) return;
    next.push(row);
  });
  return next.length ? next : previous;
}

function planValue(incoming, previous) {
  if (incoming === "year" || incoming === "month") return incoming;
  if (previous === "year" || previous === "month") return previous;
  return "";
}

function revise(current, changes) {
  const base = current && typeof current === "object" && !Array.isArray(current) ? current : emptyData();
  const incoming = Object.assign({}, base, changes || {});
  const pieces = linkPieces(pieceList(incoming.pieces, Array.isArray(base.pieces) ? base.pieces : []));
  const ids = {};
  pieces.forEach((piece) => { ids[piece.id] = true; });
  return {
    schema: 1,
    pieces,
    looks: lookList(incoming.looks, Array.isArray(base.looks) ? base.looks : [], ids, pieces),
    disclosure: incoming.disclosure === true,
    faceId: incoming.faceId === true,
    seenWelcome: incoming.seenWelcome === true,
    plan: planValue(incoming.plan, base.plan),
    remembered: memoryList(incoming.remembered, Array.isArray(base.remembered) ? base.remembered : []),
    matchesLeft: wholeLeft(incoming.matchesLeft)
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
  const hadLooks = Array.isArray(raw.looks) && raw.looks.some((item) => item && typeof item === "object" && item.id);
  const looks = Array.isArray(raw.looks) ? raw.looks.map(normalizeLook).filter(Boolean) : [];
  if (hadLooks && looks.length === 0) {
    return { ok: false, preserved: true, data: null };
  }
  return {
    ok: true,
    preserved: false,
    data: revise({
      schema: 1,
      pieces,
      looks,
      disclosure: raw.disclosure === true,
      faceId: raw.faceId === true,
      seenWelcome: raw.seenWelcome === true,
      plan: raw.plan === "year" || raw.plan === "month" ? raw.plan : "",
      remembered: Array.isArray(raw.remembered) ? raw.remembered.map(normalizeMemory).filter(Boolean) : [],
      matchesLeft: raw.matchesLeft
    }, {})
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
    remembered: [],
    matchesLeft: wholeLeft(data && data.matchesLeft)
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
  const list = looks || [];
  const index = list.findIndex((item) => item.id === look.id);
  if (index < 0) return [look].concat(list);
  const current = list[index];
  if (!look.outfit || current.outfit) return list;
  const next = list.slice();
  next[index] = Object.assign({}, current, { outfit: look.outfit });
  return next;
}

function removeLook(looks, id) {
  return (looks || []).filter((look) => look.id !== id);
}

module.exports = {
  CATEGORIES,
  METALS,
  WEIGHTS,
  emptyData,
  keptPlan,
  photoFileName,
  normalizePiece,
  alreadyAdded,
  migrate,
  revise,
  eraseBox,
  saveLook,
  removeLook,
  remember,
  savedMatch
};
