const PIECES = [
  { id: "studs", name: "Small gold studs", cat: "Earrings", metal: "Gold", weight: "Everyday" },
  { id: "chain", name: "Short chain", cat: "Necklace", metal: "Gold", weight: "Everyday" },
  { id: "jhumka", name: "Jhumkas", cat: "Earrings", metal: "Gold", weight: "Festive" },
  { id: "haar", name: "Temple haar", cat: "Necklace", metal: "Gold", weight: "Statement" },
  { id: "hoops", name: "Silver hoops", cat: "Earrings", metal: "Silver", weight: "Everyday" },
  { id: "bangles", name: "Bangle stack", cat: "Bangles", metal: "Gold", weight: "Festive" },
  { id: "ring", name: "Rose gold ring", cat: "Ring", metal: "Rose gold", weight: "Everyday" },
  { id: "nose", name: "Nose pin", cat: "Nose pin", metal: "Gold", weight: "Delicate" }
];

const SCREENS = [
  ["Start", "welcome", "Welcome", "Continue → In clear daylight"],
  ["Start", "how", "In clear daylight", "Continue → Add"],
  ["Start", "disclosure", "Photo disclosure", "Not now → previous screen"],
  ["Jewelry", "box-empty", "Empty jewelry", "Tabs only"],
  ["Jewelry", "box", "Jewelry", "Tabs, search, filters. The piece count shows under the title"],
  ["Jewelry", "search", "Search", "Back → jewelry"],
  ["Jewelry", "filters", "Filters", "Show pieces → jewelry"],
  ["Add", "add-choice", "One piece or all of them", "Back → jewelry"],
  ["Add", "tip", "Photo tip", "Back → the choice"],
  ["Add", "table-tip", "All of them", "Back → the choice"],
  ["Add", "table-found", "Pieces in this photo", "Back → discard. The pieces are not added"],
  ["Add", "camera", "Piece camera", "Back → Add"],
  ["Add", "denied", "Camera denied", "Back → Add"],
  ["Add", "formats", "File kind", "Back → camera"],
  ["Add", "quality", "Quality warning", "Retake → camera"],
  ["Add", "confirm", "Confirm tags", "Back → discard"],
  ["Add", "discard", "Discard photo", "Discard → jewelry"],
  ["Add", "storage", "Storage full", "OK stays on confirm"],
  ["Add", "piece", "Piece", "Back → jewelry"],
  ["Add", "edit", "Edit piece", "Back → piece"],
  ["Add", "delete-piece", "Delete piece", "Cancel → piece"],
  ["Add", "set", "Worn with", "Back → confirm"],
  ["Match", "outfit", "Outfit camera", "Back → jewelry"],
  ["Match", "bad", "Bad photo", "Back → jewelry"],
  ["Match", "waiting", "Choosing", "Cancel → jewelry. The match is not spent"],
  ["Match", "paywall", "Paywall", "Not now → Jewelry, or Looks"],
  ["Match", "suggestion", "Suggestion", "Back → jewelry, not saved"],
  ["Match", "offline", "Wear this", "Back → jewelry"],
  ["Match", "swap", "Choose a different piece", "Back → suggestion"],
  ["Looks", "looks-empty", "Looks empty", "Match tab"],
  ["Looks", "looks", "Looks", "Open a look, type a piece name, or the calendar"],
  ["Looks", "calendar", "Calendar", "Back → looks. Only a saved day opens"],
  ["Looks", "look", "Saved look", "Back → looks"],
  ["Looks", "delete-look", "Delete look", "Cancel → look"],
  ["Share", "share", "Share card", "Back → the screen that opened it"],
  ["Settings", "settings", "Settings", "Tabs. Build number at the bottom"],
  ["Settings", "privacy", "What is sent", "Done → the screen that opened it"],
  ["Settings", "tips", "Photo tips", "Back → settings"],
  ["Settings", "copy", "Save a copy", "Back → settings"],
  ["Settings", "history", "History", "Back → settings"],
  ["Settings", "help", "Help", "Back → settings"],
  ["Settings", "terms", "Terms", "Done → the screen that opened it"],
  ["Settings", "erase1", "Erase, first", "Cancel → settings"],
  ["Settings", "erase2", "Erase, second", "Cancel → settings"]
];

const initialState = {
  screen: "welcome",
  from: "box",
  disclosure: false,
  saved: false,
  toast: "",
  size: "std",
  mode: "flow",
  plan: "",
  freeLeft: 3,
  pendingFree: false,
  paywallFrom: "match",
  face: false,
  shareFrom: "suggestion",
  pieceFrom: "box",
  legalFrom: "settings",
  calendarHasLook: true,
  boxCount: 8,
  calYear: 2026,
  calMonth: 11,
  storePair: "",
  look: "western",
  discardFrom: "confirm",
  waitStep: 0,
  matchesLeft: null
};
function paywallBack() {
  if (state.paywallFrom === "settings") return "settings";
  if (state.paywallFrom === "box") return "box";
  if (state.from === "looks" || state.from === "looks-empty") return state.from;
  return "box";
}
function matchNote() {
  if (state.plan === "year" || state.plan === "month") return "";
  if (typeof state.matchesLeft !== "number") return "";
  if (state.matchesLeft <= 0) return "The three matches are used.";
  return leftLine(state.matchesLeft);
}
const WAIT_LINES = [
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
];
function waitSentence() {
  const step = Math.abs(Math.floor(Number(state.waitStep)) || 0) % WAIT_LINES.length;
  return WAIT_LINES[step];
}
const state = Object.assign({}, initialState);
function reset() {
  clearTimeout(waitTimer);
  waitTimer = 0;
  Object.assign(state, initialState);
}

const $ = (id) => document.getElementById(id);

let waitTimer = 0;
let waitToken = 0;
function leftLine(n) {
  return n === 1 ? "1 match left." : n + " matches left.";
}
function go(screen, extra) {
  const spend = !!(extra && extra.spend);
  if (extra && extra.spend) delete extra.spend;
  if (spend && state.pendingFree && !state.plan) {
    state.pendingFree = false;
    state.freeLeft = Math.max(0, state.freeLeft - 1);
  } else if (state.screen === "waiting" && screen !== "waiting") {
    state.pendingFree = false;
  }
  state.toast = "";
  if (extra) Object.assign(state, extra);
  state.screen = screen;
  clearTimeout(waitTimer);
  const token = ++waitToken;
  draw();
  if (screen === "waiting") {
    waitTimer = setTimeout(() => {
      if (token !== waitToken) return;
      if (state.screen === "waiting") go("suggestion", { spend: true });
    }, 900);
  }
}
function monthTitle() {
  const name = new Date(state.calYear, state.calMonth, 1).toLocaleString("en-US", { month: "long" });
  return `${name} ${state.calYear}`;
}
function calendarGrid() {
  const labels = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const first = new Date(state.calYear, state.calMonth, 1).getDay();
  const days = new Date(state.calYear, state.calMonth + 1, 0).getDate();
  const marked = state.calendarHasLook && state.calYear === 2026 && state.calMonth === 11;
  let html = labels.map((d) => `<span class="dow">${d}</span>`).join("");
  for (let i = 0; i < first; i++) html += "<span></span>";
  for (let day = 1; day <= days; day++) {
    if (day === 7 && marked) html += `<button class="day" type="button" data-go="look">${day}</button>`;
    else html += `<span class="day">${day}</span>`;
  }
  return `<div class="cal">${html}</div>`;
}
const HELP = [
  ["How do I match an outfit?", "Add the jewelry you own. Tap Match. The first time, Tray tells you what leaves this iPhone. Then photograph the outfit. Tray shows what to wear with it. Save this look if you want that outfit again. Back does not save it. With no pieces yet, Match opens Add a piece."],
  ["Do my jewelry photos leave this iPhone?", "Once, when Tray writes the details of a piece. Those details stay here. An outfit match does not take the jewelry photos off this iPhone again."],
  ["What leaves this iPhone when Tray chooses?", "A photo of the outfit, with your face left out, and the details of your pieces. The same outfit, with the same pieces, opens the choice already made. It does not leave again, and it does not use another match."],
  ["Can I photograph every piece at once?", "Yes. Tap Add a piece, then All of them. Leave space between each piece, on a plain table or floor, in clear daylight. Take photo opens the camera. Choose Photo uses a photo you already took. A pair worn together stays together."],
  ["How do I add one piece?", "Tap Jewelry, then Add a piece, then One piece. Take photo opens the camera. Choose Photo uses a photo you already took."],
  ["Which photos can Choose Photo use?", "JPEG, HEIC, or PNG. Tray cannot use another kind of file."],
  ["What if Tray cannot read the photo?", "Tray could not read this photo. Type the details, then save. Naming a piece does not use a match. A very dark piece can be kept, or retaken in the light. A very dark outfit is retaken. The photo stayed on this iPhone."],
  ["How do I say a piece is worn with another?", "Open the piece and tap Worn with. Choose the other piece, or None."],
  ["How do I delete a piece?", "Press and hold it in Jewelry. Delete removes the photo and the details from this iPhone. A saved look that used only this piece is removed. A saved look that used it with other pieces keeps the pieces that remain. Cancel leaves the piece. Opening the piece also has Delete piece."],
  ["How many matches are included?", "Three, once, with your Apple ID. They are not a free trial. When they are used, and there is no year or month yet, Jewelry, the year screen, Settings, and History say the three matches are used. A year or a month leaves that line off."],
  ["Does naming a piece use a match?", "No. A match is only used when Tray chooses jewelry for an outfit."],
  ["If I delete a saved look, do I get a match back?", "No. This does not give a match back."],
  ["How do I delete a saved look?", "Press and hold the outfit photo in Looks. Delete removes that look. This does not give a match back. The pieces stay in Jewelry. Cancel leaves the look. Opening the look also has Delete look."],
  ["If I delete Tray and install it again?", "The three matches do not come back. Your jewelry is gone, because the photos were only on this iPhone. Restore purchase brings a year or a month back."],
  ["If I get a new iPhone?", "A backup brings your jewelry and your saved looks with you. Deleting Tray removes the photos."],
  ["What does it cost after that?", "$29.99 a year, or $4.99 a month. A year is the main choice. It renews until you cancel in your Apple ID settings, at least a day before it renews."],
  ["Can I use it on a plane?", "Yes. Tray still shows jewelry it picked on this iPhone. This does not use one of your three matches."],
  ["Where is the calendar?", "Open Looks, then Calendar. A colored day opens the look saved that day. One look opens it. More than one shows those looks. A plain day has no look."],
  ["How do I find a saved outfit?", "Open Looks. Type a piece name. Calendar opens one day."],
  ["How do I keep a copy of my jewelry?", "Settings, Save a copy. Tray shares a page of the names and metals. The photos stay on this iPhone."],
  ["What does Face ID do?", "It stays off until you turn it on in Settings. On, Tray asks when you open it. Off, your jewelry stays unlocked."],
  ["What does Erase everything do?", "Settings, Erase everything. Tray asks twice. Pieces and saved looks on this iPhone are deleted. Matches already used stay used, and a year or a month is not canceled."],
  ["What is the line at the bottom of Settings?", "Which Tray is on this iPhone. It is not a button."]
];

function icon(kind) {
  const names = ["studs", "chain", "jhumka", "haar", "hoops", "bangles", "ring", "nose"];
  const name = names.includes(kind) ? kind : "studs";
  return `<img class="jewel" src="../assets/jewel-${name}.jpg" alt="">`;
}

function tabIcon(name, on) {
  const s = on ? "#6F4E2C" : "#6B5E52";
  if (name === "Jewelry") return `<svg viewBox="0 0 24 24" fill="none" stroke="${s}" stroke-width="1.6"><rect x="4" y="8" width="16" height="11" rx="2"/><path d="M8 8V7a4 4 0 0 1 8 0v1"/></svg>`;
  if (name === "Match") return `<svg viewBox="0 0 24 24" fill="none" stroke="${s}" stroke-width="1.6"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2" fill="${s}" stroke="none"/></svg>`;
  if (name === "Looks") return `<svg viewBox="0 0 24 24" fill="none" stroke="${s}" stroke-width="1.6"><path d="M6 5h12v14H6z"/><path d="M9 9h6M9 12h6"/></svg>`;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${s}" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/></svg>`;
}

function tabs(active) {
  const items = [
    ["Jewelry", "box"],
    ["Match", "match"],
    ["Looks", state.saved ? "looks" : "looks-empty"],
    ["Settings", "settings"]
  ];
  return `<nav class="tabs">${items.map(([name, dest]) => {
    const on = name === active;
    return `<button type="button" class="${on ? "on" : ""}" data-go="${dest}" data-match="${name === "Match" ? "1" : ""}">${tabIcon(name, on)}<span>${name}</span></button>`;
  }).join("")}</nav>`;
}

function previewPieceCount(size, count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (!(n > 0)) return "";
  return n === 1 ? "1 piece" : n + " pieces";
}

function status() {
  return `<div class="status"><span>9:41</span><span>Tray</span></div>`;
}

function tile(p, dest) {
  const inner = `<div class="art">${icon(p.id)}</div><b>${p.name}</b><span>${p.metal}</span>`;
  if (dest === "stay") return `<div class="tile">${inner}</div>`;
  return `<button class="tile" type="button" data-go="${dest || "piece"}" data-piece="${p.id}">${inner}</button>`;
}

function phone(body, tab) {
  return `${status()}<div class="app">${body}${tab ? tabs(tab) : ""}</div>${state.toast ? `<div class="toast">${state.toast}</div>` : ""}`;
}

function backBtn(dest) {
  return `<button class="back" type="button" data-go="${dest}" aria-label="Back"><span aria-hidden="true">←</span></button>`;
}

function task(title, body, footer) {
  return phone(`
    <div class="nav">${backBtn(state._close || "box")}<h2>${title}</h2><span style="width:44px"></span></div>
    <div class="scroll">${body}</div>
    ${footer || ""}
  `, null);
}

function foundPiece(name, category, metal, look) {
  const chips = (values, selected) => values.map((value) =>
    `<button class="mini${value === selected ? " on" : ""}" type="button" data-pick="one">${value}</button>`
  ).join("");
  return `<div class="found">
    <div class="field"><label>Name</label><input value="${name}"></div>
    <div class="field"><label>Category</label><div class="opts">${chips(["Earrings", "Necklace", "Bangles", "Ring", "Nose pin"], category)}</div></div>
    <div class="field"><label>Metal</label><div class="opts">${chips(["Gold", "Silver", "Rose gold"], metal)}</div></div>
    <div class="field"><label>How it looks</label><div class="opts">${chips(["Fine", "Simple", "Celebration", "Bold"], look)}</div></div>
    <button class="remove" type="button" data-remove="1">Remove</button>
  </div>`;
}

function screens() {
  const p = PIECES;
  switch (state.screen) {
    case "welcome":
      return phone(`<div class="scroll" style="display:flex;flex-direction:column">
        <img class="welcome-icon" src="../assets/icon-profile.png" alt="">
        <p class="word">TRAY</p>
        <h1 class="t">The jewelry you already own.</h1>
        <p class="lead">Add it once, in clear daylight. Then photograph the outfit. Tray chooses what to wear with it, from the jewelry on this iPhone.</p>
        <video class="welcome-clip" src="../assets/welcome-pieces.mp4" autoplay muted loop playsinline aria-label="She photographs her jewelry, then the outfit, and Tray shows what to wear with it."></video>
        <div class="stack">
          <button class="btn" type="button" data-go="how" data-skip-welcome="1">Continue</button>
        </div>
      </div>`, null);
    case "how":
      return phone(`<div class="nav">${backBtn("welcome")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <h1 class="t">In clear daylight.</h1>
        <img class="example" src="../assets/arrange-one.jpg" alt="One piece on plain cloth, in clear daylight">
        <p class="lead">One piece fills the photo. A pair of earrings is one piece. A stack of bangles in one photo is one piece.</p>
        <img class="example" src="../assets/arrange-all.jpg" alt="Pieces spaced on a plain table, in clear daylight">
        <p class="lead">All of them sit apart. A pair worn together stays together, with a gap before the next piece.</p>
        <div class="stack">
          <button class="btn" type="button" data-go="add-choice">Continue</button>
        </div>
      </div>`, null);
    case "disclosure":
      return phone(`<div class="nav">${backBtn(state.from || "box-empty")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <p class="word">${state.boxCount < 1 ? "TO START" : "BEFORE A MATCH"}</p>
        <h1 class="t">${state.boxCount < 1 ? "Add your jewelry. Then photograph an outfit." : "The outfit photo leaves this iPhone, with the details of your pieces."}</h1>
        <p class="lead">${state.boxCount < 1 ? "The outfit photo leaves this iPhone, with the details of your pieces. " : ""}Tray uses the outfit and leaves your face out. Jewelry photos leave only when Tray writes those details. The same outfit, with the same pieces, does not leave again.</p>
        <div class="stack">
          <button class="btn" type="button" ${state.boxCount < 1 ? `data-go="add-choice"` : `data-accept="1"`}>${state.boxCount < 1 ? "Add your jewelry" : "Photograph the outfit"}</button>
          <button class="btn ghost" type="button" data-go="${state.from || "box-empty"}">Not now</button>
        </div>
      </div>`, null);
    case "box-empty":
      return phone(`<div class="nav"><h2>Jewelry</h2><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
          <p class="lead">Add a piece you own. Then photograph an outfit. Tray chooses what to wear with it.</p>
          <div style="flex:1;display:grid;place-items:center">${icon("studs")}</div>
          <button class="btn" type="button" data-go="add-choice">Add a piece</button>
        </div>`, "Jewelry");
    case "box": {
      const countLine = previewPieceCount(state.size, p.length);
      const usedLine = !state.plan && state.matchesLeft === 0
        ? `<button class="count" type="button" data-go="paywall" data-paywall-from="box">The three matches are used.<br>$29.99 a year</button>`
        : "";
      return phone(`<div class="nav"><h2>Jewelry</h2>
          <button class="icon-btn" type="button" data-go="search" aria-label="Search">Search</button></div>
        <p class="count">${countLine}</p>
        ${usedLine}
        <div class="scroll">
          <div class="chips">
            <button class="mini" type="button" data-go="filters">Filter</button>
          </div>
          <button class="btn" type="button" data-match="1">Match an outfit</button>
          <div class="grid">${p.map(piece => tile(piece)).join("")}</div>
          <div style="height:12px"></div>
          <button class="btn line" type="button" data-go="add-choice">Add a piece</button>
        </div>`, "Jewelry");
    }
    case "search":
      return phone(`<div class="nav">${backBtn("box")}<h2>Search</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <input class="search" placeholder="Name or note" value="gold" aria-label="Search">
          <div class="grid">${p.filter(x => x.metal === "Gold").slice(0, 4).map(piece => tile(piece)).join("")}</div>
        </div>`, "Jewelry");
    case "filters":
      return phone(`<div class="nav"><h2>Jewelry</h2></div><div class="scroll"><div class="grid">${p.map(piece => tile(piece)).join("")}</div></div>
        <div class="dim" data-go="box"></div>
        <div class="sheet">
          <div class="grab"></div>
          <div class="nav">${backBtn("box")}<h2 style="font-family:var(--serif);font-weight:500;margin:0">Filter</h2><span style="width:44px"></span></div>
          <div class="chips">
            <button class="mini on" type="button" data-pick="many">Gold</button>
            <button class="mini" type="button" data-pick="many">Silver</button>
            <button class="mini" type="button" data-pick="many">Earrings</button>
            <button class="mini" type="button" data-pick="many">Necklace</button>
          </div>
          <button class="btn" type="button" data-go="box">Show pieces</button>
        </div>`, null);
    case "add-choice":
      return phone(`<div class="nav">${backBtn(state.boxCount < 1 ? "box-empty" : "box")}<h2>Add</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <h1 class="t">How do you want to add your jewelry?</h1>
          <button class="choice" type="button" data-go="camera">
            <img src="../assets/arrange-one.jpg" alt="One piece on plain cloth, in clear daylight">
            <b>One piece</b>
            <span>One piece on plain cloth, in clear daylight.</span>
          </button>
          <button class="choice" type="button" data-go="table-found">
            <img src="../assets/arrange-all.jpg" alt="Pieces spaced on a plain table, in clear daylight">
            <b>All of them</b>
            <span>Space between each piece, on a plain table, in clear daylight.</span>
          </button>
        </div>`, null);
    case "table-tip":
      return phone(`<div class="nav">${backBtn("add-choice")}<h2>All of them</h2><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <img class="example" src="../assets/arrange-all.jpg" alt="Pieces spaced on a plain table, in clear daylight">
        <p class="lead">A pair worn together stays together, with a gap before the next piece.</p>
        <div class="stack">
          <button class="btn" type="button" data-go="table-found">Take photo</button>
        </div>
      </div>`, null);
    case "table-found":
      return phone(`<div class="nav">${backBtn("discard")}<h2>Pieces</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <img class="example" src="../assets/arrange-all.jpg" alt="Pieces spaced on a plain table, in clear daylight">
          <p class="lead">Read from this photo. Name, category, metal, and how it looks are filled in. Change any of them, then save.</p>
          ${foundPiece("Small gold studs", "Earrings", "Gold", "Simple")}
          ${foundPiece("Gold hoops", "Earrings", "Gold", "Simple")}
          ${foundPiece("Silver hoops", "Earrings", "Silver", "Simple")}
          ${foundPiece("Gold bangles", "Bangles", "Gold", "Simple")}
          ${foundPiece("Short chain", "Necklace", "Gold", "Fine")}
          ${foundPiece("Rose gold ring", "Ring", "Rose gold", "Fine")}
          <button class="btn line" type="button">Another piece</button>
          <button class="btn" type="button" data-go="box" data-toast="Saved with your jewelry">Save</button>
        </div>`, null);
    case "tip":
      return phone(`<div class="nav">${backBtn("add-choice")}<h2>One piece</h2><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <img class="example" src="../assets/arrange-one.jpg" alt="One piece on plain cloth, in clear daylight">
        <p class="lead">Let the piece fill the photo. A pair of earrings is one piece. A stack of bangles in one photo is one piece.</p>
        <div class="stack">
          <button class="btn" type="button" data-go="camera">Take photo</button>
        </div>
      </div>`, null);
    case "camera":
      return `${status()}<div class="app" style="background:#1a1614">
        <div class="nav">${backBtn("add-choice")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="camera gold"><div class="hint">One piece, filling the photo. A pair of earrings is one piece.</div></div>
        <div class="shutter-row">
          <button class="label-btn" type="button" data-go="confirm">Choose Photo</button>
          <div style="display:flex;flex-direction:column;align-items:center">
            <button class="shutter" type="button" data-go="quality" aria-label="Take photo"></button>
            <span style="color:#FBF8F4;font-size:13px;margin-top:6px">Take photo</span>
          </div>
          <span style="width:72px"></span>
        </div>
      </div>`;
    case "denied":
      return phone(`<div class="nav">${backBtn("add-choice")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <p class="word">CAMERA</p>
        <h1 class="t">Tray needs the camera for new photos.</h1>
        <p class="lead">You can still choose a photo you already took.</p>
        <div class="stack">
          <button class="btn" type="button" data-go="denied" data-toast="Opens iPhone Settings">Open Settings</button>
          <button class="btn line" type="button" data-go="confirm">Choose Photo</button>
        </div>
      </div>`, null);
    case "formats":
      return phone(`<div class="nav">${backBtn("camera")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <p class="word">PHOTO</p>
        <h1 class="t">Tray cannot use this file.</h1>
        <p class="lead">Choose a photo in one of these kinds.</p>
        <p class="fine">JPEG, HEIC, or PNG.</p>
        <div class="stack">
          <button class="btn" type="button" data-go="camera">Choose another</button>
        </div>
      </div>`, null);
    case "quality":
      return phone(`<div class="nav">${backBtn("camera")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <p class="word">CHECK</p>
        <h1 class="t">This photo is very dark.</h1>
        <p class="lead">A brighter photo makes the piece easier to find later. You can keep this one.</p>
          <div class="art" style="aspect-ratio:1;border-radius:18px;background:#F7F1E8;display:grid;place-items:center;margin-bottom:12px">${icon("studs")}</div>
        <div class="stack">
          <button class="btn" type="button" data-go="confirm">Keep</button>
          <button class="btn ghost" type="button" data-go="camera">Retake</button>
        </div>
      </div>`, null);
    case "confirm":
      return phone(`<div class="nav">${backBtn("discard")}<h2>Save piece</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <div class="banner">Read from this photo. Name, category, metal, and how it looks are filled in. Change any of them, then save.<br><b>Earrings · Gold · Simple</b></div>
          <div class="field"><label>Name</label><input placeholder="Studs, a chain, a ring" value="Small gold studs"></div>
          <div class="field"><label>Note</label><input placeholder="Optional. A wedding, or a day you wear it." value=""></div>
          <div class="field"><label>Category</label><div class="opts"><button class="mini on" type="button" data-pick="one">Earrings</button><button class="mini" type="button" data-pick="one">Necklace</button><button class="mini" type="button" data-pick="one">Bangles</button><button class="mini" type="button" data-pick="one">Ring</button><button class="mini" type="button" data-pick="one">Nose pin</button></div></div>
          <div class="field"><label>Metal</label><div class="opts"><button class="mini on" type="button" data-pick="one">Gold</button><button class="mini" type="button" data-pick="one">Silver</button><button class="mini" type="button" data-pick="one">Rose gold</button></div></div>
          <div class="field"><label>How it looks</label><p class="meta">Fine is small. Simple is for most days. Celebration is dressy. Bold is the one people notice.</p><div class="opts"><button class="mini" type="button" data-pick="one">Fine</button><button class="mini on" type="button" data-pick="one">Simple</button><button class="mini" type="button" data-pick="one">Celebration</button><button class="mini" type="button" data-pick="one">Bold</button></div></div>
          ${state.boxCount > 0 ? `<button class="rowlink" type="button" data-go="set">Worn with<small>None yet. A piece you wear with this one.</small></button>` : ""}
          <button class="btn" type="button" data-go="box" data-toast="Saved with your jewelry">Save</button>
        </div>`, null);
    case "discard": {
      const pieces = state.discardFrom === "table-found";
      const back = pieces ? "table-found" : "confirm";
      return phone(`<div class="nav">${backBtn(back)}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column;justify-content:flex-end">
        <h1 class="t">Discard this photo?</h1>
        <p class="lead">${pieces ? "The pieces will not be added." : "The piece will not be added."}</p>
        <button class="btn" type="button" data-go="${back}">Keep editing</button>
        <button class="btn ghost danger" type="button" data-go="box">Discard photo</button>
      </div>`, null);
    }
    case "storage":
      return phone(`<div class="nav">${backBtn("confirm")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column;justify-content:flex-end">
        <h1 class="t">This iPhone is out of space.</h1>
        <p class="lead">Nothing was saved. Your jewelry is unchanged.</p>
        <button class="btn" type="button" data-go="confirm">OK</button>
      </div>`, null);
    case "piece":
      return phone(`<div class="nav">${backBtn(state.pieceFrom === "history" ? "history" : "box")}<h2>Piece</h2>
          <button class="icon-btn" type="button" data-go="edit" aria-label="Edit">✎</button></div>
        <div class="scroll">
          <div class="art" style="aspect-ratio:1;border-radius:18px;background:#F7F1E8;display:grid;place-items:center">${icon("jhumka")}</div>
          <h1 class="t" style="font-size:28px;margin-top:14px">Jhumkas</h1>
          <p class="meta">Earrings · Gold · Celebration<br>Worn with Temple haar<br>Note · weddings and silk</p>
          <div style="height:16px"></div>
          <button class="btn line danger" type="button" data-go="delete-piece">Delete piece</button>
        </div>`, "Jewelry");
    case "edit":
      return phone(`<div class="nav">${backBtn("piece")}<h2>Edit</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <div class="field"><label>Name</label><input class="search" value="Jhumkas" aria-label="Name"></div>
          <div class="field"><label>Note</label><input class="search" value="weddings and silk" aria-label="Note"></div>
          <div class="field"><label>Category</label><div class="opts"><button class="mini on" type="button" data-pick="one">Earrings</button><button class="mini" type="button" data-pick="one">Necklace</button><button class="mini" type="button" data-pick="one">Bangles</button><button class="mini" type="button" data-pick="one">Ring</button><button class="mini" type="button" data-pick="one">Nose pin</button></div></div>
          <div class="field"><label>Metal</label><div class="opts"><button class="mini on" type="button" data-pick="one">Gold</button><button class="mini" type="button" data-pick="one">Silver</button><button class="mini" type="button" data-pick="one">Rose gold</button></div></div>
          <div class="field"><label>How it looks</label><p class="meta">Fine is small. Simple is for most days. Celebration is dressy. Bold is the one people notice.</p><div class="opts"><button class="mini" type="button" data-pick="one">Fine</button><button class="mini" type="button" data-pick="one">Simple</button><button class="mini on" type="button" data-pick="one">Celebration</button><button class="mini" type="button" data-pick="one">Bold</button></div></div>
          <button class="btn" type="button" data-go="piece" data-toast="Saved">Save</button>
        </div>`, null);
    case "delete-piece":
      return phone(`<div class="nav">${backBtn("piece")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column;justify-content:flex-end">
        <h1 class="t">Delete jhumkas?</h1>
        <p class="lead">The photo and the details are removed from this iPhone. A saved look that used only this piece is removed. A saved look that used it with other pieces keeps the pieces that remain.</p>
        <button class="btn" type="button" data-go="box">Delete</button>
        <button class="btn ghost" type="button" data-go="piece">Cancel</button>
      </div>`, null);
    case "set":
      return phone(`        <div class="nav">${backBtn("confirm")}<h2>Worn with</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <p class="lead">Choose a piece worn with this one.</p>
          <button class="rowlink" type="button" data-go="confirm">None</button>
          ${p.filter(x => x.id !== "studs").slice(0, 4).map(x => `<button class="rowlink" type="button" data-go="confirm">${x.name}<small>${x.cat}</small></button>`).join("")}
        </div>`, null);
    case "outfit":
      return `${status()}<div class="app" style="background:#1a1614">
        <div class="nav">${backBtn("box")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="camera"><div class="hint">Step back so the neckline, sleeves, and color show.</div></div>
        <div class="shutter-row">
          <button class="label-btn" type="button" data-go="bad">Choose Photo</button>
          <div style="display:flex;flex-direction:column;align-items:center">
            <button class="shutter" type="button" data-shutter="1" aria-label="Take photo"></button>
            <span style="color:#FBF8F4;font-size:13px;margin-top:6px">Take photo</span>
          </div>
          <span style="width:72px"></span>
        </div>
      </div>`;
    case "bad":
      return phone(`<div class="nav">${backBtn("box")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        <p class="word">OUTFIT</p>
        <h1 class="t">That photo is too dark to read.</h1>
        <p class="lead">Retake it in the light. This photo stayed on this iPhone.</p>
        <div class="stack">
          <button class="btn" type="button" data-go="outfit">Retake</button>
        </div>
      </div>`, null);
    case "paywall":
      return phone(`<div class="nav">${backBtn(paywallBack())}<h2>$29.99 a year.</h2><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
        ${state.paywallFrom === "settings" ? "" : `<div class="silk outfit-full" style="background-image:url('../assets/outfit-western.jpg')"></div>`}
        ${matchNote() ? `<p class="lead">${matchNote()}</p>` : ""}
        <p class="lead">Or $4.99 a month. A year is the main choice.</p>
        <p class="meta">Three matches come with Tray, once. They are not a free trial. Deleting a look, or deleting Tray, does not bring them back. Naming a piece does not use a match.</p>
        <p class="meta">Payment is charged to your Apple ID. A year or a month renews until you cancel, at least a day before it renews, in your Apple ID settings. Your Apple ID is charged for the renewal within the day before it renews. Your jewelry stays on this iPhone.</p>
        <div class="stack">
          <button class="btn" type="button" data-plan="year">$29.99 a year</button>
          <button class="btn line" type="button" data-plan="month">$4.99 a month</button>
          <button class="btn ghost" type="button" data-paywall-dismiss="1">Not now</button>
        </div>
      </div>
        <div class="paywall-foot">
          <button type="button" data-legal="privacy">Privacy</button>
          <button type="button" data-legal="terms">Terms</button>
          <button type="button" data-restore="1">Restore purchases</button>
        </div>`, null);
    case "waiting":
      return phone(`<div class="nav">${backBtn("box")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll wait">
        <div class="wait-mid">
          <div class="spin" aria-hidden="true"></div>
          <h1 class="t">One moment.</h1>
          <p class="lead">${waitSentence()}</p>
        </div>
        <div class="stack">
          <button class="btn ghost" type="button" data-go="box">Cancel</button>
        </div>
      </div>`, null);
    case "suggestion":
    case "offline": {
      const stronger = state.storePair === "stronger";
      const first = stronger ? p[2] : p[0];
      const second = stronger ? p[3] : p[1];
      const reason = stronger
        ? "For the evening, the jhumkas and the temple haar."
        : "Gold with this red. The neck is open, so the short chain and the small studs.";
      const other = stronger
        ? `<button class="btn line" type="button" data-pair="quiet">Wear the Small gold studs instead</button>`
        : `<button class="btn line" type="button" data-pair="strong">Wear the Jhumkas instead</button>`;
      return phone(`<div class="nav">${backBtn("box")}<h2>${state.screen === "offline" ? "From your jewelry" : "Wear this"}</h2>
          <button class="icon-btn" type="button" data-share="1" aria-label="Share">↗</button></div>
        <div class="scroll">
          ${state.screen === "offline" ? `<p class="meta">Tray could not finish. These pieces are on this iPhone.</p>` : ""}
          <div class="silk outfit-full" style="background-image:url('../assets/outfit-western.jpg')"></div>
          <div class="pair">${tile(first, "stay")}${tile(second, "stay")}</div>
          <p class="reason">${reason}</p>
          ${state.screen === "suggestion" && !state.plan ? `<p class="meta">${leftLine(state.freeLeft)}</p>` : ""}
          ${state.boxCount > 1 ? other : ""}
          <div style="height:12px"></div>
          ${state.saved ? "" : `<p class="meta">Back does not save this look.</p>`}
          <button class="btn" type="button" data-save="1">Save this look</button>
          ${state.boxCount > 1 ? `<button class="btn line" type="button" data-go="swap">Choose a different piece</button>` : ""}
        </div>`, null);
    }
    case "swap": {
      const shown = state.storePair === "stronger" ? [p[2], p[3]] : [p[0], p[1]];
      const choices = p.filter((item) => shown.some((current) => current.cat === item.cat) && !shown.some((current) => current.id === item.id));
      return phone(`<div class="nav"><h2>Wear this</h2></div><div class="scroll"></div>
        <div class="dim" data-go="suggestion"></div>
        <div class="sheet">
          <div class="grab"></div>
          <div class="nav">${backBtn("suggestion")}<h2 style="font-family:var(--serif);font-weight:500;margin:0">Choose a different piece</h2><span style="width:44px"></span></div>
          ${choices.map(x => `<button class="rowlink" type="button" data-go="suggestion">${x.name}<small>${{ Delicate: "Fine", Everyday: "Simple", Festive: "Celebration", Statement: "Bold" }[x.weight]}</small></button>`).join("")}
        </div>`, null);
    }
    case "looks-empty":
      return phone(`<div class="nav"><h2>Looks</h2><button class="icon-btn" type="button" data-go="calendar" aria-label="Calendar">Calendar</button></div>
        <div class="scroll" style="display:flex;flex-direction:column">
          <p class="lead">Outfits you save show up here.</p>
          <div style="flex:1"></div>
          <button class="btn" type="button" data-match="1">Match an outfit</button>
        </div>`, "Looks");
    case "looks":
      return phone(`<div class="nav"><h2>Looks</h2><button class="icon-btn" type="button" data-go="calendar" aria-label="Calendar">Calendar</button></div>
        <div class="scroll">
          <input class="search" placeholder="Piece name" aria-label="Piece name">
          <button class="look-card" type="button" data-go="look"><span class="look-outfit"></span><span class="look-pieces"><span class="look-piece">${icon("studs")}<small>Small gold studs</small></span><span class="look-piece">${icon("chain")}<small>Short chain</small></span></span><span class="sentence">Gold with this red. A high neckline, so the short chain and the small studs.</span><span class="day">Today</span></button>
          <button class="btn" type="button" data-match="1">Match an outfit</button>
        </div>`, "Looks");
    case "calendar":
      return phone(`<div class="nav">${backBtn(state.calendarHasLook ? "looks" : "looks-empty")}<h2>${monthTitle()}</h2><span class="month-arrows"><button class="icon-btn" type="button" data-month="-1" aria-label="Previous month">‹</button><button class="icon-btn" type="button" data-month="1" aria-label="Next month">›</button></span></div>
        <div class="scroll">
          ${calendarGrid()}
        </div>`, null);
    case "look":
      return phone(`<div class="nav">${backBtn("looks")}<h2>Look</h2>
          <button class="icon-btn" type="button" data-share="1" aria-label="Share">↗</button></div>
        <div class="scroll">
          <div class="silk outfit-full"></div>
          <div class="pair">${tile(p[0], "piece")}${tile(p[1], "piece")}</div>
          <p class="reason">Gold with this red. A high neckline, so the short chain and the small studs.</p>
          <button class="btn line danger" type="button" data-go="delete-look">Delete look</button>
        </div>`, "Looks");
    case "delete-look":
      return phone(`<div class="nav">${backBtn("look")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column;justify-content:flex-end">
        <h1 class="t">Delete Small gold studs and Short chain?</h1>
        <p class="lead">This does not give a match back. The pieces stay in Jewelry.</p>
        <button class="btn" type="button" data-go="looks-empty" data-clear-save="1">Delete</button>
        <button class="btn ghost" type="button" data-go="look">Cancel</button>
      </div>`, null);
    case "share":
      return phone(`<div class="nav">${backBtn(state.shareFrom)}<h2>Share</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <h1 class="t">Gold with this red. The neck is open, so the short chain and the small studs.</h1>
          <p class="lead">${p[0].name}<br>${p[1].name}</p>
          <button class="btn" type="button" data-go="${state.shareFrom}" data-toast="Share sheet opened">Share</button>
        </div>`, null);
    case "settings":
      return phone(`<div class="nav"><h2>Settings</h2></div>
        <div class="scroll">
          <button class="rowlink" type="button" data-go="privacy">What leaves this iPhone<small>The outfit photo and the details of your pieces</small></button>
          <button class="rowlink" type="button" data-go="tips">Photo tips<small>Clear daylight. One piece, or all of them</small></button>
          <button class="rowlink" type="button" data-face="1">Face ID<small><span class="${state.face ? "on" : "off"}">${state.face ? "On." : "Off."}</span> ${state.face ? "Tray asks when you open it" : "Your jewelry stays unlocked"}</small></button>
          <button class="rowlink" type="button" ${state.plan ? `data-manage="1"` : `data-go="paywall" data-from-settings="1"`}>${state.plan === "year" ? "A year with Tray" : state.plan === "month" ? "A month with Tray" : (matchNote() || "Three matches come first.")}<small>${state.plan === "year" || state.plan === "month" ? "Opens where you pay Apple." : "$29.99 a year, or $4.99 a month."}</small></button>
          <button class="rowlink" type="button" data-restore="1">Restore purchase<small>Brings a year or a month back onto this iPhone.</small></button>
          <button class="rowlink" type="button" data-copy="1">Save a copy<small>Shares a page of your jewelry.</small></button>
          <button class="rowlink" type="button" data-go="history">History<small>When each piece was saved</small></button>
          <button class="rowlink" type="button" data-go="help">Help<small>Questions, and how to reach us</small></button>
          <button class="rowlink" type="button" data-go="terms">Terms</button>
          <button class="rowlink danger" type="button" data-go="erase1">Erase everything<small>Pieces and saved looks on this iPhone.</small></button>
        </div>
        <p class="build">Tray on this iPhone · 1.0.0 (1)</p>`, "Settings");
    case "privacy":
      return phone(`<div class="nav">${backBtn(state.legalFrom || "settings")}<h2>Privacy</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <p class="lead">A photo of a piece leaves this iPhone once, so Tray can write its details. Those details stay on this iPhone. When Tray chooses, it sends a photo of the outfit, with your face left out, and those details. The same outfit, with the same pieces, does not leave again.</p>
          <p class="lead">Three matches come with your Apple ID. Deleting Tray deletes your jewelry. It does not return those matches, and installing Tray again does not start them over. A backup brings your jewelry and your saved looks to a new iPhone. An update does not erase your jewelry, your saved looks, or a year or a month you already pay for.</p>
          <p class="lead">When a year or a month ends, your jewelry stays, and Tray chooses on this iPhone until you pay again.</p>
          <button class="btn" type="button" data-go="${state.legalFrom || "settings"}">Done</button>
        </div>`, null);
    case "terms":
      return phone(`<div class="nav">${backBtn(state.legalFrom || "settings")}<h2>Terms</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <p class="lead">Three matches come with Tray, once. After that, Tray is $29.99 a year or $4.99 a month.</p>
          <p class="lead">Payment is charged to your Apple ID. A year or a month renews until you cancel in your Apple ID settings, at least a day before it renews. Your Apple ID is charged for the renewal within the day before it renews.</p>
          <p class="lead">Your jewelry stays on this iPhone, with the details of each piece. Deleting a saved look, or deleting Tray, does not bring a match back. Restore purchase, in Settings, brings a year or a month back onto this iPhone. When a year or a month ends, your jewelry stays, and Tray chooses on this iPhone until you pay again.</p>
          <p class="lead">Use Tray only for jewelry you own and for an outfit you want to match with that jewelry. You may not add a pornographic image, a sexually explicit image, or any image related to pornography. This is strictly prohibited. You are responsible for every photo you add. The owner of Tray is not responsible for a prohibited photo, or for any claim that arises from one.</p>
          <button class="btn" type="button" data-go="${state.legalFrom || "settings"}">Done</button>
        </div>`, null);
    case "help":
      return phone(`<div class="nav">${backBtn("settings")}<h2>Help</h2><span style="width:44px"></span></div>
        <div class="scroll">
          ${HELP.map(([q, a]) => `<div class="step"><div><b>${q}</b><span>${a}</span></div></div><div style="height:8px"></div>`).join("")}
          <p class="lead">Write to <a href="mailto:senthil930@gmail.com">senthil930@gmail.com</a>.</p>
          <button class="btn" type="button" data-go="settings">Done</button>
        </div>`, null);
    case "history":
      return phone(`<div class="nav">${backBtn("settings")}<h2>History</h2><span style="width:44px"></span></div>
        <div class="scroll">
          ${matchNote() ? `<p class="meta">${matchNote()}</p>` : ""}
          ${[
            ["ring", "Rose gold ring", "December 8, 2026, 5:17 PM"],
            ["nose", "Nose pin", "December 8, 2026, 4:02 PM"],
            ["jhumka", "Jhumkas", "December 7, 2026, 11:20 AM"],
            ["studs", "Small gold studs", "December 6, 2026, 9:05 AM"]
          ].map(([id, name, when]) => `<button class="rowlink history" type="button" data-go="piece"><img class="thumb" src="../assets/jewel-${id}.jpg" alt=""><span>${name}<small>${when}</small></span></button>`).join("")}
        </div>`, null);
    case "copy":
      return phone(`<div class="nav">${backBtn("settings")}<h2>Save a copy</h2><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column">
          <p class="lead">A page of your photos, names, and metals. Nothing leaves this iPhone.</p>
          <div class="stack">
            <button class="btn" type="button" data-go="copy" data-toast="Copy ready to share">Share the copy</button>
          </div>
        </div>`, null);
    case "tips":
      return phone(`<div class="nav">${backBtn("settings")}<h2>Photo tips</h2><span style="width:44px"></span></div>
        <div class="scroll">
          <img class="example" src="../assets/arrange-one.jpg" alt="One piece on plain cloth, in clear daylight">
          <div class="step"><div class="num">1</div><div><b>One piece</b><span>One piece sits alone on plain cloth, in clear daylight. A pair is one photo. A bangle stack is one photo.</span></div></div>
          <div style="height:8px"></div>
          <img class="example" src="../assets/arrange-all.jpg" alt="Pieces spaced on a plain table, in clear daylight">
          <div class="step"><div class="num">2</div><div><b>All of them</b><span>All of them sit apart on a plain table or floor, in the same light. A pair worn together stays together.</span></div></div>
          <div style="height:8px"></div>
          <div class="step"><div class="num">3</div><div><b>The outfit</b><span>For an outfit, step back. Neckline, sleeves, and color.</span></div></div>
          <div style="height:16px"></div>
          <button class="btn" type="button" data-go="settings">Done</button>
        </div>`, null);
    case "erase1":
      return phone(`<div class="nav">${backBtn("settings")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column;justify-content:flex-end">
        <h1 class="t">Erase your jewelry?</h1>
        <p class="lead">Every piece and every saved look on this iPhone will be deleted. Matches already used stay used.</p>
        <button class="btn" type="button" data-go="erase2">Continue</button>
        <button class="btn ghost" type="button" data-go="settings">Cancel</button>
      </div>`, null);
    case "erase2":
      return phone(`<div class="nav">${backBtn("settings")}<span style="width:44px"></span><span style="width:44px"></span></div>
        <div class="scroll" style="display:flex;flex-direction:column;justify-content:flex-end">
        <h1 class="t">This cannot be undone.</h1>
        <p class="lead">You do not sign in, so the photos cannot be brought back. This does not cancel the year or the month.</p>
        <button class="btn" type="button" data-go="box-empty" data-clear-save="1">Erase everything</button>
        <button class="btn ghost" type="button" data-go="settings">Cancel</button>
      </div>`, null);
    default:
      return phone(`<div class="scroll"><p>Missing screen</p></div>`, null);
  }
}

function matchGo() {
  if (state.boxCount < 1) {
    go("add-choice");
    return;
  }
  if (state.screen === "welcome" || state.screen === "how") state.from = "box-empty";
  else state.from = state.screen || "box";
  if (!state.disclosure) {
    go("disclosure");
    return;
  }
  go("outfit");
}

function drawFlow() {
  const groups = [];
  SCREENS.forEach(([group, id, name, skip]) => {
    if (!groups.length || groups[groups.length - 1].group !== group) groups.push({ group, items: [] });
    groups[groups.length - 1].items.push({ id, name, skip });
  });
  $("flow").innerHTML = groups.map(g => `<h2>${g.group}</h2>` + g.items.map(item =>
    `<button class="flow-btn${item.id === state.screen ? " on" : ""}" type="button" data-jump="${item.id}"><strong>${item.name}</strong><em>${item.skip}</em></button>`
  ).join("")).join("");
}

const LOOKS = [
  ["western", "Western"],
  ["indian", "Indian"],
  ["asia", "Asia"],
  ["middle", "Middle East"],
  ["africa", "Africa"],
  ["latin", "Latin"]
];

function drawStore() {
  const frames = [
    ["Everything you already own.", "box"],
    ["Photograph the dress.", "outfit"],
    ["The pieces that go with it.", "suggestion", ""],
    ["A quieter pair, and a heavier one.", "suggestion", "stronger"],
    ["Share the jewelry for this outfit, not every piece.", "share", ""],
    ["Your jewelry stays on this iPhone.", "privacy", ""]
  ];
  const saved = state.screen;
  const savedSize = state.size;
  const savedPair = state.storePair;
  state.size = "std";
  if (!LOOKS.some((item) => item[0] === state.look)) state.look = "western";
  const bar = `<div class="look-bar" role="group" aria-label="Dress">${LOOKS.map(([id, label]) =>
    `<button type="button" class="chip${state.look === id ? " on" : ""}" data-look="${id}">${label}</button>`
  ).join("")}</div>`;
  $("store").dataset.look = state.look;
  $("store").innerHTML = bar + frames.map(([title, id, pair]) => {
    state.screen = id;
    state.storePair = pair;
    state.toast = "";
    const html = screens();
    return `<article class="frame"><h3>${title}</h3><div class="device" data-size="std"><div class="glass">${html}</div></div></article>`;
  }).join("");
  state.screen = saved;
  state.size = savedSize;
  state.storePair = savedPair;
}

function renderAll(root) {
  if (!root) return;
  const savedScreen = state.screen;
  const savedToast = state.toast;
  let html = "";
  let last = "";
  SCREENS.forEach(([group, id, name, where]) => {
    if (group !== last) {
      html += `<h2>${group}</h2>`;
      last = group;
    }
    state.screen = id;
    state.toast = "";
    html += `<article class="frame" id="${id}"><h3>${name}</h3><p class="where">${where}</p><div class="device" data-size="std"><div class="glass">${screens()}</div></div></article>`;
  });
  root.innerHTML = html;
  state.screen = savedScreen;
  state.toast = savedToast;
}

function fit() {
  const device = $("device");
  const stage = $("stage");
  if (!device || !stage) return;
  device.style.transform = "none";
  const rect = device.getBoundingClientRect();
  const scale = Math.min(1, (stage.clientWidth - 8) / rect.width, (stage.clientHeight - 8) / rect.height);
  device.style.transform = `scale(${scale})`;
}

function draw() {
  $("device").dataset.size = state.size;
  $("glass").innerHTML = screens();
  const meta = SCREENS.find(s => s[1] === state.screen);
  $("path").innerHTML = meta
    ? `<b>${meta[2]}.</b> ${meta[3]}.`
    : "";
  drawFlow();
  const showStory = state.mode === "flow" && state.screen === "welcome";
  $("story").hidden = !showStory;
  $("walk").classList.toggle("with-story", showStory);
  if (state.mode === "store") drawStore();
  if (state.mode === "flow") requestAnimationFrame(fit);
}

document.body.addEventListener("click", (event) => {
  const t = event.target.closest("[data-go], [data-jump], [data-accept], [data-match], [data-save], [data-share], [data-copy], [data-size], [data-shutter], [data-plan], [data-paywall-dismiss], [data-restore], [data-manage], [data-face], [data-pick], [data-legal], [data-month], [data-look], [data-pair], [data-remove], #mode-flow, #mode-store");
  if (!t || !$("glass")) return;
  if (t.dataset.clearSave) state.saved = false;
  if (t.dataset.fromSettings) state.paywallFrom = "settings";
  if (t.dataset.paywallFrom) state.paywallFrom = t.dataset.paywallFrom;
  if (t.dataset.share) {
    state.shareFrom = state.screen === "look" ? "look" : "suggestion";
    state.toast = "Share sheet opened";
    draw();
    return;
  }
  if (t.dataset.copy) {
    state.toast = "Copy ready to share";
    draw();
    return;
  }
  if (t.dataset.save) {
    state.saved = true;
    state.toast = "Saved to Looks";
    draw();
    return;
  }
  if (t.dataset.accept) {
    state.disclosure = true;
    go("outfit");
    return;
  }
  if (t.dataset.shutter) {
    if (state.plan || state.freeLeft > 0) {
      if (!state.plan) state.pendingFree = true;
      go("waiting");
      return;
    }
    state.paywallFrom = "match";
    go("paywall");
    return;
  }
  if (t.dataset.plan) {
    state.plan = t.dataset.plan;
    go(state.paywallFrom === "settings" ? "settings" : "suggestion", {
      toast: state.plan === "year" ? "A year with Tray" : "A month with Tray"
    });
    return;
  }
  if (t.dataset.paywallDismiss) {
    go(paywallBack());
    return;
  }
  if (t.dataset.restore) {
    state.toast = state.plan ? "Restored on this iPhone" : "Nothing to restore";
    draw();
    return;
  }
  if (t.dataset.manage) {
    state.toast = "Opens where you pay Apple, in Settings";
    draw();
    return;
  }
  if (t.dataset.face) {
    state.face = !state.face;
    state.toast = "";
    draw();
    return;
  }
  if (t.dataset.pick) {
    const group = t.parentElement;
    if (t.dataset.pick === "one") {
      group.querySelectorAll("[data-pick='one']").forEach((button) => button.classList.remove("on"));
      t.classList.add("on");
    } else {
      t.classList.toggle("on");
    }
    return;
  }
  if (t.dataset.legal) {
    state.legalFrom = state.screen;
    go(t.dataset.legal);
    return;
  }
  if (t.dataset.month) {
    const next = new Date(state.calYear, state.calMonth + Number(t.dataset.month), 1);
    state.calYear = next.getFullYear();
    state.calMonth = next.getMonth();
    draw();
    return;
  }
  if (t.dataset.match || (t.dataset.go === "match")) {
    matchGo();
    return;
  }
  if (t.dataset.jump) {
    if (t.dataset.jump === "paywall") state.paywallFrom = "match";
    if (t.dataset.jump === "calendar") state.calendarHasLook = true;
    if (t.dataset.jump === "box-empty") state.boxCount = 0;
    if (t.dataset.jump === "box") state.boxCount = 8;
    if (t.dataset.jump === "share") state.shareFrom = "suggestion";
    if (t.dataset.jump === "privacy" || t.dataset.jump === "terms") state.legalFrom = "settings";
    if (t.dataset.jump === "discard") state.discardFrom = "confirm";
  if (t.dataset.jump === "piece") state.pieceFrom = "box";
    go(t.dataset.jump);
    return;
  }
  if (t.dataset.pair) {
    state.storePair = t.dataset.pair === "strong" ? "stronger" : "";
    draw();
    return;
  }
  if (t.dataset.look) {
    state.look = t.dataset.look;
    draw();
    return;
  }
  if (t.dataset.size) {
    state.size = t.dataset.size;
    document.querySelectorAll("#sizes .chip").forEach(c => c.classList.toggle("on", c.dataset.size === state.size));
    draw();
    return;
  }
  if (t.id === "mode-flow" || t.id === "mode-store") {
    state.mode = t.id === "mode-store" ? "store" : "flow";
    $("mode-flow").classList.toggle("on", state.mode === "flow");
    $("mode-store").classList.toggle("on", state.mode === "store");
    $("walk").hidden = state.mode === "store";
    $("store").hidden = state.mode !== "store";
    $("sizes").style.visibility = state.mode === "store" ? "hidden" : "visible";
    document.body.style.overflow = state.mode === "store" ? "auto" : "";
    document.documentElement.style.overflow = state.mode === "store" ? "auto" : "";
    draw();
    return;
  }
  if (t.dataset.remove) {
    const block = t.closest(".found");
    if (block) block.remove();
    const left = document.querySelectorAll(".found");
    if (left.length < 2) left.forEach((node) => {
      const button = node.querySelector("[data-remove]");
      if (button) button.remove();
    });
    return;
  }
  if (t.dataset.go === "piece") state.pieceFrom = state.screen === "history" ? "history" : "box";
  if (t.dataset.go === "discard") state.discardFrom = state.screen === "table-found" ? "table-found" : "confirm";
  if (t.dataset.go === "share") state.shareFrom = state.screen === "look" ? "look" : "suggestion";
  if (t.dataset.go === "calendar") state.calendarHasLook = state.saved || state.screen === "looks";
  if (t.dataset.go === "privacy" || t.dataset.go === "terms") state.legalFrom = state.screen;
  if (t.dataset.skipWelcome) {
    state.from = "box-empty";
    state.boxCount = 0;
  }
  if (t.dataset.go === "box-empty") state.boxCount = 0;
  if (t.dataset.go === "box" && state.screen === "confirm") state.boxCount = 8;
  if (t.dataset.go) go(t.dataset.go, t.dataset.toast ? { toast: t.dataset.toast } : undefined);
});

function boot() {
  const gallery = $("gallery");
  if (gallery) {
    renderAll(gallery);
    return;
  }
  const hash = location.hash.replace("#", "");
  if (hash === "store") {
    state.mode = "store";
    $("mode-flow").classList.remove("on");
    $("mode-store").classList.add("on");
    $("walk").hidden = true;
    $("store").hidden = false;
    $("sizes").style.visibility = "hidden";
    document.body.style.overflow = "auto";
    document.documentElement.style.overflow = "auto";
  } else if (SCREENS.some((s) => s[1] === hash)) {
    state.screen = hash;
  }
  draw();
}

window.addEventListener("resize", fit);
boot();

globalThis.Tray = {
  state,
  HELP,
  PIECES,
  SCREENS,
  go,
  matchGo,
  screens,
  previewPieceCount,
  calendarGrid,
  monthTitle,
  leftLine,
  icon,
  tabs,
  tabIcon,
  phone,
  task,
  tile,
  draw,
  drawFlow,
  drawStore,
  renderAll,
  fit,
  boot,
  reset,
  WAIT_LINES,
  waitSentence
};
