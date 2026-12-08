const React = require("react");
const { useEffect, useRef, useState } = React;
const { View, Text, TextInput, ScrollView, Image, Linking, Share, useWindowDimensions } = require("react-native");
const { GestureHandlerRootView } = require("react-native-gesture-handler");
const { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } = require("react-native-safe-area-context");
const { StatusBar } = require("expo-status-bar");

const { initialNav, reduceNav, showTabs, matchEntry } = require("./src/logic/navigate");
const { allowPress } = require("./src/logic/layout");
const { HELP } = require("./src/logic/help");
const { PAYWALL, PHRASES, WEIGHT_LABELS, WEIGHT_HINT } = require("./src/logic/copy");
const { CATEGORIES, METALS, WEIGHTS, emptyData, eraseBox, saveLook, removeLook, savedMatch, remember } = require("./src/logic/storage");
const { shortlist, choose, replacePiece, filterPieces } = require("./src/logic/match");
const { matchesLeftLine } = require("./src/logic/allowance");
const { describedPiece, readAnswer } = require("./src/logic/answer");
const { monthGrid, shiftMonth, dayKey, friendlyDay } = require("./src/logic/calendar");
const { inspectJpeg, fitJpeg } = require("./src/logic/frame");
const { cleanLine, outfitKey } = require("./src/logic/contract");
const { sendCall } = require("./src/io/call");
const { loadBox, saveBox } = require("./src/io/box");
const { readBuildLabel, unlockBox, shareCopy, buyPlan, restorePlan, currentPlan, managePlan } = require("./src/io/device");
const { theme } = require("./src/theme");
const { Button, NavBar, Tabs, Chip, PieceTile, Tap, BackButton } = require("./src/ui/parts");
const arrangeOne = require("./assets/arrange-one.jpg");
const arrangeAll = require("./assets/arrange-all.jpg");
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
  const insets = useSafeAreaInsets();
  const pad = pagePadding(width);
  screenPad = pad;
  const columns = gridColumns(width);
  const [data, setData] = useState(null);
  const dataRef = useRef(null);
  const [nav, setNav] = useState(initialNav());
  const [toast, setToast] = useState("");
  const [preserved, setPreserved] = useState(false);
  const [build, setBuild] = useState(PHRASES.buildFallback);
  const [locked, setLocked] = useState(false);
  const [draft, setDraft] = useState(null);
  const [combo, setCombo] = useState(null);
  const [matchesLeft, setMatchesLeft] = useState(null);
  const [reading, setReading] = useState(false);
  const [unread, setUnread] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [query, setQuery] = useState("");
  const [chips, setChips] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [lookId, setLookId] = useState(null);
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
  const preview = useRef(null);
  const swapCategory = useRef("");

  useEffect(() => {
    alive.current = true;
    loadBox()
      .then(async (loaded) => {
        if (!alive.current) return;
        const box = loaded.data || emptyData();
        dataRef.current = box;
        setData(box);
        setPreserved(loaded.preserved);
        setNav(reduceNav(initialNav(), { type: "boot", seenWelcome: box.seenWelcome === true }));
        setLocked(box.faceId === true);
        setBuild(await readBuildLabel());
        const paid = await currentPlan();
        const latest = dataRef.current;
        if (alive.current && latest && (paid.plan === "year" || paid.plan === "month") && latest.plan !== paid.plan) {
          commit(Object.assign({}, latest, { plan: paid.plan }));
        }
      })
      .catch(() => {
        if (!alive.current) return;
        const box = emptyData();
        dataRef.current = box;
        setData(box);
        setNav(reduceNav(initialNav(), { type: "boot", seenWelcome: false }));
      });
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (nav.screen !== "camera" && nav.screen !== "outfit") {
      setPreviewReady(false);
      return;
    }
    let gone = false;
    (async () => {
      try {
        const Camera = require("expo-camera");
        const current = await Camera.getCameraPermissionsAsync();
        let granted = !!(current && current.granted);
        if (!granted && current && current.canAskAgain !== false) {
          const asked = await Camera.requestCameraPermissionsAsync();
          granted = !!(asked && asked.granted);
        }
        if (!gone) setPreviewReady(granted);
      } catch (error) {
        if (!gone) setPreviewReady(false);
      }
    })();
    return () => {
      gone = true;
    };
  }, [nav.screen]);

  function commit(next) {
    dataRef.current = next;
    setData(next);
    saveBox(next).catch(() => {});
  }

  function boxNow() {
    return dataRef.current || data;
  }

  function apply(action) {
    flow.current += 1;
    setToast(action.toast || "");
    setNav((current) => reduceNav(current, action));
  }

  function go(action) {
    const now = Date.now();
    const key = action.type + ":" + (action.screen || action.name || "");
    if (key === lastPress.current.key && !allowPress(lastPress.current.at, now)) return;
    lastPress.current = { at: now, key };
    apply(action);
  }

  function dismiss() {
    photoTicket.current += 1;
    setReading(false);
    lastPress.current = { at: Date.now(), key: "dismiss" };
    flow.current += 1;
    setToast("");
    setNav((current) => reduceNav(current, { type: "dismiss" }));
  }

  async function readBytes(uri) {
    const fs = require("expo-file-system");
    if (fs.File) {
      const file = new fs.File(uri);
      const base64 = await file.base64();
      return decode64(base64);
    }
    const legacy = require("expo-file-system/legacy");
    const base64 = await legacy.readAsStringAsync(uri, { encoding: legacy.EncodingType.Base64 });
    return decode64(base64);
  }

  async function acceptPhoto(kind, uri) {
    const ticket = ++photoTicket.current;
    let tone = "neutral";
    let dark = false;
    let bytes = null;
    try {
      bytes = await readBytes(uri);
      const inspected = inspectJpeg(bytes);
      if (!inspected.ok && inspected.reason === "dark") dark = true;
      if (inspected.ok) tone = inspected.tone;
    } catch (error) {
      tone = "neutral";
    }
    setDraft({ uri, kind, tone });
    if (dark) {
      go({ type: "go", screen: kind === "outfit" ? "bad" : "quality" });
      return;
    }
    if (kind === "outfit") {
      beginChoice(tone, bytes, ticket);
      return;
    }
    setReading(true);
    try {
      const named = await nameFromPhoto(bytes, kind === "table" ? "all" : "one");
      if (!alive.current || ticket !== photoTicket.current) return;
      const missed = kind === "table" ? !(named && named.length) : !(named && named[0]);
      setUnread(missed);
      if (kind === "table") {
        openTableReview(named, missed);
        return;
      }
      setEdit(named && named[0] ? Object.assign(blankEdit(), named[0]) : Object.assign(blankEdit(), { name: "" }));
      go({ type: "go", screen: "confirm", toast: missed ? PHRASES.couldNotRead : "" });
    } finally {
      if (ticket === photoTicket.current) setReading(false);
    }
  }

  function openCamera(kind) {
    photoKind.current = kind;
    go({ type: "go", screen: "camera" });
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

  async function nameFromPhoto(bytes, mode) {
    const fitted = bytes ? fitJpeg(bytes) : null;
    if (!fitted) return null;
    const answer = await sendCall({ kind: "describe", mode, bytes: fitted });
    if (!answer.ok || !answer.sets) return null;
    const named = answer.sets.map(describedPiece).filter(Boolean);
    return named.length ? named : null;
  }

  function saveFoundSets() {
    const box = dataRef.current;
    if (!box || !draft || !draft.uri || savePiece.busy) return;
    const named = foundSets.filter((item) => item.name.trim());
    if (!named.length) {
      setToast("Name each set, then save.");
      return;
    }
    savePiece.busy = true;
    try {
      const stamp = Date.now();
      const added = named.map((item, index) => ({
        id: stamp + "-" + index,
        name: item.name.trim(),
        note: "",
        category: item.category,
        metal: item.metal,
        weight: item.weight || "Everyday",
        line: cleanLine(item.name),
        photo: draft.uri,
        setWith: "",
        createdAt: new Date().toISOString()
      }));
      commit(Object.assign({}, box, { pieces: box.pieces.concat(added) }));
      go({ type: "go", screen: "box", toast: PHRASES.savedPiece });
    } catch (error) {
      go({ type: "go", screen: "storage" });
    } finally {
      savePiece.busy = false;
    }
  }

  async function takeFrame(kind) {
    const camera = preview.current;
    if (camera && camera.takePictureAsync) {
      try {
        const shot = await camera.takePictureAsync({ quality: 0.7 });
        if (shot && shot.uri) {
          await acceptPhoto(kind, shot.uri);
          return;
        }
      } catch (error) {}
    }
    await pickPhoto(kind, false);
  }

  async function pickPhoto(kind, library) {
    photoKind.current = kind;
    try {
      const ImagePicker = require("expo-image-picker");
      const result = library
        ? await ImagePicker.launchImageLibraryAsync({ quality: 0.7, mediaTypes: ["images"] })
        : await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (!result || result.canceled || !result.assets || !result.assets[0]) return;
      await acceptPhoto(kind, result.assets[0].uri);
    } catch (error) {
      if (!library) go({ type: "go", screen: "denied" });
      else setToast("Tray could not open your photos.");
    }
  }

  async function beginChoice(tone, bytes, ticket) {
    const box = dataRef.current;
    if (!box) return;
    const listed = shortlist(box.pieces, box.looks[0] ? box.looks[0].pieceIds : []);
    const fitted = bytes ? fitJpeg(bytes) : null;
    if (fitted) {
      const saved = savedMatch(box, outfitKey(fitted, listed));
      if (saved) {
        setCombo(saved);
        apply({ type: "go", screen: "suggestion" });
        return;
      }
    }
    const token = nav.waitToken;
    const result = choose(listed, tone || "neutral");
    if (!result) {
      apply({ type: "go", screen: "box" });
      return;
    }
    apply({ type: "go", screen: "waiting" });
    const answer = fitted ? await sendCall({ kind: "match", bytes: fitted, sets: listed, tone }) : readAnswer(null);
    if (!alive.current || ticket !== photoTicket.current) return;
    const picked = answer.ok && answer.ids
      ? answer.ids.map((id) => (dataRef.current || box).pieces.find((piece) => piece.id === id)).filter(Boolean)
      : [];
    if (picked.length && picked.length === answer.ids.length && fitted) {
      const sentence = picked[0].metal + " with this color.";
      const latest = dataRef.current || box;
      commit(Object.assign({}, latest, {
        remembered: remember(latest.remembered, {
          key: outfitKey(fitted, listed),
          ids: answer.ids.slice(0, 2),
          sentence
        })
      }));
      if (typeof answer.left === "number") setMatchesLeft(answer.left);
      setCombo({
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
    if (answer.reason === "denied") {
      setCombo(result);
      setNav((current) => {
        if (!current.choosing || current.waitToken !== token) return current;
        return reduceNav(current, { type: "go", screen: "paywall", paywallFrom: "match" });
      });
      return;
    }
    setCombo(result);
    setNav((current) => {
      if (!current.choosing || current.waitToken !== token) return current;
      return reduceNav(current, { type: "answer", token, onPhone: true });
    });
  }

  function savePiece() {
    const box = dataRef.current;
    if (!box || savePiece.busy) return;
    if (!(edit.name || "").trim()) {
      setToast(PHRASES.typeName);
      return;
    }
    savePiece.busy = true;
    try {
      const id = edit.existing || String(Date.now());
      const piece = {
        id,
        name: edit.name || "Piece",
        note: edit.note || "",
        category: edit.category,
        metal: edit.metal,
        weight: edit.weight,
        photo: draft ? draft.uri : edit.photo,
        line: cleanLine(edit.name || "Piece"),
        setWith: edit.setWith || "",
        createdAt: edit.createdAt || new Date().toISOString()
      };
      const pieces = edit.existing
        ? box.pieces.map((item) => (item.id === id ? piece : item))
        : box.pieces.concat(piece);
      commit(Object.assign({}, box, { pieces }));
      if (edit.existing) setSelectedId(id);
      go({ type: "go", screen: edit.existing ? "piece" : "box", toast: PHRASES.savedPiece });
    } catch (error) {
      go({ type: "go", screen: "storage" });
    } finally {
      savePiece.busy = false;
    }
  }

  function saveCurrentLook() {
    if (!combo) return;
    const look = {
      id: combo.pieces.map((piece) => piece.id).join("-") + "-" + dayKey(new Date()),
      title: combo.pieces.map((piece) => piece.name).join(" and "),
      pieceIds: combo.pieces.map((piece) => piece.id),
      sentence: combo.sentence,
      savedOn: dayKey(new Date()),
      onPhone: combo.onPhone === true
    };
    const box = boxNow();
    commit(Object.assign({}, box, { looks: saveLook(box.looks, look) }));
    setLookId(look.id);
    setToast(PHRASES.savedLook);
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
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.ivory, padding: pad, paddingBottom: pad + insets.bottom, justifyContent: "flex-end" }}>
        <Text style={[serif, { fontSize: 34 }]}>Your box is locked.</Text>
        <Text style={[soft, { marginVertical: 12 }]}>Face ID opens it on this iPhone.</Text>
        <Button label="Unlock" onPress={async () => {
          const result = await unlockBox();
          if (!alive.current) return;
          if (result && result.ok) setLocked(false);
          else if (result && result.unavailable) {
            const box = dataRef.current;
            if (box) commit(Object.assign({}, box, { faceId: false }));
            setLocked(false);
          }
        }} />
      </SafeAreaView>
    );
  }

  const piece = data.pieces.find((item) => item.id === selectedId) || null;
  const look = data.looks.find((item) => item.id === lookId) || null;
  const screen = body();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ivory, paddingBottom: insets.bottom }} edges={["top", "left", "right"]}>
      <View style={{ flex: 1 }}>{screen}</View>
      {toast ? (
        <View pointerEvents="none" style={{ position: "absolute", left: pad, right: pad, bottom: showTabs(nav.screen) ? 64 : 24, backgroundColor: theme.ink, borderRadius: 14, padding: 12 }}>
          <Text style={{ color: theme.paper }}>{toast}</Text>
        </View>
      ) : null}
      {showTabs(nav.screen) ? (
        <Tabs current={nav.screen} onTab={(id) => {
          if (id === "match") {
            const entry = matchEntry({ count: data.pieces.length, disclosure: data.disclosure, from: nav.screen });
            go({ type: "go", screen: entry.screen, returnTo: entry.returnTo });
            return;
          }
          go({ type: "go", screen: id });
        }} />
      ) : null}
    </SafeAreaView>
  );

  function body() {
    if (nav.screen === "welcome") {
      return page(
        <Text style={[serif, { fontSize: 40, marginTop: 24 }]}>The jewelry you already own.</Text>,
        <Text style={soft}>Photograph the outfit you have on. Tray chooses from your box.</Text>,
        <Button label="Continue" onPress={() => go({ type: "go", screen: "how" })} />,
        <Button kind="ghost" label="Skip" onPress={() => {
          commit(Object.assign({}, boxNow(), { seenWelcome: true }));
          go({ type: "go", screen: "disclosure", returnTo: "box" });
        }} />
      );
    }
    if (nav.screen === "how") {
      return page(
        () => go({ type: "go", screen: "welcome" }),
        <Text style={[serif, { fontSize: 40 }]}>Once, then each outfit.</Text>,
        <Text style={soft}>Photograph your sets in clear daylight. One set, or all of them with space between. Tray keeps a description of each.</Text>,
        <Text style={soft}>Photograph today’s outfit. Tray sets out what goes with it.</Text>,
        <Button label="Continue" onPress={() => go({ type: "go", screen: "disclosure", returnTo: "box" })} />,
        <Button kind="ghost" label="Skip" onPress={() => {
          commit(Object.assign({}, boxNow(), { seenWelcome: true }));
          go({ type: "go", screen: "disclosure", returnTo: "box" });
        }} />
      );
    }
    if (nav.screen === "disclosure") {
      return page(
        dismiss,
        <Text style={[serif, { fontSize: 34 }]}>The outfit photo is sent, with your descriptions.</Text>,
        <Text style={soft}>Tray crops the dress and removes your face first. Jewelry photos are sent only when Tray writes a description. The same outfit, with the same sets, is not sent again.</Text>,
        <Button label="Continue" onPress={() => {
          const next = Object.assign({}, boxNow(), { disclosure: true, seenWelcome: true });
          commit(next);
          const entry = matchEntry({ count: next.pieces.length, disclosure: true, from: "box" });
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
              right={nav.screen === "box" ? (
                <Tap label="Search" onPress={() => go({ type: "go", screen: "search" })} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
                  <Text style={{ fontSize: 16, color: theme.ink }}>Search</Text>
                </Tap>
              ) : null}
            />
          </View>
          <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 24 }}>
            {preserved ? <Text style={[soft, { marginBottom: 12 }]}>{PHRASES.unreadable}</Text> : null}
            {nav.screen === "search" ? (
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Name or note"
                placeholderTextColor={theme.soft}
                style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 14, minHeight: 48, paddingHorizontal: 12, color: theme.ink, marginBottom: 12 }}
              />
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {["All"].concat(METALS).map((label) => (
                  <Chip key={label} label={label} on={label === "All" ? chips.length === 0 : chips.includes(label)} onPress={() => {
                    if (label === "All") setChips([]);
                    else setChips((current) => current.includes(label) ? current.filter((item) => item !== label) : current.concat(label));
                  }} />
                ))}
                <Chip label="Filter" on={chips.some((label) => CATEGORIES.includes(label))} onPress={() => go({ type: "sheet", name: "filters" })} />
              </View>
            )}
            {data.pieces.length === 0 ? (
              <Text style={[soft, { marginVertical: 24 }]}>Your pieces will live here. Add one set, or photograph all of them together.</Text>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
                {shown.map((item) => (
                  <PieceTile key={item.id} piece={item} width={(width - pad * 2 - 10) / columns} onPress={() => {
                    setSelectedId(item.id);
                    go({ type: "go", screen: "piece" });
                  }} />
                ))}
              </View>
            )}
            <Button label="Add a piece" onPress={() => go({ type: "go", screen: "add-choice" })} />
          </ScrollView>
          {nav.sheet === "filters" ? sheet("Filter", (
            <View>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {METALS.concat(CATEGORIES).map((label) => (
                  <Chip key={label} label={label} on={chips.includes(label)} onPress={() => {
                    setChips((current) => current.includes(label) ? current.filter((item) => item !== label) : current.concat(label));
                  }} />
                ))}
              </View>
              <Button label="Show pieces" onPress={() => go({ type: "sheet", name: null })} />
            </View>
          ), () => go({ type: "sheet", name: null })) : null}
        </View>
      );
    }
    if (nav.screen === "add-choice") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title="Add" onClose={() => go({ type: "go", screen: "box" })} />
          <Text style={[serif, { fontSize: 32 }]}>How do you want to add them?</Text>
          <Text style={[soft, { marginTop: 8 }]}>Tray writes a description of each set and keeps it on this iPhone.</Text>
          <ChoiceCard
            source={arrangeOne}
            title="One set"
            detail="One piece on plain cloth, in clear daylight."
            onPress={() => go({ type: "go", screen: "tip" })}
          />
          <ChoiceCard
            source={arrangeAll}
            title="All of them"
            detail="Space between each set, on a plain table, in clear daylight."
            onPress={() => go({ type: "go", screen: "table-tip" })}
          />
        </ScrollView>
      );
    }
    if (nav.screen === "tip") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title="One set" onClose={() => go({ type: "go", screen: "add-choice" })} />
          <Arrangement source={arrangeOne} label="One set on plain cloth, in clear daylight" />
          <Text style={[serif, { fontSize: 32, marginTop: 16 }]}>One piece. Plain cloth. Daylight.</Text>
          <Text style={[soft, { marginTop: 8 }]}>Fill the frame. A pair of earrings is one piece. A stack of bangles shot together is one piece.</Text>
          <Button label="Take photo" onPress={() => openCamera("piece")} />
        </ScrollView>
      );
    }
    if (nav.screen === "table-tip") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title="All of them" onClose={() => go({ type: "go", screen: "add-choice" })} />
          <Arrangement source={arrangeAll} label="Sets spaced on a plain table, in clear daylight" />
          <Text style={[serif, { fontSize: 32, marginTop: 16 }]}>Space between each set.</Text>
          <Text style={[soft, { marginTop: 8 }]}>Plain table or floor. Clear daylight. A pair worn together sits together, with a gap before the next set.</Text>
          <Button label="Take photo" onPress={() => openCamera("table")} />
        </ScrollView>
      );
    }
    if (nav.screen === "table-found") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title="Sets" onClose={() => go({ type: "go", screen: "add-choice" })} />
          {unread ? <Banner text={PHRASES.couldNotRead} /> : null}
          {draft && draft.uri ? (
            <Image source={{ uri: draft.uri }} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 18, backgroundColor: "#F7F1E8", marginBottom: 12 }} />
          ) : null}
          <Text style={soft}>Name each set in this photo. Each one stays on this iPhone.</Text>
          {foundSets.map((item) => (
            <View key={item.key} style={{ marginTop: 8 }}>
              <Field label="Name" value={item.name} onChange={(name) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { name }) : row))} />
              <Choice label="Category" values={CATEGORIES} selected={item.category} onPick={(category) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { category }) : row))} />
              <Choice label="Metal" values={METALS} selected={item.metal} onPick={(metal) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { metal }) : row))} />
              <Choice label="How it looks" hint={WEIGHT_HINT} values={WEIGHTS} labels={WEIGHT_LABELS} selected={item.weight || "Everyday"} onPick={(weight) => setFoundSets((rows) => rows.map((row) => row.key === item.key ? Object.assign({}, row, { weight }) : row))} />
            </View>
          ))}
          <Button kind="line" label="Another set" onPress={() => setFoundSets((rows) => rows.concat(blankFound()))} />
          <Button label="Save" onPress={saveFoundSets} />
        </ScrollView>
      );
    }
    if (nav.screen === "camera" || nav.screen === "outfit") {
      const outfit = nav.screen === "outfit";
      const kind = outfit ? "outfit" : photoKind.current === "table" ? "table" : "piece";
      const hint = outfit
        ? "Step back so the neckline, sleeves, and color show."
        : kind === "table"
          ? "Clear daylight. Space between each set."
          : "One piece, filling the frame. Clear daylight.";
      let CameraView = null;
      if (previewReady) {
        try { CameraView = require("expo-camera").CameraView; } catch (error) { CameraView = null; }
      }
      return (
        <View style={{ flex: 1, backgroundColor: "#1a1614" }}>
          <View style={{ paddingHorizontal: pad, paddingTop: 4 }}>
            <BackButton onPress={dismiss} />
          </View>
          {CameraView ? (
            <CameraView ref={preview} style={{ flex: 1 }} facing="back" mode="picture" />
          ) : <View style={{ flex: 1 }} />}
          <View style={{ padding: pad }}>
            <Text style={{ color: theme.paper, fontSize: 16, marginBottom: 12 }}>{reading ? "Reading this photo." : hint}</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <Tap label="Library" disabled={reading} onPress={() => pickPhoto(kind, true)} style={{ width: 72, alignItems: "center" }}>
                <Text style={{ color: theme.paper, fontSize: 16 }}>Library</Text>
              </Tap>
              <Tap label="Take photo" disabled={reading} onPress={() => takeFrame(kind)} style={{ width: 96, alignItems: "center" }}>
                <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: theme.paper }} />
                <Text style={{ color: theme.paper, fontSize: 13, marginTop: 6 }}>Take photo</Text>
              </Tap>
              <View style={{ width: 72 }} />
            </View>
          </View>
        </View>
      );
    }
    if (nav.screen === "denied") {
      return page(
        dismiss,
        <Text style={[serif, { fontSize: 34 }]}>Tray needs the camera for new photos.</Text>,
        <Text style={soft}>You can still choose a photo you already took.</Text>,
        <Button label="Open Settings" onPress={() => Linking.openSettings()} />,
        <Button kind="line" label="Use photo library" onPress={() => pickPhoto(photoKind.current, true)} />
      );
    }
    if (nav.screen === "quality") {
      return page(
        () => go({ type: "go", screen: "camera" }),
        <Text style={[serif, { fontSize: 34 }]}>This frame is very dark.</Text>,
        <Text style={soft}>A brighter photo makes the piece easier to find later. You can keep this one.</Text>,
        <Button label="Keep" onPress={() => {
          setUnread(true);
          if (photoKind.current === "table") openTableReview(null, true);
          else {
            setEdit(Object.assign(blankEdit(), { name: "" }));
            go({ type: "go", screen: "confirm", toast: PHRASES.couldNotRead });
          }
        }} />,
        <Button kind="ghost" label="Retake" onPress={() => go({ type: "go", screen: "camera" })} />
      );
    }
    if (nav.screen === "bad") {
      return page(
        dismiss,
        <Text style={[serif, { fontSize: 34 }]}>{PHRASES.tooDark}</Text>,
        <Text style={soft}>Retake it in the light. {PHRASES.nothingSent}</Text>,
        <Button label="Retake" onPress={() => go({ type: "go", screen: "outfit" })} />
      );
    }
    if (nav.screen === "confirm" || nav.screen === "edit") {
      const editing = nav.screen === "edit";
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title={editing ? "Edit" : "Save piece"} onClose={() => go({ type: "go", screen: editing && edit.dirty ? "discard" : editing ? "piece" : "discard" })} />
          {!editing && unread ? <Banner text={PHRASES.couldNotRead} /> : null}
          <Field label="Name" value={edit.name} onChange={(name) => setEdit(Object.assign({}, edit, { name, dirty: true }))} />
          <Field label="Note" value={edit.note} onChange={(note) => setEdit(Object.assign({}, edit, { note, dirty: true }))} />
          <Choice label="Category" values={CATEGORIES} selected={edit.category} onPick={(category) => setEdit(Object.assign({}, edit, { category, dirty: true }))} />
          <Choice label="Metal" values={METALS} selected={edit.metal} onPick={(metal) => setEdit(Object.assign({}, edit, { metal, dirty: true }))} />
          <Choice label="How it looks" hint={WEIGHT_HINT} values={WEIGHTS} labels={WEIGHT_LABELS} selected={edit.weight} onPick={(weight) => setEdit(Object.assign({}, edit, { weight, dirty: true }))} />
          <Button kind="line" label={(() => {
            const partner = data.pieces.find((item) => item.id === edit.setWith);
            return partner ? "Worn with " + partner.name : "Worn with none yet";
          })()} onPress={() => go({ type: "go", screen: "set", returnTo: nav.screen })} />
          <Button label="Save" onPress={savePiece} />
        </ScrollView>
      );
    }
    if (nav.screen === "discard") {
      return page(
        () => go({ type: "go", screen: edit.existing ? "edit" : "confirm" }),
        <Text style={[serif, { fontSize: 34 }]}>{edit.existing ? "Discard these changes?" : "Discard this photo?"}</Text>,
        <Text style={soft}>{edit.existing ? "Your changes will not be kept." : "The piece will not be added."}</Text>,
        <Button label="Keep editing" onPress={() => go({ type: "go", screen: edit.existing ? "edit" : "confirm" })} />,
        <Button kind="ghost" label={edit.existing ? "Discard changes" : "Discard photo"} onPress={() => go({ type: "go", screen: "box" })} />
      );
    }
    if (nav.screen === "storage") {
      return page(
        () => go({ type: "go", screen: "confirm" }),
        <Text style={[serif, { fontSize: 34 }]}>This iPhone is out of space.</Text>,
        <Text style={soft}>{PHRASES.storageFull}</Text>,
        <Button label="OK" onPress={() => go({ type: "go", screen: "confirm" })} />
      );
    }
    if (nav.screen === "set") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad }}>
          <NavBar title="Worn with" onClose={dismiss} />
          <Text style={soft}>Choose a piece worn with this one.</Text>
          <Button kind="line" label="None" onPress={() => {
            setEdit(Object.assign({}, edit, { setWith: "", dirty: true }));
            go({ type: "go", screen: nav.returnTo || "confirm" });
          }} />
          {data.pieces.filter((item) => item.id !== edit.existing).map((item) => (
            <Button key={item.id} kind="line" label={item.name + " · " + item.category} onPress={() => {
              setEdit(Object.assign({}, edit, { setWith: item.id, dirty: true }));
              go({ type: "go", screen: nav.returnTo || "confirm" });
            }} />
          ))}
        </ScrollView>
      );
    }
    if (nav.screen === "piece" && piece) {
      return (
        <ScrollView contentContainerStyle={{ padding: pad }}>
          <NavBar title="Piece" onClose={() => go({ type: "go", screen: "box" })} right={
            <Tap label="Edit" onPress={() => {
              setEdit({
                existing: piece.id,
                name: piece.name,
                note: piece.note,
                category: piece.category,
                metal: piece.metal,
                weight: piece.weight,
                photo: piece.photo,
                setWith: piece.setWith,
                createdAt: piece.createdAt,
                dirty: false
              });
              go({ type: "go", screen: "edit" });
            }} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
              <Text style={{ fontSize: 16, color: theme.ink }}>Edit</Text>
            </Tap>
          } />
          <Image source={{ uri: piece.photo }} style={{ width: "100%", aspectRatio: 1, borderRadius: 18, backgroundColor: "#F7F1E8" }} />
          <Text style={[serif, { fontSize: 32, marginTop: 12 }]}>{piece.name}</Text>
          <Text style={soft}>{piece.category} · {piece.metal} · {WEIGHT_LABELS[piece.weight] || piece.weight}</Text>
          {piece.note ? <Text style={soft}>{piece.note}</Text> : null}
          <Button kind="line" label="Delete piece" onPress={() => go({ type: "go", screen: "delete-piece" })} />
        </ScrollView>
      );
    }
    if (nav.screen === "delete-piece") {
      return page(
        () => go({ type: "go", screen: "piece" }),
        <Text style={[serif, { fontSize: 34 }]}>Delete this piece?</Text>,
        <Text style={soft}>The photo and the details are removed from this iPhone.</Text>,
        <Button label="Delete" onPress={() => {
          const box = boxNow();
          commit(Object.assign({}, box, { pieces: box.pieces.filter((item) => item.id !== selectedId) }));
          go({ type: "go", screen: "box" });
        }} />,
        <Button kind="ghost" label="Cancel" onPress={() => go({ type: "go", screen: "piece" })} />
      );
    }
    if (nav.screen === "waiting") {
      return page(
        dismiss,
        draft && draft.uri ? <Image source={{ uri: draft.uri }} style={{ width: "100%", aspectRatio: 3 / 4, borderRadius: 18, backgroundColor: "#1a1614", marginBottom: 16 }} /> : null,
        <Text style={[serif, { fontSize: 36 }]}>One moment.</Text>,
        <Text style={soft}>Looking at the dress and a few pieces, not the whole box.</Text>,
        <Button kind="ghost" label="Cancel" onPress={dismiss} />
      );
    }
    if (nav.screen === "paywall") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title="" onClose={dismiss} />
          {draft && draft.uri && nav.paywallFrom !== "settings" ? (
            <Image source={{ uri: draft.uri }} style={{ width: "100%", aspectRatio: 3 / 4, borderRadius: 18, backgroundColor: "#1a1614", marginBottom: 16 }} />
          ) : null}
          <Text style={[serif, { fontSize: 36 }]}>{PAYWALL.title}</Text>
          <Text style={soft}>{PAYWALL.lead}</Text>
          <Text style={[soft, { marginTop: 8 }]}>{PAYWALL.once}</Text>
          <Text style={[soft, { marginTop: 8 }]}>{PAYWALL.renew}</Text>
          <View style={{ flexDirection: "row", marginTop: 12 }}>
            <Tap label="Terms" onPress={() => go({ type: "go", screen: "terms", legalFrom: "paywall" })}><Text style={{ color: theme.deep, marginRight: 16 }}>Terms</Text></Tap>
            <Tap label="Privacy" onPress={() => go({ type: "go", screen: "privacy", legalFrom: "paywall" })}><Text style={{ color: theme.deep }}>Privacy</Text></Tap>
          </View>
          <Button label={PAYWALL.year} onPress={() => purchase("year")} />
          <Button kind="line" label={PAYWALL.month} onPress={() => purchase("month")} />
          <Button kind="ghost" label={PAYWALL.restore} onPress={restorePurchase} />
          <Button kind="ghost" label={PAYWALL.later} onPress={dismiss} />
        </ScrollView>
      );
    }
    if (nav.screen === "suggestion" || nav.screen === "offline") {
      const shown = combo;
      if (!shown) {
        return page(
          dismiss,
          <Text style={[serif, { fontSize: 34 }]}>Tray could not choose.</Text>,
          <Button label="Back to your jewelry" onPress={dismiss} />
        );
      }
      return (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 24 }}>
            <NavBar title={nav.screen === "offline" ? "On this iPhone" : "Wear this"} onClose={dismiss} right={
              <Tap label="Share" onPress={() => go({ type: "go", screen: "share", shareFrom: "suggestion" })} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
                <Text style={{ fontSize: 16, color: theme.ink }}>Share</Text>
              </Tap>
            } />
            {nav.screen === "offline" ? <Banner text={PHRASES.onPhone + " " + PHRASES.onPhoneDetail} /> : null}
            {nav.screen === "suggestion" && typeof matchesLeft === "number" ? <Banner text={matchesLeftLine(matchesLeft)} /> : null}
            {shown.onePiece ? <Banner text={PHRASES.onePiece} /> : null}
            <Text style={[soft, { marginVertical: 8 }]}>{shown.sentence}</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              {shown.pieces.map((item) => (
                <PieceTile key={item.id} piece={item} width={(width - pad * 2 - 10) / 2} onPress={() => {
                  swapCategory.current = item.category;
                  go({ type: "sheet", name: "swap" });
                }} />
              ))}
            </View>
            {shown.alt ? (
              <Button kind="line" label={"Stronger · " + shown.alt[0].name} onPress={() => setCombo(Object.assign({}, shown, { pieces: shown.alt, alt: shown.pieces, sentence: shown.alt[0].name + " with this color." }))} />
            ) : null}
            <Button label="Save" onPress={saveCurrentLook} />
            <Button kind="line" label="Swap" onPress={() => {
              swapCategory.current = "";
              go({ type: "sheet", name: "swap" });
            }} />
            <Button kind="ghost" label="Try another piece" onPress={() => {
              const pool = shortlist((dataRef.current || data).pieces, []);
              let next = { pieces: shown.pieces, last: true };
              shown.pieces.some((piece) => {
                const attempt = replacePiece(shown.pieces, pool, piece.id);
                if (attempt.last) return false;
                next = attempt;
                return true;
              });
              if (next.last) setToast(PHRASES.lastPiece);
              else setCombo(Object.assign({}, shown, { pieces: next.pieces }));
            }} />
          </ScrollView>
          {nav.sheet === "swap" ? sheet("Swap", (
            <View>
              {(() => {
                const choices = data.pieces.filter((item) => {
                  if (swapCategory.current && item.category !== swapCategory.current) return false;
                  return shown.pieces.some((current) => current.category === item.category) && !shown.pieces.some((current) => current.id === item.id);
                });
                if (!choices.length) return <Text style={soft}>{PHRASES.lastPiece}</Text>;
                return choices.map((item) => (
                  <Button key={item.id} kind="line" label={item.name} onPress={() => {
                    setCombo(Object.assign({}, shown, {
                      pieces: shown.pieces.map((current) => current.category === item.category ? item : current)
                    }));
                    go({ type: "sheet", name: null });
                  }} />
                ));
              })()}
              <Button kind="ghost" label="Close" onPress={() => go({ type: "sheet", name: null })} />
            </View>
          ), () => go({ type: "sheet", name: null })) : null}
        </View>
      );
    }
    if (nav.screen === "looks") {
      return (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: pad }}>
            <NavBar title="Looks" right={
              <Tap label="Calendar" onPress={() => go({ type: "go", screen: "calendar" })} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
                <Text style={{ fontSize: 16, color: theme.ink }}>Calendar</Text>
              </Tap>
            } />
          </View>
          <ScrollView contentContainerStyle={{ padding: pad }}>
            {data.looks.length === 0 ? (
              <View>
                <Text style={soft}>Combinations you save will wait here.</Text>
                <Button label="Match an outfit" onPress={() => {
                  const entry = matchEntry({ count: data.pieces.length, disclosure: data.disclosure, from: "looks" });
                  go({ type: "go", screen: entry.screen, returnTo: entry.returnTo });
                }} />
              </View>
            ) : data.looks.map((item) => (
              <Tap key={item.id} label={item.title} onPress={() => {
                setLookId(item.id);
                go({ type: "go", screen: "look" });
              }} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  {item.pieceIds.slice(0, 2).map((id) => {
                    const found = data.pieces.find((entry) => entry.id === id);
                    return found ? <Image key={id} source={{ uri: found.photo }} style={{ width: 48, height: 48, borderRadius: 10, marginRight: 6 }} /> : null;
                  })}
                  <View>
                    <Text style={{ color: theme.ink, fontWeight: "600" }}>{item.title}</Text>
                    <Text style={soft}>{friendlyDay(item.savedOn)}</Text>
                  </View>
                </View>
              </Tap>
            ))}
          </ScrollView>
        </View>
      );
    }
    if (nav.screen === "calendar") {
      const grid = monthGrid(month.year, month.month, data.looks.map((item) => item.savedOn));
      return (
        <View style={{ flex: 1, padding: pad }}>
          <NavBar title={grid.title} onClose={() => go({ type: "go", screen: "looks" })} right={
            <View style={{ flexDirection: "row" }}>
              <Tap label="Previous month" onPress={() => setMonth(shiftMonth(month.year, month.month, -1))} style={{ width: 44, alignItems: "center" }}><Text style={{ fontSize: 28 }}>‹</Text></Tap>
              <Tap label="Next month" onPress={() => setMonth(shiftMonth(month.year, month.month, 1))} style={{ width: 44, alignItems: "center" }}><Text style={{ fontSize: 28 }}>›</Text></Tap>
            </View>
          } />
          <View style={{ flexDirection: "row", marginBottom: 4 }}>
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((name) => (
              <Text key={name} style={{ width: (width - pad * 2) / 7, textAlign: "center", color: theme.soft, fontSize: 12 }}>{name}</Text>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {grid.cells.map((cell, index) => {
              const key = cell ? month.year + "-" + String(month.month + 1).padStart(2, "0") + "-" + String(cell.day).padStart(2, "0") : "";
              const found = cell && cell.saved ? data.looks.find((item) => item.savedOn === key) : null;
              return (
                <View key={index} style={{ width: (width - pad * 2) / 7, height: 44, alignItems: "center", justifyContent: "center" }}>
                  {found ? (
                    <Tap label={"Day " + cell.day} onPress={() => {
                      setLookId(found.id);
                      go({ type: "go", screen: "look" });
                    }}>
                      <Text style={{ backgroundColor: theme.blush, borderRadius: 12, overflow: "hidden", padding: 6 }}>{cell.day}</Text>
                    </Tap>
                  ) : <Text style={{ color: theme.soft }}>{cell ? cell.day : ""}</Text>}
                </View>
              );
            })}
          </View>
        </View>
      );
    }
    if (nav.screen === "look" && look) {
      return (
        <ScrollView contentContainerStyle={{ padding: pad }}>
          <NavBar title="Look" onClose={() => go({ type: "go", screen: "looks" })} right={
            <Tap label="Share" onPress={() => go({ type: "go", screen: "share", shareFrom: "look" })} style={{ minWidth: 44, paddingHorizontal: 4, alignItems: "center" }}>
              <Text style={{ fontSize: 16, color: theme.ink }}>Share</Text>
            </Tap>
          } />
          <Text style={soft}>{look.sentence}</Text>
          <Text style={[soft, { marginVertical: 8 }]}>{friendlyDay(look.savedOn)}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {look.pieceIds.map((id) => {
              const found = data.pieces.find((entry) => entry.id === id);
              return found ? <Image key={id} source={{ uri: found.photo }} style={{ width: 96, height: 96, borderRadius: 14, marginRight: 8, marginBottom: 8 }} /> : null;
            })}
          </View>
          <Button kind="line" label="Delete look" onPress={() => go({ type: "go", screen: "delete-look" })} />
        </ScrollView>
      );
    }
    if (nav.screen === "delete-look") {
      return page(
        () => go({ type: "go", screen: "look" }),
        <Text style={[serif, { fontSize: 34 }]}>Delete this look?</Text>,
        <Text style={soft}>This does not give a match back.</Text>,
        <Button label="Delete" onPress={() => {
          const box = boxNow();
          commit(Object.assign({}, box, { looks: removeLook(box.looks, lookId) }));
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
          : ["The combination"];
      return page(
        dismiss,
        <Text style={[serif, { fontSize: 34 }]}>{lines[0]}</Text>,
        <Text style={soft}>{lines.slice(1).join("\n")}</Text>,
        <Text style={soft}>The card is the combination, not the whole box.</Text>,
        <Button label="Share" onPress={async () => {
          const mark = flow.current;
          try {
            await Share.share({ message: lines.filter(Boolean).concat(["Tray"]).join("\n") });
          } catch (error) {
            if (alive.current && mark === flow.current) setToast("Tray could not open sharing.");
          }
        }} />
      );
    }
    if (nav.screen === "settings") {
      const planLine = data.plan === "year" ? "A year · $29.99" : data.plan === "month" ? "A month · $4.99" : "3 matches, once. Then $4.99 a month or $29.99 a year";
      return (
        <View style={{ flex: 1 }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: pad }}>
            <Text style={[serif, { fontSize: 34, marginBottom: 8 }]}>Settings</Text>
            <Row label="What is sent" detail="Outfit photo and set descriptions" onPress={() => go({ type: "go", screen: "privacy", legalFrom: "settings" })} />
            <Row label="Photo tips" detail="Clear daylight. One set, or all of them" onPress={() => go({ type: "go", screen: "tips" })} />
            <Row label="Face ID" detail={data.faceId ? "On. Tray asks when you open it" : "Off. The box stays unlocked"} onPress={() => {
              const box = boxNow();
              const faceId = !box.faceId;
              commit(Object.assign({}, box, { faceId }));
              if (faceId) setToast(PHRASES.faceOn);
            }} />
            <Row label="Let Tray choose" detail={planLine} onPress={async () => {
              if (data.plan) {
                const mark = flow.current;
                const result = await managePlan();
                if (!alive.current || mark !== flow.current) return;
                if (!result.ok) setToast(PHRASES.appleSubscriptions);
              } else go({ type: "go", screen: "paywall", paywallFrom: "settings" });
            }} />
            <Row label="Restore purchase" detail="On this iPhone" onPress={restorePurchase} />
            <Row label="Save a copy" detail="A PDF of your box" onPress={() => go({ type: "go", screen: "copy" })} />
            <Row label="Help" detail="Questions, and how to reach us" onPress={() => go({ type: "go", screen: "help" })} />
            <Row label="Terms" onPress={() => go({ type: "go", screen: "terms", legalFrom: "settings" })} />
            <Row label="Erase everything" danger onPress={() => go({ type: "go", screen: "erase1" })} />
          </ScrollView>
          <Text style={{ textAlign: "center", color: theme.soft, paddingBottom: 8 }}>{build}</Text>
        </View>
      );
    }
    if (nav.screen === "privacy") {
      return page(
        dismiss,
        <Text style={soft}>A photo of a set is sent once, so Tray can write a description. That description stays on this iPhone. When Tray chooses, it sends a cropped photo of the outfit and those descriptions. Your face is removed first. The same outfit, with the same sets, is not sent again.</Text>,
        <Text style={soft}>Three matches come with your Apple ID. Deleting Tray deletes the box. It does not return those matches, and installing Tray again does not start them over. A backup brings the box and the looks to a new iPhone. A new version of Tray does not erase your box, your looks, or a plan you already pay for.</Text>,
        <Text style={soft}>When a year or a month ends, the box stays, and Tray chooses on this iPhone until you pay again.</Text>,
        <Button label="Done" onPress={dismiss} />
      );
    }
    if (nav.screen === "terms") {
      return page(
        dismiss,
        <Text style={soft}>Three matches come with Tray, once. After that, Tray is $29.99 a year or $4.99 a month.</Text>,
        <Text style={soft}>Payment is charged to your Apple ID. It renews until you cancel in your Apple ID settings, at least a day before the period ends.</Text>,
        <Text style={soft}>Your jewelry stays on this iPhone, with a description of each set. Deleting a look, or deleting Tray, does not bring a match back. Restore purchase, in Settings, brings a plan back onto this iPhone. When a year or a month ends, the box stays, and Tray chooses on this iPhone until you pay again.</Text>,
        <Button label="Done" onPress={dismiss} />
      );
    }
    if (nav.screen === "tips") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title="Photo tips" onClose={() => go({ type: "go", screen: "settings" })} />
          <Arrangement source={arrangeOne} label="One set on plain cloth, in clear daylight" />
          <Text style={[soft, { marginTop: 12 }]}>One set sits alone on plain cloth, in clear daylight. A pair is one photo. A bangle stack is one photo.</Text>
          <View style={{ height: 16 }} />
          <Arrangement source={arrangeAll} label="Sets spaced on a plain table, in clear daylight" />
          <Text style={[soft, { marginTop: 12 }]}>All of them sit apart on a plain table or floor, in the same light. A pair worn together sits together.</Text>
          <Text style={[soft, { marginTop: 12 }]}>For an outfit, step back. Neckline, sleeves, and color.</Text>
          <Button label="Done" onPress={() => go({ type: "go", screen: "settings" })} />
        </ScrollView>
      );
    }
    if (nav.screen === "help") {
      return (
        <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 32 }}>
          <NavBar title="Help" onClose={() => go({ type: "go", screen: "settings" })} />
          {HELP.map(([question, answer]) => (
            <View key={question} style={{ marginBottom: 14 }}>
              <Text style={{ color: theme.ink, fontWeight: "600" }}>{question}</Text>
              <Text style={soft}>{answer}</Text>
            </View>
          ))}
          <Text style={soft}>Write to</Text>
          <Tap label="Email senthil930@gmail.com" onPress={() => Linking.openURL("mailto:senthil930@gmail.com")}>
            <Text style={{ color: theme.deep, fontSize: 17 }}>senthil930@gmail.com</Text>
          </Tap>
          <Button label="Done" onPress={() => go({ type: "go", screen: "settings" })} />
        </ScrollView>
      );
    }
    if (nav.screen === "copy") {
      return page(
        () => go({ type: "go", screen: "settings" }),
        <Text style={soft}>A PDF of your photos, names, and metals. Tray makes it on this iPhone. Nothing leaves this iPhone.</Text>,
        <Button label="Share the copy" onPress={async () => {
          const mark = flow.current;
          try {
            await shareCopy(data.pieces);
            if (alive.current && mark === flow.current) setToast("Copy ready to share");
          } catch (error) {
            if (alive.current && mark === flow.current) setToast("Tray could not make the copy.");
          }
        }} />
      );
    }
    if (nav.screen === "erase1") {
      return page(
        () => go({ type: "go", screen: "settings" }),
        <Text style={[serif, { fontSize: 34 }]}>Erase the box?</Text>,
        <Text style={soft}>Every piece and every saved look on this iPhone will be deleted. {PHRASES.matchesStay}</Text>,
        <Button label="Continue" onPress={() => go({ type: "go", screen: "erase2" })} />,
        <Button kind="ghost" label="Cancel" onPress={() => go({ type: "go", screen: "settings" })} />
      );
    }
    if (nav.screen === "erase2") {
      return page(
        () => go({ type: "go", screen: "settings" }),
        <Text style={[serif, { fontSize: 34 }]}>This cannot be undone.</Text>,
        <Text style={soft}>There is no account to restore from. {PHRASES.eraseKeepsPlan}</Text>,
        <Button label="Erase everything" onPress={() => {
          commit(eraseBox(boxNow()));
          go({ type: "go", screen: "box" });
        }} />,
        <Button kind="ghost" label="Cancel" onPress={() => go({ type: "go", screen: "settings" })} />
      );
    }
    return page(
      () => go({ type: "go", screen: "box" }),
      <Text style={[serif, { fontSize: 32 }]}>Tray</Text>,
      <Button label="Back to your jewelry" onPress={() => go({ type: "go", screen: "box" })} />
    );

    async function restorePurchase() {
      const mark = flow.current;
      const result = await restorePlan();
      if (!alive.current || mark !== flow.current) return;
      if (result && result.plan) {
        const box = dataRef.current;
        if (box) commit(Object.assign({}, box, { plan: result.plan }));
        setToast(PHRASES.restored);
      } else setToast(PHRASES.nothingToRestore);
    }

    async function purchase(plan) {
      const mark = flow.current;
      const result = await buyPlan(plan);
      if (!alive.current || mark !== flow.current) return;
      if (result && result.cancelled) return;
      if (result && result.ok && (result.plan === "year" || result.plan === "month")) {
        const box = dataRef.current;
        if (box) commit(Object.assign({}, box, { plan: result.plan }));
        go({
          type: "go",
          screen: nav.paywallFrom === "settings" ? "settings" : "offline",
          toast: result.plan === "year" ? PHRASES.yearToast : PHRASES.monthToast
        });
        return;
      }
      setToast(PHRASES.storeLater);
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
    weight: "Everyday",
    photo: "",
    setWith: "",
    createdAt: "",
    dirty: false
  };
}

function decode64(base64) {
  if (typeof Buffer !== "undefined") return Buffer.from(base64, "base64");
  const binary = global.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

let foundKey = 0;
let screenPad = 20;

function Arrangement({ source, label }) {
  return (
    <Image
      accessible
      accessibilityLabel={label}
      source={source}
      style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 18, backgroundColor: "#F7F1E8" }}
    />
  );
}

function ChoiceCard({ source, title, detail, onPress }) {
  return (
    <Tap label={title + ". " + detail} onPress={onPress} style={{ marginTop: 12 }}>
      <View style={{ backgroundColor: theme.paper, borderRadius: 18, borderWidth: 1, borderColor: theme.line, padding: 8 }}>
        <Image accessible={false} source={source} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 12, backgroundColor: "#F7F1E8" }} />
        <Text style={{ color: theme.ink, fontSize: 17, fontWeight: "600", marginTop: 8 }}>{title}</Text>
        <Text style={{ color: theme.soft, fontSize: 15, lineHeight: 20, marginTop: 2, marginBottom: 4 }}>{detail}</Text>
      </View>
    </Tap>
  );
}

function page(...nodes) {
  const onBack = typeof nodes[0] === "function" ? nodes[0] : null;
  const children = onBack ? nodes.slice(1) : nodes;
  return (
    <View style={{ flex: 1 }}>
      {onBack ? (
        <View style={{ paddingHorizontal: screenPad }}>
          <NavBar title="" onClose={onBack} />
        </View>
      ) : null}
      <ScrollView contentContainerStyle={{ padding: screenPad, paddingBottom: 32, flexGrow: 1, justifyContent: "flex-end" }}>{children}</ScrollView>
    </View>
  );
}

function Banner({ text }) {
  return <View style={{ backgroundColor: theme.blush, borderRadius: 14, padding: 12, marginBottom: 8 }}><Text style={{ color: theme.ink }}>{text}</Text></View>;
}

function Field({ label, value, onChange }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={{ color: theme.soft, marginBottom: 4 }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 14, minHeight: 48, paddingHorizontal: 12, color: theme.ink }} />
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

function Row({ label, detail, onPress, danger }) {
  return (
    <Tap label={label} onPress={onPress} style={{ borderTopWidth: 1, borderTopColor: theme.line, paddingVertical: 12 }}>
      <Text style={{ color: danger ? "#8C3A32" : theme.ink, fontSize: 17 }}>{label}</Text>
      {detail ? <Text style={{ color: theme.soft }}>{detail}</Text> : null}
    </Tap>
  );
}

function sheet(title, content, onClose) {
  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, justifyContent: "flex-end" }}>
      <Tap label="Close" onPress={onClose} style={{ flex: 1, backgroundColor: "rgba(42,33,24,0.28)" }} />
      <View style={{ backgroundColor: theme.paper, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, paddingBottom: 28 }}>
        <Text style={[serif, { fontSize: 24, marginBottom: 8 }]}>{title}</Text>
        {content}
      </View>
    </View>
  );
}

module.exports = App;
