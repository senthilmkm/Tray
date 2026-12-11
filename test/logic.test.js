const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const test = require("node:test");
const jpeg = require("jpeg-js");
const { HELP } = require("../src/logic/help");
const { PAYWALL, PHRASES, WAITING, visibleCopy, jargonIn } = require("../src/logic/copy");
const { pagePadding, gridColumns, tileWidth, welcomeFrame, exampleFrame, allowPress, markNavigation, pressReady, buildLabel, pieceCountLine, listOverflows } = require("../src/logic/layout");
const { dayKey, parseKey, shiftMonth, monthGrid, looksOn, filterLooks, friendlyDay, savedWhen, historyOrder } = require("../src/logic/calendar");
const { clothingCrop, toneFromAverage, inspectJpeg, fitJpeg } = require("../src/logic/frame");
const { scalePhoto, readyJpeg } = require("../src/io/scale");
const contract = require("../src/logic/contract");
const crypto = require("crypto");
const { weightRank, shortlist, choose, replacePiece, describeCombo, swapPiece, changeLine, filterPieces, metalScore } = require("../src/logic/match");
const allowance = require("../src/logic/allowance");
const { sheetGap, afterPrompt } = require("../src/logic/present");
const answer = require("../src/logic/answer");
const storage = require("../src/logic/storage");
const nav = require("../src/logic/navigate");
const { photoFileKind } = require("../src/logic/photo");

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
  assert.match(PAYWALL.lead, /A year is the main choice/);
  assert.match(PAYWALL.renew, /within the day before it renews/);
  assert.equal(PAYWALL.title, "$29.99 a year.");
  const spoken = visibleCopy().concat(HELP.flat());
  ["cropped", "crop", "pdf", "frame", "cloud", "gallery", "box", "set", "sets"].forEach((word) => {
    spoken.forEach((line) => assert.equal(new RegExp("\\b" + word + "\\b", "i").test(line), false, word + " in " + line));
  });
  assert.equal(PHRASES.couldNotRead, "Tray could not read this photo. Type the details, then save.");
  assert.equal(PHRASES.readPhoto, "Read from this photo. Name, category, metal, and how it looks are filled in. Change any of them, then save.");
  assert.match(fs.readFileSync(path.join(__dirname, "../App.js"), "utf8"), /PHRASES\.readPhoto/);
  assert.equal(fs.readFileSync(path.join(__dirname, "../App.js"), "utf8").includes("Chosen for this outfit."), false);
  assert.equal(fs.readFileSync(path.join(__dirname, "../docs/app.js"), "utf8").includes("Chosen for this outfit."), false);
  assert.match(fs.readFileSync(path.join(__dirname, "../docs/app.js"), "utf8"), /Read from this photo\. Name, category, metal, and how it looks are filled in/);
  assert.equal(PHRASES.unsupportedFile, "Tray cannot use this file.");
  assert.equal(PHRASES.photoFormats, "JPEG, HEIC, or PNG.");
  assert.equal(PHRASES.nameEach, "Name each piece, then save.");
  assert.equal(PHRASES.alreadyThere, "These pieces are already in your jewelry.");
  assert.equal(PHRASES.fromPhoto, "This photo shows the other pieces too.");
  assert.equal(PHRASES.typeName, "Type a name, then save.");
  assert.equal(PHRASES.pieceRemoved, "The photo and the details are removed from this iPhone. A saved look that used only this piece is removed. A saved look that used it with other pieces keeps the pieces that remain.");
  assert.equal(PHRASES.lookRemoved, "This does not give a match back. The pieces stay in Jewelry.");
  assert.equal(PHRASES.unsavedLook, "Back does not save this look.");
});

test("layout, presses, and the build line", () => {
  assert.equal(pagePadding(375), 16);
  assert.equal(pagePadding(393), 20);
  assert.equal(gridColumns(393), 2);
  assert.equal(gridColumns(414), 3);
  [320, 360, 375, 390, 393, 402, 414, 428, 430, 440].forEach((screenWidth) => {
    const columns = gridColumns(screenWidth);
    const tile = tileWidth(screenWidth, columns);
    const pad = pagePadding(screenWidth);
    assert.ok(tile > 0);
    assert.ok(columns * tile + 10 * (columns - 1) <= screenWidth - pad * 2);
    const frame = welcomeFrame(screenWidth);
    assert.equal(frame.width, screenWidth - pad * 2);
    assert.equal(frame.height, Math.round(frame.width * 16 / 9));
    assert.ok(frame.height > frame.width);
  });
  assert.deepEqual(welcomeFrame(0), { width: 0, height: 0 });
  assert.deepEqual(welcomeFrame("wide"), { width: 0, height: 0 });
  assert.deepEqual(exampleFrame(393, 16), { width: 337, height: 253 });
  assert.deepEqual(exampleFrame(375, 0), { width: 343, height: 257 });
  assert.deepEqual(exampleFrame(393), { width: 353, height: 265 });
  assert.deepEqual(exampleFrame(0, 16), { width: 0, height: 0 });
  assert.deepEqual(exampleFrame("wide", 16), { width: 0, height: 0 });
  assert.ok(exampleFrame(430, 16).height < 400);
  assert.equal(tileWidth(320, 2), Math.floor((320 - 32 - 10) / 2));
  assert.equal(tileWidth(375), 343);
  assert.equal(tileWidth(375, 2, 20), 161);
  assert.equal(pieceCountLine(1), "1 piece");
  assert.equal(pieceCountLine(24), "24 pieces");
  assert.equal(pieceCountLine(0), "0 pieces");
  assert.equal(pieceCountLine(1.8), "1 piece");
  assert.equal(pieceCountLine(-3), "0 pieces");
  assert.equal(pieceCountLine("nope"), "0 pieces");
  assert.equal(listOverflows(200, 100), true);
  assert.equal(listOverflows(100, 200), false);
  assert.equal(listOverflows(102, 100), true);
  assert.equal(listOverflows(101, 100), false);
  assert.equal(listOverflows(40, 0), false);
  assert.equal(listOverflows("nope", 100), false);
  assert.equal(allowPress(0, 349), false);
  assert.equal(allowPress(0, 350), true);
  assert.equal(pressReady(0), true);
  markNavigation(1000);
  assert.equal(pressReady(1000), false);
  assert.equal(pressReady(1200), true);
  markNavigation();
  assert.equal(pressReady(0), false);
  assert.equal(buildLabel("", ""), "Tray on this iPhone · 1.0.0 (1)");
  assert.equal(buildLabel("1.0.0", "1", "Tray"), "Tray on this iPhone · 1.0.0 (1)");
  assert.equal(buildLabel("1.0", "12"), "Tray on this iPhone · 1.0 (12)");
});

test("a system sheet waits until the previous one has closed", () => {
  assert.equal(sheetGap(0, 1000), 0);
  assert.equal(sheetGap("nope", 1000), 0);
  assert.equal(sheetGap(1000, "nope"), 0);
  assert.equal(sheetGap(-1, 1000), 0);
  assert.equal(sheetGap(1000, 1000), 400);
  assert.equal(sheetGap(1000, 1399), 1);
  assert.equal(sheetGap(1000, 1400), 0);
  assert.equal(afterPrompt(true, { granted: true, canAskAgain: false }), "open");
  assert.equal(afterPrompt(false, null), "wait");
  assert.equal(afterPrompt(true, { granted: false, canAskAgain: false }), "wait");
  assert.equal(afterPrompt(false, { granted: false, canAskAgain: false }), "settings");
  assert.equal(afterPrompt(false, { granted: false, canAskAgain: true }), "wait");
});

test("calendar math uses the real month", () => {
  assert.equal(dayKey(new Date(2026, 11, 7)), "2026-12-07");
  assert.equal(dayKey(new Date(NaN)), "");
  assert.equal(parseKey(), null);
  assert.equal(parseKey("nope"), null);
  assert.equal(parseKey("2026-02-31"), null);
  assert.equal(parseKey("2026-13-01"), null);
  assert.equal(parseKey("2027-02-29"), null);
  assert.deepEqual(parseKey("2028-02-29"), { year: 2028, month: 1, day: 29 });
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, month: 11 });
  assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, month: 0 });
  const december = monthGrid(2026, 11, ["2026-12-07", "nope", "2026-11-07"]);
  assert.equal(december.title, "December 2026");
  assert.equal(december.cells[0], null);
  assert.equal(december.cells.length % 7, 0);
  assert.equal(december.cells.filter(Boolean).length, 31);
  const marked = december.cells.find((cell) => cell && cell.day === 7);
  assert.equal(marked.saved, true);
  assert.equal(marked.key, "2026-12-07");
  assert.equal(monthGrid(2028, 1).cells.filter(Boolean).length, 29);
  assert.equal(monthGrid(2027, 1).cells.filter(Boolean).length, 28);
  assert.equal(monthGrid(2026, 12).title, "January 2027");
  const open = monthGrid(2026, 11);
  assert.equal(open.cells.filter((cell) => cell && cell.saved).length, 0);
  const november = monthGrid(2026, 10, ["2026-12-07", "2025-12-07"]);
  assert.equal(november.cells.filter((cell) => cell && cell.saved).length, 0);
  assert.equal(new Date(2028, 2, 0).getDate(), 29);
  assert.deepEqual(looksOn(null, "").map((look) => look.id), []);
  assert.equal(looksOn(null, "2026-12-07").length, 0);
  assert.deepEqual(looksOn([
    { id: "a", savedOn: "2026-12-07" },
    null,
    { id: "b", savedOn: "2026-12-08" },
    { id: "c", savedOn: "2026-12-07" }
  ], "2026-12-07").map((look) => look.id), ["a", "c"]);
  const found = [{ id: "a", title: "Studs", sentence: "Gold with this red", savedOn: "2026-12-07", pieceIds: ["p"] }];
  assert.equal(filterLooks(null, null, "gold").length, 0);
  assert.equal(filterLooks(found, [], null).length, 1);
  assert.equal(filterLooks(found, null, "  ").length, 1);
  assert.equal(filterLooks([null].concat(found), [{ id: "p", name: "Small gold studs" }, null, { name: "skip" }], "studs").length, 1);
  assert.equal(filterLooks([{ id: "a", title: "Studs", sentence: "Gold", savedOn: "2026-12-07" }], [], "silver").length, 0);
  assert.equal(filterLooks([{ id: "a", title: "", sentence: "", savedOn: "nope", pieceIds: "nope" }], [{ id: "p", name: "" }], "nope").length, 0);
  assert.equal(filterLooks(found, [{ id: "p", name: "Small gold studs" }], "red").length, 0);
  assert.equal(filterLooks(found, [{ id: "missing", name: "Chain" }], "december").length, 0);
  assert.equal(friendlyDay("2026-12-07"), "December 7, 2026");
  assert.equal(friendlyDay("2028-02-29"), "February 29, 2028");
  assert.equal(friendlyDay("nope"), "nope");
  assert.equal(friendlyDay(), "");
  const evening = new Date(2026, 11, 8, 17, 7);
  const morning = new Date(2026, 11, 8, 9, 5);
  assert.equal(savedWhen(evening), "December 8, 2026, 5:07 PM");
  assert.equal(savedWhen(morning.toISOString()), "December 8, 2026, 9:05 AM");
  assert.equal(savedWhen(new Date(2026, 11, 8, 12, 0)), "December 8, 2026, 12:00 PM");
  assert.equal(savedWhen(new Date(2026, 11, 8, 0, 5)), "December 8, 2026, 12:05 AM");
  assert.equal(savedWhen(""), "");
  assert.equal(savedWhen(null), "");
  assert.equal(savedWhen("nope"), "");
  assert.equal(savedWhen("2026-12-07"), "December 7, 2026");
  assert.equal(savedWhen("2026-02-31"), "");
  assert.equal(savedWhen(String(evening.getTime())), "December 8, 2026, 5:07 PM");
  assert.equal(savedWhen(evening.getTime()), "December 8, 2026, 5:07 PM");
  assert.equal(savedWhen(new Date(NaN)), "");
  assert.equal(savedWhen("0"), "");
  assert.equal(savedWhen(NaN), "");
  assert.deepEqual(historyOrder([
    { id: "day", createdAt: "2026-12-07" },
    { id: "later", createdAt: evening.toISOString() },
    { id: "bad", createdAt: "2026-02-31" },
    { id: "stamp", createdAt: String(evening.getTime()) }
  ]).map((item) => item.id), ["later", "stamp", "day", "bad"]);
  const ordered = historyOrder([
    { id: "old", createdAt: morning.toISOString() },
    null,
    { createdAt: evening.toISOString() },
    { id: "new", createdAt: evening.toISOString() },
    { id: "same", createdAt: evening.toISOString() },
    { id: "none" },
    { id: "blank" }
  ]);
  assert.deepEqual(ordered.map((item) => item.id), ["new", "same", "old", "none", "blank"]);
  assert.deepEqual(historyOrder([{ id: "none" }, { id: "new", createdAt: evening.toISOString() }]).map((item) => item.id), ["new", "none"]);
  assert.deepEqual(historyOrder(null), []);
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
  const small = jpegOf(140, 140, 140);
  assert.equal(fitJpeg(small), small);
  assert.equal(fitJpeg(Buffer.from("not a photo")), null);
  const wide = jpeg.encode({ data: Buffer.alloc(800 * 2 * 4, 180), width: 800, height: 2 }, 80).data;
  const fitted = jpeg.decode(fitJpeg(wide));
  assert.equal(fitted.width, 768);
  assert.equal(fitted.height, 2);
  assert.equal(fitJpeg(null), null);
  assert.equal(fitJpeg(1), null);
  assert.equal(fitJpeg(Buffer.from([0xff, 0xd8])), null);
  assert.equal(fitJpeg(Buffer.alloc(11, 0xff)), null);
  assert.equal(fitJpeg(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01]), Buffer.alloc(6)])), null);
  assert.equal(fitJpeg(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]), Buffer.alloc(6)])), null);
  assert.equal(fitJpeg(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]), Buffer.alloc(12)])), null);
  assert.equal(fitJpeg(Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x10, 0x00, 0x00]),
    Buffer.alloc(4)
  ])), null);
  const extended = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xc1, 0x00, 0x0b, 0x08, 0x00, 0x10, 0x00, 0x10]),
    Buffer.alloc(4)
  ]);
  assert.equal(fitJpeg(extended), extended);
  const progressive = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xc2, 0x00, 0x0b, 0x08, 0x07, 0xd0, 0x07, 0xd0]),
    Buffer.alloc(4)
  ]);
  assert.equal(fitJpeg(progressive), null);
  const padded = Buffer.from(small);
  padded[padded.indexOf(0xc0) - 1] = 0xff;
  const slipped = Buffer.concat([padded.slice(0, padded.indexOf(0xc0) - 1), Buffer.from([0xff]), padded.slice(padded.indexOf(0xc0) - 1)]);
  assert.equal(fitJpeg(slipped), slipped);
  const copied = Array.from(small);
  assert.equal(fitJpeg(copied)[0], 0xff);
});

test("choose photo keeps a jpeg, an heic photo, or a png", () => {
  assert.equal(photoFileKind(null), "");
  assert.equal(photoFileKind({}), "");
  assert.equal(photoFileKind({ mimeType: "image/jpeg" }), "JPEG");
  assert.equal(photoFileKind({ mimeType: "image/jpg" }), "JPEG");
  assert.equal(photoFileKind({ mimeType: "image/jpeg; charset=binary" }), "JPEG");
  assert.equal(photoFileKind({ mimeType: "image/heic" }), "HEIC");
  assert.equal(photoFileKind({ mimeType: "image/heif" }), "HEIC");
  assert.equal(photoFileKind({ mimeType: "image/png" }), "PNG");
  assert.equal(photoFileKind({ mimeType: "image/gif", fileName: "clip.jpg" }), "other");
  assert.equal(photoFileKind({ mimeType: "image/webp" }), "other");
  assert.equal(photoFileKind({ fileName: "Studs.JPEG" }), "JPEG");
  assert.equal(photoFileKind({ fileName: "studs.jpg" }), "JPEG");
  assert.equal(photoFileKind({ fileName: "pair.heif" }), "HEIC");
  assert.equal(photoFileKind({ fileName: "pair.heic" }), "HEIC");
  assert.equal(photoFileKind({ uri: "file:///tmp/piece.png?token=1" }), "PNG");
  assert.equal(photoFileKind({ fileName: "notes.txt" }), "other");
  assert.equal(photoFileKind({ fileName: "no-extension" }), "");
});

test("a large library photo is scaled before it is read", () => {
  assert.equal(scalePhoto(null), null);
  assert.equal(scalePhoto(Buffer.from("not a photo")), null);
  const small = jpeg.encode({ data: Buffer.alloc(32 * 32 * 4, 180), width: 32, height: 32 }, 80).data;
  assert.equal(scalePhoto(small), null);
  const width = 1600;
  const height = 1200;
  const raw = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4;
      raw[at] = x < width / 2 ? 20 : 220;
      raw[at + 1] = x < width / 2 ? 40 : 180;
      raw[at + 2] = x < width / 2 ? 200 : 40;
      raw[at + 3] = 255;
    }
  }
  const scaled = scalePhoto(jpeg.encode({ data: raw, width, height }, 80).data);
  const decoded = jpeg.decode(scaled, { useTArray: true, formatAsRGBA: true });
  assert.ok(Math.max(decoded.width, decoded.height) < 768);
  assert.ok(decoded.data[2] > decoded.data[0]);
  const last = (decoded.width - 1) * 4;
  assert.ok(decoded.data[last] > decoded.data[last + 2]);
  const fitted = fitJpeg(scaled);
  assert.ok(fitted && fitted.length < 400 * 1024);
  assert.equal(readyJpeg(null), null);
  assert.equal(readyJpeg(Buffer.from("not a photo")), null);
  assert.equal(readyJpeg(small), small);
  const payload = Buffer.from("Exif\0tray");
  const marker = Buffer.alloc(4 + payload.length);
  marker[0] = 0xff;
  marker[1] = 0xe1;
  marker[2] = (payload.length + 1) >> 8;
  marker[3] = (payload.length + 1) & 255;
  payload.copy(marker, 4);
  const encoded = jpeg.encode({ data: raw, width, height }, 80).data;
  const shifted = Buffer.concat([encoded.slice(0, 2), marker, encoded.slice(2)]);
  const recovered = readyJpeg(shifted);
  const recoveredDecoded = jpeg.decode(recovered, { useTArray: true, formatAsRGBA: true });
  assert.ok(Math.max(recoveredDecoded.width, recoveredDecoded.height) < 768);
});

test("a photo is still fitted when the phone has no Buffer", () => {
  const saved = global.Buffer;
  const bytes = require("../src/io/bytes");
  try {
    global.Buffer = undefined;
    bytes.installBuffer();
    const width = 800;
    const height = 600;
    const data = new Uint8Array(width * height * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 210;
      data[i + 1] = 180;
      data[i + 2] = 140;
      data[i + 3] = 255;
    }
    const encoded = jpeg.encode({ data, width, height }, 60).data;
    assert.equal(encoded[0], 0xff);
    assert.equal(encoded[1], 0xd8);
    const fitted = fitJpeg(encoded);
    assert.ok(fitted && fitted[0] === 0xff && fitted[1] === 0xd8);
    const opened = jpeg.decode(fitted, { useTArray: true, formatAsRGBA: true });
    assert.ok(Math.max(opened.width, opened.height) <= 768);
    const round = bytes.decode64(saved.from(encoded).toString("base64"));
    assert.equal(round.length, encoded.length);
    assert.equal(round[0], 0xff);
    assert.equal(round[round.length - 2], 0xff);
    assert.equal(round[round.length - 1], 0xd9);
    assert.equal(bytes.decode64(null), null);
    assert.equal(bytes.decode64("@@@@"), null);
    assert.equal(bytes.decode64("abc"), null);
  } finally {
    global.Buffer = saved;
  }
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
  const warmBox = [];
  for (let i = 0; i < 9; i += 1) {
    warmBox.push(piece("w" + i, {
      category: ["Earrings", "Necklace", "Bangles", "Ring", "Nose pin"][i % 5],
      metal: i === 0 ? "Gold" : "Silver",
      weight: "Everyday"
    }));
  }
  assert.equal(shortlist(warmBox, [], "warm").find((item) => item.category === "Earrings").metal, "Gold");
});

test("an on-phone combination, a swap, and not this stay on the phone", () => {
  assert.equal(choose(), null);
  assert.equal(choose([], "warm"), null);
  const only = choose([piece("one")], "warm");
  assert.equal(only.onePiece, true);
  assert.equal(only.sentence, "Gold for this outfit.");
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
  assert.equal(warm.sentence, "Gold for this outfit.");
  const cool = choose([piece("hoops", { metal: "Silver" }), piece("studs")], "cool");
  assert.equal(cool.sentence, "Silver for this outfit.");
  const neutral = choose([
    piece("a", { category: "Earrings", setWith: "gone" }),
    piece("b", { category: "Necklace", setWith: "a" }),
    piece("c", { category: "Necklace" })
  ], "neutral");
  assert.equal(neutral.sentence, "Gold for this outfit.");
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
  assert.equal(describeCombo(null), "");
  assert.equal(describeCombo([]), "");
  assert.equal(describeCombo([{}]), "");
  assert.equal(describeCombo([null]), "");
  const earrings = changeLine(
    [piece("studs", { category: "Earrings" })],
    [piece("studs", { category: "Earrings" }), piece("hoops", { category: "Earrings" })]
  );
  assert.deepEqual(earrings, { label: "Choose different earrings", category: "Earrings" });
  const both = changeLine(
    [piece("studs", { category: "Earrings" }), piece("chain", { category: "Necklace" })],
    [piece("studs"), piece("hoops", { category: "Earrings" }), piece("chain", { category: "Necklace" }), piece("haar", { category: "Necklace" })]
  );
  assert.deepEqual(both, { label: "Choose a different piece", category: "" });
  assert.equal(changeLine([piece("only")], [piece("only")]), null);
  assert.equal(changeLine(null, null), null);
  assert.equal(changeLine([null, { id: "bare" }, piece("studs"), piece("studs")], [null, piece("hoops")]).label, "Choose different earrings");
  assert.equal(describeCombo([piece("a", { metal: "Gold" })]), "Gold for this outfit.");
  assert.equal(describeCombo([piece("a", { metal: "Gold" })], "warm"), "Gold for this outfit.");
  assert.equal(describeCombo([piece("a", { metal: "Silver" })], "cool"), "Silver for this outfit.");
  assert.equal(describeCombo([piece("a", { metal: "Gold" })], "neutral"), "Gold for this outfit.");
  const swapped = swapPiece(
    [piece("studs"), piece("hoops"), piece("chain", { category: "Necklace" }), null],
    piece("jhumka")
  );
  assert.equal(swapped[0].id, "jhumka");
  assert.equal(swapped[1].id, "hoops");
  assert.equal(swapped[2].id, "chain");
  assert.equal(swapped[3], null);
  assert.equal(swapPiece(null, piece("a")).length, 0);
  assert.equal(swapPiece(null, null).length, 0);
  assert.equal(swapPiece([piece("studs")], null)[0].id, "studs");
  assert.equal(swapPiece([piece("studs")], piece("studs"))[0].id, "studs");
  const found = filterPieces(box, "chain", ["Gold"]);
  assert.equal(found.length, 1);
  assert.equal(filterPieces().length, 0);
  assert.equal(filterPieces(box, "chain").length, 1);
  assert.equal(filterPieces(box, "missing", []).length, 0);
  assert.equal(filterPieces(box, "", ["Ring"]).length, 0);
  assert.equal(filterPieces(box, "  ", []).length, box.length);
  assert.equal(filterPieces(box, "", ["Necklace"]).length, 1);
  assert.equal(filterPieces([null, { note: "chain" }, { name: "Chain", metal: "Gold", category: "Necklace" }], "chain").length, 1);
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
  assert.equal(allowance.acceptCall({ plan: "", freeLeft: null }).spent, false);
  assert.equal(allowance.acceptCall({ plan: "", freeLeft: 0 }).spent, false);
  assert.equal(allowance.acceptCall({ plan: "", freeLeft: 2.9 }).freeLeft, 1);
  assert.equal(allowance.acceptCall({ plan: "", freeLeft: "nope" }).freeLeft, 0);
  assert.equal(allowance.acceptCall({ plan: "", freeLeft: -3 }).freeLeft, 0);
  assert.equal(allowance.failAfterAccept({ freeLeft: 1.2, plan: "", spent: true }).freeLeft, 2);
  const refunded = allowance.failAfterAccept(accepted);
  assert.equal(refunded.freeLeft, 2);
  assert.equal(refunded.spent, false);
  assert.equal(allowance.failAfterAccept({ freeLeft: 2, plan: "", spent: false }).freeLeft, 2);
  assert.equal(allowance.cancelBeforeAccept({ freeLeft: 3, plan: "month" }).freeLeft, 3);
  assert.equal(allowance.cancelBeforeAccept({ freeLeft: 3 }).plan, "");
  assert.equal(allowance.afterDeleteLook({ freeLeft: 1 }).plan, "");
  assert.equal(allowance.afterDeleteLook({ freeLeft: 1, plan: "", spent: false }).spent, false);
  assert.equal(allowance.matchCountLine(null), "");
  assert.equal(allowance.matchCountLine(NaN), "");
  assert.equal(allowance.matchCountLine(0), PHRASES.usedMatches);
  assert.equal(allowance.matchCountLine(2), "2 matches left.");
  assert.equal(PHRASES.usedMatches, "The three matches are used.");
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
      { id: "named", savedOn: "2026-12-07", pieceIds: ["a"], title: "Red silk", sentence: "Gold.", outfit: "silk.jpg" },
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
  assert.equal(kept.data.pieces[0].setWith, "");
  assert.equal(kept.data.looks.length, 2);
  assert.equal(kept.data.looks[0].outfit, "");
  assert.equal(kept.data.looks[1].outfit, "silk.jpg");
  assert.equal(kept.data.pieces[1].name, "Studs");
  assert.equal(kept.data.pieces[1].line, "Studs");
  assert.equal(kept.data.remembered.length, 0);
  const again = storage.migrate({
    plan: "year",
    pieces: [{ id: "a", photo: "a.jpg", name: "Studs" }],
    looks: [{ id: "l", savedOn: "2026-12-07", pieceIds: ["a"], title: "Red silk" }],
    remembered: [{ key: "k", ids: ["a", "b", "c"], sentence: "Gold with this color." }],
    disclosure: true,
    faceId: true
  });
  assert.equal(again.data.plan, "year");
  assert.equal(again.data.pieces.length, 1);
  assert.equal(again.data.looks.length, 1);
  assert.equal(again.data.disclosure, true);
  assert.equal(again.data.faceId, true);
  assert.deepEqual(again.data.remembered, [{ key: "k", ids: ["a", "b"], sentence: "Gold with this color." }]);
  assert.equal(kept.data.pieces[1].note, "silk");
  assert.equal(kept.data.plan, "year");
  assert.equal(kept.data.faceId, true);
  const month = storage.migrate({ plan: "month", pieces: [] });
  assert.equal(month.data.plan, "month");
  assert.equal(storage.migrate({ plan: "lifetime" }).data.plan, "");
  assert.equal(storage.migrate({ pieces: [{ id: "a" }] }).ok, false);
  const junkLooks = storage.migrate({
    pieces: [{ id: "a", photo: "a.jpg" }],
    looks: [null, "x", { savedOn: "2026-12-07" }]
  });
  assert.equal(junkLooks.ok, true);
  assert.equal(junkLooks.data.pieces.length, 1);
  assert.equal(junkLooks.data.looks.length, 0);
  const unreadableLooks = storage.migrate({
    plan: "month",
    faceId: true,
    disclosure: true,
    seenWelcome: true,
    pieces: [{ id: "a", photo: "a.jpg", name: "Studs" }],
    looks: [null, "x", { savedOn: "2026-12-07" }, { id: "gone" }],
    remembered: [{ key: "k", ids: ["a"], sentence: "Gold." }]
  });
  assert.equal(unreadableLooks.ok, false);
  assert.equal(unreadableLooks.preserved, true);
  assert.equal(unreadableLooks.data, null);
  assert.equal(storage.keptPlan("year", false, ""), "year");
  assert.equal(storage.keptPlan("month", false, "year"), "month");
  assert.equal(storage.keptPlan("", false, "year"), "");
  assert.equal(storage.keptPlan("lifetime", true, ""), "");
  assert.equal(storage.keptPlan("year", true, ""), "");
  assert.equal(storage.keptPlan("", true, "year"), "year");
  assert.equal(storage.keptPlan("month", true, "year"), "year");
  assert.equal(storage.keptPlan("year", true, "month"), "month");
  assert.equal(storage.photoFileName("12-0"), "12-0.jpg");
  assert.equal(storage.photoFileName("a/b c"), "abc.jpg");
  assert.equal(storage.photoFileName(""), "");
  assert.equal(storage.photoFileName("***"), "");
  const cleared = storage.eraseBox(storage.emptyData());
  assert.equal(cleared.plan, "");
  assert.equal(cleared.disclosure, false);
  const erased = storage.eraseBox(kept.data);
  assert.equal(erased.pieces.length, 0);
  assert.equal(erased.plan, "year");
  assert.equal(erased.faceId, true);
  const once = storage.saveLook(null, { id: "l" });
  assert.equal(storage.saveLook(once, { id: "l" }).length, 1);
  assert.equal(storage.saveLook([{ id: "l", outfit: "a.jpg" }], { id: "l", outfit: "b.jpg" })[0].outfit, "a.jpg");
  assert.equal(storage.saveLook([{ id: "l" }], { id: "l", outfit: "b.jpg" })[0].outfit, "b.jpg");
  assert.equal(storage.removeLook(null, "l").length, 0);
  assert.equal(storage.removeLook(once, "l").length, 0);
  assert.equal(storage.emptyData().schema, 1);
  assert.equal(storage.emptyData().remembered.length, 0);
  assert.equal(storage.emptyData().matchesLeft, null);
  assert.equal(storage.revise(storage.emptyData(), { matchesLeft: 0 }).matchesLeft, 0);
  assert.equal(storage.revise(storage.emptyData(), { matchesLeft: 2.9 }).matchesLeft, 2);
  assert.equal(storage.revise(storage.emptyData(), { matchesLeft: 4 }).matchesLeft, null);
  assert.equal(storage.revise(storage.emptyData(), { matchesLeft: -1 }).matchesLeft, null);
  assert.equal(storage.revise(storage.emptyData(), { matchesLeft: NaN }).matchesLeft, null);
  assert.equal(storage.eraseBox({ matchesLeft: 0, plan: "year", faceId: true }).matchesLeft, 0);
  assert.equal(storage.migrate({ pieces: [], matchesLeft: 1 }).data.matchesLeft, 1);
  assert.equal(erased.remembered.length, 0);
  const remembered = storage.migrate({
    pieces: [{ id: "a", photo: "a.jpg", name: "one two three four five six seven eight nine" }],
    remembered: [
      { key: "k", ids: ["a", "b", "c"], sentence: "Gold." },
      { key: "plain", ids: ["a"] },
      { key: "empty", ids: [] },
      { ids: ["a"] },
      null
    ]
  });
  assert.equal(remembered.data.pieces[0].line.split(" ").length, 8);
  assert.deepEqual(remembered.data.remembered[0].ids, ["a", "b"]);
  assert.equal(remembered.data.remembered[1].sentence, "");
  assert.equal(storage.remember(null, null).length, 0);
  assert.equal(storage.remember([{ key: "keep", ids: ["a"] }], null).length, 1);
  assert.equal(storage.remember(null, { key: "k", ids: ["a"] }).length, 1);
  assert.equal(storage.savedMatch({ remembered: [{ key: "k", ids: ["a"], sentence: "" }] }, "k"), null);
  const savedRow = storage.remember([], { key: "k", ids: ["a"], sentence: "Gold." });
  assert.equal(storage.remember(savedRow, { key: "k", ids: ["a"], sentence: "Silver." })[0].sentence, "Silver.");
  assert.equal(storage.savedMatch(null, "k"), null);
  assert.equal(storage.savedMatch(remembered.data, ""), null);
  assert.equal(storage.savedMatch(remembered.data, "k"), null);
  assert.equal(storage.savedMatch(remembered.data, "missing"), null);
  assert.equal(storage.savedMatch({ pieces: remembered.data.pieces }, "plain"), null);
  const one = storage.savedMatch({ pieces: remembered.data.pieces, remembered: savedRow }, "k");
  assert.equal(one.onePiece, true);
  assert.equal(one.onPhone, false);
  const two = storage.savedMatch({
    pieces: remembered.data.pieces.concat([piece("b")]),
    remembered: savedRow
  }, "k");
  assert.equal(two.onePiece, false);
  assert.equal(two.sentence, "Gold.");
});

test("a later tap keeps the rest of the box readable", () => {
  const box = storage.revise({
    plan: "year",
    disclosure: true,
    faceId: true,
    seenWelcome: true,
    pieces: [piece("a", { setWith: "b", category: "Hat" }), { id: "bare" }, piece("b", { setWith: "missing" }), piece("a", { name: "Second" })],
    looks: [
      { id: "l", savedOn: "2026-12-07", pieceIds: ["a", "gone"], title: "Red silk", outfit: "outfit.jpg" },
      { id: "l", savedOn: "2026-12-07", pieceIds: ["b"] },
      { id: "only", savedOn: "2026-12-07", pieceIds: ["gone"] }
    ],
    remembered: [
      { key: "k", ids: ["a", "b", "c"], sentence: "Gold." },
      { key: "k", ids: ["b"], sentence: "Later." }
    ]
  }, {});
  assert.equal(box.plan, "year");
  assert.equal(box.disclosure, true);
  assert.equal(box.faceId, true);
  assert.equal(box.seenWelcome, true);
  assert.equal(box.pieces.length, 2);
  assert.equal(box.pieces[0].name, "a");
  assert.equal(box.pieces[0].category, "Earrings");
  assert.equal(box.pieces[0].setWith, "b");
  assert.equal(box.pieces[1].setWith, "");
  assert.equal(box.looks.length, 1);
  assert.deepEqual(box.looks[0].pieceIds, ["a"]);
  assert.equal(box.looks[0].title, "a");
  assert.equal(box.looks[0].outfit, "outfit.jpg");
  const renamed = storage.revise(box, {
    pieces: box.pieces.map((item) => item.id === "a" ? Object.assign({}, item, { name: "Studs" }) : item)
  });
  assert.equal(renamed.pieces[0].name, "Studs");
  assert.equal(renamed.looks[0].title, "Studs");
  assert.deepEqual(box.remembered, [{ key: "k", ids: ["a", "b"], sentence: "Gold." }]);
  const kept = storage.revise(box, {
    pieces: [{ id: "x" }],
    looks: [{ id: "bad" }],
    remembered: [{ key: "lost" }],
    plan: "nope",
    disclosure: "yes",
    faceId: false,
    seenWelcome: false
  });
  assert.equal(kept.pieces.length, 2);
  assert.equal(kept.looks.length, 1);
  assert.equal(kept.remembered.length, 1);
  assert.equal(kept.plan, "year");
  assert.equal(kept.disclosure, false);
  assert.equal(kept.faceId, false);
  assert.equal(kept.seenWelcome, false);
  const cleared = storage.revise(kept, { plan: "month", pieces: [], looks: [], remembered: [] });
  assert.equal(cleared.plan, "month");
  assert.equal(cleared.pieces.length, 0);
  assert.equal(cleared.looks.length, 0);
  assert.equal(cleared.remembered.length, 0);
  const fresh = storage.revise(null, { seenWelcome: true, faceId: true, disclosure: true });
  assert.equal(fresh.seenWelcome, true);
  assert.equal(fresh.faceId, true);
  assert.equal(fresh.disclosure, true);
  assert.equal(fresh.plan, "");
  assert.equal(storage.revise([], { plan: "year" }).plan, "year");
  assert.equal(storage.revise({ plan: "year" }, {}).pieces.length, 0);
  const missing = storage.revise(box, { pieces: null, looks: null, remembered: null });
  assert.equal(missing.pieces.length, 2);
  assert.equal(missing.looks.length, 1);
  assert.equal(missing.remembered.length, 1);
  assert.equal(storage.revise(storage.emptyData(), {}).seenWelcome, false);
  assert.equal(storage.revise(storage.emptyData()).plan, "");
  const hash = "ab".repeat(32);
  assert.equal(hash.length, 64);
  assert.equal(storage.alreadyAdded(null, ""), false);
  assert.equal(storage.alreadyAdded(box.pieces, "short"), false);
  assert.equal(storage.alreadyAdded([{ source: hash }], hash), true);
  assert.equal(storage.alreadyAdded([null, { source: "no" }], hash), false);
  assert.equal(storage.alreadyAdded(null, hash), false);
  const shared = storage.normalizePiece(piece("group", { shared: true, source: hash }));
  assert.equal(shared.shared, true);
  assert.equal(shared.source, hash);
  const loose = storage.normalizePiece(piece("group", { shared: true, source: "not-a-hash" }));
  assert.equal(loose.shared, true);
  assert.equal(loose.source, "");
  const alone = storage.normalizePiece(piece("group"));
  assert.equal(alone.shared, false);
  assert.equal(alone.source, "");
  const keptGroup = storage.revise({ pieces: [piece("group", { shared: true, source: hash })] }, {});
  assert.equal(keptGroup.pieces[0].shared, true);
  assert.equal(keptGroup.pieces[0].source, hash);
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
  assert.equal(state.sheet, null);
  state = nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "search" }), { type: "sheet", name: "filters" });
  assert.equal(state.sheet, "filters");
  state = nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "suggestion" }), { type: "sheet", name: "swap" });
  assert.equal(state.sheet, "swap");
  assert.equal(nav.reduceNav(state, { type: "sheet", name: "filters" }).sheet, "swap");
  state = nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "offline" }), { type: "sheet", name: "swap" });
  assert.equal(state.sheet, "swap");
  state = nav.reduceNav(state, { type: "sheet", name: null });
  assert.equal(state.sheet, null);
  assert.equal(nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "camera" }), { type: "sheet", name: "filters" }).sheet, null);
  assert.equal(nav.reduceNav(nav.reduceNav(nav.initialNav(), { type: "go", screen: "box" }), { type: "sheet", name: "nope" }).sheet, null);
  assert.equal(nav.navigationHeld("", false), false);
  assert.equal(nav.navigationHeld("share", false), true);
  assert.equal(nav.navigationHeld("", true), true);
  state = nav.reduceNav(Object.assign({}, nav.initialNav(), { sheet: "filters" }), { type: "link", screen: "ghost" });
  assert.equal(state.screen, "loading");
  assert.equal(state.sheet, null);
  state = nav.reduceNav(nav.initialNav(), { type: "link", screen: "paywall" });
  assert.equal(state.screen, "paywall");
  assert.equal(nav.showTabs("box"), true);
  assert.equal(nav.showTabs("paywall"), false);
  assert.equal(nav.tabsVisible(null), false);
  assert.equal(nav.tabsVisible({ screen: "box", sheet: "filters" }), false);
  assert.equal(nav.tabsVisible({ screen: "box", sheet: null }), true);
  assert.equal(nav.tabsVisible({ screen: "piece", returnTo: "box" }), true);
  assert.equal(nav.tabsVisible({ screen: "piece", returnTo: "" }), true);
  assert.equal(nav.tabsVisible({ screen: "piece", returnTo: "history" }), false);
  assert.equal(nav.tabsVisible({ screen: "look", lookFrom: "looks" }), true);
  assert.equal(nav.tabsVisible({ screen: "look", lookFrom: "" }), true);
  assert.equal(nav.tabsVisible({ screen: "look", lookFrom: "suggestion" }), false);
  assert.equal(nav.tabsVisible({ screen: "settings" }), true);
  assert.equal(nav.pieceExit("history"), "history");
  assert.equal(nav.pieceExit("suggestion"), "suggestion");
  assert.equal(nav.pieceExit("offline"), "offline");
  assert.equal(nav.pieceExit("box"), "box");
  assert.equal(nav.pieceExit(""), "box");
  assert.deepEqual(nav.matchEntry({ count: 0, disclosure: true }), { screen: "add-choice", returnTo: "box" });
  assert.deepEqual(nav.matchEntry({ count: 0, disclosure: true, from: "looks" }), { screen: "add-choice", returnTo: "looks" });
  assert.equal(nav.matchEntry({ count: 2, disclosure: false }).screen, "disclosure");
  assert.equal(nav.matchEntry({ count: 2, disclosure: true }).screen, "outfit");
  const screens = ["welcome", "how", "camera", "denied", "outfit", "bad", "suggestion", "offline", "search", "piece", "waiting", "discard", "tip", "quality", "confirm", "storage", "delete-piece", "calendar", "look", "delete-look", "tips", "copy", "help", "erase1", "erase2", "lock"];
  screens.forEach((screen) => {
    const next = nav.dismissTo(Object.assign({}, nav.initialNav(), { screen }));
    assert.equal(typeof next, "string");
  });
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "add-choice" })), "box");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "add-choice", returnTo: "looks" })), "looks");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "outfit", returnTo: "looks" })), "looks");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "waiting", returnTo: "looks" })), "looks");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "camera", returnTo: "tip" })), "tip");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "camera", returnTo: "add-choice" })), "add-choice");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "camera", returnTo: "looks" })), "add-choice");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "camera", returnTo: "box" })), "add-choice");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "camera", returnTo: "table-tip" })), "table-tip");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "denied", returnTo: "box" })), "add-choice");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "denied", returnTo: "looks" })), "add-choice");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "look", lookFrom: "suggestion" })), "suggestion");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "look", lookFrom: "offline" })), "offline");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "look" })), "looks");
  state = nav.reduceNav(nav.initialNav(), { type: "go", screen: "look", lookFrom: "suggestion" });
  assert.equal(state.lookFrom, "suggestion");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "table-tip" })), "add-choice");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "tip" })), "add-choice");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "quality" })), "camera");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "formats" })), "camera");
  state = nav.reduceNav(nav.initialNav(), { type: "go", screen: "formats", formatFrom: "outfit" });
  assert.equal(state.formatFrom, "outfit");
  assert.equal(nav.dismissTo(state), "outfit");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "storage", returnTo: "edit" })), "edit");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "storage", returnTo: "table-found" })), "table-found");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "storage" })), "confirm");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "table-found" })), "discard");
  state = nav.reduceNav(Object.assign({}, nav.initialNav(), { screen: "table-found", returnTo: "box" }), { type: "dismiss" });
  assert.equal(state.screen, "discard");
  assert.equal(state.returnTo, "table-found");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "disclosure", returnTo: "" })), "box");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "edit", dirty: true })), "discard");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "edit", dirty: false })), "piece");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "set", returnTo: "" })), "confirm");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "set", returnTo: "history", afterSet: "edit" })), "edit");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "set", returnTo: "history", afterSet: "" })), "history");
  state = nav.reduceNav(nav.initialNav(), { type: "go", screen: "set", afterSet: "edit" });
  assert.equal(state.afterSet, "edit");
  assert.equal(state.returnTo, "box");
  state = nav.reduceNav(state, { type: "go", screen: "edit" });
  assert.equal(state.afterSet, "edit");
  state = nav.reduceNav(nav.initialNav(), { type: "go", screen: "add-choice", entry: "match" });
  assert.equal(state.entry, "match");
  state = nav.reduceNav(state, { type: "go", screen: "box" });
  assert.equal(state.entry, "");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "paywall", paywallFrom: "settings" })), "settings");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "paywall", paywallFrom: "match" })), "box");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "paywall", paywallFrom: "match", returnTo: "looks" })), "looks");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "paywall", paywallFrom: "box" })), "box");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "share", shareFrom: "" })), "suggestion");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "share", shareFrom: "look" })), "look");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "history" })), "settings");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "privacy", legalFrom: "" })), "settings");
  assert.equal(nav.dismissTo(Object.assign({}, nav.initialNav(), { screen: "terms", legalFrom: "paywall" })), "paywall");
  assert.equal(nav.linkScreen(""), "");
  assert.equal(nav.linkScreen("https://example.com/help"), "");
  assert.equal(nav.linkScreen("tray://%"), "");
  assert.equal(nav.linkScreen("tray://erase2"), "");
  assert.equal(nav.linkScreen("tray://Help?from=mail"), "help");
  assert.equal(nav.linkScreen("tray://box"), "box");
  state = nav.reduceNav(Object.assign({}, nav.initialNav(), { screen: "box", sheet: "filters" }), { type: "link", screen: nav.linkScreen("tray://help") });
  assert.equal(state.screen, "help");
  assert.equal(state.sheet, null);
});

test("a call is hashed, capped, and refused before the model is armed", async () => {
  const hex = (value) => crypto.createHash("sha256").update(value).digest("hex");
  assert.equal(contract.sha256(""), hex(""));
  assert.equal(contract.sha256("abc"), hex("abc"));
  assert.equal(contract.sha256("a".repeat(55)), hex("a".repeat(55)));
  assert.equal(contract.sha256("a".repeat(56)), hex("a".repeat(56)));
  assert.equal(contract.sha256("é你😀"), hex("é你😀"));
  assert.equal(contract.sha256(Uint8Array.from([97, 98, 99])), hex("abc"));
  assert.equal(contract.sha256(null), contract.sha256(""));
  assert.equal(contract.sha256("\uD800").length, 64);
  assert.equal(contract.sha256("\uD800A").length, 64);
  assert.equal(contract.cleanLine(null), "");
  assert.equal(contract.cleanLine("a|b\nc\r d"), "a b c d");
  assert.equal(contract.cleanLine("one two three four five six seven eight nine").split(" ").length, 8);
  const sets = [
    { id: "a", category: "Earrings", metal: "Gold", weight: "Everyday", line: "small|studs" },
    { id: "b", category: "Necklace", metal: "Gold", weight: "Statement", line: "short chain" }
  ];
  const bytes = Buffer.from("jpeg");
  assert.equal(contract.outfitKey(bytes, sets), contract.outfitKey(bytes, sets.slice().reverse()));
  assert.notEqual(contract.outfitKey(bytes, sets), contract.outfitKey(Buffer.from("other"), sets));
  assert.equal(contract.outfitKey(bytes, null), contract.outfitKey(bytes, []));
  assert.equal(contract.acceptMatch(["a"]).reason, "refunded");
  assert.equal(contract.describeRequestId(bytes), contract.sha256(bytes));
  assert.equal(contract.modelLines("warm", sets).split("\n")[0], "warm");
  assert.match(contract.modelLines("warm", [{ id: "a", category: "Earrings", metal: "Gold", weight: "Everyday", name: "Small gold studs", line: "small studs", note: "for a wedding" }]), /Small gold studs\|small studs\|for a wedding/);
  assert.equal(contract.modelLines("cool", null), "cool");
  assert.equal(contract.modelLines("hot", null), "neutral");
  const nine = Array.from({ length: 9 }, (_, index) => ({ id: String(index), category: "Ring", metal: "Gold", weight: "Everyday", line: "band" }));
  assert.equal(contract.modelLines("warm", nine).split("\n").length, 9);
  const now = 1700000000000;
  const day = 24 * 60 * 60 * 1000;
  assert.equal(contract.describeAllowed(null, now).stamps.length, 1);
  assert.equal(contract.describeAllowed([now - day - 1, now + 5], now).stamps.length, 1);
  assert.equal(contract.describeAllowed([now - day], now).stamps.length, 1);
  assert.equal(contract.describeAllowed(Array.from({ length: 40 }, () => now - 10), now).reason, "limited");
  assert.equal(contract.describeAllowed([now], "nope").ok, true);
  const one = { slot: 1, category: "Earrings", metal: "Gold", weight: "Everyday", line: "small studs" };
  assert.equal(contract.acceptDescribe("one", [one]).sets[0].line, "small studs");
  assert.equal(contract.acceptDescribe("one", [one, one]).reason, "empty");
  assert.equal(contract.acceptDescribe("one", [{ line: "   " }]).reason, "empty");
  assert.equal(contract.acceptDescribe("one", [null]).reason, "empty");
  assert.equal(contract.acceptDescribe("one", "nope").reason, "empty");
  const many = Array.from({ length: 13 }, (_, index) => ({ slot: "x", category: "Hat", metal: "Tin", weight: "Heavy", line: "bead " + index }));
  const all = contract.acceptDescribe("all", many);
  assert.equal(all.sets.length, 12);
  assert.equal(all.sets[0].category, "Earrings");
  assert.equal(all.sets[0].slot, 1);
  assert.equal(contract.acceptDescribe("all", []).reason, "empty");
  assert.equal(contract.acceptDescribe("nope", [one]).reason, "empty");
  assert.equal(contract.acceptDescribe("one", [{ slot: 4, category: "Ring", metal: "Silver", weight: "Delicate", line: "thin band" }]).sets[0].metal, "Silver");
  assert.deepEqual(contract.acceptMatch(["a"], sets).ids, ["a"]);
  assert.deepEqual(contract.acceptMatch(["a", "b"], sets).ids, ["a", "b"]);
  assert.equal(contract.acceptMatch(["a", "a"], sets).reason, "refunded");
  assert.equal(contract.acceptMatch(["b", "c"], [{ id: "b", category: "Earrings" }, { id: "c", category: "Earrings" }]).reason, "refunded");
  assert.equal(contract.acceptMatch(["a", "z"], sets).reason, "refunded");
  assert.equal(contract.acceptMatch(["a", "b", "c"], sets).reason, "refunded");
  assert.equal(contract.acceptMatch(null, sets).reason, "refunded");
  assert.equal(contract.acceptMatch(["a"], [null, { id: "" }, { id: "a", category: "Earrings" }]).ok, true);
  assert.equal(contract.gate(null).reason, "unproven");
  assert.equal(contract.gate({ attested: false, row: { status: "done", ids: ["a"] } }).reason, "unproven");
  const reused = contract.gate({ attested: true, row: { status: "done", sets: [one], ids: ["a"], left: 2 } });
  assert.equal(reused.reused, true);
  assert.equal(reused.left, 2);
  assert.equal(contract.gate({ attested: true, row: { status: "reserved" } }).reason, "reserved");
  assert.equal(contract.gate({ attested: true, row: { status: "refunded", reason: "empty" } }).reason, "empty");
  assert.equal(contract.gate({ attested: true, row: { status: "refunded" } }).reason, "refunded");
  assert.equal(contract.gate({ attested: true, row: { status: "other" }, imageCount: 2, byteLength: 10, kind: "describe" }).reason, "too-large");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 0, kind: "describe" }).reason, "too-large");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: "10", kind: "describe" }).reason, "too-large");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: contract.MAX_BODY + 1, kind: "describe" }).reason, "too-large");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "describe", stamps: Array.from({ length: 40 }, () => now - 10), now }).reason, "limited");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "describe", now, armed: false }).reason, "unproven");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "describe", now, armed: true }).callModel, true);
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "nope" }).reason, "unproven");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match" }).reason, "limited");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match", sets: [] }).reason, "limited");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match", sets: nine }).reason, "limited");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match", sets: sets.slice(0, 1) }).reason, "unproven");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match", sets: sets.slice(0, 1), apple: { freeLeft: 0 } }).reason, "denied");
  assert.equal(contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match", sets: sets.slice(0, 1), apple: { plan: "year" }, armed: false }).reason, "unproven");
  const reserved = contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match", sets: sets.slice(0, 1), apple: { freeLeft: 2 }, armed: true, requestId: "r" });
  assert.equal(reserved.row.status, "reserved");
  assert.equal(reserved.row.freeLeft, 2);
  const paid = contract.gate({ attested: true, imageCount: 1, byteLength: 10, kind: "match", sets, apple: { plan: "month", freeLeft: 0 }, armed: true });
  assert.equal(paid.reserve, false);
  assert.equal(paid.callModel, true);
  const base = { attested: true, armed: true, imageCount: 1, byteLength: 10, now };
  let calls = 0;
  const skipped = await contract.run();
  assert.equal(skipped.reason, "unproven");
  const blocked = await contract.run({ attested: false, vertex: async () => { calls += 1; } });
  assert.equal(blocked.reason, "unproven");
  assert.equal(calls, 0);
  const described = await contract.run(Object.assign({}, base, { kind: "describe", mode: "one", vertex: async () => ({ sets: [one] }) }));
  assert.equal(described.sets[0].line, "small studs");
  const group = await contract.run(Object.assign({}, base, { kind: "describe", mode: "all", vertex: async () => ({ sets: [one, { line: "short chain", category: "Necklace", metal: "Gold", weight: "Everyday", slot: 2 }] }) }));
  assert.equal(group.sets.length, 2);
  const blank = await contract.run(Object.assign({}, base, { kind: "describe", mode: "one", vertex: async () => null }));
  assert.equal(blank.reason, "empty");
  const broke = await contract.run(Object.assign({}, base, { kind: "describe", mode: "one", vertex: async () => { throw new Error("down"); } }));
  assert.equal(broke.reason, "empty");
  assert.equal(broke.row.reason, "empty");
  const matched = await contract.run(Object.assign({}, base, { kind: "match", sets: sets.slice(0, 1), apple: { freeLeft: 2 }, vertex: async () => ({ ids: ["a"] }) }));
  assert.equal(matched.left, 1);
  assert.equal(matched.writeBits, true);
  const bad = await contract.run(Object.assign({}, base, { kind: "match", sets, apple: { freeLeft: 1 }, vertex: async () => ({ ids: ["missing"] }) }));
  assert.equal(bad.refund, true);
  const year = await contract.run(Object.assign({}, base, { kind: "match", sets, apple: { plan: "year" }, vertex: async () => ({ ids: ["a", "b"], line: "Gold with this open neck and these studs today please extra" }) }));
  assert.equal(year.left, undefined);
  assert.equal(year.writeBits, false);
  assert.equal(year.line, "Gold with this open neck and these studs");
  const month = await contract.run(Object.assign({}, base, { kind: "match", sets, apple: { plan: "month" }, vertex: async () => ({ ids: ["a"] }) }));
  assert.equal(month.ok, true);
  assert.equal(month.line, undefined);
  const yearDown = await contract.run(Object.assign({}, base, { kind: "match", sets, apple: { plan: "year" }, vertex: async () => { throw new Error("down"); } }));
  assert.equal(yearDown.refund, false);
  const freeDown = await contract.run(Object.assign({}, base, { kind: "match", sets: sets.slice(0, 1), apple: { freeLeft: 3 }, vertex: async () => { throw new Error("down"); } }));
  assert.equal(freeDown.refund, true);
  assert.equal(contract.finishMatch(["a"], sets, null).writeBits, false);
  assert.equal(contract.finishMatch(["a"], sets, { reserve: true, row: { freeLeft: 1 } }).left, 0);
  assert.equal(contract.finishMatch(["a"], sets, { reserve: true, row: { freeLeft: 2.9 } }).left, 1);
  assert.equal(contract.finishMatch(["a"], sets, { reserve: true, row: { freeLeft: 0 } }).left, 0);
  assert.equal(contract.finishMatch(["a"], sets, { reserve: true, row: {} }).left, 0);
  assert.equal(contract.finishDescribe("one", [{ line: "" }]).reason, "empty");
  let heldCalls = 0;
  const stopped = await contract.run(Object.assign({}, base, {
    kind: "match",
    sets: sets.slice(0, 1),
    apple: { freeLeft: 2 },
    hold: async () => ({ ok: false, reason: "reserved", callModel: false }),
    vertex: async () => { heldCalls += 1; return { ids: ["a"] }; }
  }));
  assert.equal(stopped.reason, "reserved");
  assert.equal(heldCalls, 0);
  const passed = await contract.run(Object.assign({}, base, {
    kind: "match",
    sets: sets.slice(0, 1),
    apple: { freeLeft: 2 },
    hold: async () => null,
    vertex: async () => { heldCalls += 1; return { ids: ["a"] }; }
  }));
  assert.equal(passed.left, 1);
  assert.equal(heldCalls, 1);
  const locked = await contract.run(Object.assign({}, base, {
    kind: "match",
    sets: sets.slice(0, 1),
    apple: { freeLeft: 2 },
    hold: async () => { throw new Error("down"); },
    vertex: async () => { heldCalls += 1; return { ids: ["a"] }; }
  }));
  assert.equal(locked.reason, "unproven");
  assert.equal(heldCalls, 1);
});

test("the cloud entry stays unproven until Apple proves the install", async () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/logic/contract.js"), "utf8");
  const copy = fs.readFileSync(path.join(__dirname, "../function/contract.js"), "utf8");
  assert.equal(copy, source);
  const entry = require("../function");
  assert.equal(entry.proven(), false);
  assert.equal(entry.askApple(), null);
  assert.equal(entry.oneHeader("match, match"), "match");
  assert.equal(entry.oneHeader(["Match"]), "match");
  assert.equal(entry.oneHeader(""), "");
  assert.equal(entry.oneHeader(null), "");
  let body = null;
  const res = {
    status(code) {
      assert.equal(code, 200);
      return this;
    },
    json(payload) { body = payload; }
  };
  const photo = Buffer.from("0123456789");
  const held = {
    headers: { "content-type": "image/jpeg", "x-tray-kind": "describe", "x-tray-sets": "not-json" },
    rawBody: photo
  };
  await entry.tray(held, res);
  assert.deepEqual(body, { ok: false, reason: "unproven" });
  assert.equal(held.rawBody, null);
  assert.equal(held.body, null);
  assert.equal(photo[0], 0);
  await entry.tray({ headers: { "content-length": String(400 * 1024 + 1) } }, res);
  assert.equal(body.reason, "too-large");
  const small = Uint8Array.from([1, 2, 3]);
  const copied = { headers: { "content-type": "image/jpeg", "x-tray-sets": "[{\"id\":\"a\"}]" }, body: small };
  await entry.tray(copied, res);
  assert.equal(body.reason, "unproven");
  assert.equal(copied.body, null);
  assert.equal(small[0], 0);
  await entry.tray(null, res);
  assert.equal(body.reason, "unproven");
  const apple = require("../function/apple");
  assert.equal(apple.askApple("user"), null);
  assert.equal(await apple.explainInstall({}), "missing");
  assert.equal(await apple.confirmInstall({}), false);
  assert.equal(await apple.confirmInstall({ "x-tray-assertion": "a", "x-tray-key-id": "b" }), false);
  assert.equal(await apple.writeDeviceBits("token", 1), false);
  const previousFetch = global.fetch;
  const previousSecret = process.env.REVENUECAT_SECRET;
  try {
    process.env.APPLE_TEAM_ID = "TEAM";
    process.env.APPLE_BUNDLE_ID = "app.tray.jewelry";
    assert.equal(await apple.confirmInstall({ "x-tray-assertion": "a", "x-tray-key-id": "b" }), false);
    process.env.REVENUECAT_SECRET = "test-secret";
    global.fetch = async () => ({
      ok: true,
      json: async () => ({ subscriber: { entitlements: { tray_pro: { product_identifier: "tray.stylist.yearly", expires_date: "2999-01-01T00:00:00Z" } } } })
    });
    assert.deepEqual(await apple.askApple("anon"), { plan: "year" });
    global.fetch = async () => ({
      ok: true,
      json: async () => ({ subscriber: { entitlements: { tray_pro: { product_identifier: "tray.stylist.monthly:monthly", expires_date: "2999-01-01T00:00:00Z" } } } })
    });
    assert.deepEqual(await apple.askApple("anon"), { plan: "month" });
    global.fetch = async () => ({ ok: false, json: async () => ({}) });
    assert.equal(await apple.askApple("anon"), null);
    global.fetch = async () => ({
      ok: true,
      json: async () => ({ subscriber: { entitlements: { tray_pro: { product_identifier: "tray.stylist.yearly", expires_date: "2000-01-01T00:00:00Z" } } } })
    });
    assert.equal(await apple.askApple("anon"), null);
    global.fetch = async () => ({ ok: true, json: async () => ({ subscriber: { entitlements: {} } }) });
    assert.equal(await apple.askApple("anon"), null);
    global.fetch = async () => ({
      ok: true,
      json: async () => ({ subscriber: { entitlements: { tray_pro: { product_identifier: "other" } } } })
    });
    assert.equal(await apple.askApple("anon"), null);
    global.fetch = async () => ({
      ok: true,
      json: async () => ({ subscriber: { entitlements: { choose: { product_identifier: "tray.stylist.monthly", expires_date: "2999-01-01T00:00:00Z" } } } })
    });
    assert.equal(await apple.askApple("anon"), null);
    const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    process.env.APPLE_KEY_ID = "KEY";
    process.env.APPLE_DEVICECHECK_KEY = privateKey.export({ type: "pkcs8", format: "pem" });
    const bits = (body, ok = true) => ({ ok, text: async () => (typeof body === "string" ? body : JSON.stringify(body)) });
    global.fetch = async () => bits({});
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 3 });
    global.fetch = async () => bits("Failed to find bit state");
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 3 });
    global.fetch = async () => bits("Bit State Not Found");
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 3 });
    global.fetch = async () => bits("nope");
    assert.equal(await apple.readDeviceBits("token"), null);
    global.fetch = async () => bits({ bit0: true, bit1: false });
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 2 });
    global.fetch = async () => bits({ bit0: false, bit1: true });
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 1 });
    global.fetch = async () => bits({ bit0: true, bit1: true });
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 0 });
    global.fetch = async () => bits({}, false);
    assert.equal(await apple.readDeviceBits("token"), null);
    assert.equal(await apple.readDeviceBits(""), null);
    global.fetch = async () => ({ ok: true, text: async () => { throw new Error("down"); } });
    assert.equal(await apple.readDeviceBits("token"), null);
    global.fetch = async () => ({ ok: true, status: 200, text: async () => "  " });
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 3 });
    global.fetch = async () => ({ ok: false, status: 400, text: async () => "Failed to find bit state" });
    assert.deepEqual(await apple.readDeviceBits("token"), { freeLeft: 3 });
    let posted = "";
    global.fetch = async (_url, options) => {
      posted = JSON.parse(options.body).device_token;
      return { ok: false, status: 400, text: async () => "Missing or incorrectly formatted device token payload" };
    };
    assert.equal(await apple.readDeviceBits("ab cd/ef"), null);
    assert.equal(posted, "ab+cd/ef");
    global.fetch = async (_url, options) => {
      posted = JSON.parse(options.body).device_token;
      return { ok: true, status: 200, text: async () => "Failed to find bit state" };
    };
    const counted = await apple.readDeviceBits("ab cd");
    assert.equal(posted, "ab+cd");
    assert.deepEqual(counted, { freeLeft: 3 });
    const opened = await contract.run({
      attested: true,
      armed: true,
      imageCount: 1,
      byteLength: 20,
      now: Date.now(),
      kind: "match",
      requestId: "match-1",
      sets: [{ id: "a", category: "Earrings", metal: "Gold", weight: "Everyday", line: "small studs" }],
      apple: counted,
      hold: async () => null,
      vertex: async (input) => {
        assert.equal(input.kind, "match");
        return { ids: ["a"] };
      }
    });
    assert.equal(opened.ok, true);
    assert.deepEqual(opened.ids, ["a"]);
    assert.equal(opened.left, 2);
    assert.equal(await apple.writeDeviceBits("token", 1), true);
    assert.equal(await apple.writeDeviceBits("token", 0), true);
    assert.equal(await apple.writeDeviceBits("token", 3), true);
    assert.equal(await apple.writeDeviceBits("", 2), false);
    global.fetch = async () => { throw new Error("down"); };
    assert.equal(await apple.writeDeviceBits("token", "nope"), false);
  } finally {
    if (previousSecret == null) delete process.env.REVENUECAT_SECRET;
    else process.env.REVENUECAT_SECRET = previousSecret;
    delete process.env.APPLE_TEAM_ID;
    delete process.env.APPLE_BUNDLE_ID;
    delete process.env.APPLE_KEY_ID;
    delete process.env.APPLE_DEVICECHECK_KEY;
    global.fetch = previousFetch;
  }
});

test("a signed proof opens the gate and a replay does not", async () => {
  const apple = require("../function/apple");
  const entry = require("../function");
  function cborText(value) {
    const bytes = Buffer.from(value);
    return Buffer.concat([Buffer.from([0x60 + bytes.length]), bytes]);
  }
  function cborBytes(bytes) {
    if (bytes.length < 24) return Buffer.concat([Buffer.from([0x40 + bytes.length]), bytes]);
    return Buffer.concat([Buffer.from([0x58, bytes.length]), bytes]);
  }
  function cborMap(pairs) {
    const parts = [Buffer.from([0xa0 + pairs.length])];
    pairs.forEach(([key, value]) => {
      parts.push(cborText(key));
      parts.push(value);
    });
    return Buffer.concat(parts);
  }
  const nonce = Buffer.alloc(32, 7);
  const packed = Buffer.concat([
    Buffer.from("06092a864886f763640802", "hex"),
    Buffer.from([0x04, 0x22]),
    Buffer.from([0x04, 0x20]),
    nonce
  ]);
  const sequence = Buffer.concat([
    Buffer.from([0x30, 0x24]),
    Buffer.from([0xa1, 0x22]),
    Buffer.from([0x04, 0x20]),
    nonce
  ]);
  const wrapped = Buffer.concat([
    Buffer.from("06092a864886f763640802", "hex"),
    Buffer.from([0x04, sequence.length]),
    sequence
  ]);
  const direct = Buffer.concat([
    Buffer.from("06092a864886f763640802", "hex"),
    Buffer.from([0x04, 0x24]),
    Buffer.from([0x30, 0x22]),
    Buffer.from([0xa1, 0x20]),
    nonce
  ]);
  assert.equal(apple.certificateNonce(packed).equals(nonce), true);
  assert.equal(apple.certificateNonce(wrapped).equals(nonce), true);
  assert.equal(apple.certificateNonce(direct).equals(nonce), true);
  assert.equal(apple.certificateNonce(Buffer.from("nope")), null);
  assert.equal(entry.proven(), false);
  assert.equal(entry.proven(false), false);
  assert.equal(entry.proven(true), true);
  const source = fs.readFileSync(path.join(__dirname, "../function/index.js"), "utf8");
  assert.match(source, /explainInstall\(headers\)/);
  assert.match(source, /proven\(proof === "ok"\)/);
  assert.match(source, /readDeviceBits\(Array\.isArray\(deviceHeader\) \? deviceHeader\[0\] : deviceHeader\)/);
  assert.match(source, /headers\["x-tray-device"\]/);
  assert.match(source, /hold: holdReservation/);
  assert.match(source, /x-tray-reason/);
  assert.match(source, /photoField\(data\)/);
  assert.match(source, /collection\("allowance"\)\.doc\(docId\(identity\)\)/);
  assert.equal(apple.docId("a/b+c=").indexOf("/"), -1);
  assert.doesNotMatch(source, /@google-cloud\/storage/);
  const fresh = entry.reservationWrite(null, 2);
  assert.equal(fresh.write, true);
  assert.equal(fresh.row.status, "reserved");
  assert.equal(fresh.row.left, 2);
  assert.equal(fresh.row.image, undefined);
  const stripped = entry.reservationWrite({ status: "done", ids: ["a"], sets: [], left: 1, image: Buffer.from([1, 2, 3]) }, 2);
  assert.equal(stripped.write, true);
  assert.equal(stripped.prior.image, undefined);
  assert.equal(stripped.row.image, undefined);
  assert.deepEqual(stripped.row.ids, ["a"]);
  assert.equal(entry.reservationWrite({ status: "reserved", ids: [], sets: [], left: 2 }, 2).write, false);
  assert.equal(entry.reservationWrite({ status: "refunded", reason: "refunded" }, 0).prior.reason, "refunded");
  assert.equal(entry.reservationWrite({ status: "other" }, "nope").prior, null);
  assert.equal(entry.reservationWrite(null, "nope").row.left, null);
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const requestId = "photo-1";
  const rp = crypto.createHash("sha256").update("TEAM.app.tray.jewelry").digest();
  const counter = Buffer.alloc(4);
  counter.writeUInt32BE(1);
  const auth = Buffer.concat([rp, Buffer.from([0x05]), counter]);
  const client = crypto.createHash("sha256").update(requestId).digest();
  const signed = crypto.createHash("sha256").update(Buffer.concat([auth, client])).digest();
  const signature = crypto.sign("sha256", signed, { key: privateKey, dsaEncoding: "ieee-p1363" });
  const broken = Buffer.from(signature);
  broken[0] ^= 1;
  const headersFor = (sig, id) => ({
    "x-tray-assertion": cborMap([["signature", cborBytes(sig)], ["authenticatorData", cborBytes(auth)]]).toString("base64"),
    "x-tray-key-id": "test-key",
    "x-tray-request-id": id
  });
  apple.resetAttest();
  for (let i = 0; i < 33; i += 1) apple.noteKey("cache-" + i, "pem", 0);
  assert.equal(apple.cacheSize(), 32);
  assert.equal(apple.hasKey("cache-0"), false);
  assert.equal(apple.hasKey("cache-32"), true);
  apple.resetAttest();
  apple.useMemoryStore();
  apple.noteKey("test-key", publicKey.export({ type: "spki", format: "pem" }), 0);
  process.env.APPLE_TEAM_ID = "TEAM";
  process.env.APPLE_BUNDLE_ID = "app.tray.jewelry";
  try {
    assert.equal(await apple.confirmInstall(headersFor(broken, requestId)), false);
    assert.equal(await apple.confirmInstall(headersFor(signature, "other-photo")), false);
    assert.equal(await apple.confirmInstall(headersFor(signature, requestId)), true);
    assert.equal(await apple.confirmInstall(headersFor(signature, requestId)), false);
    const deviceCounter = Buffer.alloc(4);
    deviceCounter.writeUInt32BE(1);
    const deviceAuth = Buffer.concat([rp, Buffer.from([0x45]), deviceCounter]);
    const deviceId = "photo-device";
    const deviceClient = crypto.createHash("sha256").update(deviceId).digest();
    const deviceNonce = crypto.createHash("sha256").update(Buffer.concat([deviceAuth, deviceClient])).digest();
    const deviceSig = crypto.sign("sha256", deviceNonce, { key: privateKey, dsaEncoding: "ieee-p1363" });
    apple.noteKey("device-key", publicKey.export({ type: "spki", format: "pem" }), 0);
    const deviceHeaders = {
      "x-tray-assertion": cborMap([["signature", cborBytes(deviceSig)], ["authenticatorData", cborBytes(deviceAuth)]]).toString("base64"),
      "x-tray-key-id": "device-key",
      "x-tray-request-id": deviceId
    };
    assert.equal(deviceAuth.length, 37);
    assert.equal(await apple.explainInstall(deviceHeaders), "ok");
    const derCounter = Buffer.alloc(4);
    derCounter.writeUInt32BE(1);
    const derAuth = Buffer.concat([rp, Buffer.from([0x05]), derCounter]);
    const derId = "photo-der";
    const derClient = crypto.createHash("sha256").update(derId).digest();
    const derNonce = crypto.createHash("sha256").update(Buffer.concat([derAuth, derClient])).digest();
    const derSig = crypto.sign("sha256", derNonce, privateKey);
    apple.noteKey("der-key", publicKey.export({ type: "spki", format: "pem" }), 0);
    assert.equal(derSig[0], 0x30);
    assert.equal(await apple.confirmInstall({
      "x-tray-assertion": cborMap([["signature", cborBytes(derSig)], ["authenticatorData", cborBytes(derAuth)]]).toString("base64"),
      "x-tray-key-id": "der-key",
      "x-tray-request-id": derId
    }), true);
  } finally {
    apple.resetAttest();
    delete process.env.APPLE_TEAM_ID;
    delete process.env.APPLE_BUNDLE_ID;
  }
});

test("the phone posts the fitted jpeg once and retries a reserved call with the same id", async () => {
  const call = require("../src/io/call");
  const callSource = fs.readFileSync(path.join(__dirname, "../src/io/call.js"), "utf8");
  assert.match(callSource, /FileSystemSessionType\.FOREGROUND/);
  assert.equal(call.encode64(Buffer.from([255, 216, 255])), Buffer.from([255, 216, 255]).toString("base64"));
  const savedBuffer = global.Buffer;
  try {
    global.Buffer = undefined;
    assert.equal(call.encode64(Uint8Array.from([255, 216, 255, 1])), savedBuffer.from([255, 216, 255, 1]).toString("base64"));
    assert.equal(call.encode64(null), "");
  } finally {
    global.Buffer = savedBuffer;
  }
  const previous = global.fetch;
  const seen = [];
  global.fetch = async (url, options) => {
    seen.push({ url, kind: options.headers["x-tray-kind"], id: options.headers["x-tray-request-id"], bytes: options.body.length, sets: options.headers["x-tray-sets"] });
    return {
      json: async () => ({ ok: false, reason: seen.length === 1 ? "reserved" : "unproven" })
    };
  };
  try {
    const answer = await call.sendCall({ kind: "match", bytes: Buffer.from("jpeg"), sets: [{ id: "a", photo: "file://piece.jpg", category: "Earrings", line: "studs" }], tone: "warm" });
    assert.equal(answer.reason, "unproven");
    assert.equal(seen.length, 2);
    assert.equal(seen[0].sets.includes("photo"), false);
    assert.equal(seen[0].sets.includes("studs"), true);
    assert.equal(seen[0].url, call.CALL_URL);
    assert.equal(seen[0].kind, "match");
    assert.equal(seen[0].bytes, 4);
    assert.equal(seen[1].id, seen[0].id);
    global.fetch = async () => ({
      headers: { get: (name) => (name === "x-tray-reason" ? "denied" : "") },
      text: async () => ""
    });
    assert.equal((await call.sendCall({ kind: "match", bytes: Buffer.from("jpeg"), sets: [{ id: "a" }] })).reason, "denied");
    global.fetch = async () => ({ text: async () => "{\"ok\":false,\"reason\":\"denied\"}" });
    assert.equal((await call.sendCall({ kind: "match", bytes: Buffer.from("jpeg"), sets: [{ id: "a" }] })).reason, "denied");
    assert.equal(call.headerReason({ "X-Tray-Reason": "Denied" }), "denied");
    assert.equal(call.headerReason(null), "");
    global.fetch = async () => { throw new Error("down"); };
    assert.equal((await call.sendCall({ kind: "describe", bytes: Buffer.from("jpeg") })).reason, "unproven");
    assert.equal((await call.sendCall({ kind: "describe", bytes: null })).reason, "unproven");
  } finally {
    global.fetch = previous;
  }
});

test("a returned answer is kept only when it names a set or a piece", () => {
  assert.equal(answer.describedPiece(null), null);
  assert.equal(answer.describedPiece("studs"), null);
  assert.equal(answer.describedPiece({ line: "   " }), null);
  assert.equal(answer.describedPiece({}), null);
  assert.deepEqual(answer.describedPiece({ line: "Small gold studs", category: "Earrings", metal: "Gold", weight: "Everyday" }), {
    name: "Small gold studs",
    line: "Small gold studs",
    category: "Earrings",
    metal: "Gold",
    weight: "Everyday"
  });
  assert.equal(answer.describedPiece({ line: "Temple jhumkas", category: "Other", metal: "Brass", weight: "Heavy" }).category, "Earrings");
  assert.deepEqual(answer.readAnswer(null), { ok: false, reason: "unproven", sets: null, ids: null, left: null, line: null });
  assert.equal(answer.readAnswer({ ok: true, ids: ["a"], line: "Gold with this open neck." }).line, "Gold with this open neck.");
  assert.equal(answer.readAnswer({ ok: true, ids: ["a"], line: "The server chose these." }).line, "");
  assert.equal(answer.readAnswer({ ok: false }).reason, "unproven");
  assert.equal(answer.readAnswer({ ok: false, reason: "denied" }).reason, "denied");
  assert.equal(answer.readAnswer({ ok: true, sets: [] }).ok, true);
  const ids = answer.readAnswer({ ok: true, ids: [1, 2, 3], left: 2 });
  assert.deepEqual(ids.ids, ["1", "2"]);
  assert.equal(ids.left, 2);
  assert.equal(answer.readAnswer({ ok: true }).ok, false);
  assert.equal(answer.readAnswer({ ok: true, ids: ["a"], left: "2" }).left, null);
});

test("the iPhone app is valid JavaScript", () => {
  const parser = require("@babel/parser");
  const source = fs.readFileSync(path.join(__dirname, "..", "App.js"), "utf8");
  const parsed = parser.parse(source, { sourceType: "unambiguous", plugins: ["jsx"] });
  assert.equal(parsed.type, "File");
  ["TRAY", "BEFORE A MATCH", "CAMERA", "CHECK", "OUTFIT", "None yet", "Note ·", "Save a copy", "The outfit", "Reading this photo."].forEach((line) => {
    assert.equal(source.includes(line), true, line);
  });
  assert.match(source, /describeCombo\(picked, tone\)/);
  assert.match(source, /describeCombo\(shown\.alt, draft && draft\.tone\)/);
  assert.match(source, /size="large"/);
  assert.match(source, /PHRASES\.nameEach/);
  assert.match(source, /PHRASES\.alreadyThere/);
  assert.match(source, /discardBack\.current = "table-found"/);
  assert.match(source, /shared: true/);
  assert.match(source, /welcome-pieces\.mp4/);
  assert.match(source, /contentFit="contain"/);
  assert.equal(/contentFit="cover"/.test(source), false);
  const holdPhoto = source.slice(source.indexOf("async function holdPhoto"), source.indexOf("function onCameraReady"));
  assert.equal(holdPhoto.includes("setReading(true)"), false);
  const pickPhoto = source.slice(source.indexOf("async function pickPhoto"), source.indexOf("async function beginChoice"));
  assert.ok(pickPhoto.indexOf("chosenUri") < pickPhoto.indexOf("setReading(true)"));
  assert.ok(pickPhoto.indexOf("setReading(true)") < pickPhoto.indexOf("setTimeout(resolve, 32)"));
  assert.ok(pickPhoto.indexOf("setTimeout(resolve, 32)") < pickPhoto.indexOf("acceptPhoto"));
  const takeFrame = source.slice(source.indexOf("async function takeFrame"), source.indexOf("async function pickPhoto"));
  assert.ok(takeFrame.indexOf("chosenUri(false)") < takeFrame.indexOf("setReading(true)"));
  assert.ok(takeFrame.indexOf("setReading(true)") < takeFrame.indexOf("setTimeout(resolve, 32)"));
  const chosen = source.slice(source.indexOf("async function chosenUri"), source.indexOf("async function holdPhoto"));
  assert.equal(chosen.includes("base64: true"), false);
  assert.equal(chosen.includes("readyJpeg"), false);
  assert.equal(source.includes('reading && nav.screen !== "outfit"'), false);
  const acceptPhoto = source.slice(source.indexOf("async function acceptPhoto"), source.indexOf("function openCamera"));
  assert.ok(acceptPhoto.indexOf('screen: "waiting"') < acceptPhoto.indexOf("fitJpeg"));
  assert.ok(acceptPhoto.indexOf("setReading(false)") < acceptPhoto.indexOf('screen: "waiting"'));
  assert.match(source, /Match needs a piece first/);
  assert.match(source, />Search</);
  assert.equal(source.includes("⌕"), false);
  assert.match(source, /Hide details/);
  assert.equal(WAITING.length >= 15, true);
  assert.deepEqual(WAITING, [
    "Looking at the outfit and a few pieces.",
    "The color, the neckline, and what you already own.",
    "One piece, or two that belong together.",
    "Stay on this screen. The choice appears here.",
    "The neckline decides how much it can hold.",
    "A quiet piece when the day is simple.",
    "A stronger piece when the outfit asks for it.",
    "Earrings first. Then the neck, if it is open.",
    "Only pieces you have already saved.",
    "Two pieces only when they are different kinds.",
    "A small pair can be enough.",
    "The cloth and the light choose with you.",
    "This screen stays until the choice is ready.",
    "Nothing is saved until you keep the look.",
    "The pieces for this outfit are next."
  ]);
  assert.match(source, /setWaitLine\(\(current\) => \(current \+ 1\) % WAITING\.length\)/);
  assert.match(source, /toLowerCase\(\) === "denied"/);
  assert.match(source, /screen: "paywall", paywallFrom: "match", fromApp: true/);
  assert.match(source, /WAITING\[waitLine\]/);
  assert.match(source, /Tray uses the outfit and leaves your face out/);
  assert.equal(PHRASES.nothingSent, "This photo stayed on this iPhone.");
  const prohibited = [
    "You may not add a pornographic image, a sexually explicit image, or any image related to pornography. This is strictly prohibited.",
    "You are responsible for every photo you add. The owner of Tray is not responsible for a prohibited photo, or for any claim that arises from one."
  ];
  [source, fs.readFileSync(path.join(__dirname, "../docs/terms.html"), "utf8"), fs.readFileSync(path.join(__dirname, "../docs/app.js"), "utf8")].forEach((file) => {
    prohibited.forEach((line) => assert.ok(file.includes(line), line));
  });
  assert.match(source, /releaseBytes\(fitted\)/);
  assert.match(source, /function presentNative/);
  assert.match(source, /afterPrompt\(asked, access\)/);
  assert.match(source, /prepare\(false\)/);
  assert.equal(source.includes("prepare(true)"), false);
  const appConfig = JSON.parse(fs.readFileSync(path.join(__dirname, "../app.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
  const plugins = appConfig.expo.plugins.map((item) => Array.isArray(item) ? item[0] : item);
  ["expo-secure-store", "expo-image-picker", "expo-local-authentication", "expo-camera", "expo-sharing", "expo-file-system", "expo-status-bar", "expo-updates", "expo-video"].forEach((name) => {
    assert.equal(plugins.includes(name), true, name);
    assert.ok(pkg.dependencies[name]);
  });
  ["expo", "expo-application", "expo-print", "react-native-purchases", "react-native-gesture-handler", "react-native-screens", "react-native-safe-area-context"].forEach((name) => {
    assert.ok(pkg.dependencies[name], name);
  });
  assert.equal(plugins.includes("expo-print"), false);
  assert.equal(plugins.includes("expo-application"), false);
  assert.equal(plugins.includes("./modules/tray-attest/app.plugin.js"), true);
  assert.equal(appConfig.expo.updates.enabled, true);
  assert.match(source, /welcomeFrame\(width\)/);
  assert.match(source, /exampleFrame\(width, inset\)/);
  assert.equal(source.includes("options.base64 = true"), false);
  assert.match(source, /label="Choose Photo"/);
  assert.match(source, /onCameraReady/);
  assert.match(source, /setPreviewReady\(false\)/);
  assert.match(source, /requestCameraPermissionsAsync/);
  assert.match(source, /zIndex: 20/);
  assert.match(source, /readyJpeg\(/);
  assert.match(source, /photoFileKind\(asset\)/);
  assert.match(source, /PHRASES\.photoFormats/);
  assert.match(source, /fontSize: 13/);
  assert.match(source, /pointerEvents="none"/);
  assert.equal(source.includes('pictureSize="1280x720"'), false);
  assert.equal(source.includes('label="Photos"'), false);
  assert.match(source, /modes\.Compatible/);
  assert.equal(source.includes("tray-pick-"), false);
  assert.equal(source.includes("encode64(bytes)"), false);
  assert.match(source, /Proof assertion/);
  assert.match(source, /showFault\(missed \? \(report && report\.detail\)/);
  assert.match(fs.readFileSync(path.join(__dirname, "../src/logic/frame.js"), "utf8"), /installBuffer\(\)/);
  assert.match(fs.readFileSync(path.join(__dirname, "../index.js"), "utf8"), /installBuffer\(\)/);
  const attest = fs.readFileSync(path.join(__dirname, "../modules/tray-attest/index.js"), "utf8");
  assert.match(attest, /async function proof\(requestId\)/);
  assert.match(attest, /native\.proof\(String\(requestId \|\| ""\)\)/);
  assert.equal(attest.includes(".apply("), false);
  const proofSource = fs.readFileSync(path.join(__dirname, "../modules/tray-attest/ios/TrayAttestModule.swift"), "utf8");
  assert.match(proofSource, /async -> \[String: String\]\?/);
  assert.match(proofSource, /removeObject\(forKey: "tray.attest.keyId"\)/);
  assert.equal(proofSource.includes("promise.resolve"), false);
  assert.match(source, /nav\.returnTo === "looks" \? "looks" : "box"/);
  assert.match(source, /tabsVisible\(nav\)/);
  assert.match(source, /pieceExit\(nav\.returnTo\)/);
  assert.match(source, /afterSet: nav\.screen/);
  assert.match(source, /returnTo: nav\.screen/);
  assert.match(source, /zIndex: 40/);
  assert.match(source, /Nothing matches that\./);
  assert.match(source, /label="Next pieces"/);
  assert.match(source, /onLongPress=\{\(\) => setPendingDelete\(item\.id\)\}/);
  assert.match(source, /go\(\{ type: "go", screen: "how" \}\)/);
  assert.equal(source.slice(source.indexOf('nav.screen === "welcome"'), source.indexOf('nav.screen === "how"')).includes("seenWelcome"), false);
  assert.match(source, /screen: "camera", entry:/);
  assert.match(source, /function keptToday/);
  assert.match(source, /label="Continue"[\s\S]{0,180}screen: "add-choice"/);
  assert.match(source, /PHRASES\.unsavedLook/);
  assert.match(source, /PHRASES\.pieceRemoved/);
  assert.match(source, /PHRASES\.lookRemoved/);
  assert.match(source, /A pair of earrings is one piece/);
  assert.match(source, /setPendingLook\(item\.id\)/);
  assert.match(source, /label="Previous pieces"/);
  assert.match(source, /Keyboard\.dismiss\(\)/);
  assert.match(source, /5000/);
  assert.match(source, /No look saved that day\./);
  assert.match(source, /A colored day opens the look saved that day\./);
  assert.match(source, /resizeMode="cover"/);
  assert.match(source, /FramedPhoto source=\{source\} radius=\{12\} inset=\{16\}/);
  assert.equal(source.includes('aspectRatio: 4 / 3, borderRadius: 12'), false);
  assert.match(source, /markColor=\{data\.faceId \? "#1B7F4E" : "#8C2F2A"\}/);
  assert.match(source, /Wear the /);
  assert.match(source, /\$29\.99 a year/);
  assert.match(source, /A year with Tray/);
  assert.match(source, /A month with Tray/);
  assert.match(source, /From your jewelry/);
  assert.match(source, /\$29\.99 a year, or \$4\.99 a month/);
  assert.match(source, /beginChoice\(draft\.tone \|\| "neutral", fitted, ticket, notice\)/);
  assert.equal(source.includes("This does not use a match."), false);
  assert.match(source, /PHRASES\.couldNotFinish/);
  assert.match(source, /Brings a year or a month back onto this iPhone\./);
  assert.match(source, /function OutfitPhoto/);
  assert.match(source, /resizeMode="contain"/);
  assert.match(source, /When each piece was saved/);
  assert.match(source, /returnTo: "history"/);
  assert.equal(source.includes("Year or month"), false);
  assert.equal(source.includes("jewelryOverflow"), false);
  assert.match(source, /"Wear this"/);
  assert.equal(source.includes("Try another piece"), false);
  assert.equal(source.includes("Let Tray choose"), false);
  const saveLookFn = source.slice(source.indexOf("function saveCurrentLook"), source.indexOf("function saveCurrentLook") + 800);
  assert.equal(saveLookFn.includes('screen: "look"'), false);
  assert.match(saveLookFn, /PHRASES\.savedLook/);
  assert.match(saveLookFn, /keepPhoto/);
  assert.match(saveLookFn, /outfit/);
  assert.match(source, /item\.outfit/);
  assert.match(source, /look\.outfit/);
  const tiles = fs.readFileSync(path.join(__dirname, "..", "src", "ui", "parts.js"), "utf8");
  assert.match(tiles, /piece\.photo \?/);
  assert.equal(/piece\.shared \?/.test(tiles), false);
  const device = fs.readFileSync(path.join(__dirname, "..", "src", "io", "device.js"), "utf8");
  const config = fs.readFileSync(path.join(__dirname, "..", "app.json"), "utf8");
  assert.match(device, /Open your jewelry/);
  assert.equal(/unlock your box/i.test(device), false);
  assert.match(config, /Tray uses Face ID to open your jewelry on this iPhone\./);
  assert.equal(/unlock your box/i.test(config), false);
});
