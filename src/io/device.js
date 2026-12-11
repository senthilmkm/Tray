const { buildLabel } = require("../logic/layout");

async function readBuildLabel() {
  try {
    const Application = require("expo-application");
    if (Application.nativeApplicationVersion && Application.nativeBuildVersion) {
      return buildLabel(Application.nativeApplicationVersion, Application.nativeBuildVersion, Application.applicationName);
    }
  } catch (error) {}
  try {
    const app = require("../../app.json");
    return buildLabel(app.expo.version, app.expo.ios && app.expo.ios.buildNumber, app.expo.name);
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
      promptMessage: "Open your jewelry",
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

const PUBLIC_SDK_KEY = "appl_stoLxUBAKJzWzjinnTSznLMUfRZ";
const ENTITLEMENT = "tray_pro";
const YEAR_ID = "tray.stylist.yearly";
const MONTH_ID = "tray.stylist.monthly";

let opening = null;

function sdk() {
  const mod = require("react-native-purchases");
  return mod.default || mod;
}

function ready() {
  if (opening) return opening;
  opening = (async () => {
    const Purchases = sdk();
    try {
      if (Purchases.LOG_LEVEL) await Purchases.setLogLevel(Purchases.LOG_LEVEL.ERROR);
    } catch (error) {}
    Purchases.configure({ apiKey: PUBLIC_SDK_KEY });
    return Purchases;
  })().catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}

function sameProduct(identifier, productId) {
  const id = String(identifier || "");
  return id === productId || id.indexOf(productId + ":") === 0;
}

function planFrom(info) {
  const active = info && info.entitlements && info.entitlements.active;
  const entitlement = active && active[ENTITLEMENT];
  if (!entitlement || entitlement.isActive === false) return "";
  if (sameProduct(entitlement.productIdentifier, YEAR_ID)) return "year";
  if (sameProduct(entitlement.productIdentifier, MONTH_ID)) return "month";
  return "";
}

function packageFor(offering, plan) {
  if (!offering || (plan !== "year" && plan !== "month")) return null;
  const productId = plan === "year" ? YEAR_ID : MONTH_ID;
  const preferred = plan === "year" ? offering.annual : offering.monthly;
  if (preferred && preferred.product && sameProduct(preferred.product.identifier, productId)) return preferred;
  const packages = offering.availablePackages || [];
  for (let i = 0; i < packages.length; i += 1) {
    const item = packages[i];
    if (item && item.product && sameProduct(item.product.identifier, productId)) return item;
  }
  return null;
}

function cancelled(error) {
  return !!(error && (error.userCancelled === true || error.code === "1"));
}

async function currentPlan() {
  try {
    const info = await (await ready()).getCustomerInfo();
    return { checked: true, plan: planFrom(info) };
  } catch (error) {
    return { checked: false, plan: "" };
  }
}

async function buyPlan(plan) {
  try {
    const Purchases = await ready();
    const offerings = await Purchases.getOfferings();
    const chosen = packageFor(offerings && offerings.current, plan);
    if (!chosen) return { ok: false };
    const result = await Purchases.purchasePackage(chosen);
    const paid = planFrom(result && result.customerInfo);
    if (paid !== "year" && paid !== "month") return { ok: false };
    return { ok: true, plan: paid };
  } catch (error) {
    if (cancelled(error)) return { ok: false, cancelled: true };
    return { ok: false };
  }
}

async function restorePlan() {
  try {
    const info = await (await ready()).restorePurchases();
    return { plan: planFrom(info) };
  } catch (error) {
    return { plan: "" };
  }
}

async function managePlan() {
  try {
    await (await ready()).showManageSubscriptions();
    return { ok: true };
  } catch (error) {
    return { ok: false };
  }
}

module.exports = { readBuildLabel, unlockBox, shareCopy, buyPlan, restorePlan, currentPlan, managePlan };
