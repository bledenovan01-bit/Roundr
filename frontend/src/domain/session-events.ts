import { nextMatchInfo } from "./session";
import type { Session } from "./types";
import { matchAnnouncements } from "@/src/features/match-announcements";
import { elapsedMs } from "@/src/chrono/engine";

export type SessionEventKind = "start" | "goal" | "minute" | "periodEnd" | "matchEnd" | "warmup" | "next";
export type SessionEvent = { kind: SessionEventKind; message: string };

export function sessionEvents(prev: Session | null, next: Session): SessionEvent[] {
  const nl = next.live;
  if (!nl) return [];
  const pl = prev?.id === next.id ? prev.live : null;
  const same = pl?.matchId === nl.matchId;
  const events: SessionEvent[] = [];
  if (same && pl.stage === "ready" && nl.stage === "period") {
    events.push({ kind: "start", message: "C’est parti !" });
    return events;
  }
  if (same && pl.stage !== "finished" && nl.stage === "finished") {
    events.push({ kind: "matchEnd", message: "Match terminé" });
    const upcoming = nextMatchInfo(next);
    if (upcoming?.certain) events.push({ kind: "next", message: `Prochain match : ${upcoming.aLabel} – ${upcoming.bLabel}` });
    return events;
  }
  if (same && pl.stage === "extra" && nl.stage === "shootout") {
    events.push({ kind: "periodEnd", message: "Fin de la prolongation" });
  } else if (same && pl.stage === "period" && ["break", "awaitPeriod", "additional", "extra", "golden", "shootout"].includes(nl.stage)) {
    events.push({ kind: "periodEnd", message: "Fin de période" });
  }
  if (same && nl.score.some((score, i) => score > pl.score[i])) events.push({ kind: "goal", message: "But !" });
  if (nl.chrono.runningSince != null && nl.chrono.accumulatedMs === 0 &&
      (!same || pl.chrono.runningSince == null || pl.stage !== nl.stage)) {
    events.push({ kind: "start", message: "C’est parti !" });
  }
  if (same && pl.stage === nl.stage && nl.chrono.runningSince !== null) {
    const fresh = new Set(nl.firedAlerts.filter(k => !pl.firedAlerts.includes(k)));
    const prefix = `${nl.stage}${nl.periodIndex}`;
    const target = nl.stage === "extra" ? nl.extraMs : nl.periodMs[nl.periodIndex];
    const remaining = (target - elapsedMs(nl.chrono, next.updatedAt)) / 1000;
    const messages = matchAnnouncements(next).sort((a, b) => b.priority - a.priority);
    for (const cue of messages) {
      const key = cue.key === "warm" ? "prep" : cue.key === "prep" || cue.key === "following" ? "prep1" : `${prefix}:${cue.at * 1000}`;
      // Do not play old warnings after a long background suspension.
      if (fresh.has(key) && remaining <= cue.at && cue.at - remaining <= 3) {
        // The extra waiting-team call is part of the same preparation alert.
        if (cue.key === "following") {
          const previous = events.find(e => e.kind === "warmup" && e.message.includes(", préparez-vous !"));
          if (previous) previous.message += ` ${cue.message}`;
        } else {
          events.push({ kind: cue.tone === "time" ? "minute" : "warmup", message: cue.message });
        }
      }
    }
  }
  return events;
}
