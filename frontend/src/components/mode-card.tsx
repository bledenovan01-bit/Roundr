import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import * as Haptics from "@/src/haptics";
import { lovable, lovableFont, typeRoles, withAlpha, themed } from "@/src/visual/lovable";
import { LovableIcon, type LovableIconName } from "./lovable/icon";
import { ModeIconTile } from "./lovable/mode-icon-tile";

type Props = {
  title: string;
  description?: string;
  icon: LovableIconName;
  /** Theme-aware colour of the icon tile. */
  accent: string;
  onPress: () => void;
  /** Shows a "?" button that explains the mode without opening it. */
  onHelp?: () => void;
  testID: string;
  quiet?: boolean;
  resume?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
};

// Shared home tile. No entrance animation: all cards appear together.
export function ModeCard({ title, description, icon, accent, onPress, onHelp, testID, quiet, resume, children, style, onLayout }: Props) {
  const pictogram = resume ? lovable.primary : accent;
  const content = <>
    <ModeIconTile color={pictogram}>
      <LovableIcon name={icon} size={22} color={pictogram} />
    </ModeIconTile>
    <View style={styles.copy}>
      <Text testID={`${testID}-title`} style={[styles.title, resume && { color: lovable.primary }]}>{title}</Text>
      {description ? <Text testID={`${testID}-description`} style={styles.description}>{description}</Text> : null}
      {children}
    </View>
    {/* Mode choice cards show only the help "?" on the right, no chevron. */}
    {onHelp ? null : <LovableIcon name="chevron" color={lovable.muted} />}
  </>;
  const press = () => { Haptics.selectionAsync().catch(() => {}); onPress(); };
  const label = children ? undefined : `${title}. ${description ?? ""}`;
  if (!onHelp) return <Pressable testID={testID} onLayout={onLayout} accessibilityRole="button" accessibilityLabel={label} onPress={press} style={({ pressed }) => [styles.card, quiet && styles.quiet, resume && styles.resume, style, pressed && styles.pressed]}>
    {content}
  </Pressable>;
  // The help button sits beside the card action, never inside it: a button
  // nested in a button is invalid on the web and steals the tap on native.
  return <View onLayout={onLayout} style={[styles.card, styles.split, quiet && styles.quiet, resume && styles.resume, style]}>
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={press} style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
      {content}
    </Pressable>
    <Pressable testID={`${testID}-help`} accessibilityRole="button" accessibilityLabel={`Comment fonctionne ${title}`} onPress={onHelp} style={({ pressed }) => [styles.help, pressed && styles.pressed]}>
      {/* Small visual mark, full 44 pt touch area. */}
      <View style={styles.helpMark}><Text style={styles.helpText}>?</Text></View>
    </Pressable>
  </View>;
}

export const homeCopyStyles = themed(() => (StyleSheet.create({
  detail: { ...typeRoles.secondary, color: lovable.muted },
  state: { fontFamily: lovableFont.semibold, color: lovable.amber },
  action: { fontFamily: lovableFont.extrabold, color: lovable.primary, marginTop: 5 },
})));

const styles = themed(() => (StyleSheet.create({
  card: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 18, backgroundColor: lovable.card, borderColor: lovable.border, borderWidth: 1 },
  split: { paddingVertical: 0, paddingLeft: 0, paddingRight: 8, gap: 4 },
  main: { flex: 1, minWidth: 0, minHeight: 66, flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10, paddingLeft: 12, paddingRight: 4 },
  quiet: { backgroundColor: "transparent" },
  resume: { backgroundColor: lovable.resume, borderColor: withAlpha(lovable.primary, 0.45) },
  pressed: { transform: [{ scale: 0.97 }] },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...typeRoles.sectionTitle, color: lovable.foreground },
  description: { ...typeRoles.secondary, color: lovable.muted },
  help: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  helpMark: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: withAlpha(lovable.muted, 0.38), alignItems: "center", justifyContent: "center" },
  helpText: { fontFamily: lovableFont.semibold, fontSize: 11, lineHeight: 14, color: lovable.muted, includeFontPadding: false },
})));
