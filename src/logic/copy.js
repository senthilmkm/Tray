const PAYWALL = {
  title: "After three matches.",
  lead: "Then $29.99 a year, or $4.99 a month. Your jewelry stays on this iPhone.",
  once: "Three matches come with Tray, once. Deleting a look, or deleting Tray, does not bring them back.",
  renew: "A year or a month renews until you cancel with Apple. You cancel in your Apple ID settings.",
  year: "$29.99 a year",
  month: "$4.99 a month",
  later: "Not now"
};

const PHRASES = {
  onPhone: "Chosen on this iPhone.",
  onePiece: "Your box has one piece.",
  savedLook: "Saved to Looks.",
  savedPiece: "Saved to your box.",
  lastPiece: "This is the last piece that fits.",
  restored: "Restored on this iPhone.",
  nothingToRestore: "Nothing to restore.",
  appleSubscriptions: "Opens your Apple subscriptions.",
  yearToast: "A year with Tray.",
  monthToast: "A month with Tray.",
  faceOn: "Tray will ask the next time you open it.",
  buildFallback: "Tray 1.0 (1)",
  matchesStay: "Matches already used stay used.",
  eraseKeepsPlan: "This does not cancel the year or the month.",
  unreadable: "Your box is still on this iPhone. Tray will keep trying to read it.",
  storageFull: "Nothing was saved. The box is unchanged.",
  tooDark: "That photo is too dark to read.",
  nothingSent: "Nothing was sent.",
  storeLater: "The year and the month open in Apple when Tray is installed from the App Store."
};

const BANNED = [
  "gemini",
  "server",
  "stylist",
  "devicecheck",
  "transaction",
  "sandbox",
  "ota",
  "runtime",
  "bits",
  "girls",
  "bestie"
];

function visibleCopy() {
  return [PAYWALL.title, PAYWALL.lead, PAYWALL.once, PAYWALL.renew, PAYWALL.year, PAYWALL.month, PAYWALL.later]
    .concat(Object.values(PHRASES));
}

function jargonIn(text) {
  const value = String(text).toLowerCase();
  return BANNED.filter((word) => new RegExp("\\b" + word + "\\b", "i").test(value));
}

module.exports = { PAYWALL, PHRASES, BANNED, visibleCopy, jargonIn };
