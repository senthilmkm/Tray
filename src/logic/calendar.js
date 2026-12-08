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

function friendlyDay(key) {
  const parsed = parseKey(key);
  if (!parsed) return key || "";
  return MONTHS[parsed.month] + " " + parsed.day + ", " + parsed.year;
}

module.exports = { dayKey, parseKey, shiftMonth, monthGrid, looksOn, friendlyDay };
