import { Pressable, Text, View } from "react-native";
import { playSound } from "@/src/audio/sounds";
import { usePreferences } from "@/src/store/preferences";
import { lovable as c, lovableFont as f, typeRoles } from "@/src/visual/lovable";
import { startSoundEnabled, type ReadyRow } from "@/src/features/ready-presentation";
import { m, MatchIcon, pressedControl } from "./match-ui";

export function ReadySummary({ rows, sounds, locked, onEdit }: {
  rows: ReadyRow[]; sounds: boolean; locked?: boolean; onEdit?: () => void;
}) {
  const prefs = usePreferences();
  const enabled = startSoundEnabled(prefs.sounds, sounds, prefs.startSound);
  return <View testID="ready-summary" style={[m.card, { gap: 8 }]}>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <Text accessibilityRole="header" style={[typeRoles.sectionTitle, { color: c.foreground, textAlign: "left", flex: 1 }]}>Réglages</Text>
      {onEdit ? <Pressable testID="ready-edit" accessibilityRole="button" disabled={locked} onPress={onEdit} style={({ pressed }) => [{ minHeight: 44, paddingHorizontal: 8, justifyContent: "center" }, pressed && pressedControl]}><Text style={{ color: c.primary, fontFamily: f.extrabold, fontSize: 13 }}>Modifier</Text></Pressable> : null}
    </View>
    {rows.map(([label, value]) => <View key={label} style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
      <Text style={{ ...typeRoles.label, flexShrink: 1, color: c.muted }}>{label}</Text>
      <Text style={{ ...typeRoles.label, flex: 1, textAlign: "right", color: c.foreground, fontFamily: f.extrabold }}>{value}</Text>
    </View>)}
    <View style={{ borderTopWidth: 1, borderColor: c.border, paddingTop: 8, flexDirection: "row", gap: 8, alignItems: "center" }}>
      <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: c.foreground, fontFamily: f.extrabold, fontSize: 12 }}>Son de départ</Text><Text style={{ color: c.muted, fontFamily: f.regular, fontSize: 12 }}>{enabled ? "Sons / effets activés" : "Sons / effets désactivés"}</Text></View>
      <Pressable testID="ready-test-sound" accessibilityRole="button" accessibilityLabel="Tester le son de départ" accessibilityState={{ disabled: !enabled || !!locked }} disabled={!enabled || locked} onPress={() => { if (enabled && prefs.startSound !== "off") void playSound(prefs.startSound); }} style={({ pressed }) => [{ minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.cardRaised, opacity: enabled && !locked ? 1 : .4, flexDirection: "row", gap: 6, alignItems: "center", paddingHorizontal: 12 }, pressed && pressedControl]}>
        <MatchIcon name="play" size={16} color={c.primary} /><Text style={{ color: c.primary, fontFamily: f.extrabold, fontSize: 12 }}>Tester</Text>
      </Pressable>
    </View>
  </View>;
}
