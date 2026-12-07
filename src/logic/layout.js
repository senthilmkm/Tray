function pagePadding(width) {
  return width <= 375 ? 16 : 20;
}

function gridColumns(width) {
  return width >= 414 ? 3 : 2;
}

function allowPress(previous, now) {
  return now - previous >= 350;
}

function buildLabel(version, build) {
  const safeVersion = version || "1.0";
  const safeBuild = build || "1";
  return "Tray " + safeVersion + " (" + safeBuild + ")";
}

module.exports = { pagePadding, gridColumns, allowPress, buildLabel };
