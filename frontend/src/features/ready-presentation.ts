// Presentation-only summaries. Never alter a config, a timer, or a fixture.
import type { Session } from "@/src/domain/types";
import type { FreeTimerState } from "@/src/domain/free-timer";
import { freeStage } from "./free-live-state";
import { freeConfigSummary, freeDuration } from "@/src/domain/free-configuration";

export type ReadyRow = readonly [label: string, value: string];
export const classicTotalMinutes = (config: { totalMin: number; periods: number; breakMin: number }) =>
  config.totalMin + (config.periods === 2 ? config.breakMin : 0);

export const onOff = (on: boolean) => on ? "Activé" : "Désactivé";

export function canEditReadyMatch(session: Session) {
  return session.mode !== "custom" && session.live?.stage === "ready" && !session.matches.some(match => match.status === "finished");
}

export function matchReadyRows(session: Session): ReadyRow[] {
  const config = session.config, live = session.live;
  if (!live) return [];
  if (config.mode === "classique") return [
    ["Format", config.periods === 2 ? `2 × ${config.totalMin / 2} min` : `${config.totalMin} min`],
    ["Durée totale", `${classicTotalMinutes(config)} min${config.periods === 2 ? " (pause incluse)" : ""}`],
    ["Temps additionnel", onOff(live.additional)],
    ["Score", onOff(live.scoreOn)],
  ];
  const rows: ReadyRow[] = [
    ["Temps de jeu", live.end.byTime ? `${live.periodMs.reduce((sum, ms) => sum + ms, 0) / 60000} min` : "Sans limite de temps"],
    ["Score", onOff(live.scoreOn)],
  ];
  if (live.end.goalTarget !== null) rows.push(["Objectif", `Premier à ${live.end.goalTarget} buts`]);
  if (config.mode === "cup") rows.push(["Temps additionnel", onOff(live.additional)]);
  return rows;
}

export function canEditReadyFree(timer: FreeTimerState | null, createdAt: string | undefined) {
  return !!timer && createdAt === String(timer.createdAt) && freeStage(timer) === "ready";
}

export function freeReadyRows(timer: FreeTimerState): ReadyRow[] {
  return [
    ["Programme", freeConfigSummary(timer.config)],
    ...(timer.config.kind !== "stopwatch" ? [["Durée totale", freeDuration(timer.steps.reduce((sum, step) => sum + (step.durationMs ?? 0), 0) / 1000)] as ReadyRow] : []),
    ["Score", onOff(!!timer.config.withTeams && timer.config.scoreOn !== false)],
  ];
}

export function showClockCents(kind: "match" | FreeTimerState["config"]["kind"]) {
  return kind === "stopwatch";
}

export function startSoundEnabled(global: boolean, local: boolean, sound: string) {
  return global && local && sound !== "off";
}
