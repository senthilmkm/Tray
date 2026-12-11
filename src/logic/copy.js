const PAYWALL = {
  title: "$29.99 a year.",
  lead: "Or $4.99 a month. A year is the main choice.",
  once: "Three matches come with Tray, once. They are not a free trial. Deleting a look, or deleting Tray, does not bring them back. Naming a piece does not use a match.",
  renew: "Payment is charged to your Apple ID. A year or a month renews until you cancel, at least a day before it renews, in your Apple ID settings. Your Apple ID is charged for the renewal within the day before it renews. Your jewelry stays on this iPhone.",
  year: "$29.99 a year",
  month: "$4.99 a month",
  restore: "Restore purchases",
  later: "Not now"
};

const PHRASES = {
  usedMatches: "The three matches are used.",
  couldNotFinish: "Tray could not finish. These pieces are on this iPhone.",
  pieceRemoved: "The photo and the details are removed from this iPhone. A saved look that used only this piece is removed. A saved look that used it with other pieces keeps the pieces that remain.",
  lookRemoved: "This does not give a match back. The pieces stay in Jewelry.",
  unsavedLook: "Back does not save this look.",
  savedLook: "Saved to Looks.",
  savedPiece: "Saved with your jewelry.",
  lastPiece: "This is the last piece that fits.",
  restored: "Restored on this iPhone.",
  nothingToRestore: "Nothing to restore.",
  appleSubscriptions: "Opens where you pay Apple, in Settings.",
  yearToast: "A year with Tray.",
  monthToast: "A month with Tray.",
  buildFallback: "Tray on this iPhone · 1.0.0 (1)",
  matchesStay: "Matches already used stay used.",
  eraseKeepsPlan: "This does not cancel the year or the month.",
  unreadable: "Your jewelry is still on this iPhone. Tray will keep trying to open it.",
  storageFull: "Nothing was saved. Your jewelry is unchanged.",
  tooDark: "That photo is too dark to read.",
  couldNotRead: "Tray could not read this photo. Type the details, then save.",
  readPhoto: "Read from this photo. Name, category, metal, and how it looks are filled in. Change any of them, then save.",
  unsupportedFile: "Tray cannot use this file.",
  unsupportedLead: "Choose a photo in one of these kinds.",
  photoFormats: "JPEG, HEIC, or PNG.",
  nameEach: "Name each piece, then save.",
  alreadyThere: "These pieces are already in your jewelry.",
  fromPhoto: "This photo shows the other pieces too.",
  typeName: "Type a name, then save.",
  nothingSent: "This photo stayed on this iPhone.",
  storeLater: "The year and the month open in Apple when Tray is installed from the App Store."
};

const WEIGHT_LABELS = {
  Delicate: "Fine",
  Everyday: "Simple",
  Festive: "Celebration",
  Statement: "Bold"
};

const WEIGHT_HINT = "Fine is small. Simple is for most days. Celebration is dressy. Bold is the one people notice.";

const WAITING = [
  "Looking at the outfit and a few pieces.",
  "The color, the neckline, and what you already own.",
  "One piece, or two that belong together.",
  "Stay on this screen. The choice appears here.",
  "The neckline decides how much it can hold.",
  "A quiet piece when the day is simple.",
  "A stronger piece when the outfit asks for it.",
  "Earrings first. Then the neck, if it is open.",
  "Only pieces you have already saved.",
  "Two pieces only when they are different kinds.",
  "A small pair can be enough.",
  "The cloth and the light choose with you.",
  "This screen stays until the choice is ready.",
  "Nothing is saved until you keep the look.",
  "The pieces for this outfit are next."
];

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
  return [PAYWALL.title, PAYWALL.lead, PAYWALL.once, PAYWALL.renew, PAYWALL.year, PAYWALL.month, PAYWALL.restore, PAYWALL.later, WEIGHT_HINT]
    .concat(Object.values(PHRASES), Object.values(WEIGHT_LABELS), WAITING);
}

function jargonIn(text) {
  const value = String(text).toLowerCase();
  return BANNED.filter((word) => new RegExp("\\b" + word + "\\b", "i").test(value));
}

module.exports = { PAYWALL, PHRASES, WEIGHT_LABELS, WEIGHT_HINT, WAITING, BANNED, visibleCopy, jargonIn };
