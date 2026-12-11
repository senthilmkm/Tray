function shutterDecision({ plan, freeLeft, connected, serverReady }) {
  if (!connected || !serverReady) return "phone";
  if (plan === "year" || plan === "month") return "call";
  if (freeLeft == null) return "phone";
  if (freeLeft <= 0) return "paywall";
  return "call";
}

function wholeMatches(value) {
  const left = Number(value);
  if (!Number.isFinite(left)) return 0;
  return Math.max(0, Math.floor(left));
}

function acceptCall(state) {
  if (state.plan === "year" || state.plan === "month") {
    return { freeLeft: state.freeLeft, plan: state.plan, spent: false };
  }
  const left = wholeMatches(state.freeLeft);
  if (!(left > 0)) return { freeLeft: 0, plan: state.plan || "", spent: false };
  return { freeLeft: left - 1, plan: state.plan || "", spent: true };
}

function failAfterAccept(state) {
  if (!state.spent) return { freeLeft: state.freeLeft, plan: state.plan || "", spent: false };
  return { freeLeft: wholeMatches(state.freeLeft) + 1, plan: state.plan || "", spent: false };
}

function cancelBeforeAccept(state) {
  return { freeLeft: state.freeLeft, plan: state.plan || "", spent: false };
}

function matchesLeftLine(value) {
  const count = Math.max(0, Math.floor(Number(value) || 0));
  return count === 1 ? "1 match left." : count + " matches left.";
}

function matchCountLine(left) {
  if (typeof left !== "number" || !Number.isFinite(left)) return "";
  if (Math.floor(left) <= 0) return require("./copy").PHRASES.usedMatches;
  return matchesLeftLine(left);
}

function afterDeleteLook(state) {
  return { freeLeft: state.freeLeft, plan: state.plan || "", spent: !!state.spent };
}

function ignoreClock(state) {
  return { freeLeft: state.freeLeft, plan: state.plan || "" };
}

module.exports = {
  shutterDecision,
  acceptCall,
  failAfterAccept,
  cancelBeforeAccept,
  matchesLeftLine,
  matchCountLine,
  afterDeleteLook,
  ignoreClock
};
