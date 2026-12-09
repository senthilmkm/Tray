async function proof(requestId) {
  try {
    const { requireNativeModule } = require("expo");
    const native = requireNativeModule("TrayAttest");
    if (!native || !native.proof) return null;
    return await native.proof(String(requestId || ""));
  } catch (error) {
    return null;
  }
}

module.exports = { proof };
