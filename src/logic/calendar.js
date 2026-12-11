const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function dayKey(date) {
  if (!date || Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function parseKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return { year, month, day };
}

function shiftMonth(year, month, delta) {
  const next = new Date(year, month + delta, 1);
  return { year: next.getFullYear(), month: next.getMonth() };
}

function monthGrid(year, month, savedKeys) {
  const placed = new Date(year, month, 1);
  const shownYear = placed.getFullYear();
  const shownMonth = placed.getMonth();
  const first = placed.getDay();
  const days = new Date(shownYear, shownMonth + 1, 0).getDate();
  const saved = new Set();
  (savedKeys || []).forEach((key) => {
    const parsed = parseKey(key);
    if (parsed && parsed.year === shownYear && parsed.month === shownMonth) saved.add(parsed.day);
  });
  const cells = [];
  for (let i = 0; i < first; i += 1) cells.push(null);
  for (let day = 1; day <= days; day += 1) {
    cells.push({
      day,
      saved: saved.has(day),
      key: dayKey(new Date(shownYear, shownMonth, day))
    });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return {
    title: MONTHS[shownMonth] + " " + shownYear,
    cells
  };
}

function looksOn(looks, key) {
  if (!key) return [];
  return (looks || []).filter((look) => look && look.savedOn === key);
}

function filterLooks(looks, pieces, query) {
  const list = (Array.isArray(looks) ? looks : []).filter(Boolean);
  const text = String(query || "").trim().toLowerCase();
  if (!text) return list;
  const names = new Map();
  (Array.isArray(pieces) ? pieces : []).forEach((piece) => {
    if (piece && piece.id) names.set(String(piece.id), String(piece.name || ""));
  });
  return list.filter((look) => {
    const ids = Array.isArray(look.pieceIds) ? look.pieceIds : [];
    const pieceNames = ids.map((id) => names.get(String(id)) || "").join(" ");
    const haystack = [look.title, look.sentence, friendlyDay(look.savedOn), pieceNames].join(" ").toLowerCase();
    return haystack.includes(text);
  });
}

function friendlyDay(key) {
  const parsed = parseKey(key);
  if (!parsed) return key || "";
  return MONTHS[parsed.month] + " " + parsed.day + ", " + parsed.year;
}

function savedInstant(value) {
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? NaN : time;
  }
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  const text = String(value == null ? "" : value);
  if (!text) return NaN;
  if (/^\d+$/.test(text)) {
    const time = Number(text);
    return time > 0 ? time : NaN;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const parsed = parseKey(text);
    if (!parsed) return NaN;
    return new Date(parsed.year, parsed.month, parsed.day).getTime();
  }
  const time = Date.parse(text);
  return Number.isNaN(time) ? NaN : time;
}

function savedWhen(value) {
  if (value == null || value === "") return "";
  if (!(value instanceof Date) && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    return parseKey(String(value)) ? friendlyDay(String(value)) : "";
  }
  const time = savedInstant(value);
  if (!Number.isFinite(time)) return "";
  const date = new Date(time);
  let hour = date.getHours();
  const suffix = hour >= 12 ? "PM" : "AM";
  hour = hour % 12;
  if (hour === 0) hour = 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return MONTHS[date.getMonth()] + " " + date.getDate() + ", " + date.getFullYear() + ", " + hour + ":" + minutes + " " + suffix;
}

function historyOrder(pieces) {
  return (Array.isArray(pieces) ? pieces : []).filter((piece) => piece && piece.id).slice().sort((a, b) => {
    const left = savedInstant(a.createdAt);
    const right = savedInstant(b.createdAt);
    const aOk = Number.isFinite(left);
    const bOk = Number.isFinite(right);
    if (aOk && bOk && left !== right) return right - left;
    if (aOk !== bOk) return aOk ? -1 : 1;
    return 0;
  });
}

module.exports = { dayKey, parseKey, shiftMonth, monthGrid, looksOn, filterLooks, friendlyDay, savedWhen, historyOrder };
