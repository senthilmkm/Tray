const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const test = require("node:test");
const { load } = require("./load");

load();
const { Tray } = globalThis;
const document = global.document;

function glass() {
  return document.getElementById("glass").innerHTML;
}

function click(selector) {
  const el = document.querySelector("#glass " + selector)
    || document.querySelector("#flow " + selector)
    || document.querySelector("#sizes " + selector)
    || document.querySelector(selector);
  assert.ok(el, selector);
  el.click();
}

function press(html) {
  const holder = document.createElement("div");
  holder.innerHTML = html;
  document.body.appendChild(holder);
  holder.firstElementChild.click();
  holder.remove();
}

function stubTimers() {
  const queued = [];
  const origSet = global.setTimeout;
  const origClear = global.clearTimeout;
  global.setTimeout = (fn) => {
    queued.push(fn);
    return queued.length;
  };
  global.clearTimeout = () => {};
  return {
    queued,
    restore() {
      global.setTimeout = origSet;
      global.clearTimeout = origClear;
    }
  };
}

test.describe("unit", { concurrency: false }, () => {
  test.beforeEach(() => {
    Tray.reset();
    location.hash = "";
    Tray.boot();
  });

  test("left line, icons, tabs, phone, and task", () => {
    assert.equal(Tray.leftLine(1), "1 match left.");
    assert.equal(Tray.leftLine(3), "3 matches left.");
    assert.match(Tray.icon("nope"), /jewel-studs.jpg/);
    assert.match(Tray.icon("haar"), /jewel-haar.jpg/);
    assert.match(Tray.tabs("Jewelry"), /Jewelry/);
    assert.match(Tray.tabs("Match"), /data-match="1"/);
    assert.match(Tray.tabs("Looks"), /Looks/);
    assert.match(Tray.tabs("Settings"), /Settings/);
    Tray.state.saved = true;
    assert.match(Tray.tabs("Looks"), /data-go="looks"/);
    Tray.state.saved = false;
    assert.match(Tray.tabs("Looks"), /data-go="looks-empty"/);
    Tray.state.toast = "Saved to Looks";
    assert.match(Tray.phone("<p>Body</p>", "Jewelry"), /Saved to Looks/);
    Tray.state.toast = "";
    assert.doesNotMatch(Tray.phone("<p>Body</p>", null), /class="toast"/);
    Tray.state._close = "box";
    assert.match(Tray.task("Title", "<p>x</p>", "<p>foot</p>"), /Title/);
    Tray.state._close = "";
    assert.match(Tray.task("Title", "<p>x</p>"), /data-go="box"/);
  });

  test("calendar uses the real month and marks only 7 December 2026", () => {
    Tray.state.calendarHasLook = true;
    Tray.state.calYear = 2026;
    Tray.state.calMonth = 11;
    assert.equal(Tray.monthTitle(), "December 2026");
    let grid = Tray.calendarGrid();
    assert.equal((grid.match(/<button class="day"/g) || []).length, 1);
    assert.match(grid, /data-go="look">7</);
    Tray.state.calMonth = 10;
    assert.equal(Tray.monthTitle(), "November 2026");
    grid = Tray.calendarGrid();
    assert.equal((grid.match(/<button class="day"/g) || []).length, 0);
    assert.equal((grid.match(/class="day"/g) || []).length, 30);
    Tray.state.calendarHasLook = false;
    Tray.state.calMonth = 11;
    grid = Tray.calendarGrid();
    assert.equal((grid.match(/<button class="day"/g) || []).length, 0);
  });

  test("every named screen renders, and an unknown screen says it is missing", () => {
    for (const row of Tray.SCREENS) {
      Tray.state.screen = row[1];
      Tray.draw();
      assert.doesNotMatch(glass(), /Missing screen/);
      assert.match(document.getElementById("path").textContent, new RegExp(row[2]));
    }
    Tray.state.boxCount = 0;
    Tray.state.screen = "confirm";
    Tray.draw();
    assert.doesNotMatch(glass(), /Worn with/);
    Tray.state.boxCount = 8;
    Tray.state.size = "std";
    Tray.state.screen = "box";
    assert.match(Tray.screens(), /8 pieces/);
    Tray.state.size = "max";
    assert.match(Tray.screens(), /8 pieces/);
    Tray.state.size = "se";
    assert.match(Tray.screens(), /8 pieces/);
    assert.equal(Tray.previewPieceCount("std", 0), "");
    assert.equal(Tray.previewPieceCount("std", -2), "");
    assert.equal(Tray.previewPieceCount("std", 1), "1 piece");
    assert.equal(Tray.previewPieceCount("std", 2), "2 pieces");
    assert.equal(Tray.previewPieceCount("nope", 8), "8 pieces");
    Tray.state.size = "std";
    Tray.state.screen = "missing";
    Tray.draw();
    assert.match(glass(), /Missing screen/);
    assert.equal(document.getElementById("path").textContent, "");
  });

  test("screen copy follows plan, face, one piece, and the calendar lead", () => {
    Tray.state.screen = "waiting";
    Tray.state.plan = "";
    Tray.state.freeLeft = 1;
    Tray.state.screen = "table-found";
    assert.match(Tray.screens(), /Read from this photo\. Name, category, metal, and how it looks are filled in/);
    assert.match(Tray.screens(), /Small gold studs/);
    assert.match(Tray.screens(), /Silver hoops/);
    assert.match(Tray.screens(), /Rose gold ring/);
    assert.match(Tray.screens(), /data-go="discard"/);
    Tray.draw();
    document.querySelector("#glass [data-go='discard']").click();
    assert.equal(Tray.state.screen, "discard");
    assert.equal(Tray.state.discardFrom, "table-found");
    assert.match(glass(), /The pieces will not be added/);
    Tray.state.screen = "confirm";
    Tray.draw();
    document.querySelector("#glass [data-go='discard']").click();
    assert.equal(Tray.state.discardFrom, "confirm");
    assert.match(glass(), /The piece will not be added/);
    document.querySelector("[data-jump='discard']").click();
    assert.equal(Tray.state.discardFrom, "confirm");
    Tray.state.screen = "table-found";
    Tray.draw();
    const start = document.querySelectorAll("#glass .found").length;
    document.querySelector("#glass [data-remove]").click();
    assert.equal(document.querySelectorAll("#glass .found").length, start - 1);
    while (document.querySelectorAll("#glass .found").length > 1) {
      document.querySelector("#glass [data-remove]").click();
    }
    assert.equal(document.querySelectorAll("#glass [data-remove]").length, 0);
    document.getElementById("glass").innerHTML = `<div class="found"></div><div class="found"><button type="button" data-remove="1">Remove</button></div>`;
    document.querySelector("#glass [data-remove]").click();
    assert.equal(document.querySelectorAll("#glass .found").length, 1);
    const orphan = document.createElement("button");
    orphan.setAttribute("data-remove", "1");
    document.body.appendChild(orphan);
    orphan.click();
    orphan.remove();
    Tray.state.discardFrom = "confirm";
    Tray.state.screen = "waiting";
    Tray.state.waitStep = 0;
    assert.match(Tray.screens(), /class="spin"/);
    assert.match(Tray.screens(), /One moment/);
    assert.match(Tray.screens(), /Looking at the outfit and a few pieces/);
    assert.doesNotMatch(Tray.screens(), /Stay on this screen/);
    Tray.state.waitStep = 3;
    assert.match(Tray.screens(), /Stay on this screen\. The choice appears here/);
    assert.doesNotMatch(Tray.screens(), /Looking at the outfit and a few pieces/);
    Tray.state.waitStep = 14;
    assert.match(Tray.screens(), /The pieces for this outfit are next/);
    Tray.state.waitStep = 15;
    assert.match(Tray.screens(), /Looking at the outfit and a few pieces/);
    assert.deepEqual(Tray.WAIT_LINES, [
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
    Tray.state.waitStep = 0;
    assert.doesNotMatch(Tray.screens(), /match left/);
    Tray.state.screen = "suggestion";
    assert.match(Tray.screens(), /Wear this/);
    assert.doesNotMatch(Tray.screens(), /Chosen for this outfit/);
    assert.doesNotMatch(Tray.screens(), /For this outfit/);
    assert.match(Tray.screens(), /1 match left/);
    Tray.state.plan = "year";
    assert.doesNotMatch(Tray.screens(), /match left/);

    Tray.state.plan = "";
    Tray.state.matchesLeft = 0;
    Tray.state.screen = "paywall";
    assert.match(Tray.screens(), /The three matches are used/);
    Tray.state.screen = "settings";
    assert.match(Tray.screens(), /The three matches are used/);
    Tray.state.screen = "history";
    assert.match(Tray.screens(), /The three matches are used/);
    Tray.state.screen = "box";
    assert.match(Tray.screens(), /data-paywall-from="box">The three matches are used\./);
    Tray.draw();
    click('[data-paywall-from="box"]');
    assert.equal(Tray.state.screen, "paywall");
    assert.equal(Tray.state.paywallFrom, "box");
    assert.match(Tray.screens(), /data-go="box"/);
    Tray.state.plan = "month";
    Tray.state.screen = "paywall";
    assert.doesNotMatch(Tray.screens(), /The three matches are used/);
    Tray.state.plan = "year";
    Tray.state.screen = "history";
    assert.doesNotMatch(Tray.screens(), /The three matches are used/);
    Tray.state.screen = "box";
    assert.doesNotMatch(Tray.screens(), /data-paywall-from="box"/);
    Tray.state.plan = "";
    Tray.state.paywallFrom = "match";
    Tray.state.matchesLeft = 2;
    Tray.state.screen = "settings";
    assert.match(Tray.screens(), /2 matches left/);
    Tray.state.plan = "year";
    assert.match(Tray.screens(), /Opens where you pay Apple/);
    Tray.state.plan = "";
    Tray.state.matchesLeft = null;
    Tray.state.screen = "suggestion";
    Tray.state.boxCount = 8;
    assert.doesNotMatch(Tray.screens(), /You have one piece/);
    Tray.state.boxCount = 1;
    assert.doesNotMatch(Tray.screens(), /You have one piece/);
    assert.match(Tray.screens(), /Wear this/);
    assert.doesNotMatch(Tray.screens(), /For this outfit/);
    Tray.state.screen = "looks";
    assert.match(Tray.screens(), /look-card/);
    assert.match(Tray.screens(), /look-outfit/);
    assert.doesNotMatch(Tray.screens(), /For this outfit/);
    assert.doesNotMatch(Tray.screens(), /This does not use a match/);
    assert.match(Tray.screens(), /Small gold studs/);
    assert.match(Tray.screens(), /Match an outfit/);
    assert.match(Tray.screens(), /Piece, sentence, or day/);
    Tray.state.screen = "look";
    assert.match(Tray.screens(), /outfit-full"><\/div>\s*<div class="pair">/);
    assert.doesNotMatch(Tray.screens(), /For this outfit/);
    Tray.state.screen = "offline";
    assert.match(Tray.screens(), /From your jewelry/);
    assert.match(Tray.screens(), /Tray could not finish\. These pieces are on this iPhone\./);
    assert.doesNotMatch(Tray.screens(), /This does not use a match/);
    assert.doesNotMatch(Tray.screens(), /Wear this/);
    assert.doesNotMatch(Tray.screens(), /For this outfit/);
    Tray.state.screen = "suggestion";
    assert.match(Tray.screens(), /Wear this/);
    assert.doesNotMatch(Tray.screens(), /Try another piece/);

    Tray.state.screen = "settings";
    Tray.state.face = false;
    Tray.state.plan = "";
    assert.match(Tray.screens(), /class="off">Off\.<\/span> Your jewelry stays unlocked/);
    assert.match(Tray.screens(), /Three matches come first/);
    assert.match(Tray.screens(), /\$29\.99 a year, or \$4\.99 a month/);
    assert.match(Tray.screens(), /When each piece was saved/);
    assert.match(Tray.screens(), /data-go="paywall"/);
    assert.match(Tray.screens(), /Tray on this iPhone · 1\.0\.0 \(1\)/);
    Tray.state.face = true;
    Tray.state.plan = "year";
    assert.match(Tray.screens(), /class="on">On\.<\/span> Tray asks/);
    assert.match(Tray.screens(), />A year with Tray<small>Opens where you pay Apple\./);
    assert.match(Tray.screens(), /data-manage="1"/);
    Tray.state.plan = "month";
    assert.match(Tray.screens(), />A month with Tray<small>Opens where you pay Apple\./);

    Tray.state.screen = "box";
    Tray.draw();
    click(".tile");
    assert.equal(Tray.state.pieceFrom, "box");
    Tray.state.screen = "history";
    Tray.draw();
    click(".history");
    assert.equal(Tray.state.screen, "piece");
    assert.equal(Tray.state.pieceFrom, "history");
    assert.match(glass(), /data-go="history"/);

    Tray.state.screen = "calendar";
    Tray.state.calendarHasLook = true;
    Tray.state.calYear = 2026;
    Tray.state.calMonth = 11;
    assert.match(Tray.screens(), /data-go="look"/);
    assert.match(Tray.screens(), /data-go="looks"/);
    Tray.state.calendarHasLook = false;
    assert.doesNotMatch(Tray.screens(), /data-go="look"/);
    assert.match(Tray.screens(), /data-go="looks-empty"/);
    Tray.state.calendarHasLook = true;
    Tray.state.calYear = 2025;
    assert.doesNotMatch(Tray.screens(), /data-go="look"/);
    Tray.state.calYear = 2026;
    Tray.state.calMonth = 0;
    assert.doesNotMatch(Tray.screens(), /data-go="look"/);

    Tray.state.screen = "welcome";
    assert.match(Tray.screens(), /assets\/welcome-pieces\.mp4/);
    const screensCss = fs.readFileSync(path.join(__dirname, "..", "docs", "screens.css"), "utf8");
    assert.match(screensCss, /\.welcome-clip \{[^}]*object-fit: contain/s);
    assert.match(screensCss, /\.welcome-clip \{[^}]*aspect-ratio: 9 \/ 16/s);
    assert.match(screensCss, /\.welcome-clip \{[^}]*flex-shrink: 0/s);
    assert.match(Tray.screens(), /She photographs her jewelry, then the outfit/);
    Tray.state.screen = "disclosure";
    Tray.state.from = "";
    assert.match(Tray.screens(), /data-go="box-empty"/);
    Tray.state.screen = "privacy";
    Tray.state.legalFrom = "";
    assert.match(Tray.screens(), /data-go="settings"/);
    Tray.state.screen = "terms";
    assert.match(Tray.screens(), /\$29\.99 a year/);
    assert.match(Tray.screens(), /until you pay again/);
  });

  test("match routing, spend, cancel, and a late answer", () => {
    const timers = stubTimers();
    try {
      Tray.state.boxCount = 0;
      Tray.state.disclosure = true;
      Tray.matchGo();
      assert.equal(Tray.state.screen, "add-choice");
      assert.match(Tray.screens(), /data-go="box-empty"/);
      Tray.state.boxCount = 8;
      assert.match(Tray.screens(), /data-go="box"/);

      Tray.reset();
      Tray.state.boxCount = 8;
      Tray.state.disclosure = false;
      Tray.state.screen = "welcome";
      Tray.matchGo();
      assert.equal(Tray.state.from, "box-empty");
      assert.equal(Tray.state.screen, "disclosure");

      Tray.state.disclosure = false;
      Tray.state.screen = "how";
      Tray.matchGo();
      assert.equal(Tray.state.from, "box-empty");

      Tray.state.disclosure = false;
      Tray.state.screen = "looks-empty";
      Tray.matchGo();
      assert.equal(Tray.state.from, "looks-empty");

      Tray.state.disclosure = false;
      Tray.state.screen = "looks";
      Tray.matchGo();
      assert.equal(Tray.state.from, "looks");

      Tray.state.disclosure = false;
      Tray.state.screen = "settings";
      Tray.matchGo();
      assert.equal(Tray.state.from, "settings");

      Tray.state.disclosure = false;
      Tray.state.screen = "";
      Tray.matchGo();
      assert.equal(Tray.state.from, "box");

      Tray.state.disclosure = true;
      Tray.state.boxCount = 8;
      Tray.state.screen = "box";
      Tray.matchGo();
      assert.equal(Tray.state.screen, "outfit");

      Tray.go("box");
      Tray.go("box", { toast: "Saved with your jewelry" });
      assert.equal(Tray.state.toast, "Saved with your jewelry");

      Tray.state.pendingFree = false;
      Tray.state.plan = "";
      Tray.state.freeLeft = 3;
      Tray.state.screen = "box";
      Tray.go("suggestion", { spend: true });
      assert.equal(Tray.state.freeLeft, 3);

      Tray.state.pendingFree = true;
      Tray.state.plan = "year";
      Tray.state.freeLeft = 3;
      Tray.state.screen = "waiting";
      Tray.go("suggestion", { spend: true });
      assert.equal(Tray.state.freeLeft, 3);
      assert.equal(Tray.state.pendingFree, false);

      Tray.state.pendingFree = true;
      Tray.state.plan = "";
      Tray.state.freeLeft = 2;
      Tray.state.screen = "waiting";
      Tray.go("box");
      assert.equal(Tray.state.freeLeft, 2);
      assert.equal(Tray.state.pendingFree, false);

      Tray.state.screen = "waiting";
      Tray.state.pendingFree = false;
      Tray.go("waiting");
      assert.equal(Tray.state.screen, "waiting");

      Tray.state.pendingFree = true;
      Tray.state.plan = "";
      Tray.state.freeLeft = 3;
      Tray.state.screen = "box";
      Tray.go("waiting");
      assert.equal(timers.queued.length > 0, true);
      const late = timers.queued[timers.queued.length - 1];
      Tray.state.screen = "box";
      late();
      assert.equal(Tray.state.freeLeft, 3);

      Tray.state.pendingFree = true;
      Tray.state.freeLeft = 3;
      Tray.state.screen = "box";
      Tray.go("waiting");
      timers.queued[timers.queued.length - 1]();
      assert.equal(Tray.state.screen, "suggestion");
      assert.equal(Tray.state.freeLeft, 2);

      const stale = timers.queued[timers.queued.length - 2];
      stale();
      assert.equal(Tray.state.freeLeft, 2);

      Tray.state.paywallFrom = "match";
      Tray.state.from = "looks";
      Tray.state.screen = "paywall";
      Tray.draw();
      click('[data-paywall-dismiss="1"]');
      assert.equal(Tray.state.screen, "looks");
      Tray.state.paywallFrom = "match";
      Tray.state.from = "looks-empty";
      Tray.state.screen = "paywall";
      Tray.draw();
      click('[data-paywall-dismiss="1"]');
      assert.equal(Tray.state.screen, "looks-empty");
    } finally {
      timers.restore();
    }
  });

  test("help in the app matches support.html word for word", () => {
    const support = fs.readFileSync(path.join(__dirname, "../docs/support.html"), "utf8");
    const blocks = [...support.matchAll(/<h2>(.*?)<\/h2>\s*<p>(.*?)<\/p>/gs)];
    assert.equal(blocks.length, Tray.HELP.length);
    blocks.forEach((block, index) => {
      assert.equal(block[1], Tray.HELP[index][0]);
      assert.equal(block[2], Tray.HELP[index][1]);
    });
  });

  test("boot reads a store hash, a screen hash, and an unknown hash", () => {
    location.hash = "#store";
    Tray.boot();
    assert.equal(Tray.state.mode, "store");
    assert.equal(document.getElementById("store").hidden, false);
    assert.equal(document.querySelectorAll("#store article").length, 6);

    location.hash = "#paywall";
    Tray.reset();
    location.hash = "#paywall";
    Tray.boot();
    assert.equal(Tray.state.screen, "paywall");
    assert.match(glass(), /\$29\.99 a year/);

    location.hash = "#no-such-screen";
    Tray.boot();
    assert.equal(Tray.state.screen, "paywall");

    window.dispatchEvent(new window.Event("resize"));
    Tray.state.mode = "flow";
    Tray.fit();
    Tray.state.mode = "store";
    Tray.draw();
    assert.equal(document.querySelectorAll("#store article").length, 6);
  });

  test("the preview shows every screen", () => {
    assert.equal(Tray.renderAll(null), undefined);
    const root = document.createElement("div");
    root.id = "gallery";
    document.body.appendChild(root);
    const before = Tray.state.screen;
    Tray.renderAll(root);
    assert.equal(Tray.state.screen, before);
    const groups = new Set(Tray.SCREENS.map((row) => row[0]));
    assert.equal(root.querySelectorAll(":scope > h2").length, groups.size);
    for (const row of Tray.SCREENS) {
      const frame = root.querySelector("#" + row[1]);
      assert.ok(frame, row[1]);
      assert.equal(frame.querySelector("h3").textContent, row[2]);
      assert.equal(frame.querySelector(".where").textContent, row[3]);
      assert.doesNotMatch(frame.querySelector(".glass").textContent, /Missing screen/);
    }
    const device = document.getElementById("device");
    const stage = document.getElementById("stage");
    const stageParent = stage.parentNode;
    device.remove();
    Tray.fit();
    stage.appendChild(device);
    stage.remove();
    Tray.fit();
    stageParent.appendChild(stage);
    const glassNode = document.getElementById("glass");
    const glassParent = glassNode.parentNode;
    const button = document.createElement("button");
    button.dataset.go = "help";
    document.body.appendChild(button);
    glassNode.remove();
    button.click();
    assert.equal(Tray.state.screen, before);
    glassParent.appendChild(glassNode);
    button.remove();
    Tray.boot();
    assert.equal(root.querySelectorAll("article").length, Tray.SCREENS.length);
    root.remove();
    location.hash = "#welcome";
    Tray.state.mode = "flow";
    Tray.boot();
    assert.equal(Tray.state.screen, "welcome");
  });
});
