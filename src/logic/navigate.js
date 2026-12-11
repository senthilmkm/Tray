function initialNav() {
  return {
    screen: "loading",
    returnTo: "box",
    sheet: null,
    choosing: false,
    waitToken: 0,
    paywallFrom: "match",
    shareFrom: "suggestion",
    legalFrom: "settings",
    lookFrom: "looks",
    formatFrom: "camera",
    afterSet: "",
    entry: "",
    dirty: false,
    hasLooks: false,
    toast: ""
  };
}

function startedFrom(state) {
  return state.returnTo === "looks" ? "looks" : "box";
}

function dismissTo(state) {
  switch (state.screen) {
    case "welcome":
    case "how":
    case "search":
    case "piece":
    case "discard":
      return "box";
    case "camera":
    case "denied":
      return state.returnTo === "tip" || state.returnTo === "table-tip" || state.returnTo === "add-choice" ? state.returnTo : "box";
    case "outfit":
    case "bad":
    case "suggestion":
    case "offline":
    case "waiting":
    case "add-choice":
      return startedFrom(state);
    case "disclosure":
      return state.returnTo || "box";
    case "look":
      return state.lookFrom === "suggestion" || state.lookFrom === "offline" ? state.lookFrom : "looks";
    case "table-tip":
      return "add-choice";
    case "table-found":
      return "discard";
    case "tip":
      return "add-choice";
    case "quality":
      return "camera";
    case "formats":
      return state.formatFrom === "outfit" ? "outfit" : "camera";
    case "confirm":
      return "discard";
    case "storage":
      return state.returnTo === "edit" || state.returnTo === "table-found" || state.returnTo === "confirm" ? state.returnTo : "confirm";
    case "edit":
      return state.dirty ? "discard" : "piece";
    case "delete-piece":
      return "piece";
    case "set":
      return state.afterSet || state.returnTo || "confirm";
    case "paywall":
      if (state.paywallFrom === "settings") return "settings";
      if (state.paywallFrom === "box") return "box";
      return startedFrom(state);
    case "calendar":
      return "looks";
    case "delete-look":
      return "look";
    case "share":
      return state.shareFrom || "suggestion";
    case "privacy":
    case "terms":
      return state.legalFrom || "settings";
    case "tips":
    case "copy":
    case "history":
    case "help":
    case "erase1":
    case "erase2":
      return "settings";
    default:
      return "box";
  }
}

function matchEntry({ count, disclosure, from }) {
  if (count < 1) return { screen: "add-choice", returnTo: from || "box" };
  if (!disclosure) return { screen: "disclosure", returnTo: from || "box" };
  return { screen: "outfit", returnTo: from || "box" };
}

const KNOWN = new Set([
  "welcome", "how", "disclosure", "box", "search", "add-choice", "tip", "table-tip", "table-found", "camera", "denied",
  "quality", "formats", "confirm", "discard", "storage", "piece", "edit", "delete-piece",
  "set", "outfit", "bad", "waiting", "paywall", "suggestion", "offline",
  "looks", "calendar", "look", "delete-look", "share", "settings", "privacy",
  "tips", "copy", "history", "help", "terms", "erase1", "erase2", "lock"
]);

function reduceNav(state, action) {
  if (!action || !action.type) return state;
  if (action.type === "boot") {
    return {
      ...state,
      screen: action.seenWelcome ? "box" : "welcome",
      sheet: null,
      choosing: false,
      toast: ""
    };
  }
  if (action.type === "go") {
    return {
      ...state,
      sheet: null,
      screen: action.screen,
      toast: action.toast || "",
      returnTo: action.returnTo || state.returnTo,
      paywallFrom: action.paywallFrom || state.paywallFrom,
      shareFrom: action.shareFrom || state.shareFrom,
      legalFrom: action.legalFrom || state.legalFrom,
      lookFrom: action.lookFrom || state.lookFrom,
      formatFrom: action.formatFrom || state.formatFrom,
      afterSet: action.afterSet || state.afterSet,
      entry: action.entry || "",
      choosing: action.screen === "waiting",
      dirty: action.dirty === true
    };
  }
  if (action.type === "dismiss") {
    return {
      ...state,
      sheet: null,
      choosing: false,
      screen: dismissTo(state),
      toast: "",
      returnTo: state.screen === "table-found" ? "table-found" : state.returnTo,
      waitToken: state.screen === "waiting" ? state.waitToken + 1 : state.waitToken
    };
  }
  if (action.type === "sheet") {
    if (state.choosing) return state;
    if (!action.name) return { ...state, sheet: null };
    if (!sheetFits(state.screen, action.name)) return state;
    return { ...state, sheet: action.name };
  }
  if (action.type === "answer") {
    if (action.token !== state.waitToken || !state.choosing) return state;
    return { ...state, choosing: false, screen: action.onPhone ? "offline" : "suggestion", toast: "" };
  }
  if (action.type === "link") {
    if (!KNOWN.has(action.screen)) return { ...state, sheet: null };
    return { ...state, sheet: null, screen: action.screen, choosing: false };
  }
  return state;
}

function sheetFits(screen, name) {
  if (name === "filters") return screen === "box" || screen === "search";
  if (name === "swap") return screen === "suggestion" || screen === "offline";
  return false;
}

function navigationHeld(hold, photoBusy) {
  return !!(hold || photoBusy);
}

function showTabs(screen) {
  return screen === "box" || screen === "search" || screen === "piece" || screen === "looks" || screen === "look" || screen === "settings";
}

function tabsVisible(nav) {
  const state = nav || {};
  if (!showTabs(state.screen) || state.sheet) return false;
  if (state.screen === "piece" && state.returnTo && state.returnTo !== "box") return false;
  if (state.screen === "look" && state.lookFrom && state.lookFrom !== "looks") return false;
  return true;
}

function pieceExit(returnTo) {
  if (returnTo === "history" || returnTo === "suggestion" || returnTo === "offline") return returnTo;
  return "box";
}

const LINK_SCREENS = new Set(["box", "looks", "settings", "help", "privacy", "terms", "tips"]);

function linkScreen(url) {
  const matched = String(url || "").match(/^tray:\/\/([^?#/]+)/i);
  if (!matched) return "";
  let name = "";
  try {
    name = decodeURIComponent(matched[1]).toLowerCase();
  } catch (error) {
    return "";
  }
  return LINK_SCREENS.has(name) ? name : "";
}

module.exports = { initialNav, dismissTo, matchEntry, reduceNav, showTabs, tabsVisible, pieceExit, linkScreen, KNOWN, sheetFits, navigationHeld };
