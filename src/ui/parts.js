const React = require("react");
const { View, Text, Image, TextInput, ActivityIndicator, useWindowDimensions } = require("react-native");
const { LegacyPressable: Pressable } = require("react-native-gesture-handler");
const { theme } = require("../theme");
const { pagePadding, gridColumns, pressReady } = require("../logic/layout");

function Tap({ label, onPress, style, children, disabled, hitSlop }) {
  const began = React.useRef(0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || !onPress}
      onPressIn={() => { began.current = Date.now(); }}
      onPress={() => {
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

function Spinner({ color }) {
  return <ActivityIndicator color={color || theme.deep} />;
}

function Button({ label, onPress, kind, busy, disabled }) {
  const background = kind === "line" || kind === "ghost" ? "transparent" : theme.deep;
  const color = kind === "line" || kind === "ghost" ? theme.deep : theme.paper;
  const border = kind === "line" ? theme.deep : "transparent";
  return (
    <Tap label={label} onPress={onPress} disabled={disabled || busy} style={{ marginTop: 8 }}>
      <View style={{ minHeight: 50, borderRadius: 14, backgroundColor: background, borderWidth: kind === "line" ? 1 : 0, borderColor: border, alignItems: "center", justifyContent: "center", flexDirection: "row", paddingHorizontal: 16 }}>
        {busy ? <View style={{ marginRight: 8 }}><Spinner color={color} /></View> : null}
        <Text style={{ color, fontSize: 17, fontWeight: "600", textAlign: "center", flexShrink: 1 }}>{label}</Text>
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

function Tabs({ current, onTab }) {
  const items = [["Jewelry", "box"], ["Match", "match"], ["Looks", "looks"], ["Settings", "settings"]];
  return (
    <View style={{ height: 49, borderTopWidth: 1, borderTopColor: theme.line, flexDirection: "row", backgroundColor: theme.ivory }}>
      {items.map(([label, id]) => {
        const on = current === id || (id === "box" && (current === "search" || current === "piece")) || (id === "looks" && current === "look");
        return (
          <Tap key={id} label={label} onPress={() => onTab(id)} style={{ flex: 1, alignItems: "center" }}>
            <Text numberOfLines={1} style={{ color: on ? theme.deep : theme.soft, fontSize: 12, fontWeight: on ? "700" : "500" }}>{label}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

function Chip({ label, on, onPress }) {
  return (
    <Tap label={label} onPress={onPress} style={{ marginRight: 8, marginBottom: 8 }}>
      <View style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 16, backgroundColor: on ? theme.blush : theme.paper, borderWidth: 1, borderColor: theme.line, justifyContent: "center" }}>
        <Text style={{ color: theme.ink }}>{label}</Text>
      </View>
    </Tap>
  );
}

function PieceTile({ piece, onPress, width }) {
  const body = (
    <View style={{ backgroundColor: theme.paper, borderRadius: 18, borderWidth: 1, borderColor: theme.line, overflow: "hidden" }}>
      <Image source={{ uri: piece.photo }} style={{ width: "100%", aspectRatio: 1, backgroundColor: "#F7F1E8" }} />
      <Text numberOfLines={2} style={{ color: theme.ink, fontWeight: "600", paddingHorizontal: 10, paddingTop: 8 }}>{piece.name}</Text>
      <Text style={{ color: theme.soft, paddingHorizontal: 10, paddingBottom: 10 }}>{piece.metal}</Text>
    </View>
  );
  if (!onPress) return <View style={{ width }}>{body}</View>;
  return (
    <Tap label={piece.name} onPress={onPress} style={{ width }}>
      {body}
    </Tap>
  );
}

module.exports = { Tap, Button, Spinner, useLayout, NavBar, Tabs, Chip, PieceTile, BackButton };
