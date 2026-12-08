function pagePadding(width) {
  return width <= 375 ? 16 : 20;
}

function welcomeFrame(screenWidth) {
  const width = Number(screenWidth);
  const safe = Number.isFinite(width) ? width : 0;
  const inner = Math.max(0, safe - pagePadding(safe) * 2);
  return { width: inner, height: Math.round(inner * 16 / 9) };
}

function exampleFrame(screenWidth, inset) {
  const width = Number(screenWidth);
  const safe = Number.isFinite(width) ? width : 0;
  const extra = Math.max(0, Number(inset) || 0);
  const inner = Math.max(0, safe - pagePadding(safe) * 2 - extra);
  return { width: inner, height: Math.round(inner * 3 / 4) };
}

function gridColumns(width) {
  return width >= 414 ? 3 : 2;
}

function tileWidth(screenWidth, columns, gap) {
  const pad = pagePadding(screenWidth);
  const count = Math.max(1, columns || 1);
  const space = gap == null ? 10 : gap;
  const available = screenWidth - pad * 2 - space * (count - 1);
  return Math.max(0, Math.floor(available / count));
}

function allowPress(previous, now) {
  return now - previous >= 350;
}

let quietUntil = 0;

function markNavigation(now) {
  quietUntil = (now || Date.now()) + 200;
}

function pressReady(started) {
  return started >= quietUntil;
}

function pieceCountLine(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n === 1) return "1 piece";
  return n + " pieces";
}

function listOverflows(contentHeight, viewHeight) {
  const content = Number(contentHeight);
  const view = Number(viewHeight);
  if (!Number.isFinite(content) || !Number.isFinite(view) || view <= 0) return false;
  return content > view + 1;
}

function buildLabel(version, build, name) {
  const safeName = name || "Tray";
  const safeVersion = version || "1.0.0";
  const safeBuild = build || "1";
  return safeName + " on this iPhone · " + safeVersion + " (" + safeBuild + ")";
}

module.exports = { pagePadding, gridColumns, tileWidth, welcomeFrame, exampleFrame, allowPress, markNavigation, pressReady, buildLabel, pieceCountLine, listOverflows };
