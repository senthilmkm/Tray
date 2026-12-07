const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const test = require("node:test");
const jpeg = require("jpeg-js");
const { HELP } = require("../src/logic/help");
const { PAYWALL, PHRASES, visibleCopy, jargonIn } = require("../src/logic/copy");
const { pagePadding, gridColumns, allowPress, buildLabel } = require("../src/logic/layout");
const { dayKey, parseKey, shiftMonth, monthGrid, friendlyDay } = require("../src/logic/calendar");
const { clothingCrop, toneFromAverage, inspectJpeg } = require("../src/logic/frame");
const { weightRank, shortlist, choose, replacePiece, filterPieces, metalScore } = require("../src/logic/match");
const allowance = require("../src/logic/allowance");
const storage = require("../src/logic/storage");
const nav = require("../src/logic/navigate");

function piece(id, extra) {
  return Object.assign({
    id,
    name: id,
    note: "",
    category: "Earrings",
    metal: "Gold",
    weight: "Everyday",
    photo: id + ".jpg",
    setWith: ""
  }, extra);
}

function jpegOf(red, green, blue) {
  const data = Buffer.alloc(8 * 8 * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = red;
    data[i + 1] = green;
    data[i + 2] = blue;
    data[i + 3] = 255;
  }
  return jpeg.encode({ data, width: 8, height: 8 }, 80).data;
}

test("help matches the support page word for word", () => {
  const support = fs.readFileSync(path.join(__dirname, "../docs/support.html"), "utf8");
  const blocks = [...support.matchAll(/<h2>(.*?)<\/h2>\s*<p>(.*?)<\/p>/gs)];
  assert.equal(blocks.length, HELP.length);
  blocks.forEach((block, index) => {
    assert.equal(block[1], HELP[index][0]);
    assert.equal(block[2], HELP[index][1]);
  });
});

test("visible words stay plain", () => {
  visibleCopy().forEach((line) => assert.deepEqual(jargonIn(line), []));
  assert.deepEqual(jargonIn("The stylist uses Gemini"), ["gemini", "stylist"]);
  assert.match(PAYWALL.year, /\$29\.99/);
  assert.match(PAYWALL.month, /\$4\.99/);
  assert.match(PAYWALL.once, /once/);
  assert.equal(PHRASES.onPhone, "Chosen on this iPhone.");
});

test("layout, presses, and the build line", () => {
  assert.equal(pagePadding(375), 16);
  assert.equal(pagePadding(393), 20);
  assert.equal(gridColumns(393), 2);
  assert.equal(gridColumns(414), 3);
  assert.equal(allowPress(0, 349), false);
  assert.equal(allowPress(0, 350), true);
  assert.equal(buildLabel("", ""), "Tray 1.0 (1)");
  assert.equal(buildLabel("1.0", "12"), "Tray 1.0 (12)");
});

test("calendar math uses the real month", () => {
  assert.equal(dayKey(new Date(2026, 11, 7)), "2026-12-07");
  assert.equal(parseKey(), null);
  assert.equal(parseKey("nope"), null);
  assert.equal(parseKey("2026-02-31"), null);
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, month: 11 });
  const december = monthGrid(2026, 11, ["2026-12-07", "nope", "2026-11-07"]);
  assert.equal(december.title, "December 2026");
  assert.equal(december.cells[0], null);
  assert.equal(december.cells.filter(Boolean).length, 31);
  const marked = december.cells.find((cell) => cell && cell.day === 7);
  assert.equal(marked.saved, true);
  const open = monthGrid(2026, 11);
  assert.equal(open.cells.filter((cell) => cell && cell.saved).length, 0);
  const november = monthGrid(2026, 10, ["2026-12-07", "2025-12-07"]);
  assert.equal(november.cells.filter((cell) => cell && cell.saved).length, 0);
  assert.equal(new Date(2028, 2, 0).getDate(), 29);
  assert.equal(friendlyDay("2026-12-07"), "December 7, 2026");
  assert.equal(friendlyDay("nope"), "nope");
  assert.equal(friendlyDay(), "");
});

test("a dark frame is not usable and the clothing crop drops the top", () => {
  assert.equal(clothingCrop(0, 10), null);
  assert.deepEqual(clothingCrop(100, 100), { x: 0, y: 28, width: 100, height: 72 });
  assert.equal(toneFromAverage(10, 10, 10), "dark");
  assert.equal(toneFromAverage(180, 140, 90), "warm");
  assert.equal(toneFromAverage(80, 100, 160), "cool");
  assert.equal(toneFromAverage(120, 120, 120), "neutral");
  assert.equal(inspectJpeg(jpegOf(0, 0, 0)).reason, "dark");
  assert.equal(inspectJpeg(jpegOf(200, 140, 80)).tone, "warm");
  assert.equal(inspectJpeg(jpegOf(80, 110, 180)).tone, "cool");
  assert.equal(inspectJpeg(jpegOf(140, 140, 140)).tone, "neutral");
  assert.equal(inspectJpeg(Buffer.from("not a photo")).ok, false);
  assert.equal(inspectJpeg(jpeg.encode({ data: Buffer.alloc(4, 255), width: 1, height: 1 }, 80).data).ok, false);
});

test("the shortlist stays at eight and keeps a light piece, a strong piece, and a partner", () => {
  assert.equal(weightRank("Fancy"), 1);
  const small = [piece("a", { setWith: "b" }), piece("b", { category: "Necklace" })];
  assert.equal(shortlist(small, []).length, 2);
  assert.equal(shortlist([null, piece("a")], []).length, 1);
  const many = [];
  for (let i = 0; i < 9; i += 1) {
    many.push(piece("p" + i, {
      category: ["Earrings", "Necklace", "Bangles", "Ring", "Nose pin"][i % 5],
      weight: i === 8 ? "Statement" : "Delicate",
      setWith: i === 0 ? "missing" : ""
    }));
  }
  many[8].id = "heavy";
  const picked = shortlist(many, ["heavy"]);
  assert.ok(picked.length <= 8);
  assert.ok(picked.some((item) => item.weight === "Delicate"));
  assert.ok(picked.some((item) => item.id === "heavy"));
  const row = [];
  for (let i = 0; i < 10; i += 1) {
    row.push(piece("r" + i, { category: "Earrings", weight: "Everyday", setWith: i === 0 ? "r9" : "" }));
  }
  assert.ok(shortlist(row, []).some((item) => item.id === "r9"));
  assert.equal(shortlist().length, 0);
  const paired = [
    piece("stud", { setWith: "haar" }),
    piece("haar", { category: "Necklace" }),
    piece("extra", { category: "Ring" })
  ];
  const room = shortlist(paired, []);
  assert.equal(room[1].id, "haar");
  const middle = [piece("a", { category: "Earrings", weight: "Delicate", setWith: "p" }), piece("h", { category: "Necklace", weight: "Statement" }), piece("p", { category: "Earrings", weight: "Everyday" })];
  for (let i = 0; i < 6; i += 1) middle.push(piece("m" + i, { category: "Earrings", weight: "Everyday" }));
  const joined = shortlist(middle, []);
  const partnerAt = joined.findIndex((item) => item.id === "p");
  assert.ok(partnerAt > joined.findIndex((item) => item.id === "a"));
  const eight = [];
  for (let i = 0; i < 8; i += 1) {
    eight.push(piece("e" + i, {
      category: "Cat" + i,
      weight: "Everyday",
      setWith: i === 7 ? "tail" : ""
    }));
  }
  eight.push(piece("tail", { category: "Cat7", weight: "Festive" }));
  const full = shortlist(eight, ["tail"]);
  assert.equal(full.length, 8);
  assert.ok(full.some((item) => item.id === "tail"));
  const lead = eight.map((item) => Object.assign({}, item, { setWith: item.id === "e0" ? "tail" : "" }));
  const swapped = shortlist(lead, ["tail"]);
  assert.equal(swapped[swapped.length - 1].id, "tail");
});

test("an on-phone combination, a swap, and not this stay on the phone", () => {
  assert.equal(choose(), null);
  assert.equal(choose([], "warm"), null);
  const only = choose([piece("one")], "warm");
  assert.equal(only.onePiece, true);
  assert.equal(only.sentence, "Your box has one piece.");
  const box = [
    piece("studs", { metal: "Gold", weight: "Everyday", setWith: "bangles" }),
    piece("chain", { category: "Necklace", metal: "Gold", weight: "Everyday" }),
    piece("bangles", { category: "Bangles", metal: "Gold", weight: "Festive" }),
    piece("hoops", { metal: "Silver", weight: "Statement" })
  ];
  const warm = choose(box, "warm");
  assert.equal(warm.onPhone, true);
  assert.ok(warm.pieces.some((item) => item.id === "bangles"));
  assert.ok(warm.alt);
  assert.match(warm.sentence, /warm color/);
  const cool = choose([piece("hoops", { metal: "Silver" }), piece("studs")], "cool");
  assert.match(cool.sentence, /cool color/);
  const neutral = choose([
    piece("a", { category: "Earrings", setWith: "gone" }),
    piece("b", { category: "Necklace", setWith: "a" }),
    piece("c", { category: "Necklace" })
  ], "neutral");
  assert.match(neutral.sentence, /with this color/);
  assert.equal(metalScore("Rose gold", "warm"), 2);
  assert.equal(metalScore("Gold", "warm"), 2);
  assert.equal(metalScore("Silver", "warm"), 0);
  assert.equal(metalScore("Silver", "cool"), 2);
  assert.equal(metalScore("Gold", "neutral"), 1);
  const replaced = replacePiece(
    [piece("studs"), piece("chain", { category: "Necklace" })],
    [piece("studs"), piece("hoops"), piece("chain", { category: "Necklace" })],
    "studs"
  );
  assert.equal(replaced.pieces[0].id, "hoops");
  assert.equal(replaced.pieces[1].id, "chain");
  const stuck = replacePiece([piece("only")], null, "only");
  assert.equal(stuck.last, true);
  const missing = replacePiece([piece("only")], null, "nope");
  assert.equal(missing.last, false);
  const found = filterPieces(box, "chain", ["Gold"]);
  assert.equal(found.length, 1);
  assert.equal(filterPieces().length, 0);
  assert.equal(filterPieces(box, "chain").length, 1);
  assert.equal(filterPieces(box, "missing", []).length, 0);
  assert.equal(filterPieces(box, "", ["Ring"]).length, 0);
  assert.equal(filterPieces(box, "  ", []).length, box.length);
  assert.equal(filterPieces(box, "", ["Necklace"]).length, 1);
});

test("a match is spent only after it is accepted, and a failure gives it back", () => {
  assert.equal(allowance.shutterDecision({ plan: "", freeLeft: 3, connected: false, serverReady: true }), "phone");
  assert.equal(allowance.shutterDecision({ plan: "", freeLeft: 3, connected: true, serverReady: false }), "phone");
  assert.equal(allowance.shutterDecision({ plan: "year", freeLeft: 0, connected: true, serverReady: true }), "call");
  assert.equal(allowance.shutterDecision({ plan: "month", freeLeft: 0, connected: true, serverReady: true }), "call");
  assert.equal(allowance.shutterDecision({ plan: "", freeLeft: null, connected: true, serverReady: true }), "phone");
  assert.equal(allowance.shutterDecision({ plan: "", freeLeft: 0, connected: true, serverReady: true }), "paywall");
  assert.equal(allowance.shutterDecision({ plan: "", freeLeft: 2, connected: true, serverReady: true }), "call");
  const accepted = allowance.acceptCall({ plan: "", freeLeft: 2 });
  assert.equal(accepted.freeLeft, 1);
  assert.equal(accepted.spent, true);
  assert.equal(allowance.acceptCall({ plan: "year", freeLeft: 1 }).spent, false);
  assert.equal(allowance.acceptCall({ plan: "", freeLeft: null }).freeLeft, 0);
  const refunded = allowance.failAfterAccept(accepted);
  assert.equal(refunded.freeLeft, 2);
  assert.equal(refunded.spent, false);
  assert.equal(allowance.failAfterAccept({ freeLeft: 2, plan: "", spent: false }).freeLeft, 2);
  assert.equal(allowance.cancelBeforeAccept({ freeLeft: 3, plan: "month" }).freeLeft, 3);
  assert.equal(allowance.cancelBeforeAccept({ freeLeft: 3 }).plan, "");
  assert.equal(allowance.afterDeleteLook({ freeLeft: 1 }).plan, "");
  assert.equal(allowance.afterDeleteLook({ freeLeft: 1, plan: "", spent: false }).spent, false);
  assert.equal(allowance.matchesLeftLine(1), "1 match left.");
  assert.equal(allowance.matchesLeftLine(0), "0 matches left.");
  assert.equal(allowance.matchesLeftLine("nope"), "0 matches left.");
  assert.deepEqual(allowance.afterDeleteLook({ freeLeft: 1, plan: "year", spent: true }).freeLeft, 1);
  assert.equal(allowance.ignoreClock({ freeLeft: 2, plan: "" }).freeLeft, 2);
});

test("a new build keeps pieces and a paid plan, and a bad file is not overwritten", () => {
  assert.equal(storage.migrate(null).ok, false);
  assert.equal(storage.migrate([]).ok, false);
  const fresh = storage.migrate({});
  assert.equal(fresh.ok, true);
  assert.equal(fresh.data.pieces.length, 0);
  const kept = storage.migrate({
    pieces: [
      { id: "a", photo: "a.jpg", category: "Hat", metal: "Tin", weight: "Heavy", name: "", setWith: "b" },
      { id: "c", photo: "c.jpg", name: "Studs", note: "silk", category: "Earrings", metal: "Gold", weight: "Everyday", createdAt: "2026-12-07" }
    ],
    looks: [
      { id: "l", savedOn: "2026-12-07", pieceIds: ["a"], onPhone: false },
      { id: "named", savedOn: "2026-12-07", pieceIds: ["a"], title: "Red silk", sentence: "Gold." },
      { id: "empty", savedOn: "2026-12-07", pieceIds: [] },
      { id: "bad" }
    ],
    disclosure: true,
    faceId: true,
    seenWelcome: true,
    plan: "year"
  });
  assert.equal(kept.data.pieces[0].category, "Earrings");
  assert.equal(kept.data.pieces[0].metal, "Gold");
  assert.equal(kept.data.pieces[0].setWith, "b");
  assert.equal(kept.data.looks.length, 2);
  assert.equal(kept.data.pieces[1].name, "Studs");
  assert.equal(kept.data.pieces[1].note, "silk");
  assert.equal(kept.data.plan, "year");
  assert.equal(kept.data.faceId, true);
  const month = storage.migrate({ plan: "month", pieces: [] });
  assert.equal(month.data.plan, "month");
  assert.equal(storage.migrate({ plan: "lifetime" }).data.plan, "");
  assert.equal(storage.migrate({ pieces: [{ id: "a" }] }).ok, false);
  const cleared = storage.eraseBox(storage.emptyData());
  assert.equal(cleared.plan, "");
  assert.equal(cleared.disclosure, false);
  const erased = storage.eraseBox(kept.data);
  assert.equal(erased.pieces.length, 0);
  assert.equal(erased.plan, "year");
  assert.equal(erased.faceId, true);
  const once = storage.saveLook(null, { id: "l" });
  assert.equal(storage.saveLook(once, { id: "l" }).length, 1);
  assert.equal(storage.removeLook(null, "l").length, 0);
  assert.equal(storage.removeLook(once, "l").length, 0);
  assert.equal(storage.emptyData().schema, 1);
});

test("navigation has one destination, and a late answer cannot win", () => {
  let state = nav.initialNav();
  assert.equal(nav.reduceNav(state, null), state);
  assert.equal(nav.reduceNav(state, { type: "nope" }), state);
  state = nav.reduceNav(state, { type: "boot", seenWelcome: false });
  assert.equal(state.screen, "welcome");
  state = nav.reduceNav(state, { type: "boot", seenWelcome: true });
  assert.equal(state.screen, "box");
  state = nav.reduceNav(state, { type: "sheet", name: "filters" });
  state = nav.reduceNav(state, { type: "go", screen: "camera" });
  assert.equal(state.sheet, null);
  assert.equal(state.screen, "camera");
  state = nav.reduceNav(state, { type: "go", screen: "waiting" });
  const token = state.waitToken;
  assert.equal(nav.reduceNav(state, { type: "sheet", name: "swap" }).sheet, null);
  assert.equal(nav.reduceNav(state, { type: "answer", token: token + 1, onPhone: false }).screen, "waiting");
  state = nav.reduceNav(Object.assign({}, state, { choosing: false }), { type: "answer", token, onPhone: true });
  assert.equal(state.screen, "waiting");
  state = nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "waiting" }), { type: "answer", token: 0, onPhone: true });
  assert.equal(state.screen, "offline");
  state = nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "waiting" }), { type: "answer", token: 0, onPhone: false });
  assert.equal(state.screen, "suggestion");
  state = nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "box" }), { type: "dismiss" });
  assert.equal(state.waitToken, 0);
  state = nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "waiting" }), { type: "dismiss" });
  assert.equal(state.screen, "box");
  assert.equal(state.waitToken, 1);
  state = nav.reduceNav(nav.initialNav(), { type: "sheet", name: "swap" });
  assert.equal(state.sheet, "swap");
  state = nav.reduceNav(state, { type: "sheet", name: null });
  assert.equal(state.sheet, null);
  state = nav.reduceNav(Object.assign({}, nav.initialNav(), { sheet: "filters" }), { type: "link", screen: "ghost" });
  assert.equal(state.screen, "loading");
  assert.equal(state.sheet, null);
  state = nav.reduceNav(nav.initialNav(), { type: "link", screen: "paywall" });
  assert.equal(state.screen, "paywall");
  assert.equal(nav.showTabs("box"), true);
  assert.equal(nav.showTabs("paywall"), false);
  assert.deepEqual(nav.matchEntry({ count: 0, disclosure: true }), { screen: "tip", returnTo: "box" });
  assert.deepEqual(nav.matchEntry({ count: 0, disclosure: true, from: "looks" }), { screen: "tip", returnTo: "looks" });
  assert.equal(nav.matchEntry({ count: 2, disclosure: false }).screen, "disclosure");
  assert.equal(nav.matchEntry({ count: 2, disclosure: true }).screen, "outfit");
  const screens = ["welcome", "how", "camera", "denied", "outfit", "bad", "suggestion", "offline", "search", "piece", "waiting", "discard", "tip", "quality", "confirm", "storage", "delete-piece", "calendar", "look", "delete-look", "tips", "copy", "help", "erase1", "erase2", "lock"];
  screens.forEach((screen) => {
    const next = nav.dismissTo(Object.assign({}, nav.initialNav(), { screen }));
    assert.equal(typeof next, "string");
  });
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "disclosure", returnTo: "" })), "box");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "edit", dirty: true })), "discard");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "edit", dirty: false })), "piece");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "set", returnTo: "" })), "confirm");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "paywall", paywallFrom: "settings" })), "settings");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "paywall", paywallFrom: "match" })), "offline");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "share", shareFrom: "" })), "suggestion");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "share", shareFrom: "look" })), "look");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "privacy", legalFrom: "" })), "settings");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "terms", legalFrom: "paywall" })), "paywall");
});
