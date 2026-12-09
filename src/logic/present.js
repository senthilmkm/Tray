const SHEET_GAP = 400;

function sheetGap(closedAt, now) {
  const closed = Number(closedAt);
  const time = Number(now);
  if (!Number.isFinite(closed) || !Number.isFinite(time) || closed <= 0) return 0;
  const wait = closed + SHEET_GAP - time;
  return wait > 0 ? wait : 0;
}

function afterPrompt(asked, access) {
  if (access && access.granted) return "open";
  if (asked) return "wait";
  if (access && access.canAskAgain === false) return "settings";
  return "wait";
}

module.exports = { sheetGap, afterPrompt };
