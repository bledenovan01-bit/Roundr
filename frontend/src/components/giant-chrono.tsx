// Chrono géant : téléphone posé au bord du terrain, lecture à plusieurs mètres.
// Vue de présentation uniquement (aucune règle de jeu ici) : elle affiche l'état
// du chrono fourni et relaie pause/reprise à l'écran live.
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import { fontFamily, fontSize, makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { lovable as c, lovableFont as f } from "@/src/visual/lovable";
import { ChronoTime } from "./chrono-time";
import { LiveNoticeBanner, type LiveNotice } from "./live-notice-banner";
import { giantPortraitSize } from "@/src/features/chrono-layout";
import { MatchIcon } from "./lovable/match-ui";

type Props = {
  visible: boolean;
  time: string;
  caption: string;
  status: string;
  progress?: number | null;
  scoreLine: string | null;
  paused: boolean;
  canPause: boolean;
  notice?: LiveNotice | null;
  onTogglePause: () => void;
  onClose: () => void;
};

export function GiantChrono(props: Props) {
  return (
    <Modal visible={props.visible} animationType="fade" onRequestClose={props.onClose} supportedOrientations={["portrait", "landscape"]}>
      <SafeAreaProvider>
        <GiantChronoContent {...props} />
      </SafeAreaProvider>
    </Modal>
  );
}

function GiantChronoContent({ time, caption, status, progress, scoreLine, paused, canPause, notice = null, onTogglePause, onClose }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const usableWidth = width - insets.left - insets.right;
  // En paysage, chrono à gauche et score + commande à droite : le chrono garde
  // sa taille sans pousser la commande sous le bas de l'écran.
  const timerWidth = usableWidth - spacing.lg * 2 - (landscape ? LANDSCAPE_ACTIONS_WIDTH + spacing.xl : 0);
  const base = Math.min(timerWidth / 2.6, height * (landscape ? 0.34 : 0.42));
  const previousSize = Math.min(base * (time.length > 5 ? 0.75 : 1), timerWidth / (time.length * 0.46));
  const size = landscape ? previousSize : giantPortraitSize(time, timerWidth, previousSize);

  return (
      <View style={[styles.root, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md, paddingLeft: insets.left + spacing.lg, paddingRight: insets.right + spacing.lg }]} testID="giant-chrono">
        <View style={styles.closeRow}>
        <Pressable testID="giant-close" onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Fermer le chrono géant">
          <MatchIcon name="close" size={24} color={colors.muted} />
          <Text style={[styles.status, { fontSize: fontSize.base }]}>Quitter le plein écran</Text>
        </Pressable>
        </View>
        <View pointerEvents="none" testID="giant-notice-host" style={{ width: "100%" }}>
          <LiveNoticeBanner notice={notice} variant="lovable" />
        </View>
        <ScrollView testID="giant-scroll" style={styles.scroll} contentContainerStyle={[styles.body, landscape && styles.bodyLandscape]}>
        <View style={[styles.timerGroup, landscape && styles.timerGroupLandscape]}>
        <Text testID="giant-caption" style={styles.caption}>{caption.toUpperCase()}</Text>
        <ChronoTime maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit={!landscape} minimumFontScale={0.5} accessibilityLabel={`${caption} : ${time}`} time={time} style={[styles.time, { fontSize: size, lineHeight: size * (landscape ? 1.1 : 1.35), width: "100%" }]} ccStyle={{ fontFamily: f.extrabold, color: c.muted, fontSize: size * 0.5, fontVariant: ["tabular-nums"] }} testID="giant-time" />
        {progress != null ? <View testID="giant-progress" accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.max(0, Math.min(1, progress)) * 100) }} style={{ height: 7, width: "65%", backgroundColor: c.mutedSurface, borderRadius: 99, overflow: "hidden" }}><View style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%`, height: "100%", backgroundColor: c.primary, borderRadius: 99 }} /></View> : null}
        <Text testID="giant-status" style={[styles.status, paused && { color: colors.warning }]}>{status}</Text>
        </View>
        <View style={[styles.actions, landscape && styles.actionsLandscape]}>
        {scoreLine ? <Text style={styles.score} testID="giant-score">{scoreLine}</Text> : null}

        {canPause ? (
          <Pressable testID="giant-pause" onPress={onTogglePause} style={({ pressed }) => [styles.ctrl, landscape && styles.ctrlLandscape, pressed && { opacity: .85, transform: [{ scale: .97 }] }]} accessibilityRole="button" accessibilityLabel={paused ? "Reprendre le chrono" : "Mettre le chrono en pause"}>
            <MatchIcon name={paused ? "play" : "pause"} size={24} color={c.onPrimary} />
            <Text testID="giant-pause-label" style={styles.ctrlLabel}>{paused ? "Reprendre" : "Pause"}</Text>
          </Pressable>
        ) : null}
        </View>
        </ScrollView>
      </View>
  );
}

const LANDSCAPE_ACTIONS_WIDTH = 200;

const useStyles = makeStyles((colors) => ({
  root: {
    flex: 1,
    backgroundColor: c.background,
  },
  closeRow: { alignItems: "flex-end" },
  close: { flexDirection: "row", gap: 8, minWidth: 100, minHeight: 48, alignItems: "center", justifyContent: "center" },
  scroll: { flex: 1, minHeight: 0 },
  body: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, paddingVertical: spacing.md },
  bodyLandscape: { flexDirection: "row", gap: spacing.xl, paddingVertical: spacing.xs },
  timerGroup: { width: "100%", alignItems: "center", gap: spacing.md },
  timerGroupLandscape: { flex: 1, minWidth: 0, width: "auto", gap: spacing.xs },
  actions: { alignItems: "center", gap: spacing.md, maxWidth: "100%" },
  actionsLandscape: { width: LANDSCAPE_ACTIONS_WIDTH, flexShrink: 0, gap: spacing.sm },
  caption: { maxWidth: "100%", textAlign: "center", fontFamily: fontFamily.textBold, fontSize: fontSize.lg, letterSpacing: 4, color: colors.muted },
  time: {
    fontFamily: f.extrabold,
    color: c.primary,
    textAlign: "center",
    // @ts-ignore react-native fontVariant tuple
    fontVariant: ["tabular-nums"],
  },
  status: { fontFamily: fontFamily.textBold, fontSize: fontSize.xl, color: colors.muted, textAlign: "center" },
  score: { fontFamily: fontFamily.display, fontSize: fontSize["2xl"] + 10, color: colors.onSurface, letterSpacing: 2, textAlign: "center", maxWidth: "100%" },
  ctrl: {
    maxWidth: "100%",
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing["2xl"],
    borderRadius: radius.lg,
    backgroundColor: c.primary,
    borderWidth: 1,
    borderColor: c.primary,
  },
  ctrlLabel: { flexShrink: 1, textAlign: "center", fontFamily: fontFamily.textBold, fontSize: fontSize.xl - 2, color: c.onPrimary },
  ctrlLandscape: { paddingHorizontal: spacing.lg },
}));
