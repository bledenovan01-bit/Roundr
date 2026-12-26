// Bannière de notification ponctuelle interne (Phase 2 — réf. Lovable).
// Emplacement défini par l’écran hôte. Vert = échauffement/préparation,
// orange = alertes de temps. ~4,5 s (piloté par `notice.until` via le store).
// Non bloquante (pointerEvents="none"), fondu discret en entrée ET en sortie.
import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, Text, View, useWindowDimensions } from "react-native";
import MaterialCommunityIcons from "@react-native-vector-icons/material-design-icons";
import { fontFamily, makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { lovable, themeName, typeRoles, withAlpha } from "@/src/visual/lovable";
import { MatchIcon } from "./lovable/match-ui";

export type LiveNoticeTone = "warmup" | "time";
export type LiveNotice = { message: string; until: number; tone: LiveNoticeTone };

/** Optional tap action (e.g. undo), which makes the banner touchable. */
export type LiveNoticeAction = { label: string; onPress: () => void };

export function LiveNoticeBanner({ notice, variant="legacy", action }: { notice: LiveNotice | null;variant?:"legacy"|"lovable"; action?: LiveNoticeAction }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const {width,height}=useWindowDimensions(),shortLandscape=width>height&&height<=500;
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(10));
  const [reduceMotion,setReduceMotion]=useState(false);
  useEffect(()=>{
    if(variant!=="lovable")return;
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub=AccessibilityInfo.addEventListener("reduceMotionChanged",setReduceMotion);
    return()=>sub.remove();
  },[variant]);
  // On garde la dernière notice pendant le fondu de sortie, puis on démonte.
  const [shown, setShown] = useState<LiveNotice | null>(notice);
  // Retain the last notice for its exit animation, but synchronize a new
  // notice before committing children rather than from an effect.
  if (notice !== null && notice !== shown) setShown(notice);

  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;
    if (notice) {
      if(reduceMotion){opacity.setValue(1);translateY.setValue(0);return;}
      opacity.setValue(0);
      translateY.setValue(10);
      animation = Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]);
      animation.start();
    } else if (shown) {
      // Fondu de sortie discret avant de retirer la bannière.
      animation = Animated.timing(opacity, { toValue: 0, duration: reduceMotion?0:260, useNativeDriver: true });
      animation.start(({ finished }) => {
        if (finished && !cancelled) setShown(null);
      });
    }
    return () => { cancelled = true; animation?.stop(); };
  }, [notice, shown, opacity, translateY,reduceMotion]);

  if (!shown) return null;
  const warm = shown.tone === "warmup";
  const accent = warm ? colors.brandPrimary : colors.warning;
  const bg = warm ? colors.brandTertiary : "rgba(245,158,11,0.14)";
  const icon = warm ? "bullhorn-variant" : "timer-alert-outline";
  return (
    <Animated.View
      pointerEvents={action ? "auto" : "none"}
      testID="live-notice-banner"
      accessibilityLiveRegion="polite"
      accessible={!action}
      accessibilityLabel={action ? undefined : shown.message}
      style={[styles.wrap, { borderColor: accent, backgroundColor: bg, opacity, transform: [{ translateY }] },variant==="lovable"&&{width:"100%",marginTop:0,paddingVertical:shortLandscape?6:8,paddingHorizontal:shortLandscape?12:14,gap:8,borderRadius:16,backgroundColor:warm ? colors.brandTertiary : themeName() === "light" ? "#fff0dc" : "#2b2113",borderColor:withAlpha(warm?lovable.primary:lovable.amber,warm?.6:.65),justifyContent:"center"}]}
    >
      {action ? <Pressable testID="live-notice-action" accessibilityRole="button" accessibilityLabel={action.label} accessibilityHint={shown.message} onPress={action.onPress} hitSlop={6} style={({pressed})=>({position:"absolute",top:0,bottom:0,left:0,right:0,zIndex:1,borderRadius:16,opacity:pressed?.6:1,backgroundColor:pressed?withAlpha(lovable.foreground,.06):"transparent"})}/> : null}
      {variant==="lovable"?<MatchIcon name={action?"restart":warm?"megaphone":"timer"} size={18} color={warm?lovable.primary:lovable.amber}/>:<View style={[styles.iconWrap, { backgroundColor: accent }]}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.surface} />
      </View>}
      <Text style={[styles.message, { color: colors.onSurface },variant==="lovable"&&{...typeRoles.secondaryAction,flex:undefined,flexGrow:0,flexShrink:1,flexBasis:"auto",fontSize:shortLandscape?13:14,lineHeight:shortLandscape?18:20,color:warm?lovable.primary:lovable.amber,textAlign:"center"}]} numberOfLines={3}>
        {shown.message}
      </Text>
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  iconWrap: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  message: { flex: 1, minWidth: 0, fontFamily: fontFamily.textBold, fontSize: 14, lineHeight: 20 },
}));
