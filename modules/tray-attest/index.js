async function proof() {
  try {
    const { requireNativeModule } = require("expo");
    const native = requireNativeModule("TrayAttest");
    if (!native || !native.proof) return null;
    return await native.proof.apply(native, arguments);
  } catch (error) {
    return null;
  }
}

module.exports = { proof };
