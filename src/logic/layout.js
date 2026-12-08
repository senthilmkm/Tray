function pagePadding(width) {
  return width <= 375 ? 16 : 20;
}

function gridColumns(width) {
  return width >= 414 ? 3 : 2;
}

function allowPress(previous, now) {
  return now - previous >= 350;
}

function buildLabel(version, build, name) {
  const safeName = name || "Tray";
  const safeVersion = version || "1.0.0";
  const safeBuild = build || "1";
  return safeName + "\n" + safeVersion + "\nBuild " + safeBuild;
}

module.exports = { pagePadding, gridColumns, allowPress, buildLabel };
