const { buildLabel } = require("../logic/layout");

async function readBuildLabel() {
  try {
    const Application = require("expo-application");
    return buildLabel(Application.nativeApplicationVersion, Application.nativeBuildVersion);
  } catch (error) {
    return buildLabel("", "");
  }
}

async function unlockBox() {
  try {
    const Local = require("expo-local-authentication");
    const hardware = await Local.hasHardwareAsync();
    const enrolled = hardware && await Local.isEnrolledAsync();
    if (!enrolled) return { ok: false, unavailable: true };
    const result = await Local.authenticateAsync({
      promptMessage: "Unlock your box",
      cancelLabel: "Not now",
      disableDeviceFallback: false
    });
    return { ok: !!(result && result.success), unavailable: false };
  } catch (error) {
    return { ok: false, unavailable: true };
  }
}

async function shareCopy(pieces) {
  const Print = require("expo-print");
  const Sharing = require("expo-sharing");
  const rows = (pieces || []).map((piece) => "<p>" + piece.name + " · " + piece.metal + "</p>").join("");
  const file = await Print.printToFileAsync({
    html: "<h1>Tray</h1><p>Photos stay on this iPhone. This copy lists names and metals.</p>" + rows
  });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
}

async function buyPlan() {
  return { ok: false };
}

async function restorePlan() {
  return { plan: "" };
}

module.exports = { readBuildLabel, unlockBox, shareCopy, buyPlan, restorePlan };
