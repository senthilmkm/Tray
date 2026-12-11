const assert = require("node:assert/strict");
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
  const target = holder.querySelector("button, [data-go], [data-pick], [data-month]");
  (target || holder.firstElementChild).click();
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
    finish() {
      const fn = queued[queued.length - 1];
      assert.equal(typeof fn, "function");
      fn();
    },
    restore() {
      global.setTimeout = origSet;
      global.clearTimeout = origClear;
    }
  };
}

test.describe("regression", { concurrency: false }, () => {
  test.beforeEach(() => {
    Tray.reset();
    location.hash = "";
    Tray.boot();
  });

  test("continue opens daylight, then the choice, then back lands in an empty box", () => {
    assert.equal(document.getElementById("story").hidden, false);
    assert.match(document.getElementById("story").textContent, /wedding guest/);
    click('[data-skip-welcome="1"]');
    assert.equal(document.getElementById("story").hidden, true);
    assert.equal(Tray.state.screen, "how");
    assert.match(glass(), /In clear daylight/);
    assert.match(glass(), /A pair of earrings is one piece/);
    assert.match(glass(), /A pair worn together stays together/);
    click('[data-go="add-choice"]');
    assert.equal(Tray.state.screen, "add-choice");
    assert.match(glass(), /How do you want to add your jewelry/);
    click('[data-go="box-empty"]');
    assert.equal(Tray.state.screen, "box-empty");
    assert.equal(Tray.state.boxCount, 0);
    click('[data-match="1"]');
    assert.equal(Tray.state.screen, "add-choice");
    assert.equal(Tray.state.freeLeft, 3);
    click('[data-go="camera"]');
    assert.equal(Tray.state.screen, "camera");
  });

  test("a match is spent only when the call is accepted", () => {
    const timers = stubTimers();
    try {
      Tray.state.boxCount = 8;
      Tray.state.disclosure = false;
      Tray.state.screen = "box";
      Tray.draw();
      click('[data-match="1"]');
      assert.equal(Tray.state.screen, "disclosure");
      click('[data-accept="1"]');
      assert.equal(Tray.state.screen, "outfit");
      click('[data-shutter="1"]');
      assert.equal(Tray.state.screen, "waiting");
      assert.doesNotMatch(glass(), /matches left/);
      assert.equal(Tray.state.freeLeft, 3);
      click('[data-go="box"]');
      assert.equal(Tray.state.screen, "box");
      assert.equal(Tray.state.freeLeft, 3);

      click('[data-match="1"]');
      click('[data-shutter="1"]');
      timers.finish();
      assert.equal(Tray.state.screen, "suggestion");
      assert.match(glass(), /2 matches left/);
      assert.equal(Tray.state.freeLeft, 2);
      click('[data-save="1"]');
      assert.equal(Tray.state.saved, true);
      assert.match(glass(), /Saved to Looks/);
      assert.equal(Tray.state.freeLeft, 2);

      click('[data-jump="looks"]');
      click(".look-card");
      click('[data-go="delete-look"]');
      click('[data-clear-save="1"]');
      assert.equal(Tray.state.saved, false);
      assert.equal(Tray.state.freeLeft, 2);
    } finally {
      timers.restore();
    }
  });

  test("the fourth match opens the paywall, and a year does not spend a free match", () => {
    const timers = stubTimers();
    try {
      Tray.state.disclosure = true;
      Tray.state.boxCount = 8;
      Tray.state.freeLeft = 0;
      Tray.state.screen = "outfit";
      Tray.draw();
      click('[data-shutter="1"]');
      assert.equal(Tray.state.screen, "paywall");
      assert.match(glass(), /\$29\.99 a year/);
      assert.match(glass(), /\$4\.99 a month/);
      assert.match(glass(), /not a free trial/);
      assert.match(glass(), /Naming a piece does not use a match/);
      assert.match(glass(), /Your jewelry stays on this iPhone/);
      const paywall = glass();
      assert.ok(paywall.indexOf('data-plan="year"') < paywall.indexOf('data-legal="privacy"'));
      assert.ok(paywall.indexOf('data-legal="privacy"') < paywall.indexOf('data-legal="terms"'));
      assert.ok(paywall.indexOf('data-legal="terms"') < paywall.indexOf('data-restore="1"'));
      assert.match(paywall, /Restore purchases/);
      assert.match(paywall, /outfit-western\.jpg/);
      click('[data-paywall-dismiss="1"]');
      assert.equal(Tray.state.screen, "box");
      assert.doesNotMatch(glass(), /From your jewelry/);
      Tray.state.paywallFrom = "match";
      Tray.state.screen = "paywall";
      Tray.draw();
      click('[data-plan="year"]');
      assert.equal(Tray.state.screen, "suggestion");
      assert.match(glass(), /A year with Tray/);

      Tray.state.freeLeft = 1;
      Tray.state.plan = "year";
      Tray.state.screen = "outfit";
      Tray.draw();
      click('[data-shutter="1"]');
      timers.finish();
      assert.equal(Tray.state.freeLeft, 1);
      assert.equal(Tray.state.screen, "suggestion");
    } finally {
      timers.restore();
    }
  });

  test("paywall from settings returns to settings, and restore reports the purchase", () => {
    click('[data-jump="settings"]');
    click('[data-from-settings="1"]');
    assert.equal(Tray.state.screen, "paywall");
    assert.equal(Tray.state.paywallFrom, "settings");
    assert.doesNotMatch(glass(), /outfit-western/);
    click('[data-legal="terms"]');
    assert.equal(Tray.state.screen, "terms");
    click(".btn");
    assert.equal(Tray.state.screen, "paywall");
    click('[data-legal="privacy"]');
    click(".btn");
    assert.equal(Tray.state.screen, "paywall");
    click('[data-plan="month"]');
    assert.equal(Tray.state.plan, "month");
    assert.equal(Tray.state.screen, "settings");
    assert.match(glass(), /A month with Tray/);
    click('[data-restore="1"]');
    assert.match(glass(), /Restored on this iPhone/);
    click('[data-manage="1"]');
    assert.match(glass(), /Opens where you pay Apple, in Settings/);

    Tray.state.plan = "";
    Tray.draw();
    click('[data-restore="1"]');
    assert.match(glass(), /Nothing to restore/);
    click('[data-from-settings="1"]');
    click('[data-plan="year"]');
    assert.equal(Tray.state.plan, "year");
    assert.equal(Tray.state.screen, "settings");
  });

  test("not now on a settings paywall stays in settings", () => {
    click('[data-jump="settings"]');
    click('[data-from-settings="1"]');
    click('[data-paywall-dismiss="1"]');
    assert.equal(Tray.state.screen, "settings");
  });

  test("erase clears the box and keeps a spent match spent", () => {
    Tray.state.freeLeft = 1;
    Tray.state.saved = true;
    Tray.state.boxCount = 8;
    click('[data-jump="settings"]');
    click('[data-go="erase1"]');
    click('[data-go="erase2"]');
    click('[data-clear-save="1"]');
    assert.equal(Tray.state.screen, "box-empty");
    assert.equal(Tray.state.boxCount, 0);
    assert.equal(Tray.state.saved, false);
    assert.equal(Tray.state.freeLeft, 1);
    click('[data-go="settings"]');
    assert.equal(Tray.state.screen, "settings");
  });

  test("saving a piece fills the box, and tags can be chosen", () => {
    click('[data-jump="confirm"]');
    assert.match(glass(), /Nose pin/);
    assert.match(glass(), /Celebration/);
    press('<div class="opts"><button class="mini on" type="button" data-pick="one">Earrings</button><button class="mini" type="button" data-pick="one">Ring</button></div>');
    click('[data-go="box"]');
    assert.equal(Tray.state.screen, "box");
    assert.equal(Tray.state.boxCount, 8);
    assert.match(glass(), /Saved with your jewelry/);
    click('[data-go="filters"]');
    press('<button class="mini" type="button" data-pick="many">Silver</button>');
    click('[data-go="box"]');
    assert.equal(Tray.state.screen, "box");
  });

  test("share returns to the look or the suggestion, and the calendar moves by month", () => {
    Tray.state.saved = true;
    Tray.state.screen = "look";
    Tray.draw();
    click('[data-share="1"]');
    assert.equal(Tray.state.shareFrom, "look");
    assert.equal(Tray.state.screen, "look");
    assert.match(glass(), /Share sheet opened/);

    Tray.state.screen = "suggestion";
    Tray.draw();
    click('[data-share="1"]');
    assert.equal(Tray.state.shareFrom, "suggestion");
    assert.equal(Tray.state.screen, "suggestion");
    assert.match(glass(), /Share sheet opened/);
    Tray.state.screen = "look";
    press('<button type="button" data-go="share"></button>');
    assert.equal(Tray.state.shareFrom, "look");
    Tray.state.screen = "box";
    press('<button type="button" data-go="share"></button>');
    assert.equal(Tray.state.shareFrom, "suggestion");

    Tray.state.saved = true;
    Tray.state.screen = "looks";
    Tray.draw();
    click('[aria-label="Calendar"]');
    assert.equal(Tray.state.calendarHasLook, true);
    assert.match(glass(), /December 2026/);
    assert.match(glass(), /data-go="look">7/);
    click('[data-month="-1"]');
    assert.match(glass(), /November 2026/);
    assert.doesNotMatch(glass(), /<button class="day"/);
    click('[data-month="1"]');
    assert.match(glass(), /December 2026/);
    click("button.day");
    assert.equal(Tray.state.screen, "look");

    Tray.state.saved = false;
    Tray.state.screen = "looks";
    Tray.draw();
    click('[aria-label="Calendar"]');
    assert.equal(Tray.state.calendarHasLook, true);

    Tray.state.saved = false;
    Tray.state.screen = "looks-empty";
    Tray.draw();
    click('[aria-label="Calendar"]');
    assert.equal(Tray.state.calendarHasLook, false);
    assert.match(glass(), /December 2026/);
    assert.doesNotMatch(glass(), /<button class="day"/);
  });

  test("one piece still gets a combination", () => {
    Tray.state.boxCount = 1;
    Tray.state.disclosure = true;
    Tray.state.screen = "box";
    Tray.draw();
    click('[data-match="1"]');
    assert.equal(Tray.state.screen, "outfit");
    Tray.state.screen = "suggestion";
    Tray.draw();
    assert.match(glass(), /Wear this/);
    assert.doesNotMatch(glass(), /For this outfit/);
    assert.doesNotMatch(glass(), /You have one piece/);
    assert.doesNotMatch(glass(), />Swap</);
  });

  test("face id, photo tips, sizes, and the two modes", () => {
    click('[data-jump="settings"]');
    click('[data-face="1"]');
    assert.equal(Tray.state.face, true);
    assert.match(glass(), /class="on">On\.<\/span> Tray asks when you open it/);
    assert.doesNotMatch(glass(), /Tray will ask the next time you open it/);
    click('[data-face="1"]');
    assert.equal(Tray.state.face, false);
    click('[data-go="tips"]');
    assert.match(glass(), /One piece sits alone on plain cloth, in clear daylight/);
    click('[data-go="settings"]');
    click('[data-copy="1"]');
    assert.equal(Tray.state.screen, "settings");
    assert.match(glass(), /Copy ready to share/);
    click('[data-jump="settings"]');
    click('[data-go="help"]');
    assert.match(glass(), /Do my jewelry photos leave this iPhone/);
    click('[data-go="settings"]');
    click('[data-go="privacy"]');
    assert.equal(Tray.state.legalFrom, "settings");
    click(".btn");
    assert.equal(Tray.state.screen, "settings");
    click('[data-go="terms"]');
    assert.equal(Tray.state.legalFrom, "settings");
    click(".btn");
    assert.equal(Tray.state.screen, "settings");

    click('[data-size="se"]');
    assert.equal(Tray.state.size, "se");
    assert.equal(document.querySelector('#sizes [data-size="se"]').classList.contains("on"), true);
    Tray.state.look = "nope";
    click("#mode-store");
    assert.equal(Tray.state.mode, "store");
    assert.equal(Tray.state.look, "western");
    assert.equal(document.getElementById("store").dataset.look, "western");
    click('[data-look="indian"]');
    assert.equal(Tray.state.look, "indian");
    assert.equal(document.getElementById("store").dataset.look, "indian");
    assert.equal(document.querySelector('button[data-look="indian"]').classList.contains("on"), true);
    assert.equal(document.getElementById("walk").hidden, true);
    const frames = document.querySelectorAll("#store article");
    assert.match(frames[2].innerHTML, /Small gold studs/);
    assert.match(frames[2].innerHTML, /Short chain/);
    assert.match(frames[3].innerHTML, /Jhumkas/);
    assert.match(frames[3].innerHTML, /Temple haar/);
    assert.match(frames[3].innerHTML, /Wear the Small gold studs instead/);
    frames[2].querySelector("[data-pair]").click();
    assert.equal(Tray.state.storePair, "stronger");
    document.querySelectorAll("#store article")[3].querySelector("[data-pair]").click();
    assert.equal(Tray.state.storePair, "");
    click("#mode-flow");
    assert.equal(Tray.state.mode, "flow");
    assert.equal(document.getElementById("walk").hidden, false);
    document.querySelector(".brand").click();
    assert.equal(Tray.state.mode, "flow");
  });

  test("a direct match control and the sidebar jumps set the same state as the screens", () => {
    press('<button type="button" data-go="match">Match</button>');
    assert.equal(Tray.state.screen, "disclosure");
    click('[data-jump="box"]');
    assert.equal(Tray.state.boxCount, 8);
    click('[data-jump="box-empty"]');
    assert.equal(Tray.state.boxCount, 0);
    click('[data-jump="calendar"]');
    assert.equal(Tray.state.calendarHasLook, true);
    click('[data-jump="share"]');
    assert.equal(Tray.state.shareFrom, "suggestion");
    click('[data-jump="privacy"]');
    assert.equal(Tray.state.legalFrom, "settings");
    click('[data-jump="terms"]');
    assert.equal(Tray.state.legalFrom, "settings");
    click('[data-jump="paywall"]');
    assert.equal(Tray.state.paywallFrom, "match");
    click('[data-jump="welcome"]');
    assert.equal(Tray.state.screen, "welcome");
    click('[data-jump="piece"]');
    click('[data-go="box"]');
    assert.equal(Tray.state.screen, "box");
    assert.equal(Tray.state.boxCount, 0);
    press('<button type="button" data-go="how"><span>Continue</span></button>');
    assert.equal(Tray.state.screen, "how");
    const row = document.querySelector(".look-card");
    if (row) row.click();
  });

  test("not this, swap, bad photo, denied camera, and quality stay on the phone", () => {
    click('[data-jump="suggestion"]');
    assert.match(glass(), /Back does not save this look/);
    assert.match(glass(), /Wear the Jhumkas instead/);
    assert.match(glass(), /Choose a different piece/);
    assert.doesNotMatch(glass(), /Try another piece/);
    assert.equal(Tray.state.freeLeft, 3);
    click('[data-go="swap"]');
    assert.equal(Tray.state.screen, "swap");
    assert.match(glass(), /Choose a different piece/);
    Tray.state.storePair = "stronger";
    click('[data-jump="swap"]');
    assert.match(glass(), /Small gold studs/);
    Tray.state.storePair = "";
    click('[data-go="suggestion"]');
    click('[data-jump="bad"]');
    click('[data-go="outfit"]');
    click('[data-jump="denied"]');
    press('<button type="button" data-go="denied" data-toast="Opens iPhone Settings">Open Settings</button>');
    assert.match(glass(), /Opens iPhone Settings/);
    click('[data-jump="quality"]');
    assert.match(glass(), /Keep/);
    click('[data-go="confirm"]');
    assert.equal(Tray.state.screen, "confirm");
  });

  test("each step names where it goes", () => {
    Tray.state.screen = "welcome";
    Tray.draw();
    assert.match(glass(), /jewelry on this iPhone/);
    assert.match(glass(), /data-go="how"/);
    assert.match(glass(), /data-skip-welcome="1"/);
    assert.doesNotMatch(glass(), />Skip</);

    Tray.state.screen = "how";
    Tray.draw();
    assert.match(glass(), /data-go="add-choice"/);
    assert.doesNotMatch(glass(), />Skip</);

    Tray.state.boxCount = 8;
    Tray.state.screen = "disclosure";
    Tray.draw();
    assert.match(glass(), /Photograph the outfit/);
    assert.match(glass(), /data-accept="1"/);
    assert.doesNotMatch(glass(), /Add your jewelry/);

    Tray.state.boxCount = 0;
    Tray.draw();
    assert.match(glass(), /Add your jewelry/);
    assert.match(glass(), /data-go="add-choice"/);
    assert.doesNotMatch(glass(), /Photograph the outfit/);

    Tray.state.screen = "camera";
    Tray.draw();
    assert.match(glass(), /aria-label="Back"/);
    assert.match(glass(), /data-go="add-choice"/);

    Tray.state.screen = "box-empty";
    Tray.draw();
    assert.match(glass(), /Add a piece you own\. Then photograph an outfit/);

    Tray.state.screen = "box";
    Tray.state.boxCount = 8;
    Tray.draw();
    assert.doesNotMatch(glass(), /When you are dressed/);
    assert.match(glass(), /data-match="1"/);

    Tray.state.screen = "suggestion";
    Tray.draw();
    assert.match(glass(), /Wear this/);
    assert.doesNotMatch(glass(), /For this outfit/);
    assert.match(glass(), /outfit-western.jpg/);
    assert.doesNotMatch(glass(), /Save this look if you want this outfit again/);
    assert.match(glass(), /Save this look/);
  });
});
