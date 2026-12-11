const React = require("react");
const { View, Text, Image, TextInput, ActivityIndicator, useWindowDimensions } = require("react-native");
const { LegacyPressable: Pressable } = require("react-native-gesture-handler");
const { theme } = require("../theme");
const { pagePadding, gridColumns, pressReady } = require("../logic/layout");

function Tap({ label, onPress, onLongPress, style, children, disabled, hitSlop }) {
  const began = React.useRef(0);
  const held = React.useRef(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || !onPress}
      delayLongPress={450}
      onPressIn={() => { began.current = Date.now(); held.current = false; }}
      onLongPress={() => {
        if (!onLongPress) return;
        held.current = true;
        onLongPress();
      }}
      onPress={() => {
        if (held.current) return;
        if (!pressReady(began.current)) return;
        if (onPress) onPress();
      }}
      hitSlop={hitSlop == null ? 8 : hitSlop}
      style={({ pressed }) => [{ minHeight: 44, justifyContent: "center" }, style, pressed && onPress ? { opacity: 0.72 } : null]}
    >
      {children}
    </Pressable>
  );
}

function Spinner({ color, size }) {
  return <ActivityIndicator color={color || theme.deep} size={size || "small"} />;
}

function Button({ label, onPress, kind, busy, disabled, danger }) {
  const background = kind === "line" || kind === "ghost" ? "transparent" : theme.deep;
  const color = danger ? "#8C2F2A" : kind === "ghost" ? theme.ink : kind === "line" ? theme.deep : theme.paper;
  const border = kind === "line" ? theme.gold : "transparent";
  return (
    <Tap label={label} onPress={onPress} disabled={disabled || busy} style={{ marginTop: 8 }}>
      <View style={{ minHeight: 50, borderRadius: 14, backgroundColor: background, borderWidth: kind === "line" ? 1 : 0, borderColor: border, alignItems: "center", justifyContent: "center", flexDirection: "row", paddingHorizontal: 16 }}>
        {busy ? <View style={{ marginRight: 8 }}><Spinner color={color} /></View> : null}
        <Text style={{ color, fontSize: 16, fontWeight: "600", textAlign: "center", flexShrink: 1 }}>{label}</Text>
      </View>
    </Tap>
  );
}

function useLayout() {
  const { width } = useWindowDimensions();
  return { pad: pagePadding(width), columns: gridColumns(width) };
}

function BackButton({ onPress }) {
  return (
    <Tap label="Back" onPress={onPress} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: "#000000", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#000000", fontSize: 18, fontWeight: "700", lineHeight: 20 }}>←</Text>
      </View>
    </Tap>
  );
}

function NavBar({ title, onClose, right }) {
  return (
    <View style={{ minHeight: 52, flexDirection: "row", alignItems: "center" }}>
      {onClose ? <BackButton onPress={onClose} /> : <View style={{ width: 44 }} />}
      <Text style={{ flex: 1, textAlign: "center", fontFamily: theme.serif, fontSize: 22, color: theme.ink }} numberOfLines={2}>{title}</Text>
      {right ? <View style={{ flexShrink: 0, alignItems: "flex-end" }}>{right}</View> : <View style={{ width: 44 }} />}
    </View>
  );
}

function TabMark({ name, color }) {
  if (name === "Jewelry") {
    return (
      <View style={{ width: 20, height: 20, alignItems: "center" }}>
        <View style={{ width: 10, height: 6, marginTop: 1, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderWidth: 1.6, borderBottomWidth: 0, borderColor: color }} />
        <View style={{ width: 16, height: 11, marginTop: -1, borderRadius: 2, borderWidth: 1.6, borderColor: color }} />
      </View>
    );
  }
  if (name === "Match") {
    return (
      <View style={{ width: 20, height: 20, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.6, borderColor: color, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 4.4, height: 4.4, borderRadius: 2.2, backgroundColor: color }} />
        </View>
      </View>
    );
  }
  if (name === "Looks") {
    return (
      <View style={{ width: 20, height: 20, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: 12, height: 14, borderWidth: 1.6, borderColor: color, paddingTop: 3, paddingHorizontal: 2 }}>
          <View style={{ height: 1.6, backgroundColor: color, marginBottom: 2 }} />
          <View style={{ height: 1.6, backgroundColor: color }} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ width: 20, height: 20, alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", width: 1.6, height: 18, backgroundColor: color }} />
      <View style={{ position: "absolute", width: 18, height: 1.6, backgroundColor: color }} />
      <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 1.6, borderColor: color, backgroundColor: theme.paper }} />
    </View>
  );
}

function Tabs({ current, onTab }) {
  const items = [["Jewelry", "box"], ["Match", "match"], ["Looks", "looks"], ["Settings", "settings"]];
  return (
    <View style={{ height: 64, paddingBottom: 10, borderTopWidth: 1, borderTopColor: theme.line, flexDirection: "row", backgroundColor: "rgba(251,248,244,0.94)" }}>
      {items.map(([label, id]) => {
        const on = current === id || (id === "box" && (current === "search" || current === "piece")) || (id === "looks" && current === "look");
        const color = on ? theme.deep : theme.soft;
        return (
          <Tap key={id} label={label} onPress={() => onTab(id)} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <TabMark name={label} color={color} />
            <Text numberOfLines={1} style={{ color, fontSize: 11, fontWeight: on ? "600" : "500", marginTop: 3 }}>{label}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

function Chip({ label, on, onPress }) {
  return (
    <Tap label={label} onPress={onPress} style={{ marginRight: 8, marginBottom: 8 }}>
      <View style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 16, backgroundColor: on ? theme.blush : theme.paper, borderWidth: on ? 1.5 : 1, borderColor: on ? theme.gold : theme.line, justifyContent: "center" }}>
        <Text style={{ color: theme.ink, fontWeight: on ? "600" : "400" }}>{label}</Text>
      </View>
    </Tap>
  );
}

function PieceTile({ piece, onPress, onLongPress, width }) {
  const body = (
    <View style={{ backgroundColor: theme.paper, borderRadius: 18, borderWidth: 1, borderColor: theme.line, overflow: "hidden" }}>
      {piece.photo ? (
        <Image source={{ uri: piece.photo }} style={{ width: "100%", aspectRatio: 1, backgroundColor: "#F7F1E8" }} />
      ) : (
        <View style={{ width: "100%", aspectRatio: 1, backgroundColor: "#F7F1E8" }} />
      )}
      <Text numberOfLines={2} style={{ color: theme.ink, fontWeight: "600", paddingHorizontal: 10, paddingTop: 8 }}>{piece.name}</Text>
      <Text style={{ color: theme.soft, paddingHorizontal: 10, paddingBottom: 10 }}>{piece.metal}</Text>
    </View>
  );
  if (!onPress) return <View style={{ width }}>{body}</View>;
  return (
    <Tap label={piece.name} onPress={onPress} onLongPress={onLongPress} style={{ width }}>
      {body}
    </Tap>
  );
}

module.exports = { Tap, Button, Spinner, useLayout, NavBar, Tabs, Chip, PieceTile, BackButton };
