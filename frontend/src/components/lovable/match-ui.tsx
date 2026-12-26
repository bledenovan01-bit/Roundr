import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { GestureDetector } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSwipeCarousel } from "@/src/hooks/use-swipe-carousel";
import { MusicCard } from "./music-card";
import { MUSIC_CARD_AVAILABLE } from "@/src/music/availability";
import type { Session, Team } from "@/src/domain/types";
import { Jersey } from "./configuration";
import { LovableIcon } from "./icon";
import {
  lovable as c,
  lovableFont as f,
  typeRoles,
  themed } from "@/src/visual/lovable";
import {
  matchPages,
  pageNames,
  visibleMatchPage,
  type matchProjection,
} from "@/src/features/match-presentation";

import { TimerDigits } from "./timer-digits";
import { CLOCK_TOOLBAR_HEIGHT, matchClockLayout } from "@/src/features/chrono-layout";

/** Shared press feedback for live controls: quick, visual only. */
export const pressedControl = { transform: [{ scale: 0.97 }], opacity: 0.85 } as const;

/** Carousel position dot. The active dot stretches instead of jumping. */
export function CarouselDot({ active }: { active: boolean }) {
  const [progress] = useState(() => new Animated.Value(active ? 1 : 0));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (cancelled) return;
        if (reduced) {
          progress.setValue(active ? 1 : 0);
          return;
        }
        // Width and colour cannot use the native driver; the dot is tiny.
        animation = Animated.timing(progress, {
          toValue: active ? 1 : 0,
          duration: 180,
          useNativeDriver: false,
        });
        animation.start();
      })
      .catch(() => progress.setValue(active ? 1 : 0));
    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [active, progress]);
  return (
    <Animated.View
      style={{
        width: progress.interpolate({ inputRange: [0, 1], outputRange: [7, 22] }),
        height: 7,
        borderRadius: 99,
        backgroundColor: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [c.mutedSurface, c.primary],
        }),
      }}
    />
  );
}

export type MatchIconName =
  | "check"
  | "pencil"
  | "play"
  | "pause"
  | "stop"
  | "restart"
  | "music"
  | "lock"
  | "unlock"
  | "expand"
  | "megaphone"
  | "timer"
  | "plus"
  | "minus"
  | "in"
  | "out"
  | "close"
  | "trophy"
  | "home"
  | "flag"
  | "userPlus"
  | "sun"
  /** Same sun with a filled disc: the screen is kept on. */
  | "sunFilled"
  | "moon"
  | "share";
// Lucide 0.575.0 geometry, ISC license in docs/lucide-license.txt.
export function MatchIcon({
  name,
  size = 20,
  color = c.foreground,
}: {
  name: MatchIconName;
  size?: number;
  color?: string;
}) {
  if(name==="check"||name==="pencil")return <LovableIcon name={name} size={size} color={color}/>;
  if (name === "trophy")
    return <LovableIcon name="trophy" size={size} color={color} />;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke={color}
      strokeWidth={2}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      
      aria-hidden
    >
      {name === "home" ? (
        <Path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z" />
      ) : name === "sun" || name === "sunFilled" ? (
        <>
          <Circle cx={12} cy={12} r={4} fill={name === "sunFilled" ? color : "none"} />
          <Path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </>
      ) : name === "share" ? (
        <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" />
      ) : name === "moon" ? (
        <Path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
      ) : name === "flag" ? (
        <Path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" />
      ) : name === "userPlus" ? (
        <>
          <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M19 8v6M16 11h6" />
          <Circle cx={9} cy={7} r={4} />
        </>
      ) : name === "play" ? (
        <Path
          d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"
          fill={color}
        />
      ) : name === "pause" ? (
        <>
          <Rect x={5} y={3} width={5} height={18} rx={1} fill={color} />
          <Rect x={14} y={3} width={5} height={18} rx={1} fill={color} />
        </>
      ) : name === "stop" ? (
        <Rect x={3} y={3} width={18} height={18} rx={2} />
      ) : name === "restart" ? (
        <>
          <Path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5" />
        </>
      ) : name === "music" ? (
        <>
          <Path d="M9 18V5l12-2v13M9 8l12-2" />
          <Circle cx={6} cy={18} r={3} />
          <Circle cx={18} cy={16} r={3} />
        </>
      ) : name === "expand" ? (
        <Path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6" />
      ) : name === "lock" || name === "unlock" ? (
        <>
          <Rect x={3} y={11} width={18} height={11} rx={2} />
          <Path
            d={
              name === "lock"
                ? "M7 11V7a5 5 0 0 1 10 0v4"
                : "M7 11V7a5 5 0 0 1 9.9-1"
            }
          />
        </>
      ) : name === "megaphone" ? (
        <>
          <Path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14M8 6v8" />
        </>
      ) : name === "timer" ? (
        <>
          <Circle cx={12} cy={14} r={8} />
          <Path d="M10 2h4M12 14l3-3" />
        </>
      ) : name === "plus" ? (
        <Path d="M12 5v14M5 12h14" />
      ) : name === "minus" ? (
        <Path d="M5 12h14" />
      ) : name === "in" ? (
        <Path d="m9 18 6-6-6-6" />
      ) : name === "out" ? (
        <Path d="M19 12H5m7 7-7-7 7-7" />
      ) : (
        <Path d="m6 6 12 12M6 18 18 6" />
      )}
    </Svg>
  );
}
export function MatchAction({
  label,
  onPress,
  icon,
  kind = "primary",
  height,
  disabled = false,
  testID,
  fontSize,
  danger = false,
  inline = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  icon?: MatchIconName;
  kind?: "primary" | "secondary" | "text";
  height?: number;
  disabled?: boolean;
  testID?: string;
  fontSize?: number;
  /** Red label and icon, for an action that ends or deletes something. */
  danger?: boolean;
  /** Sized to its label instead of the full row, so several links share one line. */
  inline?: boolean;
  /** Tighter padding, for two actions sharing one row. */
  compact?: boolean;
}) {
  const { width, height: screenHeight } = useWindowDimensions(),
    h =
      height ??
      (kind === "text"
        ? 44
        : kind === "secondary"
          ? 50
          : width > screenHeight
            ? 48
            : 56);
  // A secondary danger action is a quiet red button (same tint as Fin).
  const dangerSurface = danger && kind === "secondary";
  const color =
      dangerSurface
        ? c.dangerText
        : danger && kind !== "primary"
        ? c.error
        : kind === "primary"
        ? c.onPrimary
        : kind === "text"
          ? c.muted
          : c.foreground,
    size = fontSize ?? (kind === "primary" ? 16 : 14);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        m.action,
        {
          minHeight: h,
          backgroundColor:
            kind === "primary"
              ? c.primary
              : dangerSurface
                ? c.dangerSurface
                : kind === "secondary"
                ? c.cardRaised
                : "transparent",
          borderWidth: kind === "secondary" ? 1 : 0,
          ...(dangerSurface ? { borderColor: c.dangerBorder } : null),
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        inline && { width: "auto", paddingHorizontal: 8, gap: 6 },
        compact && { paddingHorizontal: 8, gap: 6 },
        pressed && !disabled && { transform: [{ scale: 0.98 }] },
      ]}
    >
      {icon ? <MatchIcon name={icon} size={16} color={color} /> : null}
      <Text
        style={{
          ...(kind === "primary" ? typeRoles.primaryAction : typeRoles.secondaryAction),
          fontSize: size,
          lineHeight: fontSize == null ? (kind === "primary" ? typeRoles.primaryAction.lineHeight : typeRoles.secondaryAction.lineHeight) : Math.ceil(size * 1.4),
          color,
          textAlign: "center",
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function MatchScoreboard({
  teams,
  score,
  scoreOn,
  canScore,
  locked,
  onGoal,
  onCorrect,
  compact = false,
  beforeKickoff = false,
  goalTarget = null,
  gridSecondRow,
  compactSize = 36,
  winner = null,
  testIdSuffix = "",
}: {
  teams: [Team | null, Team | null];
  score: [number, number];
  scoreOn: boolean;
  canScore: boolean;
  locked: boolean;
  onGoal: (side: 0 | 1, delta: 1 | -1) => void;
  onCorrect?: () => void;
  compact?: boolean;
  beforeKickoff?: boolean;
  goalTarget?: number | null;
  gridSecondRow?: number;
  compactSize?: number;
  winner?: 0 | 1 | null;
  testIdSuffix?: string;
}) {
  const [scoreWidth, setScoreWidth] = useState(94),
    [scale] = useState(() => new Animated.Value(1));
  const [reduceMotion, setReduceMotion] = useState(false);
  const scoreKey = score.join(":");
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (reduceMotion) return;
    const a = Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.12,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 210,
        useNativeDriver: true,
      }),
    ]);
    a.start();
    return () => a.stop();
  }, [scoreKey, reduceMotion, scale]);
  const { width, height } = useWindowDimensions(),
    landscape = width > height;
  const font = landscape ? 34 : height < 720 ? 38 : 44;
  // Lovable's two landscape grid rows share the surplus height of the carousel.
  const natural = scoreOn ? 151.5 : 95.5,
    minHeight =
      gridSecondRow === undefined
        ? undefined
        : Math.max(natural, (208 - 10 - gridSecondRow + natural) / 2);
  if (!compact) return (
    <View testID={`match-scoreboard${testIdSuffix}`} accessibilityLabel="Score" style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {teams.map((team, i) => (
          <View key={team?.id ?? i} testID={`match-team-card-${i}`} style={{
            flex: 1, minWidth: 0, padding: width <= 360 ? 10 : 12, gap: 6,
            borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.card,
          }}>
            <View style={{ flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", minHeight: 36 }}>
              <Jersey color={team?.color ?? c.muted} size={20} />
              <Text numberOfLines={width <= 360 ? 2 : 1} accessibilityLabel={team?.name} style={[m.teamName, { flexShrink: 1, minWidth: 0, fontFamily: f.extrabold, fontSize: (team?.name.length ?? 0) > 15 ? 11 : 13, lineHeight: 16 }]}>{team?.name}</Text>
            </View>
            {!beforeKickoff ? <Pressable disabled={locked || !scoreOn || !onCorrect} accessibilityRole={onCorrect ? "button" : "text"}
              accessibilityLabel={scoreOn ? `${team?.name} : ${score[i]}${onCorrect ? " ; corriger le score" : ""}` : "Score désactivé"}
              accessibilityState={onCorrect ? { disabled: locked || !scoreOn } : undefined} onPress={onCorrect}
              style={{ minHeight: 44, justifyContent: "center", alignItems: "center" }}>
              <Animated.Text testID={`match-team-score-${i}`} accessibilityLiveRegion="polite"
                style={[m.big, { fontSize: landscape ? 34 : 38, lineHeight: 46, transform: [{ scale }] }]}>
                {scoreOn ? score[i] : "—"}
              </Animated.Text>
            </Pressable> : null}
            {scoreOn && !beforeKickoff ? <GoalControls team={team} side={i as 0 | 1} score={score[i]} enabled={canScore && !locked} onGoal={onGoal} /> : null}
          </View>
        ))}
      </View>
      {goalTarget ? <Text style={m.hint}>{"Premier à " + goalTarget}</Text> : null}
    </View>
  );
  return (
    <View
      testID={`match-scoreboard${testIdSuffix}`}
      accessibilityLabel="Score"
      style={[
        m.scoreboard,
        {
          minHeight,
          justifyContent: "space-around",
          paddingTop: compact ? 0 : landscape ? 12 : 16,
          paddingBottom: compact ? 0 : landscape ? 12 : 14,
          paddingHorizontal: compact ? 0 : landscape ? 12 : 14,
          borderWidth: compact ? 0 : 1,
          backgroundColor: compact ? "transparent" : c.card,
        },
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        {teams
          .map((team, i) => (
            <View key={i} style={m.team}>
              <Jersey
                color={team?.color ?? c.muted}
                size={compact ? compactSize : 44}
              />
              <Text
                numberOfLines={!landscape && width <= 360 ? 2 : 1}
                accessibilityLabel={team?.name}
                style={[m.teamName, winner === i && { color: c.primary }]}
              >
                {team?.name}
              </Text>
            </View>
          ))
          .flatMap((node, i) =>
            i === 0
              ? [
                  node,
                  <Pressable
                    key="score"
                    disabled={locked || !scoreOn}
                    accessibilityRole="button"
                    accessibilityLabel={
                      scoreOn
                        ? `Score ${score[0]} à ${score[1]} ; corriger le score`
                        : "Score désactivé"
                    }
                    accessibilityHint="Ouvrir les commandes de correction du score"
                    onPress={onCorrect}
                    style={{ maxWidth: "52%" }}
                  >
                    <Animated.View style={{ transform: [{ scale }] }}>
                      <Text
                        testID={`match-score${testIdSuffix}`}
                        accessibilityLiveRegion="polite"
                        onLayout={(e) =>
                          setScoreWidth(e.nativeEvent.layout.width)
                        }
                        style={[
                          m.big,
                          {
                            fontSize: font,
                            lineHeight: font,
                            letterSpacing: -font * 0.01,
                          },
                        ]}
                      >
                        {scoreOn
                          ? score[0] + " – " + score[1]
                          : compact
                            ? "—"
                            : "vs"}
                      </Text>
                    </Animated.View>
                  </Pressable>,
                ]
              : [node],
          )}
      </View>
      {!compact && scoreOn ? (
        <View
          style={{
            flexDirection: "row",
            gap: 10,
            alignItems: "center",
            marginTop: 10,
          }}
        >
          <GoalControls
            team={teams[0]}
            side={0}
            score={score[0]}
            enabled={canScore && !locked}
            onGoal={onGoal}
          />
          {goalTarget ? (
            <Text style={[m.hint, { width: scoreWidth }]}>
              {"Premier à " + goalTarget}
            </Text>
          ) : null}
          <GoalControls
            team={teams[1]}
            side={1}
            score={score[1]}
            enabled={canScore && !locked}
            onGoal={onGoal}
          />
        </View>
      ) : null}
    </View>
  );
}
// A goal is corrected in one tap: −1 sits next to +1 for each team.
export function GoalControls<Side extends number>({
  team,
  side,
  score,
  enabled,
  onGoal,
  testIdPrefix = "match",
}: {
  team: Team | null;
  side: Side;
  score: number;
  testIdPrefix?: string;
  enabled: boolean;
  onGoal: (s: Side, d: 1 | -1) => void;
}) {
  const canRemove = enabled && score > 0;
  return (
    <View style={{ minWidth: 0, flexDirection: "row", gap: 6 }}>
      <Pressable
        testID={`${testIdPrefix}-minus-${side}`}
        accessibilityRole="button"
        accessibilityLabel={`Retirer un but à ${team?.name}`}
        accessibilityState={{ disabled: !canRemove }}
        disabled={!canRemove}
        onPress={() => onGoal(side, -1)}
        hitSlop={{ top: 4, bottom: 4 }}
        style={({ pressed }) => [
          {
            height: 46,
            width: 44,
            minWidth: 44,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.cardRaised,
            alignItems: "center",
            justifyContent: "center",
            opacity: canRemove ? 1 : 0.35,
          },
          pressed && pressedControl,
        ]}
      >
        <Text style={{ fontFamily: f.extrabold, fontSize: 15, lineHeight: 22, color: c.foreground }}>−1</Text>
      </Pressable>
      <GoalButton team={team} side={side} enabled={enabled} onGoal={onGoal} testIdPrefix={testIdPrefix} />
    </View>
  );
}
function GoalButton<Side extends number>({
  team,
  side,
  enabled,
  onGoal,
  testIdPrefix = "match",
}: {
  team: Team | null;
  side: Side;
  testIdPrefix?: string;
  enabled: boolean;
  onGoal: (s: Side, d: 1 | -1) => void;
}) {
  const held = useRef(false);
  return (
    <Pressable
      testID={`${testIdPrefix}-goal-${side}`}
      accessibilityRole="button"
      accessibilityLabel={`But pour ${team?.name} (appui long : annuler)`}
      accessibilityHint="Toucher pour ajouter un but ; appui long pour retirer le dernier but"
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      delayLongPress={550}
      onPressIn={() => {
        held.current = false;
      }}
      onLongPress={() => {
        held.current = true;
        onGoal(side, -1);
      }}
      onPress={() => {
        if (!held.current) onGoal(side, 1);
        held.current = false;
      }}
      style={({ pressed }) => [
        {
          height: 46,
          flex: 1,
          minWidth: 52,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: c.primary,
          backgroundColor: c.cardRaised,
          alignItems: "center",
          justifyContent: "center",
          opacity: enabled ? 1 : 0.35,
        },
        pressed && pressedControl,
      ]}
    >
      <Text
        style={{ fontFamily: f.extrabold, fontSize: 13, lineHeight: 19, color: c.primary }}
      >
        +1 but
      </Text>
    </Pressable>
  );
}
type Projection = ReturnType<typeof matchProjection>;
export function MatchCarousel({
  session,
  projection,
  locked,
  next,
  onToggle,
  onGiant,
  selected,
  onSelect,
  fill,
}: {
  session: Session;
  projection: Projection;
  locked: boolean;
  next: ReactNode;
  onToggle: () => void;
  onGiant: () => void;
  selected: number;
  onSelect: (index: number) => void;
  /** Height offered to the whole card when it may grow (portrait only). */
  fill?: number;
}) {
  const pages = matchPages(session, MUSIC_CARD_AVAILABLE),
    [width, setWidth] = useState(0),
    held = useRef(false);
  const page = visibleMatchPage(selected, pages);
  const { width: sw, height: sh } = useWindowDimensions(),
    landscape = sw > sh;
  const layout = matchClockLayout({ landscape, screenHeight: sh, fill, pageWidth: width || sw - 42 }),
    slideHeight = layout.slideHeight,
    // Put the status inside the portrait dial, as in the board. Its diameter
    // uses the available card height and leaves safe horizontal margins.
    dialSize = landscape ? Math.min(layout.dialSize, slideHeight - 40) : Math.min((width || sw - 42) - 28, slideHeight - 20);
  const go = (n: number) => {
    if (!locked) onSelect(visibleMatchPage(n, pages));
  };
  const { offset, gesture, justSwiped } = useSwipeCarousel({
    page,
    count: pages.length,
    width,
    enabled: !locked,
    onSelect: go,
  });
  const clockPage = pages[page] === "digital" || pages[page] === "ring";
  const status = (kind: string) => (
    <View style={m.status}>
      <View
        style={{
          height: 8,
          width: 8,
          borderRadius: 4,
          backgroundColor:
            projection.tone === "running"
              ? c.primary
              : projection.tone === "paused"
                ? c.amber
                : c.muted, // ended is a normal state: red stays for errors and Fin
        }}
      />
      <Text
        testID={kind === "ring" ? "match-status-ring" : "match-status"}
        style={[
          m.statusText,
          {
            color:
              projection.tone === "running"
                ? c.primary
                : projection.tone === "paused"
                  ? c.amber
                  : c.muted,
          },
        ]}
      >
        {locked ? "Commandes verrouillées" : projection.status}
      </Text>
    </View>
  );
  // The size is measured outside the gesture detector, which takes over the
  // ref of its direct child.
  return (
    <View
      testID="match-carousel"
      accessibilityLabel="Vues du match"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - 2)}
      style={m.carousel}
    >
    <View style={{ minHeight: CLOCK_TOOLBAR_HEIGHT, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "flex-end" }}>{clockPage && !locked ? <FullScreenButton onPress={onGiant} testID="match-giant-open" /> : null}</View>
    <GestureDetector gesture={gesture}>
    <View>
      <View style={{ height: slideHeight, overflow: pages[page] === "tournament" ? "visible" : "hidden", zIndex: pages[page] === "tournament" ? 1 : undefined }}>
        <Animated.View
          style={{
            flexDirection: "row",
            height: slideHeight,
            width: Math.max(width, 1) * pages.length,
            transform: [{ translateX: offset }],
          }}
        >
          {pages.map((kind, i) => (
            <View
              key={kind}
              testID={`match-page-${kind}`}
              accessibilityElementsHidden={i !== page}
              importantForAccessibility={
                i !== page ? "no-hide-descendants" : "auto"
              }
              aria-hidden={i !== page}
              style={{ width: width || sw - 42, height: slideHeight }}
            >
              {kind === "digital" || kind === "ring" ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    projection.canToggle
                      ? projection.label.includes("ÉCOULÉ")
                        ? "Afficher le temps restant"
                        : "Afficher le temps écoulé"
                      : "Agrandir le chronomètre"
                  }
                  accessibilityHint="Appui long pour agrandir"
                  disabled={locked}
                  onPressIn={() => {
                    held.current = false;
                  }}
                  onLongPress={() => {
                    held.current = true;
                    if (!justSwiped()) onGiant();
                  }}
                  onPress={() => {
                    if (!held.current && projection.canToggle && !justSwiped())
                      onToggle();
                    held.current = false;
                  }}
                  style={[
                    m.timer,
                    {
                      gap: layout.gap,
                      paddingTop: landscape || sh < 620 ? 10 : 16,
                    },
                  ]}
                >
          {kind === "ring" ? (
                    <View testID="match-ring" style={{ width: dialSize, height: dialSize }}>
                      <Svg
                        width={dialSize}
                        height={dialSize}
                        viewBox="0 0 140 140"
                        aria-hidden
                        
                      >
                        <G transform="rotate(-90 70 70)">
                          <Circle
                            cx={70}
                            cy={70}
                            r={62}
                            fill="none"
                            stroke={c.mutedSurface}
                            strokeWidth={9}
                          />
                          <Circle
                            cx={70}
                            cy={70}
                            r={62}
                            fill="none"
                            stroke={c.primary}
                            strokeWidth={9}
                            strokeLinecap="round"
                            strokeDasharray={2 * Math.PI * 62}
                            strokeDashoffset={
                              2 * Math.PI * 62 * (1 - projection.progress)
                            }
                          />
                        </G>
                      </Svg>
                      <View
                        style={[
                          StyleSheet.absoluteFill,
                          {
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            m.eyebrow,
                            {
                              fontSize: landscape ? 8 : Math.min(12, dialSize * 0.055),
                              lineHeight: landscape ? 12 : Math.min(18, dialSize * 0.075),
                              letterSpacing: 0.3,
                              maxWidth: "78%",
                            },
                          ]}
                        >
                          {projection.label}{projection.canToggle && !locked ? " ⇄" : ""}
                        </Text>
                        <MatchDigits
                          projection={projection}
                          size={landscape ? layout.ringDigitsSize : dialSize * 0.26}
                          ring
                        />
                        {!landscape ? status(kind) : null}
                      </View>
                    </View>
                  ) : (
                    <>
                      <Text style={m.eyebrow}>{projection.label}</Text>
                      <MatchDigits
                        projection={projection}
                        size={layout.digitsSize}
                      />
                      <View
                        testID="match-progress"
                        accessibilityRole="progressbar"
                        accessibilityValue={{
                          min: 0,
                          max: 100,
                          now: Math.round(projection.progress * 100),
                        }}
                        style={m.bar}
                      >
                        <View
                          style={{
                            height: "100%",
                            borderRadius: 99,
                            backgroundColor: c.primary,
                            width: `${projection.progress * 100}%`,
                          }}
                        />
                      </View>
                    </>
                  )}
                  {kind !== "ring" || landscape ? status(kind) : null}
                </Pressable>
              ) : (
                // Other views keep their reference height, centred in a taller card.
                <View style={{ flex: 1, justifyContent: "center" }}>
                  <View style={{ height: layout.baseSlide }}>
                    {kind === "next" || kind === "tournament" ? (
                      next
                    ) : (
                      <MusicCard
                        compact={landscape || sh < 720}
                        locked={locked}
                        active={pages[page] === "music"}
                      />
                    )}
                  </View>
                </View>
              )}
            </View>
          ))}
        </Animated.View>
      </View>
      <View style={m.dots}>
        {pages.map((kind, i) => (
          <Pressable
            key={kind}
            testID={`match-view-${kind}`}
            accessibilityRole="button"
            accessibilityLabel={pageNames[kind]}
            accessibilityState={{ selected: i === page, disabled: locked }}
            aria-current={i === page ? "true" : undefined}
            disabled={locked}
            onPress={() => go(i)}
            hitSlop={{ top: 10, bottom: 10, left: 2, right: 2 }}
            style={{
              width: 44,
              height: 24,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CarouselDot active={i === page} />
          </Pressable>
        ))}
      </View>
    </View>
    </GestureDetector>
    </View>
  );
}
export function FullScreenButton({ onPress, testID }: { onPress: () => void; testID?: string }) {
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel="Afficher le chrono en plein écran" onPress={onPress} style={({ pressed }) => [{ minHeight: CLOCK_TOOLBAR_HEIGHT, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.cardRaised, gap: 6, flexDirection: "row", alignItems: "center", justifyContent: "center" }, pressed && pressedControl]}><MatchIcon name="expand" size={16} color={c.muted} /><Text style={{ fontFamily: f.extrabold, color: c.foreground, fontSize: 12 }}>Plein écran</Text></Pressable>;
}

export function MatchDigits({
  projection,
  size,
  ring = false,
}: {
  projection: Pick<Projection, "main" | "cents">;
  size: number;
  ring?: boolean;
}) {
  return <TimerDigits main={projection.main} cents="" size={size} ring={ring} testID={ring ? "match-digits-ring" : "match-digits"} centsTestID={ring ? "match-centiseconds-ring" : "match-centiseconds"} />;
}

export function MatchSheet({
  label,
  onClose,
  children,
  dismissOnBackdrop = false,
  topNotice,
}: {
  label: string;
  onClose?: () => void;
  children: ReactNode;
  dismissOnBackdrop?: boolean;
  topNotice?: ReactNode;
}) {
  const { width, height } = useWindowDimensions(),
    inset = useSafeAreaInsets(),
    landscape = width > height;
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduceMotion(value); });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);
  return (
    <Modal
      transparent
      visible
      animationType={reduceMotion ? "none" : "fade"}
      accessibilityViewIsModal
      onRequestClose={onClose ?? (() => {})}
      supportedOrientations={["portrait", "landscape"]}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: c.scrim,
          justifyContent: "flex-end",
          alignItems: "center",
          paddingLeft: inset.left,
          paddingRight: inset.right,
          paddingTop: inset.top,
        }}
      >
        {dismissOnBackdrop ? <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} style={{position:"absolute",inset:0}}/> : null}
        {topNotice ? <View pointerEvents="none" style={{ width: "100%", maxWidth: landscape ? 520 : undefined, paddingHorizontal: 20, marginBottom: 8, flexShrink: 0 }}>{topNotice}</View> : null}
        <ScrollView
          testID="match-sheet"
          focusable
          role="dialog"
          accessibilityLabel={label}
          style={{
            outlineStyle: "solid",
            outlineWidth: 0,
            width: "100%",
            maxWidth: landscape ? 520 : undefined,
            maxHeight: (height - inset.top) * (landscape ? 0.96 : 0.92),
            flexGrow: 0,
            flexShrink: 1,
            backgroundColor: c.card,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            borderTopWidth: 1,
            borderColor: c.border,
          }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: landscape ? 14 : 20,
            paddingBottom: Math.max(18, inset.bottom),
            gap: landscape ? 8 : 14,
          }}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}
export const m = themed(() => (StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 6,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.cardRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    ...typeRoles.pageTitle,
    color: c.foreground,
    textAlign: "center",
  },
  subtitle: {
    ...typeRoles.caption,
    color: c.muted,
    textAlign: "center",
    marginTop: 2,
  },
  scoreboard: { borderRadius: 22, borderColor: c.border },
  team: { flex: 1, minWidth: 0, alignItems: "center", gap: 6 },
  teamName: {
    fontFamily: "ManropeRefined-Heavy",
    fontSize: 13,
    lineHeight: 19.5,
    color: c.foreground,
    textAlign: "center",
  },
  big: {
    fontFamily: f.extrabold,
    color: c.foreground,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  hint: {
    fontFamily: f.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: c.muted,
    textAlign: "center",
  },
  carousel: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    paddingBottom: 12,
    overflow: "hidden",
  },
  timer: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  eyebrow: {
    fontFamily: f.extrabold,
    fontSize: 12,
    lineHeight: 110 / 7,
    letterSpacing: 1.32,
    color: c.muted,
    textAlign: "center",
  },
  bar: {
    width: "100%",
    height: 10,
    borderRadius: 99,
    backgroundColor: c.mutedSurface,
    overflow: "hidden",
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  statusText: {
    fontFamily: "ManropeRefined-Bold",
    fontSize: 13,
    lineHeight: 130 / 7,
  },
  dots: {
    // The tournament pane has zIndex 1; keep its overflow below navigation.
    zIndex: 2,
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  action: {
    width: "100%",
    borderRadius: 16,
    borderColor: c.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  card: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    gap: 14,
  },
  resultLine: {
    fontFamily: f.extrabold,
    fontSize: 16,
    lineHeight: 24,
    color: c.primary,
    textAlign: "center",
  },
  bodyText: {
    ...typeRoles.body,
    color: c.foreground,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  muted: {
    ...typeRoles.secondary,
    color: c.muted,
  },
  rule: { paddingTop: 10, borderTopWidth: 1, borderColor: c.border },
  tableCell: {
    fontFamily: f.semibold,
    fontSize: 13,
    lineHeight: 19.5,
    color: c.foreground,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  tableHead: {
    fontFamily: "ManropeRefined-Bold",
    fontSize: 12,
    lineHeight: 17,
    color: c.muted,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  error: {
    fontFamily: f.semibold,
    fontSize: 13,
    lineHeight: 19.5,
    color: c.error,
  },
})));
