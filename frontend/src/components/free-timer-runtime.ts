import { useEffect, useRef, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { useRuntimeKeepAwake } from "@/src/hooks/use-runtime-keep-awake";
import { getPreferences, usePreferences } from "@/src/store/preferences";
import {
  tickFreeTimer,
  useStore,
  getStoreState,
} from "@/src/store/session-store";
import { playSound } from "@/src/audio/sounds";
import { freeAlertPlan } from "@/src/notifications/end-alert-plan";
import { syncEndAlerts } from "@/src/notifications/end-alerts";
import * as Haptics from "@/src/haptics";
import { freeTimeNotice, freeTimerCue, freeStage } from "@/src/features/free-live-state";
import { currentStep, stepElapsed, type FreeTimerState } from "@/src/domain/free-timer";
import type { LiveNotice } from "./live-notice-banner";
let notice: LiveNotice | null = null;
let scope: number | null = null;
const listeners = new Set<() => void>(),
  fired = new Set<string>();
function showFreeCue(ft: FreeTimerState, message: string, kind: "start" | "minute" | "step" | "end", now: number) {
  if (kind !== "start") {
    notice = { message, until: now + 4500, tone: "time" };
    listeners.forEach(l => l());
  }
  if (AppState.currentState !== "active") return;
  const p = getPreferences();
  const sound = kind === "start" ? p.startSound : kind === "minute" ? p.minuteSound : kind === "step" ? p.periodSound : p.endSound;
  if (p.sounds && ft.config.sounds && sound !== "off") void playSound(sound, kind === "step" ? "freeTransition" : kind === "end" ? "freeEnd" : undefined);
  if (p.vibrations) void Haptics.selectionAsync().catch(() => {});
}
export function updateFreeNotice(ft: FreeTimerState | null, now: number) {
  if ((ft?.createdAt ?? null) !== scope) {
    scope = ft?.createdAt ?? null;
    fired.clear();
    notice = null;
    listeners.forEach((l) => l());
  }
  if (notice && (!ft || now >= notice.until)) {
    notice = null;
    listeners.forEach((l) => l());
  }
  if (!ft) return;
  if (freeStage(ft) === "ready") {
    fired.clear();
    if (notice) { notice = null; listeners.forEach(l => l()); }
    return;
  }
  if (ft.config.kind !== "stopwatch")
    for (const seconds of [30, 60])
      if (stepElapsed(ft, now) < (currentStep(ft)?.durationMs ?? 0) - seconds * 1000)
        fired.delete(`${ft.createdAt}:${ft.stepIndex}:${seconds}`);
  const due = freeTimeNotice(ft, now);
  if (due && !fired.has(due.id)) {
    fired.add(due.id);
    showFreeCue(ft, due.text, "minute", now);
  }
}
export const getFreeNotice = () => notice;
export function updateFreeTransition(before: FreeTimerState | null, ft: FreeTimerState | null, now: number) {
  if (!ft || AppState.currentState !== "active") return;
  const transition = freeTimerCue(before, ft);
  if (transition) showFreeCue(ft, transition.message, transition.kind, now);
}
export const useFreeNotice = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    getFreeNotice,
    () => null,
  );
export function FreeTimerRuntime() {
  const cue = useFreeNotice();
  // Expiry is independent of the timer's running state (including a pause
  // while the banner is visible).
  useEffect(() => {
    if (!cue) return;
    const id = setTimeout(
      () => updateFreeNotice(getStoreState().freeTimer, Date.now()),
      Math.max(0, cue.until - Date.now()),
    );
    return () => clearTimeout(id);
  }, [cue]);
  const ft = useStore((s) => s.freeTimer),
    prefs = usePreferences(),
    running = !!ft?.running;
  const previous = useRef(ft);
  useEffect(() => {
    const before = previous.current;
    previous.current = ft;
    updateFreeNotice(ft, Date.now());
    updateFreeTransition(before, ft, Date.now());
  }, [ft, prefs.sounds, prefs.vibrations]);
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const step = () => {
      tickFreeTimer();
      updateFreeNotice(getStoreState().freeTimer, Date.now());
    };
    const start = () => {
      step();
      interval = setInterval(step, 250);
    };
    if (running && AppState.currentState === "active") start();
    const subscription = AppState.addEventListener("change", (state) => {
      clearInterval(interval);
      if (state === "active" && getStoreState().freeTimer?.running) start();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [running]);
  // Rings each step end even with the screen locked (only rescheduled when the plan changes).
  const alertPlan = freeAlertPlan(ft, { sounds: prefs.sounds, vibrations: prefs.vibrations });
  const alertSignature = alertPlan ? JSON.stringify(alertPlan) : "";
  useEffect(() => {
    syncEndAlerts("free", alertSignature ? JSON.parse(alertSignature) : null);
  }, [alertSignature]);
  useRuntimeKeepAwake(running && prefs.keepAwake, "roundr-free");
  return null;
}
