const React = require("react");
const { useEffect, useRef, useState } = React;
const { View, Text, TextInput, Image, Linking, Share, Keyboard, KeyboardAvoidingView, useWindowDimensions, AccessibilityInfo, AppState } = require("react-native");
const { GestureHandlerRootView, LegacyScrollView: ScrollView } = require("react-native-gesture-handler");
const { SafeAreaProvider, SafeAreaView } = require("react-native-safe-area-context");
const { StatusBar } = require("expo-status-bar");

const { initialNav, reduceNav, tabsVisible, pieceExit, matchEntry, linkScreen, navigationHeld } = require("./src/logic/navigate");
const { allowPress, tileWidth, markNavigation, pieceCountLine, welcomeFrame, exampleFrame } = require("./src/logic/layout");
const { sheetGap, afterPrompt } = require("./src/logic/present");
const { HELP } = require("./src/logic/help");
const { PAYWALL, PHRASES, WEIGHT_LABELS, WEIGHT_HINT, WAITING } = require("./src/logic/copy");
const { CATEGORIES, METALS, WEIGHTS, emptyData, eraseBox, saveLook, removeLook, savedMatch, remember, keptPlan, revise, normalizePiece, alreadyAdded } = require("./src/logic/storage");
const { shortlist, choose, describeCombo, swapPiece, filterPieces, changeLine } = require("./src/logic/match");
const { matchesLeftLine, matchCountLine } = require("./src/logic/allowance");
const { describedPiece, readAnswer } = require("./src/logic/answer");
const { monthGrid, shiftMonth, dayKey, friendlyDay, looksOn, filterLooks, savedWhen, historyOrder } = require("./src/logic/calendar");
const { inspectJpeg, fitJpeg } = require("./src/logic/frame");
const { readyJpeg } = require("./src/io/scale");
const { photoFileKind } = require("./src/logic/photo");
const { cleanLine, outfitKey, describeRequestId } = require("./src/logic/contract");
const { sendCall } = require("./src/io/call");
const { releaseBytes } = require("./src/io/bytes");
const { loadBox, saveBox, keepPhoto, holdFile } = require("./src/io/box");
const { readBuildLabel, unlockBox, shareCopy, buyPlan, restorePlan, currentPlan, managePlan } = require("./src/io/device");
const { theme } = require("./src/theme");
const { useVideoPlayer, VideoView } = require("expo-video");
const { Button, NavBar, Tabs, Chip, PieceTile, Tap, BackButton, Spinner } = require("./src/ui/parts");
const arrangeOne = require("./assets/arrange-one.jpg");
const appMark = require("./assets/icon-profile.png");
const arrangeAll = require("./assets/arrange-all.jpg");
const welcomeClip = require("./assets/welcome-pieces.mp4");
const { pagePadding, gridColumns } = require("./src/logic/layout");

const serif = { fontFamily: theme.serif, color: theme.ink };
const soft = { color: theme.soft, fontSize: 16, lineHeight: 22 };

function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Tray />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Tray() {
  const { width } = useWindowDimensions();
  const pad = pagePadding(width);
  screenPad = pad;
  const columns = gridColumns(width);
  const [data, setData] = useState(null);
  const dataRef = useRef(null);
  const [nav, setNav] = useState(initialNav());
  const navRef = useRef(nav);
  navRef.current = nav;
  const [toast, setToast] = useState("");
  const [preserved, setPreserved] = useState(false);
  const [build, setBuild] = useState(PHRASES.buildFallback);
  const [locked, setLocked] = useState(false);
  const [draft, setDraft] = useState(null);
  const [combo, setCombo] = useState(null);
  const [lookKept, setLookKept] = useState(false);
  function showCombo(next) {
    setLookKept(false);
    setCombo(next);
  }
  const [matchesLeft, setMatchesLeft] = useState(null);
  const [reading, setReading] = useState(false);
  const [photoHold, setPhotoHold] = useState("");
  const [unread, setUnread] = useState(false);
  const [fault, setFault] = useState("");
  const [faultMore, setFaultMore] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [cameraBlocked, setCameraBlocked] = useState(false);
  const [query, setQuery] = useState("");
  const [chips, setChips] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [lookId, setLookId] = useState(null);
  const [lookDay, setLookDay] = useState("");
  const [lookQuery, setLookQuery] = useState("");
  const [piecePage, setPiecePage] = useState({});
  const [pendingDelete, setPendingDelete] = useState("");
  const [pendingLook, setPendingLook] = useState("");
  const [edit, setEdit] = useState(blankEdit());
  const [foundSets, setFoundSets] = useState(() => [blankFound()]);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const lastPress = useRef({ at: 0, key: "" });
  const alive = useRef(true);
  const flow = useRef(0);
  const photoKind = useRef("piece");
  const photoTicket = useRef(0);
  const photoBusy = useRef(false);
  const preview = useRef(null);
  const cameraReady = useRef(false);
  const incoming = useRef(null);
  const swapCategory = useRef("");
  const storageFrom = useRef("confirm");
  const photoSource = useRef("");
  const discardBack = useRef("confirm");
  const holdRef = useRef("");
  const nativeClosed = useRef(0);
  const faultRef = useRef("");
  const quietKeys = useRef(null);
  const [hold, setHold] = useState("");
  const [waitLine, setWaitLine] = useState(0);

  useEffect(() => () => {
    if (quietKeys.current) clearTimeout(quietKeys.current);
    quietKeys.current = null;
  }, [nav.screen]);

  function noteTyping() {
    if (quietKeys.current) clearTimeout(quietKeys.current);
    quietKeys.current = setTimeout(() => {
      quietKeys.current = null;
      Keyboard.dismiss();
    }, 5000);
  }

  useEffect(() => {
    if (nav.screen !== "waiting") return undefined;
    setWaitLine(0);
    const timer = setInterval(() => {
      setWaitLine((current) => (current + 1) % WAITING.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [nav.screen]);

  useEffect(() => {
    alive.current = true;
    let openedBox = false;
    loadBox()
      .then(async (loaded) => {
        if (!alive.current) return;
        openedBox = true;
        const box = loaded.data || emptyData();
        dataRef.current = box;
        setData(box);
        setMatchesLeft(typeof box.matchesLeft === "number" ? box.matchesLeft : null);
        setPreserved(loaded.preserved);
        let opened = "";
        try { opened = linkScreen(await Linking.getInitialURL()); } catch (error) { opened = ""; }
        if (!alive.current) return;
        let next = reduceNav(initialNav(), { type: "boot", seenWelcome: box.seenWelcome === true });
        if (opened) next = reduceNav(next, { type: "link", screen: opened });
        setNav(next);
        setLocked(box.faceId === true);
        setBuild(await readBuildLabel());
        const paid = await currentPlan();
        const latest = dataRef.current;
        if (!alive.current || !latest) return;
        const plan = keptPlan(latest.plan, paid.checked === true, paid.plan);
        if (plan !== latest.plan) commit({ plan });
      })
      .catch(() => {
        if (!alive.current || openedBox) return;
        holdFile();
        const box = emptyData();
        dataRef.current = box;
        setData(box);
        setPreserved(true);
        setNav(reduceNav(initialNav(), { type: "boot", seenWelcome: false }));
      });
    const onLink = (event) => {
      if (!alive.current) return;
      const screen = linkScreen(event && event.url);
      if (!screen) return;
      if (navigationHeld(holdRef.current, photoBusy.current)) return;
      flow.current += 1;
      setNav((current) => reduceNav(current, { type: "link", screen }));
    };
    const sub = Linking.addEventListener ? Linking.addEventListener("url", onLink) : null;
    return () => {
      alive.current = false;
      if (sub && sub.remove) sub.remove();
    };
  }, []);

  useEffect(() => {
    if (nav.screen !== "camera" && nav.screen !== "outfit") {
      setPreviewReady(false);
      return;
    }
    let gone = false;
    async function prepare(ask) {
      try {
        const Camera = require("expo-camera");
        const current = await Camera.getCameraPermissionsAsync();
        let granted = !!(current && current.granted);
        if (!granted && ask && current && current.canAskAgain !== false) {
          const asked = await Camera.requestCameraPermissionsAsync();
          granted = !!(asked && asked.granted);
        }
        if (!gone) {
          setPreviewReady(granted);
          if (granted) setCameraBlocked(false);
        }
      } catch (error) {
        if (!gone) setPreviewReady(false);
      }
    }
    prepare(false);
    const sub = AppState.addEventListener ? AppState.addEventListener("change", (state) => {
      if (state === "active") prepare(false);
    }) : null;
    return () => {
      gone = true;
      cameraReady.current = false;
      if (sub && sub.remove) sub.remove();
    };
  }, [nav.screen]);

  function commit(changes) {
    const next = revise(dataRef.current, changes);
    dataRef.current = next;
    setData(next);
    saveBox(next).catch(() => {});
  }

  useEffect(() => {
    if (nav.screen !== "settings") return undefined;
    let cancel = false;
    currentPlan().then((paid) => {
      if (cancel || !alive.current) return;
      const latest = dataRef.current;
      if (!latest) return;
      const plan = keptPlan(latest.plan, paid.checked === true, paid.plan);
      if (plan !== latest.plan) commit({ plan });
    }).catch(() => {});
    return () => { cancel = true; };
  }, [nav.screen]);

  function boxNow() {
    return dataRef.current || data;
  }

  function apply(action) {
    flow.current += 1;
    setToast(action.toast || "");
    setNav((current) => reduceNav(current, action));
  }

  function go(action) {
    if (!action || !action.type) return;
    const now = Date.now();
    if (action.fromApp) {
      markNavigation(now);
      apply(action);
      return;
    }
    if (navigationHeld(holdRef.current, photoBusy.current)) return;
    const key = action.type + ":" + (action.screen || action.name || "");
    if (key === lastPress.current.key && !allowPress(lastPress.current.at, now)) return;
    lastPress.current = { at: now, key };
    if (action.type === "go" || (action.type === "sheet" && !action.name)) markNavigation(now);
    apply(action);
  }

  function beginHold(name) {
    if (holdRef.current) return false;
    holdRef.current = name;
    setHold(name);
    return true;
  }

  function endHold() {
    holdRef.current = "";
    setHold("");
  }

  function showFault(text) {
    const next = text || "";
    faultRef.current = next;
    if (!next) setFaultMore(false);
    setFault(next);
  }

  function pauseSheet() {
    const wait = sheetGap(nativeClosed.current, Date.now());
    if (!wait) return Promise.resolve();
    return new Promise((resolve) => setTimeout(resolve, wait));
  }

  async function presentNative(work) {
    if (faultRef.current) return null;
    if (navRef.current && navRef.current.sheet) {
      setNav((current) => reduceNav(current, { type: "sheet", name: null }));
      nativeClosed.current = Date.now();
    }
    await pauseSheet();
    if (!alive.current || faultRef.current) return null;
    try {
      return { value: await work() };
    } finally {
      nativeClosed.current = Date.now();
      markNavigation(nativeClosed.current);
    }
  }

  function startMatch(from) {
    const box = boxNow();
    const entry = matchEntry({ count: box.pieces.length, disclosure: box.disclosure, from: from || "box" });
    go({ type: "go", screen: entry.screen, returnTo: entry.returnTo, entry: entry.screen === "add-choice" ? "match" : "" });
  }

  function dismiss() {
    if (navigationHeld(holdRef.current, photoBusy.current)) return;
    const now = Date.now();
    photoTicket.current += 1;
    setReading(false);
    lastPress.current = { at: now, key: "dismiss" };
    markNavigation(now);
    flow.current += 1;
    setToast("");
    if (navRef.current && navRef.current.screen === "table-found") discardBack.current = "table-found";
    setNav((current) => reduceNav(current, { type: "dismiss" }));
  }

  function completeJpeg(data) {
    const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
    if (!bytes || bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    return bytes;
  }

  function jpegBytes(base64) {
    if (!base64 || typeof base64 !== "string") return null;
    try {
      const cleaned = base64.replace(/^data:[^,]*,/i, "").replace(/\s/g, "");
      return completeJpeg(decode64(cleaned));
    } catch (error) {}
    return null;
  }

  async function readBytes(uri) {
    try {
      const fs = require("expo-file-system");
      if (fs.File) {
        const bytes = completeJpeg(await new fs.File(uri).bytes());
        if (bytes) return bytes;
      }
    } catch (error) {}
    try {
      const legacy = require("expo-file-system/legacy");
      return jpegBytes(await legacy.readAsStringAsync(uri, { encoding: legacy.EncodingType.Base64 }));
    } catch (error) {}
    return null;
  }

  async function saveJpeg(bytes) {
    const legacy = require("expo-file-system/legacy");
    if (!bytes || !legacy || !legacy.cacheDirectory || !legacy.writeAsStringAsync || !legacy.EncodingType) return "";
    const encoded = require("./src/io/call").encode64(bytes);
    if (!encoded) return "";
    const path = legacy.cacheDirectory + "tray-pick-" + Date.now() + ".jpg";
    await legacy.writeAsStringAsync(path, encoded, { encoding: legacy.EncodingType.Base64 });
    return path;
  }

  async function acceptPhoto(kind, uri) {
    const ticket = ++photoTicket.current;
    let tone = "neutral";
    let dark = false;
    let bytes = incoming.current;
    incoming.current = null;
    try {
      if (!bytes) bytes = await readBytes(uri);
      const prepared = bytes ? readyJpeg(bytes) : null;
      if (prepared && prepared !== bytes) releaseBytes(bytes);
      if (prepared) bytes = prepared;
      const inspected = bytes ? inspectJpeg(bytes) : { ok: false, reason: "bad" };
      if (!inspected.ok && inspected.reason === "dark") dark = true;
      if (inspected.ok) tone = inspected.tone;
    } catch (error) {
      tone = "neutral";
    }
    if (!alive.current || ticket !== photoTicket.current) {
      releaseBytes(bytes);
      bytes = null;
      return;
    }
    setDraft({ uri, kind, tone });
    if (dark) {
      photoSource.current = bytes ? describeRequestId(bytes) : "";
      releaseBytes(bytes);
      bytes = null;
      go({ type: "go", screen: kind === "outfit" ? "bad" : "quality", fromApp: true });
      return;
    }
    const source = bytes;
    const fitted = source ? fitJpeg(source) : null;
    if (source && source !== fitted) releaseBytes(source);
    bytes = null;
    photoSource.current = fitted ? describeRequestId(fitted) : "";
    if (kind === "outfit") {
      beginChoice(tone, fitted, ticket);
      return;
    }
    let report = null;
    try {
      report = await nameFromPhoto(fitted, kind === "table" ? "all" : "one");
    } finally {
      releaseBytes(fitted);
    }
    if (!alive.current || ticket !== photoTicket.current) return;
    const named = report && report.named;
    const missed = kind === "table" ? !(named && named.length) : !(named && named[0]);
    setUnread(missed);
    showFault(missed ? (report && report.detail) || "No detail was recorded." : "");
    if (kind === "table") {
      openTableReview(named, missed);
      return;
    }
    setEdit(named && named[0] ? Object.assign(blankEdit(), named[0]) : Object.assign(blankEdit(), { name: "" }));
    go({ type: "go", screen: "confirm", toast: missed ? PHRASES.couldNotRead : "", fromApp: true });
  }

  function openCamera(kind) {
    photoKind.current = kind;
    const current = navRef.current || {};
    go({ type: "go", screen: "camera", entry: current.entry || "" });
  }

  function keptToday(pieces) {
    const id = (pieces || []).map((piece) => piece.id).join("-") + "-" + dayKey(new Date());
    return (boxNow().looks || []).some((look) => look.id === id);
  }

  async function shareText(lines) {
    if (!beginHold("share")) return;
    const mark = flow.current;
    try {
      const opened = await presentNative(() => Share.share({ message: lines.filter(Boolean).concat(["Tray"]).join("\n") }));
      await pauseSheet();
      if (!opened) return;
    } catch (error) {
      if (alive.current && mark === flow.current) setToast("Tray could not open sharing.");
    } finally {
      endHold();
    }
  }

  function openTableReview(named, missed) {
    if (named && named.length) {
      setFoundSets(named.map((item) => {
        foundKey += 1;
        return { key: String(foundKey), name: item.name, category: item.category, metal: item.metal, weight: item.weight };
      }));
    } else {
      setFoundSets([blankFound()]);
    }
    apply({ type: "go", screen: "table-found", toast: missed ? PHRASES.couldNotRead : "" });
  }

  function faultLines(answer, lead) {
    const lines = [lead];
    if (!answer) return lines.filter(Boolean).join("\n");
    lines.push("Reason: " + (answer.reason || "none"));
    lines.push("JPEG bytes: " + (answer.bytes || 0));
    lines.push("Proof assertion: " + (answer.assertion || 0));
    lines.push("Proof key: " + (answer.key || 0));
    lines.push("Proof attestation: " + (answer.attestation || 0));
    lines.push("Proof challenge: " + (answer.challenge || 0));
    if (answer.detail) lines.push("Send: " + answer.detail);
    return lines.filter(Boolean).join("\n");
  }

  async function nameFromPhoto(bytes, mode) {
    const size = bytes && bytes.length ? bytes.length : 0;
    let fitted = null;
    try {
      fitted = bytes ? fitJpeg(bytes) : null;
      if (bytes && bytes !== fitted) releaseBytes(bytes);
      bytes = null;
      if (!fitted) return { named: null, detail: faultLines(null, "Fit returned nothing. JPEG bytes: " + size + ".") };
      const answer = await sendCall({ kind: "describe", mode, bytes: fitted });
      if (!answer.ok || !answer.sets) return { named: null, detail: faultLines(answer, "The name was not returned.") };
      const named = answer.sets.map(describedPiece).filter(Boolean);
      if (!named.length) return { named: null, detail: faultLines(answer, "The answer had no usable line.") };
      return { named, detail: "" };
    } finally {
      releaseBytes(fitted);
      releaseBytes(bytes);
    }
  }

  async function saveFoundSets() {
    const box = dataRef.current;
    if (!box || !draft || !draft.uri) return;
    if (foundSets.some((item) => !(item.name || "").trim())) {
      setToast(PHRASES.nameEach);
      return;
    }
    if (alreadyAdded(box.pieces, photoSource.current)) {
      setToast(PHRASES.alreadyThere);
      return;
    }
    const named = foundSets.filter((item) => item.name.trim());
    if (!beginHold("save")) return;
    try {
      const stamp = Date.now();
      const photo = await keepPhoto(draft.uri, photoSource.current ? "g" + photoSource.current.slice(0, 20) : stamp + "-table");
      const added = [];
      for (let index = 0; index < named.length; index += 1) {
        const item = named[index];
        const id = stamp + "-" + index;
        added.push({
          id,
          name: item.name.trim(),
          note: "",
          category: item.category,
          metal: item.metal,
          weight: item.weight || "Everyday",
          line: cleanLine(item.name),
          photo,
          source: photoSource.current,
          shared: true,
          setWith: "",
          createdAt: new Date().toISOString()
        });
      }
      const clean = added.map((item) => normalizePiece(item)).filter(Boolean);
      if (!clean.length) {
        storageFrom.current = "table-found";
        go({ type: "go", screen: "storage", fromApp: true });
        return;
      }
      const latest = dataRef.current || box;
      commit({ pieces: latest.pieces.concat(clean) });
      go({ type: "go", screen: "box", toast: PHRASES.savedPiece, fromApp: true });
    } catch (error) {
      storageFrom.current = "table-found";
      go({ type: "go", screen: "storage", fromApp: true });
    } finally {
      endHold();
    }
  }

  async function chosenUri(library) {
    try {
      const ImagePicker = require("expo-image-picker");
      const options = { quality: 0.5, base64: true };
      if (library) {
        options.mediaTypes = ["images"];
        options.base64 = true;
        options.quality = 0.2;
        const modes = ImagePicker.UIImagePickerPreferredAssetRepresentationMode;
        if (modes && modes.Compatible) options.preferredAssetRepresentationMode = modes.Compatible;
      }
      const result = library
        ? await ImagePicker.launchImageLibraryAsync(options)
        : await ImagePicker.launchCameraAsync(options);
      if (!result || result.canceled || !result.assets || !result.assets[0]) return "";
      const asset = result.assets[0];
      if (library && photoFileKind(asset) === "other") {
        asset.base64 = "";
        incoming.current = null;
        return "unsupported";
      }
      if (asset.base64) {
        const raw = jpegBytes(asset.base64);
        asset.base64 = "";
        const fitted = raw ? readyJpeg(raw) : null;
        if (fitted || raw) {
          incoming.current = fitted || raw;
          if (fitted) {
            try {
              const saved = await saveJpeg(fitted);
              if (saved) return saved;
            } catch (error) {}
          }
        }
      }
      return asset.uri || "";
    } catch (error) {
      if (library) setToast("Tray could not open your photos.");
      return "";
    }
  }

  async function holdPhoto(work) {
    if (photoBusy.current) return;
    photoBusy.current = true;
    try {
      await work();
    } finally {
      photoBusy.current = false;
      setReading(false);
      setPhotoHold("");
    }
  }

  function onCameraReady() {
    cameraReady.current = true;
  }

  async function takeFrame(kind) {
    if (photoBusy.current) return;
    photoBusy.current = true;
    setCameraBlocked(false);
    setPreviewReady(false);
    cameraReady.current = false;
    try {
      const ImagePicker = require("expo-image-picker");
      let access = await ImagePicker.getCameraPermissionsAsync();
      const asked = !access || (!access.granted && access.canAskAgain !== false);
      if (asked) {
        const opened = await presentNative(() => ImagePicker.requestCameraPermissionsAsync());
        access = opened ? opened.value : access;
      }
      if (!alive.current) return;
      const next = afterPrompt(asked, access);
      if (next === "settings") {
        setCameraBlocked(true);
        setPreviewReady(true);
        try { await presentNative(() => Linking.openSettings()); } catch (error) {}
        return;
      }
      if (next !== "open") {
        setPreviewReady(true);
        return;
      }
      const opened = await presentNative(() => chosenUri(false));
      await pauseSheet();
      if (!alive.current || !opened) {
        if (alive.current) setPreviewReady(true);
        return;
      }
      const uri = opened.value || "";
      if (uri || incoming.current) {
        setPhotoHold("shutter");
        setReading(true);
        await acceptPhoto(kind, uri || "");
      } else if (alive.current) setPreviewReady(true);
    } catch (error) {
      if (alive.current) {
        setCameraBlocked(true);
        setPreviewReady(true);
      }
    } finally {
      photoBusy.current = false;
      setReading(false);
      setPhotoHold("");
    }
  }

  async function pickPhoto(kind, library) {
    photoKind.current = kind;
    await holdPhoto(async () => {
      const opened = await presentNative(() => chosenUri(library));
      if (!alive.current || !opened) return;
      await pauseSheet();
      const uri = opened.value || "";
      if (uri === "unsupported") {
        go({ type: "go", screen: "formats", formatFrom: kind === "outfit" ? "outfit" : "camera", fromApp: true });
        return;
      }
      if (!(uri || incoming.current)) return;
      setPhotoHold(library ? "photos" : "shutter");
      setReading(true);
      await acceptPhoto(kind, uri || "");
    });
  }

  async function beginChoice(tone, bytes, ticket, notice) {
    const box = dataRef.current;
    if (!box || !alive.current || ticket !== photoTicket.current) {
      releaseBytes(bytes);
      bytes = null;
      return;
    }
    const listed = shortlist(box.pieces, box.looks[0] ? box.looks[0].pieceIds : [], tone || "neutral");
    let fitted = null;
    try {
    fitted = bytes ? fitJpeg(bytes) : null;
    if (bytes && bytes !== fitted) releaseBytes(bytes);
    bytes = null;
    if (fitted) {
      const saved = savedMatch(box, outfitKey(fitted, listed));
      if (saved) {
        showCombo(saved);
        if (keptToday(saved.pieces)) setLookKept(true);
        apply({ type: "go", screen: "suggestion" });
        return;
      }
    }
    const token = navRef.current.waitToken;
    if (!alive.current || ticket !== photoTicket.current) return;
    const result = choose(listed, tone || "neutral");
    if (!result) {
      apply({ type: "go", screen: "box" });
      return;
    }
    apply({ type: "go", screen: "waiting", toast: notice || "" });
    const answer = fitted ? await sendCall({ kind: "match", bytes: fitted, sets: listed, tone }) : readAnswer(null);
    if (!alive.current || ticket !== photoTicket.current) return;
    const picked = answer.ok && answer.ids
      ? answer.ids.map((id) => (dataRef.current || box).pieces.find((piece) => piece.id === id)).filter(Boolean)
      : [];
    if (picked.length && picked.length === answer.ids.length && fitted) {
      const sentence = (answer.line && String(answer.line).trim()) || describeCombo(picked, tone);
      const latest = dataRef.current || box;
      const current = latest;
      commit({
        remembered: remember(current.remembered, {
          key: outfitKey(fitted, listed),
          ids: answer.ids.slice(0, 2),
          sentence
        })
      });
      if (typeof answer.left === "number") {
        setMatchesLeft(answer.left);
        commit({ matchesLeft: answer.left });
      } else setMatchesLeft(null);
      showCombo({
        pieces: picked,
        onePiece: picked.length === 1 && latest.pieces.length === 1,
        alt: null,
        sentence,
        onPhone: false
      });
      setNav((current) => {
        if (!current.choosing || current.waitToken !== token) return current;
        return reduceNav(current, { type: "answer", token, onPhone: false });
      });
      return;
    }
    if (String(answer.reason || "").trim().toLowerCase() === "denied") {
      showCombo(result);
      setMatchesLeft(0);
      commit({ matchesLeft: 0 });
      apply({ type: "go", screen: "paywall", paywallFrom: "match", fromApp: true });
      return;
    }
    showCombo(result);
    setNav((current) => {
      if (!current.choosing || current.waitToken !== token) return current;
      return reduceNav(current, { type: "answer", token, onPhone: true });
    });
    } finally {
      releaseBytes(fitted);
      releaseBytes(bytes);
    }
  }

  function wearWith(id) {
    const current = navRef.current || {};
    const back = current.afterSet || current.returnTo || "confirm";
    const next = Object.assign({}, edit || {}, { setWith: id, dirty: back !== "piece" });
    setEdit(next);
    if (back === "piece" && next.existing) {
      const box = boxNow();
      commit({
        pieces: box.pieces.map((item) => item.id === next.existing ? Object.assign({}, item, { setWith: id }) : item)
      });
    }
    go({ type: "go", screen: back });
  }

  async function savePiece() {
    const box = dataRef.current;
    if (!box) return;
    if (!(edit.name || "").trim()) {
      setToast(PHRASES.typeName);
      return;
    }
    if (!edit.existing && alreadyAdded(box.pieces, photoSource.current)) {
      setToast(PHRASES.alreadyThere);
      return;
    }
    if (!beginHold("save")) return;
    try {
      const id = edit.existing || String(Date.now());
      const piece = {
        id,
        name: edit.name || "Piece",
        note: edit.note || "",
        category: edit.category,
        metal: edit.metal,
        weight: edit.weight,
        photo: await keepPhoto(draft ? draft.uri : edit.photo, id),
        line: cleanLine(edit.name || "Piece"),
        source: edit.existing ? edit.source || "" : photoSource.current,
        shared: edit.shared === true,
        setWith: edit.setWith || "",
        createdAt: edit.createdAt || new Date().toISOString()
      };
      const clean = normalizePiece(piece);
      if (!clean) {
        storageFrom.current = edit.existing ? "edit" : "confirm";
        go({ type: "go", screen: "storage", fromApp: true });
        return;
      }
      const latest = dataRef.current || box;
      const pieces = latest.pieces.some((item) => item.id === id)
        ? latest.pieces.map((item) => (item.id === id ? clean : item))
        : latest.pieces.concat(clean);
      commit({ pieces });
      if (edit.existing) setSelectedId(id);
      go({ type: "go", screen: edit.existing ? "piece" : "box", toast: PHRASES.savedPiece, fromApp: true });
    } catch (error) {
      storageFrom.current = edit.existing ? "edit" : "confirm";
      go({ type: "go", screen: "storage", fromApp: true });
    } finally {
      endHold();
    }
  }

  async function saveCurrentLook() {
    if (!combo) return;
    if (!beginHold("save-look")) return;
    try {
      const savedOn = dayKey(new Date());
      const id = combo.pieces.map((piece) => piece.id).join("-") + "-" + savedOn;
      const outfit = draft && draft.uri ? await keepPhoto(draft.uri, "outfit-" + id) : "";
      const look = {
        id,
        title: combo.pieces.map((piece) => piece.name).join(" and "),
        pieceIds: combo.pieces.map((piece) => piece.id),
        sentence: combo.sentence,
        savedOn,
        onPhone: combo.onPhone === true,
        outfit
      };
      const box = boxNow();
      commit({ looks: saveLook(box.looks, look) });
      setLookId(look.id);
      setToast(PHRASES.savedLook);
      setLookKept(true);
    } finally {
      endHold();
    }
  }

  if (!data) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.ivory, alignItems: "center", justifyContent: "center" }}>
        <Text style={[serif, { fontSize: 28 }]}>Tray</Text>
      </SafeAreaView>
    );
  }

  if (locked) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.ivory }} edges={["top", "left", "right", "bottom"]}>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, padding: pad }}>
        <View style={{ flexGrow: 1 }} />
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>Your jewelry is locked.</Text>
        <Text style={[soft, { marginVertical: 12 }]}>Face ID opens it on this iPhone.</Text>
        <Button label="Unlock" busy={hold === "unlock"} onPress={async () => {
          if (!beginHold("unlock")) return;
          try {
            const opened = await presentNative(() => unlockBox());
            await pauseSheet();
            const result = opened ? opened.value : null;
            if (!alive.current) return;
            if (result && result.ok) setLocked(false);
            else if (result && result.unavailable) {
              const box = dataRef.current;
              if (box) commit({ faceId: false });
              setLocked(false);
            }
          } finally {
            endHold();
          }
        }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const piece = data.pieces.find((item) => item.id === selectedId) || null;
  const removing = data.pieces.find((item) => item.id === pendingDelete) || null;
  const removingLook = data.looks.find((item) => item.id === pendingLook) || null;
  const look = data.looks.find((item) => item.id === lookId) || null;
  const screen = body();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ivory }} edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <View style={{ flex: 1 }}>{screen}</View>
      {toast ? (
        <View pointerEvents="none" style={{ marginHorizontal: pad, marginBottom: 8, backgroundColor: theme.ink, borderRadius: 14, padding: 12 }}>
          <Text style={{ color: theme.paper }}>{toast}</Text>
        </View>
      ) : null}
      {removing ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, backgroundColor: "rgba(42,33,24,0.28)", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: theme.paper, borderRadius: 22, padding: 20 }}>
            <Text style={[serif, { fontSize: 22, lineHeight: 28 }]}>Delete {removing.name}?</Text>
            <Text style={[soft, { marginTop: 8 }]}>{PHRASES.pieceRemoved}</Text>
            <Button label="Delete" onPress={() => {
              const box = boxNow();
              commit({ pieces: box.pieces.filter((item) => item.id !== removing.id) });
              if (selectedId === removing.id) setSelectedId(null);
              setPendingDelete("");
            }} />
            <Button kind="ghost" label="Cancel" onPress={() => setPendingDelete("")} />
          </View>
        </View>
      ) : null}
      {removingLook ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, backgroundColor: "rgba(42,33,24,0.28)", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: theme.paper, borderRadius: 22, padding: 20 }}>
            <Text style={[serif, { fontSize: 22, lineHeight: 28 }]}>Delete {removingLook.title}?</Text>
            <Text style={[soft, { marginTop: 8 }]}>{PHRASES.lookRemoved}</Text>
            <Button label="Delete" onPress={() => {
              const box = boxNow();
              commit({ looks: removeLook(box.looks, removingLook.id) });
              if (lookId === removingLook.id) setLookId(null);
              setPendingLook("");
            }} />
            <Button kind="ghost" label="Cancel" onPress={() => setPendingLook("")} />
          </View>
        </View>
      ) : null}
      {fault ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, backgroundColor: "rgba(42,33,24,0.28)", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: theme.paper, borderRadius: 22, padding: 20 }}>
            <Text style={[serif, { fontSize: 22, lineHeight: 28 }]}>{PHRASES.couldNotRead}</Text>
            <Button kind="line" label={faultMore ? "Hide details" : "Technical details"} onPress={() => setFaultMore((open) => !open)} />
            {faultMore ? <Text style={{ color: theme.ink, fontSize: 13, lineHeight: 18, marginTop: 12 }}>{fault}</Text> : null}
            <Button label="Close" onPress={() => showFault("")} />
          </View>
        </View>
      ) : null}
      {reading && nav.screen !== "outfit" ? (
        <View accessibilityLabel="Reading this photo." style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, backgroundColor: theme.ivory, alignItems: "center", justifyContent: "center", padding: pad }}>
          <Spinner size="large" />
          <Text style={[serif, { fontSize: 32, lineHeight: 40, marginTop: 16, textAlign: "center" }]}>Reading this photo.</Text>
        </View>
      ) : null}
      {tabsVisible(nav) ? (
        <Tabs current={nav.screen} onTab={(id) => {
          if (id === "match") {
            startMatch(nav.screen);
            return;
          }
          if (id === "looks") setLookDay("");
          go({ type: "go", screen: id });
        }} />
      ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  function body() {
    if (nav.screen === "welcome") {
      return page(
        <Image source={appMark} accessibilityLabel="Tray" style={{ width: 84, height: 84, borderRadius: 20, marginTop: 8 }} />,
        <Text style={{ fontFamily: theme.serif, letterSpacing: 3, fontSize: 12, color: theme.gold, marginTop: 8 }}>TRAY</Text>,
        <Text style={[serif, { fontSize: 32, lineHeight: 40, marginTop: 8 }]}>The jewelry you already own.</Text>,
        <Text style={soft}>Add it once, in clear daylight. Then photograph the outfit. Tray chooses what to wear with it, from the jewelry on this iPhone.</Text>,
        <WelcomeClip />,
        <Button label="Continue" onPress={() => go({ type: "go", screen: "how" })} />
      );
    }
    if (nav.screen === "how") {
      return page(
        () => go({ type: "go", screen: "welcome" }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40, marginTop: 8 }]}>In clear daylight.</Text>,
        <View style={{ marginTop: 16 }}>
          <Arrangement source={arrangeOne} label="One piece on plain cloth, in clear daylight" />
        </View>,
        <Text style={[soft, { marginTop: 12 }]}>One piece fills the photo. A pair of earrings is one piece. A stack of bangles in one photo is one piece.</Text>,
        <View style={{ marginTop: 16 }}>
          <Arrangement source={arrangeAll} label="Pieces spaced on a plain table, in clear daylight" />
        </View>,
        <Text style={[soft, { marginTop: 12 }]}>All of them sit apart. A pair worn together stays together, with a gap before the next piece.</Text>,
        <Button label="Continue" onPress={() => {
          commit({ seenWelcome: true });
          go({ type: "go", screen: "add-choice", returnTo: "box" });
        }} />
      );
    }
    if (nav.screen === "disclosure") {
      return page(
        dismiss,
        <Text style={{ fontFamily: theme.serif, letterSpacing: 3, fontSize: 12, color: theme.gold, marginTop: 8 }}>{data.pieces.length ? "BEFORE A MATCH" : "TO START"}</Text>,
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>{data.pieces.length ? "The outfit photo leaves this iPhone, with the details of your pieces." : "Add your jewelry. Then photograph an outfit."}</Text>,
        <Text style={soft}>{data.pieces.length ? "Tray uses the outfit and leaves your face out. Jewelry photos leave only when Tray writes those details. The same outfit, with the same pieces, does not leave again." : "The outfit photo leaves this iPhone, with the details of your pieces. Tray uses the outfit and leaves your face out. Jewelry photos leave only when Tray writes those details. The same outfit, with the same pieces, does not leave again."}</Text>,
        <Button label={data.pieces.length ? "Photograph the outfit" : "Add your jewelry"} onPress={() => {
          const next = Object.assign({}, boxNow(), { disclosure: true, seenWelcome: true });
          commit({ disclosure: true, seenWelcome: true });
          const from = nav.returnTo === "looks" ? "looks" : "box";
          const entry = matchEntry({ count: next.pieces.length, disclosure: true, from });
          go({ type: "go", screen: entry.screen, returnTo: entry.returnTo });
        }} />,
        <Button kind="ghost" label="Not now" onPress={dismiss} />
      );
    }
    if (nav.screen === "box" || nav.screen === "search") {
      const shown = filterPieces(data.pieces, nav.screen === "search" ? query : "", chips);
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar
              title={nav.screen === "search" ? "Search" : "Jewelry"}
              onClose={nav.screen === "search" ? () => go({ type: "go", screen: "box" }) : null}
              right={nav.screen === "box" && data.pieces.length > 1 ? (
                <Tap label="Search" onPress={() => go({ type: "go", screen: "search" })} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
                  <Text style={{ fontSize: 16, color: theme.ink }}>Search</Text>
                </Tap>
              ) : null}
            />
            {nav.screen === "box" && !data.plan && data.matchesLeft === 0 ? (
              <Tap label={PHRASES.usedMatches + " $29.99 a year."} onPress={() => go({ type: "go", screen: "paywall", paywallFrom: "box" })} style={{ alignItems: "center", paddingBottom: 8 }}>
                <Text style={{ textAlign: "center", color: theme.ink, fontSize: 15 }}>{PHRASES.usedMatches}</Text>
                <Text style={{ textAlign: "center", color: theme.deep, fontSize: 15, marginTop: 2 }}>$29.99 a year</Text>
              </Tap>
            ) : null}
            {nav.screen === "box" && !chips.length && data.pieces.length > 0 ? (
              <Text style={{ textAlign: "center", color: theme.soft, fontSize: 15, paddingBottom: 4 }}>{pieceCountLine(data.pieces.length)}</Text>
            ) : null}
          </View>
          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: pad, paddingBottom: 24, flexGrow: 1 }}
          >
            {preserved ? <Text style={[soft, { marginBottom: 12 }]}>{PHRASES.unreadable}</Text> : null}
            {nav.screen === "search" ? (
              <TextInput
                value={query}
                onChangeText={(text) => { setQuery(text); noteTyping(); }}
                placeholder="Name or note"
                placeholderTextColor={theme.soft}
                style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 14, minHeight: 48, paddingHorizontal: 12, color: theme.ink, marginBottom: 12 }}
              />
            ) : data.pieces.length > 1 ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {chips.length ? <Chip label="All" on onPress={() => setChips([])} /> : null}
                {chips.map((label) => (
                  <Chip key={label} label={label} on onPress={() => setChips((current) => current.filter((item) => item !== label))} />
                ))}
                <Chip label="Filter" on={chips.length > 0} onPress={() => go({ type: "sheet", name: "filters" })} />
              </View>
            ) : null}
            {nav.screen === "box" && data.pieces.length > 0 ? (
              <Button label="Match an outfit" onPress={() => startMatch("box")} />
            ) : null}
            {data.pieces.length === 0 ? (
              <View style={{ flexGrow: 1, justifyContent: "space-between" }}>
                <Text style={soft}>Add a piece you own. Then photograph an outfit. Tray chooses what to wear with it.</Text>
                <Button label="Add a piece" onPress={() => go({ type: "go", screen: "add-choice", returnTo: "box" })} />
              </View>
            ) : shown.length === 0 ? (
              <Text style={[soft, { marginVertical: 24 }]}>{nav.screen === "search" ? "Nothing matches that." : "Nothing matches. Tap All to show every piece."}</Text>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
                {shown.map((item) => (
                  <PieceTile key={item.id} piece={item} width={tileWidth(width, columns)} onPress={() => {
                    setSelectedId(item.id);
                    go({ type: "go", screen: "piece", returnTo: "box" });
                  }} onLongPress={() => setPendingDelete(item.id)} />
                ))}
              </View>
            )}
            {nav.screen === "box" && data.pieces.length ? <Button kind="line" label="Add a piece" onPress={() => go({ type: "go", screen: "add-choice", returnTo: "box" })} /> : null}
          </ScrollView>
          {nav.sheet === "filters" ? (
            <Sheet title="Filter" onClose={() => go({ type: "sheet", name: null })}>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {METALS.concat(CATEGORIES).map((label) => (
                  <Chip key={label} label={label} on={chips.includes(label)} onPress={() => {
                    setChips((current) => current.includes(label) ? current.filter((item) => item !== label) : current.concat(label));
                  }} />
                ))}
              </View>
              <Button label="Show pieces" onPress={() => go({ type: "sheet", name: null })} />
            </Sheet>
          ) : null}
        </View>
      );
    }
    if (nav.screen === "add-choice") {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="Add" onClose={() => go({ type: "go", screen: nav.returnTo === "looks" ? "looks" : "box" })} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>How do you want to add your jewelry?</Text>
          {nav.entry === "match" ? <Text style={[soft, { marginTop: 8 }]}>Match needs a piece first. Add one, then photograph the outfit.</Text> : null}
          <ChoiceCard
            source={arrangeOne}
            title="One piece"
            detail="One piece on plain cloth, in clear daylight."
            onPress={() => openCamera("piece")}
          />
          <ChoiceCard
            source={arrangeAll}
            title="All of them"
            detail="Space between each piece, on a plain table, in clear daylight."
            onPress={() => openCamera("table")}
          />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "tip") {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="One piece" onClose={() => go({ type: "go", screen: "add-choice" })} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32, flexGrow: 1 }}>
          <Arrangement source={arrangeOne} label="One piece on plain cloth, in clear daylight" />
          <Text style={[soft, { marginTop: 16 }]}>Let the piece fill the photo. A pair of earrings is one piece. A stack of bangles in one photo is one piece.</Text>
          <View style={{ flexGrow: 1, minHeight: 16 }} />
          <Button label="Take photo" onPress={() => openCamera("piece")} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "table-tip") {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="All of them" onClose={() => go({ type: "go", screen: "add-choice" })} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32, flexGrow: 1 }}>
          <Arrangement source={arrangeAll} label="Pieces spaced on a plain table, in clear daylight" />
          <Text style={[soft, { marginTop: 16 }]}>A pair worn together stays together, with a gap before the next piece.</Text>
          <View style={{ flexGrow: 1, minHeight: 16 }} />
          <Button label="Take photo" onPress={() => openCamera("table")} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "table-found") {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="Pieces" onClose={hold === "save" ? null : () => {
            discardBack.current = "table-found";
            go({ type: "go", screen: "discard" });
          }} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          {unread ? <Banner text={PHRASES.couldNotRead} /> : <ReadNote text={PHRASES.readPhoto} />}
          {unread ? <Text style={soft}>Name each piece in this photo.</Text> : null}
          {draft && draft.uri ? (
            <Image source={{ uri: draft.uri }} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 18, backgroundColor: "#F7F1E8", marginBottom: 12 }} />
          ) : null}
          {foundSets.map((item) => (
            <View key={item.key} style={{ marginTop: 8 }}>
              <Field label="Name" placeholder="Studs, a chain, a ring" value={item.name} onChange={(name) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { name }) : row))} />
              <Choice label="Category" values={CATEGORIES} selected={item.category} onPick={(category) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { category }) : row))} />
              <Choice label="Metal" values={METALS} selected={item.metal} onPick={(metal) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { metal }) : row))} />
              <Choice label="How it looks" hint={WEIGHT_HINT} values={WEIGHTS} labels={WEIGHT_LABELS} selected={item.weight || "Everyday"} onPick={(weight) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { weight }) : row))} />
              {foundSets.length > 1 ? (
                <Tap label="Remove" onPress={() => setFoundSets((rows) => rows.filter((row) => row.key !== item.key))} style={{ alignSelf: "flex-start", marginTop: 4 }}>
                  <Text style={{ color: "#8C2F2A", fontSize: 15 }}>Remove</Text>
                </Tap>
              ) : null}
            </View>
          ))}
          <Button kind="line" label="Another piece" onPress={() => setFoundSets((rows) => rows.concat(blankFound()))} />
          <Button label="Save" busy={hold === "save"} onPress={saveFoundSets} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "camera" || nav.screen === "outfit") {
      const outfit = nav.screen === "outfit";
      const kind = outfit ? "outfit" : photoKind.current === "table" ? "table" : "piece";
      const hint = cameraBlocked
        ? "Tray needs the camera for new photos."
        : outfit
          ? "Step back so the neckline, sleeves, and color show."
          : kind === "table"
            ? "Space between each piece. A pair worn together stays together."
            : "One piece, filling the photo. A pair of earrings is one piece.";
      let CameraView = null;
      if (previewReady) {
        try { CameraView = require("expo-camera").CameraView; } catch (error) { CameraView = null; }
      }
      return (
        <View style={{ flex: 1, backgroundColor: "#1a1614" }}>
          <View style={{ paddingHorizontal: pad, paddingTop: 4 }}>
            <BackButton onPress={reading ? undefined : dismiss} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 12, marginBottom: 12, borderRadius: 22, overflow: "hidden", backgroundColor: outfit ? "#1a1614" : "#E7D3A1" }}>
            {CameraView ? (
              <CameraView ref={preview} pointerEvents="none" style={{ flex: 1 }} facing="back" mode="picture" onCameraReady={onCameraReady} onMountError={() => {
                cameraReady.current = false;
                photoBusy.current = false;
                setPhotoHold("");
                setReading(false);
                if (alive.current) setCameraBlocked(true);
              }} />
            ) : <View style={{ flex: 1 }} />}
            <View style={{ position: "absolute", top: 14, left: 14, right: 14, backgroundColor: "rgba(251,248,244,0.92)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
              <Text style={{ color: theme.ink, fontSize: 13, lineHeight: 18 }}>{reading ? "Reading this photo." : hint}</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 16, paddingTop: 8, paddingBottom: 18, zIndex: 20, backgroundColor: "#1a1614" }}>
            <View style={{ flex: 1, alignItems: "flex-start" }}>
              <Tap label="Choose Photo" disabled={reading} onPress={() => pickPhoto(kind, true)} style={{ alignItems: "center", paddingVertical: 8 }}>
                {photoHold === "photos" ? <Spinner color={theme.paper} /> : null}
                <Text style={{ color: theme.paper, fontSize: 15, fontWeight: "600" }}>Choose Photo</Text>
              </Tap>
            </View>
            <Tap label="Take photo" disabled={reading} onPress={() => takeFrame(kind)} style={{ width: 96, alignItems: "center" }}>
              <View style={{ width: 68, height: 68, borderRadius: 34, borderWidth: 4, borderColor: theme.paper, alignItems: "center", justifyContent: "center" }}>
                {photoHold === "shutter" ? <Spinner color={theme.paper} /> : null}
              </View>
              <Text style={{ color: theme.paper, fontSize: 13, marginTop: 6 }}>Take photo</Text>
            </Tap>
            <View style={{ flex: 1 }} />
          </View>
        </View>
      );
    }
    if (nav.screen === "denied") {
      return page(
        dismiss,
        <Text style={{ fontFamily: theme.serif, letterSpacing: 3, fontSize: 12, color: theme.gold, marginTop: 8 }}>CAMERA</Text>,
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>Tray needs the camera for new photos.</Text>,
        <Text style={soft}>You can still choose a photo you already took.</Text>,
        <Button label="Open Settings" disabled={reading} onPress={() => {
          presentNative(() => Linking.openSettings()).catch(() => setToast("Tray could not open Settings."));
        }} />,
        <Button kind="line" label="Choose Photo" busy={photoHold === "photos"} disabled={reading} onPress={() => pickPhoto(photoKind.current, true)} />
      );
    }
    if (nav.screen === "formats") {
      const back = nav.formatFrom === "outfit" ? "outfit" : "camera";
      return page(
        () => go({ type: "go", screen: back, entry: nav.entry || "" }),
        <Text style={{ fontFamily: theme.serif, letterSpacing: 3, fontSize: 12, color: theme.gold, marginTop: 8 }}>PHOTO</Text>,
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>{PHRASES.unsupportedFile}</Text>,
        <Text style={soft}>{PHRASES.unsupportedLead}</Text>,
        <Text style={{ color: theme.soft, fontSize: 13, lineHeight: 18 }}>{PHRASES.photoFormats}</Text>,
        <Button label="Choose another" busy={photoHold === "photos"} disabled={reading} onPress={() => pickPhoto(photoKind.current, true)} />
      );
    }
    if (nav.screen === "quality") {
      return page(
        () => go({ type: "go", screen: "camera", entry: nav.entry || "" }),
        <Text style={{ fontFamily: theme.serif, letterSpacing: 3, fontSize: 12, color: theme.gold, marginTop: 8 }}>CHECK</Text>,
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>This photo is very dark.</Text>,
        <Text style={soft}>A brighter photo makes the piece easier to find later. You can keep this one.</Text>,
        draft && draft.uri ? <Image source={{ uri: draft.uri }} style={{ width: "100%", aspectRatio: 1, borderRadius: 18, backgroundColor: "#F7F1E8", marginBottom: 12 }} /> : null,
        <Button label="Keep" onPress={() => {
          setUnread(true);
          if (photoKind.current === "table") openTableReview(null, true);
          else {
            setEdit(Object.assign(blankEdit(), { name: "" }));
            go({ type: "go", screen: "confirm", toast: PHRASES.couldNotRead });
          }
        }} />,
        <Button kind="ghost" label="Retake" onPress={() => go({ type: "go", screen: "camera", entry: nav.entry || "" })} />
      );
    }
    if (nav.screen === "bad") {
      return page(
        dismiss,
        <Text style={{ fontFamily: theme.serif, letterSpacing: 3, fontSize: 12, color: theme.gold, marginTop: 8 }}>OUTFIT</Text>,
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>{PHRASES.tooDark}</Text>,
        <Text style={soft}>Retake it in the light. {PHRASES.nothingSent}</Text>,
        <Button label="Retake" onPress={() => go({ type: "go", screen: "outfit" })} />
      );
    }
    if (nav.screen === "confirm" || nav.screen === "edit") {
      const editing = nav.screen === "edit";
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title={editing ? "Edit" : "Save piece"} onClose={hold === "save" ? null : () => {
            if (editing && !edit.dirty) {
              go({ type: "go", screen: "piece" });
              return;
            }
            discardBack.current = editing ? "edit" : "confirm";
            go({ type: "go", screen: "discard" });
          }} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          {!editing && unread ? <Banner text={PHRASES.couldNotRead} /> : null}
          {!editing && !unread ? (
            <ReadNote text={PHRASES.readPhoto} detail={[edit.category, edit.metal, WEIGHT_LABELS[edit.weight] || edit.weight].filter(Boolean).join(" · ")} />
          ) : null}
          {!editing && draft && draft.uri ? (
            <Image source={{ uri: draft.uri }} style={{ width: "100%", aspectRatio: 1, borderRadius: 18, backgroundColor: "#F7F1E8", marginBottom: 4 }} />
          ) : null}
          <Field label="Name" placeholder={editing ? "" : "Studs, a chain, a ring"} value={edit.name} onChange={(name) => setEdit(Object.assign({}, edit, { name, dirty: true }))} />
          <Field label="Note" placeholder="Optional. A wedding, or a day you wear it." value={edit.note} onChange={(note) => setEdit(Object.assign({}, edit, { note, dirty: true }))} />
          <Choice label="Category" values={CATEGORIES} selected={edit.category} onPick={(category) => setEdit(Object.assign({}, edit, { category, dirty: true }))} />
          <Choice label="Metal" values={METALS} selected={edit.metal} onPick={(metal) => setEdit(Object.assign({}, edit, { metal, dirty: true }))} />
          <Choice label="How it looks" hint={WEIGHT_HINT} values={WEIGHTS} labels={WEIGHT_LABELS} selected={edit.weight} onPick={(weight) => setEdit(Object.assign({}, edit, { weight, dirty: true }))} />
          {data.pieces.some((item) => item.id !== edit.existing) ? (
            <View style={{ marginTop: 16 }}>
              <Row label="Worn with" detail={(() => {
                const partner = data.pieces.find((item) => item.id === edit.setWith);
                return partner ? partner.name : "None yet. A piece you wear with this one.";
              })()} onPress={() => go({ type: "go", screen: "set", afterSet: nav.screen })} />
            </View>
          ) : null}
          <Button label="Save" busy={hold === "save"} onPress={savePiece} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "discard") {
      const backScreen = discardBack.current === "table-found" ? "table-found" : discardBack.current === "edit" ? "edit" : "confirm";
      const several = discardBack.current === "table-found";
      return page(
        page.end,
        () => go({ type: "go", screen: backScreen }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>{backScreen === "edit" ? "Discard these changes?" : "Discard this photo?"}</Text>,
        <Text style={soft}>{backScreen === "edit" ? "Your changes will not be kept." : several ? "The pieces will not be added." : "The piece will not be added."}</Text>,
        <Button label="Keep editing" onPress={() => go({ type: "go", screen: backScreen })} />,
        <Button kind="ghost" danger label={backScreen === "edit" ? "Discard changes" : "Discard photo"} onPress={() => go({ type: "go", screen: "box" })} />
      );
    }
    if (nav.screen === "storage") {
      const remembered = storageFrom.current;
      const target = remembered === "edit" || remembered === "table-found" || remembered === "confirm" ? remembered : "confirm";
      return page(
        page.end,
        () => go({ type: "go", screen: target }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>This iPhone is out of space.</Text>,
        <Text style={soft}>{PHRASES.storageFull}</Text>,
        <Button label="OK" onPress={() => go({ type: "go", screen: target })} />
      );
    }
    if (nav.screen === "set") {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="Worn with" onClose={() => go({ type: "go", screen: nav.afterSet || nav.returnTo || "confirm" })} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <Text style={soft}>Choose a piece worn with this one.</Text>
          <Row label="None" onPress={() => wearWith("")} />
          {data.pieces.filter((item) => !edit || item.id !== edit.existing).map((item) => (
            <Row key={item.id} label={item.name} detail={item.category} onPress={() => wearWith(item.id)} />
          ))}
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "piece" && piece) {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="Piece" onClose={() => go({ type: "go", screen: pieceExit(nav.returnTo) })} right={
            <Tap label="Edit" onPress={() => {
              setEdit({
                existing: piece.id,
                name: piece.name,
                note: piece.note,
                category: piece.category,
                metal: piece.metal,
                weight: piece.weight,
                photo: piece.photo,
                source: piece.source || "",
                shared: piece.shared === true,
                setWith: piece.setWith,
                createdAt: piece.createdAt,
                dirty: false
              });
              go({ type: "go", screen: "edit" });
            }} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
              <Text style={{ fontSize: 16, color: theme.ink }}>Edit</Text>
            </Tap>
          } />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <Image source={{ uri: piece.photo }} style={{ width: "100%", aspectRatio: 1, borderRadius: 18, backgroundColor: "#F7F1E8" }} />
          {piece.shared ? <Text style={soft}>{PHRASES.fromPhoto}</Text> : null}
          <Text style={[serif, { fontSize: 28, marginTop: 14 }]}>{piece.name}</Text>
          <Text style={soft}>{piece.category} · {piece.metal} · {WEIGHT_LABELS[piece.weight] || piece.weight}</Text>
          {(() => {
            const partner = data.pieces.find((item) => item.id === piece.setWith);
            return (
              <Row label="Worn with" detail={partner ? partner.name : "None yet. A piece you wear with this one."} onPress={() => {
                setEdit({
                  existing: piece.id,
                  name: piece.name,
                  note: piece.note,
                  category: piece.category,
                  metal: piece.metal,
                  weight: piece.weight,
                  photo: piece.photo,
                  source: piece.source || "",
                  shared: piece.shared === true,
                  setWith: piece.setWith,
                  createdAt: piece.createdAt,
                  dirty: false
                });
                go({ type: "go", screen: "set", afterSet: "piece" });
              }} />
            );
          })()}
          {piece.note ? <Text style={soft}>Note · {piece.note}</Text> : null}
          <Button kind="line" danger label="Delete piece" onPress={() => go({ type: "go", screen: "delete-piece" })} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "delete-piece") {
      if (!piece) {
        return page(
          page.end,
          () => go({ type: "go", screen: "box" }),
          <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>This piece is no longer in your jewelry.</Text>,
          <Button label="Back to your jewelry" onPress={() => go({ type: "go", screen: "box" })} />
        );
      }
      return page(
        page.end,
        () => go({ type: "go", screen: "piece" }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>Delete {piece.name}?</Text>,
        <Text style={soft}>{PHRASES.pieceRemoved}</Text>,
        <Button label="Delete" onPress={() => {
          const box = boxNow();
          commit({ pieces: box.pieces.filter((item) => item.id !== selectedId) });
          go({ type: "go", screen: "box" });
        }} />,
        <Button kind="ghost" label="Cancel" onPress={() => go({ type: "go", screen: "piece" })} />
      );
    }
    if (nav.screen === "waiting") {
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar onClose={dismiss} />
          </View>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: pad }}>
            <Spinner size="large" />
            <Text style={[serif, { fontSize: 32, lineHeight: 40, marginTop: 16, textAlign: "center" }]}>One moment.</Text>
            <Text accessibilityLiveRegion="polite" style={[soft, { marginTop: 8, textAlign: "center" }]}>{WAITING[waitLine] || WAITING[0]}</Text>
          </View>
          <View style={{ paddingHorizontal: pad, paddingBottom: 16 }}>
            <Button kind="ghost" label="Cancel" onPress={dismiss} />
          </View>
        </View>
      );
    }
    if (nav.screen === "paywall") {
      const link = { color: theme.deep, fontSize: 15, textDecorationLine: "underline" };
      const paying = hold === "year" || hold === "month" || hold === "restore";
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar title={PAYWALL.title} onClose={paying ? null : dismiss} />
          </View>
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 16 }}>
            {draft && draft.uri && nav.paywallFrom !== "settings" ? <OutfitPhoto uri={draft.uri} /> : null}
            {!data.plan && matchCountLine(data && data.matchesLeft) ? <Text style={[soft, { marginBottom: 8 }]}>{matchCountLine(data.matchesLeft)}</Text> : null}
            <Text style={soft}>{PAYWALL.lead}</Text>
            <Text style={[soft, { marginTop: 8 }]}>{PAYWALL.once}</Text>
            <Text style={[soft, { marginTop: 8 }]}>{PAYWALL.renew}</Text>
          </ScrollView>
          <View style={{ paddingHorizontal: pad, flexShrink: 0 }}>
            <Button label={PAYWALL.year} busy={hold === "year"} disabled={hold === "month" || hold === "restore"} onPress={() => purchase("year")} />
            <Button kind="line" label={PAYWALL.month} busy={hold === "month"} disabled={hold === "year" || hold === "restore"} onPress={() => purchase("month")} />
            <Button kind="ghost" label={PAYWALL.later} disabled={paying} onPress={dismiss} />
          </View>
          <View style={{ alignItems: "center", paddingBottom: 8, flexShrink: 0 }}>
            <Tap label="Privacy" disabled={paying} onPress={() => go({ type: "go", screen: "privacy", legalFrom: "paywall" })}><Text style={link}>Privacy</Text></Tap>
            <Tap label="Terms" disabled={paying} onPress={() => go({ type: "go", screen: "terms", legalFrom: "paywall" })}><Text style={link}>Terms</Text></Tap>
            <Tap label={PAYWALL.restore} disabled={paying} onPress={restorePurchase}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {hold === "restore" ? <View style={{ marginRight: 6 }}><Spinner /></View> : null}
                <Text style={link}>{PAYWALL.restore}</Text>
              </View>
            </Tap>
          </View>
        </View>
      );
    }
    if (nav.screen === "suggestion" || nav.screen === "offline") {
      const shown = combo;
      if (!shown) {
        return page(
          page.end,
          dismiss,
          <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>Tray could not choose.</Text>,
          <Button label="Back to your jewelry" onPress={dismiss} />
        );
      }
      const change = changeLine(shown.pieces, data.pieces);
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar title={nav.screen === "offline" ? "From your jewelry" : "Wear this"} onClose={dismiss} right={
              <Tap label="Share" disabled={hold === "share"} onPress={() => shareText(shown ? [shown.sentence].concat(shown.pieces.map((item) => item.name)) : ["The jewelry for this outfit"])} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
                {hold === "share" ? <Spinner /> : <Text style={{ fontSize: 16, color: theme.ink }}>Share</Text>}
              </Tap>
            } />
          </View>
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 24 }}>
            {nav.screen === "offline" ? <Text style={[soft, { marginBottom: 8 }]}>{PHRASES.couldNotFinish}</Text> : null}
            {draft && draft.uri ? <OutfitPhoto uri={draft.uri} /> : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
              {shown.pieces.map((item) => (
                <PieceTile key={item.id} piece={item} width={tileWidth(width, shown.pieces.length > 1 ? 2 : 1)} onPress={() => {
                  setSelectedId(item.id);
                  go({ type: "go", screen: "piece", returnTo: nav.screen });
                }} />
              ))}
            </View>
            <Text style={[serif, { fontSize: 22, lineHeight: 30, marginTop: 14 }]}>{shown.sentence}</Text>
            {nav.screen === "suggestion" && !data.plan && typeof matchesLeft === "number" ? (
              <Text style={[soft, { marginTop: 8 }]}>{matchesLeftLine(matchesLeft)}</Text>
            ) : null}
            {shown.alt ? (
              <Button kind="line" label={"Wear the " + shown.alt[0].name + " instead"} onPress={() => showCombo(Object.assign({}, shown, { pieces: shown.alt, alt: shown.pieces, sentence: describeCombo(shown.alt, draft && draft.tone) }))} />
            ) : null}
            {lookKept ? null : <Text style={[soft, { marginTop: 8 }]}>{PHRASES.unsavedLook}</Text>}
            <Button label="Save this look" busy={hold === "save-look"} onPress={saveCurrentLook} />
            {change ? (
              <Button kind="line" label={change.label} onPress={() => {
                swapCategory.current = change.category;
                go({ type: "sheet", name: "swap" });
              }} />
            ) : null}
          </ScrollView>
          {nav.sheet === "swap" ? (
            <Sheet title={change ? change.label : "Choose a different piece"} onClose={() => go({ type: "sheet", name: null })}>
              {(() => {
                const choices = data.pieces.filter((item) => {
                  if (swapCategory.current && item.category !== swapCategory.current) return false;
                  return shown.pieces.some((current) => current.category === item.category) && !shown.pieces.some((current) => current.id === item.id);
                });
                if (!choices.length) return <Text style={soft}>{PHRASES.lastPiece}</Text>;
                return choices.map((item) => (
                  <Row key={item.id} label={item.name} detail={WEIGHT_LABELS[item.weight] || item.weight} onPress={() => {
                    const pieces = swapPiece(shown.pieces, item);
                    showCombo(Object.assign({}, shown, { pieces, sentence: describeCombo(pieces, draft && draft.tone) }));
                    go({ type: "sheet", name: null });
                  }} />
                ));
              })()}
            </Sheet>
          ) : null}
        </View>
      );
    }
    if (nav.screen === "looks") {
      const dayList = lookDay ? looksOn(data.looks, lookDay) : data.looks;
      const listed = filterLooks(dayList, data.pieces, lookQuery);
      const emptyLine = lookDay && dayList.length === 0 ? "No look saved that day." : (String(lookQuery || "").trim() && listed.length === 0 ? "Nothing matches that." : "");
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar title="Looks" onClose={lookDay ? () => setLookDay("") : null} right={
              <Tap label="Calendar" onPress={() => go({ type: "go", screen: "calendar" })} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
                <Text style={{ fontSize: 16, color: theme.ink }}>Calendar</Text>
              </Tap>
            } />
            {data.looks.length > 1 ? (
              <TextInput
                value={lookQuery}
                onChangeText={(text) => { setLookQuery(text); noteTyping(); }}
                placeholder="Piece name"
                placeholderTextColor={theme.soft}
                accessibilityLabel="Piece name"
                style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 14, minHeight: 48, paddingHorizontal: 12, color: theme.ink, marginBottom: 8 }}
              />
            ) : null}
          </View>
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, flexGrow: 1 }}>
            {data.looks.length === 0 ? (
              <View style={{ flexGrow: 1, justifyContent: "space-between" }}>
                <Text style={soft}>Outfits you save show up here.</Text>
                <Button label="Match an outfit" onPress={() => startMatch("looks")} />
              </View>
            ) : (
              <View style={{ flexGrow: 1 }}>
                {lookDay ? <Text style={[soft, { marginBottom: 12 }]}>{friendlyDay(lookDay)}</Text> : null}
                {emptyLine ? <Text style={soft}>{emptyLine}</Text> : null}
                {listed.map((item) => {
                  const pieces = item.pieceIds.map((id) => data.pieces.find((entry) => entry.id === id)).filter(Boolean);
                  const day = friendlyDay(item.savedOn);
                  const pages = Math.max(1, Math.ceil(pieces.length / 2));
                  const page = Math.min(piecePage[item.id] || 0, pages - 1);
                  const shownPieces = pieces.slice(page * 2, page * 2 + 2);
                  const openLook = () => {
                    setLookId(item.id);
                    go({ type: "go", screen: "look", lookFrom: "looks" });
                  };
                  const shiftPieces = (delta) => setPiecePage((current) => {
                    const now = Math.min(current[item.id] || 0, pages - 1);
                    return Object.assign({}, current, { [item.id]: Math.min(pages - 1, Math.max(0, now + delta)) });
                  });
                  return (
                    <View key={item.id} style={{ width: "100%", marginBottom: 28, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.paper }}>
                      <Tap label={[item.title, item.sentence, day].filter(Boolean).join(". ")} onPress={openLook} onLongPress={item.outfit ? () => setPendingLook(item.id) : undefined} style={{ width: "100%", alignItems: "stretch" }}>
                        {item.outfit ? <OutfitPhoto uri={item.outfit} /> : null}
                      </Tap>
                      {pieces.length ? (
                        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 12 }}>
                          {page > 0 ? (
                            <Tap label="Previous pieces" onPress={() => shiftPieces(-1)} style={{ width: 44, height: 72, alignItems: "center", justifyContent: "center" }}>
                              <Text style={{ fontSize: 28, color: theme.ink }}>‹</Text>
                            </Tap>
                          ) : null}
                          {shownPieces.map((found) => (
                            <View key={found.id} style={{ width: 72 }}>
                              {found.photo ? (
                                <Image source={{ uri: found.photo }} resizeMode="cover" style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: "#F7F1E8" }} />
                              ) : (
                                <View style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: "#F7F1E8" }} />
                              )}
                              <Text numberOfLines={2} style={[soft, { fontSize: 13, lineHeight: 17, marginTop: 4 }]}>{found.name}</Text>
                            </View>
                          ))}
                          {page < pages - 1 ? (
                            <Tap label="Next pieces" onPress={() => shiftPieces(1)} style={{ width: 44, height: 72, alignItems: "center", justifyContent: "center" }}>
                              <Text style={{ fontSize: 28, color: theme.ink }}>›</Text>
                            </Tap>
                          ) : null}
                        </View>
                      ) : (
                        <Text style={{ color: theme.ink, fontWeight: "600", marginTop: 12 }}>{item.title}</Text>
                      )}
                      <Tap label={[item.sentence, day].filter(Boolean).join(". ") || item.title} onPress={openLook} style={{ width: "100%", alignItems: "stretch" }}>
                        {item.sentence ? <Text style={[serif, { fontSize: 17, lineHeight: 23, marginTop: 12 }]}>{item.sentence}</Text> : null}
                        {day ? <Text style={[soft, { fontSize: 13, marginTop: 4 }]}>{day}</Text> : null}
                      </Tap>
                    </View>
                  );
                })}
                <View style={{ flexGrow: 1 }} />
                <Button label="Match an outfit" onPress={() => startMatch("looks")} />
              </View>
            )}
          </ScrollView>
        </View>
      );
    }
    if (nav.screen === "calendar") {
      const grid = monthGrid(month.year, month.month, data.looks.map((item) => item.savedOn));
      return (
        <View style={{ flex: 1, padding: pad }}>
          <NavBar title={grid.title} onClose={() => { setLookDay(""); go({ type: "go", screen: "looks" }); }} />
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <Tap label="Previous month" onPress={() => setMonth(shiftMonth(month.year, month.month, -1))} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 28 }}>‹</Text></Tap>
            <Text style={{ flex: 1, textAlign: "center", color: theme.soft, fontSize: 13 }}>A colored day opens the look saved that day.</Text>
            <Tap label="Next month" onPress={() => setMonth(shiftMonth(month.year, month.month, 1))} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 28 }}>›</Text></Tap>
          </View>
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 12 }}>
          <View style={{ flexDirection: "row", marginBottom: 4 }}>
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((name) => (
              <Text key={name} style={{ flex: 1, textAlign: "center", color: theme.soft, fontSize: 12 }}>{name}</Text>
            ))}
          </View>
          {Array.from({ length: Math.ceil(grid.cells.length / 7) }, (_, week) => grid.cells.slice(week * 7, week * 7 + 7)).map((row, week) => (
            <View key={week} style={{ flexDirection: "row" }}>
              {row.map((cell, index) => {
                const key = cell && cell.key ? cell.key : "";
                const matches = cell && cell.saved ? looksOn(data.looks, key) : [];
                return (
                  <View key={index} style={{ flex: 1, height: 44, alignItems: "center", justifyContent: "center" }}>
                    {matches.length ? (
                      <Tap label={"Day " + cell.day} style={{ width: "100%", height: 44, alignItems: "center", justifyContent: "center" }} onPress={() => {
                        if (matches.length > 1) {
                          setLookDay(key);
                          go({ type: "go", screen: "looks" });
                          return;
                        }
                        setLookDay("");
                        setLookId(matches[0].id);
                        go({ type: "go", screen: "look", lookFrom: "looks" });
                      }}>
                        <Text style={{ backgroundColor: theme.blush, borderRadius: 12, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 4 }}>{cell.day}</Text>
                      </Tap>
                    ) : <Text style={{ color: theme.soft }}>{cell ? cell.day : ""}</Text>}
                  </View>
                );
              })}
            </View>
          ))}
          </ScrollView>
        </View>
      );
    }
    if (nav.screen === "look" && look) {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="Look" onClose={() => go({ type: "go", screen: nav.lookFrom === "suggestion" || nav.lookFrom === "offline" ? nav.lookFrom : "looks" })} right={
            <Tap label="Share" disabled={hold === "share"} onPress={() => shareText([look.sentence, look.title])} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
              {hold === "share" ? <Spinner /> : <Text style={{ fontSize: 16, color: theme.ink }}>Share</Text>}
            </Tap>
          } />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          {look.outfit ? <OutfitPhoto uri={look.outfit} /> : null}
          <Text style={[soft, { marginTop: 12 }]}>{look.sentence}</Text>
          <Text style={[soft, { marginVertical: 8 }]}>{friendlyDay(look.savedOn)}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {look.pieceIds.map((id) => {
              const found = data.pieces.find((entry) => entry.id === id);
              if (!found) return null;
              return (
                <View key={id} style={{ width: 96, marginRight: 8, marginBottom: 8 }}>
                  <Image source={{ uri: found.photo }} style={{ width: 96, height: 96, borderRadius: 14 }} />
                  <Text style={soft}>{found.name}</Text>
                </View>
              );
            })}
          </View>
          <Button kind="line" danger label="Delete look" onPress={() => go({ type: "go", screen: "delete-look" })} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "delete-look") {
      if (!look) {
        return page(
          page.end,
          () => go({ type: "go", screen: "looks" }),
          <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>This look is no longer saved.</Text>,
          <Button label="Back to Looks" onPress={() => go({ type: "go", screen: "looks" })} />
        );
      }
      return page(
        page.end,
        () => go({ type: "go", screen: "look" }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>Delete {look.title}?</Text>,
        <Text style={soft}>{PHRASES.lookRemoved}</Text>,
        <Button label="Delete" onPress={() => {
          const box = boxNow();
          commit({ looks: removeLook(box.looks, lookId) });
          go({ type: "go", screen: "looks" });
        }} />,
        <Button kind="ghost" label="Cancel" onPress={() => go({ type: "go", screen: "look" })} />
      );
    }
    if (nav.screen === "share") {
      const lines = nav.shareFrom === "look" && look
        ? [look.sentence, look.title]
        : combo
          ? [combo.sentence].concat(combo.pieces.map((item) => item.name))
          : ["The jewelry for this outfit"];
      return page(
        page.flow,
        dismiss,
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>{lines[0]}</Text>,
        lines.length > 1 ? <Text style={soft}>{lines.slice(1).join("\n")}</Text> : null,
        <Button label="Share" busy={hold === "share"} onPress={async () => {
          if (!beginHold("share")) return;
          const mark = flow.current;
          try {
            const opened = await presentNative(() => Share.share({ message: lines.filter(Boolean).concat(["Tray"]).join("\n") }));
            await pauseSheet();
            if (!opened) return;
          } catch (error) {
            if (alive.current && mark === flow.current) setToast("Tray could not open sharing.");
          } finally {
            endHold();
          }
        }} />
      );
    }
    if (nav.screen === "history") {
      const rows = historyOrder(data.pieces);
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar title="History" onClose={() => go({ type: "go", screen: "settings" })} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ padding: pad, flexGrow: 1 }}>
            {!data.plan && matchCountLine(data && data.matchesLeft) ? <Text style={[soft, { marginBottom: 12 }]}>{matchCountLine(data.matchesLeft)}</Text> : null}
            {rows.length === 0 ? (
              <Text style={soft}>Pieces you save show up here.</Text>
            ) : rows.map((item) => {
              const when = savedWhen(item.createdAt);
              return (
                <Tap key={item.id} label={item.name} onPress={() => {
                  setSelectedId(item.id);
                  go({ type: "go", screen: "piece", returnTo: "history" });
                }} style={{ marginBottom: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: theme.paper, borderRadius: 14, borderWidth: 1, borderColor: theme.line, padding: 10 }}>
                    {item.photo ? (
                      <Image source={{ uri: item.photo }} style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: "#F7F1E8" }} />
                    ) : (
                      <View style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: "#F7F1E8" }} />
                    )}
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={{ color: theme.ink, fontWeight: "600" }}>{item.name}</Text>
                      {when ? <Text style={{ color: theme.soft, fontSize: 13, marginTop: 2 }}>{when}</Text> : null}
                    </View>
                  </View>
                </Tap>
              );
            })}
          </ScrollView>
        </View>
      );
    }
    if (nav.screen === "settings") {
      const planLabel = data.plan === "year" ? "A year with Tray" : data.plan === "month" ? "A month with Tray" : (matchCountLine(data.matchesLeft) || "Three matches come first.");
      const planLine = data.plan === "year" || data.plan === "month" ? "Opens where you pay Apple." : "$29.99 a year, or $4.99 a month.";
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar title="Settings" />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ padding: pad }}>
            <Row label="What leaves this iPhone" detail="The outfit photo and the details of your pieces" disabled={!!hold} onPress={() => go({ type: "go", screen: "privacy", legalFrom: "settings" })} />
            <Row label="Photo tips" detail="Clear daylight. One piece, or all of them" disabled={!!hold} onPress={() => go({ type: "go", screen: "tips" })} />
            <Row label="Face ID" arrow={false} mark={data.faceId ? "On. " : "Off. "} markColor={data.faceId ? "#1B7F4E" : "#8C2F2A"} detail={data.faceId ? "Tray asks when you open it" : "Your jewelry stays unlocked"} disabled={!!hold} onPress={() => {
              const box = boxNow();
              const faceId = !box.faceId;
              commit({ faceId });
            }} />
            <Row label={planLabel} detail={planLine} busy={hold === "manage"} disabled={!!hold} onPress={async () => {
              if (!data.plan) {
                go({ type: "go", screen: "paywall", paywallFrom: "settings" });
                return;
              }
              if (!beginHold("manage")) return;
              const mark = flow.current;
              try {
                const opened = await presentNative(() => managePlan());
                await pauseSheet();
                if (!alive.current || mark !== flow.current || !opened) return;
                const result = opened.value;
                if (!result.ok) setToast(PHRASES.appleSubscriptions);
              } finally {
                endHold();
              }
            }} />
            <Row label="Restore purchase" detail="Brings a year or a month back onto this iPhone." busy={hold === "restore"} disabled={!!hold} onPress={restorePurchase} />
            <Row label="Save a copy" detail="Shares a page of your jewelry." busy={hold === "copy"} disabled={!!hold} onPress={async () => {
              if (!beginHold("copy")) return;
              const mark = flow.current;
              try {
                const opened = await presentNative(() => shareCopy(data.pieces));
                await pauseSheet();
                if (alive.current && mark === flow.current && opened) setToast("Copy ready to share");
              } catch (error) {
                if (alive.current && mark === flow.current) setToast("Tray could not make the copy.");
              } finally {
                endHold();
              }
            }} />
            <Row label="History" detail="When each piece was saved" disabled={!!hold} onPress={() => go({ type: "go", screen: "history" })} />
            <Row label="Help" detail="Questions, and how to reach us" disabled={!!hold} onPress={() => go({ type: "go", screen: "help" })} />
            <Row label="Terms" disabled={!!hold} onPress={() => go({ type: "go", screen: "terms", legalFrom: "settings" })} />
            <Row label="Erase everything" detail="Pieces and saved looks on this iPhone." danger disabled={!!hold} onPress={() => go({ type: "go", screen: "erase1" })} />
          </ScrollView>
          <Text style={{ textAlign: "center", color: theme.soft, paddingBottom: 8, flexShrink: 0 }}>{build}</Text>
        </View>
      );
    }
    if (nav.screen === "privacy") {
      return page(
        page.flow,
        dismiss,
        "Privacy",
        <Text style={soft}>A photo of a piece leaves this iPhone once, so Tray can write its details. Those details stay on this iPhone. When Tray chooses, it sends a photo of the outfit, with your face left out, and those details. The same outfit, with the same pieces, does not leave again.</Text>,
        <Text style={soft}>Three matches come with your Apple ID. Deleting Tray deletes your jewelry. It does not return those matches, and installing Tray again does not start them over. A backup brings your jewelry and your saved looks to a new iPhone. An update does not erase your jewelry, your saved looks, or a year or a month you already pay for.</Text>,
        <Text style={soft}>When a year or a month ends, your jewelry stays, and Tray chooses on this iPhone until you pay again.</Text>,
        <Button label="Done" onPress={dismiss} />
      );
    }
    if (nav.screen === "terms") {
      return page(
        page.flow,
        dismiss,
        "Terms",
        <Text style={soft}>Three matches come with Tray, once. After that, Tray is $29.99 a year or $4.99 a month.</Text>,
        <Text style={soft}>Payment is charged to your Apple ID. A year or a month renews until you cancel in your Apple ID settings, at least a day before it renews. Your Apple ID is charged for the renewal within the day before it renews.</Text>,
        <Text style={soft}>Your jewelry stays on this iPhone, with the details of each piece. Deleting a saved look, or deleting Tray, does not bring a match back. Restore purchase, in Settings, brings a year or a month back onto this iPhone. When a year or a month ends, your jewelry stays, and Tray chooses on this iPhone until you pay again.</Text>,
        <Text style={soft}>Use Tray only for jewelry you own and for an outfit you want to match with that jewelry. You may not add a pornographic image, a sexually explicit image, or any image related to pornography. This is strictly prohibited. You are responsible for every photo you add. The owner of Tray is not responsible for a prohibited photo, or for any claim that arises from one.</Text>,
        <Button label="Done" onPress={dismiss} />
      );
    }
    if (nav.screen === "tips") {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="Photo tips" onClose={() => go({ type: "go", screen: "settings" })} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <Arrangement source={arrangeOne} label="One piece on plain cloth, in clear daylight" />
          <Text style={{ color: theme.ink, fontWeight: "600", marginTop: 12 }}>One piece</Text>
          <Text style={soft}>One piece sits alone on plain cloth, in clear daylight. A pair is one photo. A bangle stack is one photo.</Text>
          <View style={{ height: 16 }} />
          <Arrangement source={arrangeAll} label="Pieces spaced on a plain table, in clear daylight" />
          <Text style={{ color: theme.ink, fontWeight: "600", marginTop: 12 }}>All of them</Text>
          <Text style={soft}>All of them sit apart on a plain table or floor, in the same light. A pair worn together stays together.</Text>
          <Text style={{ color: theme.ink, fontWeight: "600", marginTop: 16 }}>The outfit</Text>
          <Text style={soft}>For an outfit, step back. Neckline, sleeves, and color.</Text>
          <Button label="Done" onPress={() => go({ type: "go", screen: "settings" })} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "help") {
      return (
        <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: pad }}>
          <NavBar title="Help" onClose={() => go({ type: "go", screen: "settings" })} />
        </View>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          {HELP.map(([question, answer]) => (
            <View key={question} style={{ marginBottom: 14 }}>
              <Text style={{ color: theme.ink, fontWeight: "600" }}>{question}</Text>
              <Text style={soft}>{answer}</Text>
            </View>
          ))}
          <Text style={soft}>Write to <Text style={{ color: theme.deep }} onPress={() => {
            Promise.resolve(Linking.openURL("mailto:senthil930@gmail.com")).catch(() => setToast("Tray could not open mail."));
          }}>senthil930@gmail.com</Text>.</Text>
          <Button label="Done" onPress={() => go({ type: "go", screen: "settings" })} />
        </ScrollView>
        </View>
      );
    }
    if (nav.screen === "copy") {
      return page(
        () => go({ type: "go", screen: "settings" }),
        "Save a copy",
        <Text style={soft}>A page of your photos, names, and metals. Nothing leaves this iPhone.</Text>,
        <Button label="Share the copy" busy={hold === "copy"} onPress={async () => {
          if (!beginHold("copy")) return;
          const mark = flow.current;
          try {
            const opened = await presentNative(() => shareCopy(data.pieces));
            await pauseSheet();
            if (alive.current && mark === flow.current && opened) setToast("Copy ready to share");
          } catch (error) {
            if (alive.current && mark === flow.current) setToast("Tray could not make the copy.");
          } finally {
            endHold();
          }
        }} />
      );
    }
    if (nav.screen === "erase1") {
      return page(
        page.end,
        () => go({ type: "go", screen: "settings" }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>Erase your jewelry?</Text>,
        <Text style={soft}>Every piece and every saved look on this iPhone will be deleted. {PHRASES.matchesStay}</Text>,
        <Button label="Continue" onPress={() => go({ type: "go", screen: "erase2" })} />,
        <Button kind="ghost" label="Cancel" onPress={() => go({ type: "go", screen: "settings" })} />
      );
    }
    if (nav.screen === "erase2") {
      return page(
        page.end,
        () => go({ type: "go", screen: "settings" }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>This cannot be undone.</Text>,
        <Text style={soft}>You do not sign in, so the photos cannot be brought back. {PHRASES.eraseKeepsPlan}</Text>,
        <Button label="Erase everything" onPress={() => {
          commit(eraseBox(boxNow()));
          go({ type: "go", screen: "box" });
        }} />,
        <Button kind="ghost" label="Cancel" onPress={() => go({ type: "go", screen: "settings" })} />
      );
    }
    if (nav.screen === "piece") {
      return page(
        page.end,
        () => go({ type: "go", screen: "box" }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>This piece is no longer in your jewelry.</Text>,
        <Button label="Back to your jewelry" onPress={() => go({ type: "go", screen: "box" })} />
      );
    }
    if (nav.screen === "look") {
      return page(
        page.end,
        () => go({ type: "go", screen: "looks" }),
        <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>This look is no longer saved.</Text>,
        <Button label="Back to Looks" onPress={() => go({ type: "go", screen: "looks" })} />
      );
    }
    return page(
      page.end,
      () => go({ type: "go", screen: "box" }),
      <Text style={[serif, { fontSize: 32, lineHeight: 40 }]}>Tray</Text>,
      <Button label="Back to your jewelry" onPress={() => go({ type: "go", screen: "box" })} />
    );

    async function restorePurchase() {
      if (!beginHold("restore")) return;
      const mark = flow.current;
      try {
        const opened = await presentNative(() => restorePlan());
        await pauseSheet();
        if (!alive.current || mark !== flow.current || !opened) return;
        const result = opened.value;
        if (result && result.plan) {
          const box = dataRef.current;
          if (box) commit({ plan: result.plan });
          setToast(PHRASES.restored);
        } else setToast(PHRASES.nothingToRestore);
      } finally {
        endHold();
      }
    }

    async function purchase(plan) {
      if (!beginHold(plan)) return;
      const mark = flow.current;
      try {
        const opened = await presentNative(() => buyPlan(plan));
        await pauseSheet();
        if (!alive.current || mark !== flow.current || !opened) return;
        const result = opened.value;
        if (result && result.cancelled) return;
        let paidPlan = result && result.ok ? result.plan : "";
        if (paidPlan !== "year" && paidPlan !== "month") {
          const again = await currentPlan();
          if (again && again.checked === true) paidPlan = again.plan;
        }
        if (paidPlan === "year" || paidPlan === "month") {
          const box = dataRef.current;
          if (box) commit({ plan: paidPlan });
          const notice = paidPlan === "year" ? PHRASES.yearToast : PHRASES.monthToast;
          const from = navRef.current.paywallFrom;
          if (from !== "settings" && from !== "box" && draft && draft.uri && draft.kind === "outfit") {
            const ticket = ++photoTicket.current;
            const bytes = await readBytes(draft.uri);
            const fitted = bytes ? fitJpeg(bytes) : null;
            if (bytes && bytes !== fitted) releaseBytes(bytes);
            if (fitted) {
              beginChoice(draft.tone || "neutral", fitted, ticket, notice);
              return;
            }
          }
          go({
            type: "go",
            fromApp: true,
            screen: from === "settings" ? "settings" : from === "box" ? "box" : "offline",
            toast: notice
          });
          return;
        }
        setToast(PHRASES.storeLater);
      } finally {
        endHold();
      }
    }
  }
}

function blankFound() {
  foundKey += 1;
  return { key: String(foundKey), name: "", category: "Earrings", metal: "Gold", weight: "Everyday" };
}

function blankEdit() {
  return {
    existing: "",
    name: "Piece",
    note: "",
    category: "Earrings",
    metal: "Gold",
    source: "",
    shared: false,
    weight: "Everyday",
    photo: "",
    setWith: "",
    createdAt: "",
    dirty: false
  };
}

function decode64(base64) {
  return require("./src/io/bytes").decode64(base64);
}

let foundKey = 0;
let screenPad = 20;

function OutfitPhoto({ uri }) {
  const [ratio, setRatio] = useState(3 / 4);
  return (
    <Image
      accessible
      accessibilityLabel="Outfit"
      source={{ uri }}
      resizeMode="contain"
      onLoad={(event) => {
        const source = event && event.nativeEvent && event.nativeEvent.source;
        if (source && source.width > 0 && source.height > 0) setRatio(source.width / source.height);
      }}
      style={{ width: "100%", aspectRatio: ratio, borderRadius: 18, backgroundColor: "#1a1614", marginBottom: 8 }}
    />
  );
}

function FramedPhoto({ source, label, radius, inset }) {
  const { width } = useWindowDimensions();
  const photo = exampleFrame(width, inset);
  return (
    <View style={{ width: "100%", height: photo.height, borderRadius: radius, overflow: "hidden", backgroundColor: "#F7F1E8" }}>
      <Image
        accessible={Boolean(label)}
        accessibilityLabel={label}
        source={source}
        resizeMode="cover"
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}

function Arrangement({ source, label }) {
  return <FramedPhoto source={source} label={label} radius={18} inset={0} />;
}

function ChoiceCard({ source, title, detail, onPress }) {
  return (
    <Tap label={title + ". " + detail} onPress={onPress} style={{ marginTop: 12, alignSelf: "stretch" }}>
      <View style={{ backgroundColor: theme.paper, borderRadius: 18, borderWidth: 1, borderColor: theme.line, padding: 8, overflow: "hidden" }}>
        <FramedPhoto source={source} radius={12} inset={16} />
        <Text style={{ color: theme.ink, fontSize: 17, fontWeight: "600", marginTop: 8 }}>{title}</Text>
        <Text style={{ color: theme.soft, fontSize: 15, lineHeight: 20, marginTop: 2, marginBottom: 4 }}>{detail}</Text>
      </View>
    </Tap>
  );
}

function WelcomeClip() {
  const { width } = useWindowDimensions();
  const frame = welcomeFrame(width);
  const player = useVideoPlayer(welcomeClip, (clip) => {
    clip.loop = true;
    clip.muted = true;
    clip.play();
  });
  useEffect(() => {
    let alive = true;
    Promise.resolve(AccessibilityInfo.isReduceMotionEnabled()).then((value) => {
      if (!alive || value !== true) return;
      player.loop = false;
      player.pause();
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [player]);
  return (
    <VideoView
      player={player}
      nativeControls={false}
      contentFit="contain"
      allowsPictureInPicture={false}
      accessibilityLabel="She photographs her jewelry, then the outfit, and Tray shows what to wear with it."
      style={{ width: "100%", height: frame.height, marginTop: 16, borderRadius: 18, overflow: "hidden", backgroundColor: "#E7D3A1" }}
    />
  );
}

function page(...nodes) {
  let mode = "stack";
  if (nodes[0] === page.end) {
    mode = "end";
    nodes = nodes.slice(1);
  } else if (nodes[0] === page.flow) {
    mode = "flow";
    nodes = nodes.slice(1);
  }
  const onBack = typeof nodes[0] === "function" ? nodes[0] : null;
  const rest = onBack ? nodes.slice(1) : nodes;
  const title = typeof rest[0] === "string" ? rest[0] : "";
  const children = title ? rest.slice(1) : rest;
  let body = children;
  let actions = [];
  if (mode === "stack") {
    let split = children.length;
    while (split > 0 && children[split - 1] && children[split - 1].type === Button) split -= 1;
    body = children.slice(0, split);
    actions = children.slice(split);
  }
  return (
    <View style={{ flex: 1 }}>
      {onBack || title ? (
        <View style={{ paddingHorizontal: screenPad }}>
          <NavBar title={title} onClose={onBack} />
        </View>
      ) : null}
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: screenPad, paddingBottom: 32, flexGrow: 1 }}>
        {mode === "end" ? <View style={{ flexGrow: 1 }} /> : null}
        {body}
        {actions.length ? <View style={{ flexGrow: 1, minHeight: 16 }} /> : null}
        {actions}
      </ScrollView>
    </View>
  );
}
page.end = { trayPage: "end" };
page.flow = { trayPage: "flow" };

function Banner({ text }) {
  return <View style={{ backgroundColor: theme.blush, borderRadius: 14, padding: 12, marginBottom: 8 }}><Text style={{ color: theme.ink }}>{text}</Text></View>;
}

function ReadNote({ text, detail }) {
  return (
    <View style={{ backgroundColor: theme.paper, borderRadius: 14, borderWidth: 1, borderColor: theme.gold, padding: 12, marginBottom: 8 }}>
      <Text style={{ color: theme.ink, lineHeight: 20 }}>{text}</Text>
      {detail ? <Text style={{ color: theme.deep, fontWeight: "600", marginTop: 6 }}>{detail}</Text> : null}
    </View>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={{ color: theme.soft, marginBottom: 4 }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder || ""} placeholderTextColor={theme.soft} style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 14, minHeight: 48, paddingHorizontal: 12, color: theme.ink }} />
    </View>
  );
}

function Choice({ label, hint, values, labels, selected, onPick }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={{ color: theme.soft, marginBottom: 4 }}>{label}</Text>
      {hint ? <Text style={{ color: theme.soft, fontSize: 14, lineHeight: 20, marginBottom: 6 }}>{hint}</Text> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {values.map((value) => <Chip key={value} label={labels ? labels[value] : value} on={value === selected} onPress={() => onPick(value)} />)}
      </View>
    </View>
  );
}

function Row({ label, detail, mark, markColor, onPress, danger, busy, disabled, arrow }) {
  return (
    <Tap label={label} onPress={onPress} disabled={busy || disabled} style={{ marginBottom: 8 }}>
      <View style={{ backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 14, minHeight: 50, flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: danger ? "#8C2F2A" : theme.ink, fontSize: 16 }}>{label}</Text>
          {detail || mark ? (
            <Text style={{ color: theme.soft, fontSize: 13, marginTop: 2 }}>
              {mark ? <Text style={{ color: markColor, fontWeight: "600" }}>{mark}</Text> : null}
              {detail}
            </Text>
          ) : null}
        </View>
        {busy ? <Spinner /> : arrow === false ? null : <Text style={{ color: theme.soft, fontSize: 22, marginLeft: 8 }}>›</Text>}
      </View>
    </Tap>
  );
}

function Sheet({ title, onClose, children }) {
  const { height } = useWindowDimensions();
  const maxHeight = Math.max(160, Math.round(height * 0.72));
  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, justifyContent: "flex-end" }}>
      <Tap label="Close" onPress={onClose} hitSlop={0} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(42,33,24,0.28)" }} />
      <View style={{ maxHeight, backgroundColor: theme.paper, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 8, paddingBottom: 8 }}>
        <View style={{ width: 36, height: 4, borderRadius: 4, backgroundColor: theme.line, alignSelf: "center", marginTop: 6, marginBottom: 10 }} />
        <View style={{ minHeight: 44, flexDirection: "row", alignItems: "center", paddingHorizontal: 8 }}>
          <BackButton onPress={onClose} />
          <Text style={[serif, { flex: 1, textAlign: "center", fontSize: 22, fontWeight: "500" }]} numberOfLines={2}>{title}</Text>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, maxHeight: maxHeight - 96 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 18 }}>
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

module.exports = App;
