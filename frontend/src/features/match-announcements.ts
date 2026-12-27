import type { Session } from "@/src/domain/types";
import { nextMatchInfo } from "@/src/domain/session";
import { prepLeadMs } from "@/src/domain/preparation";

export type MatchAnnouncement = {
  key: string;
  at: number;
  message: string;
  tone: "warmup" | "time";
  priority: number;
};
export function matchAnnouncements(
  s: Session,
  preparation = true,
): MatchAnnouncement[] {
  const l = s.live;
  if (!l || !(l.stage === "extra" || (l.stage === "period" && l.end.byTime))) return [];
  const duration = (l.stage === "extra" ? l.extraMs : l.periodMs[l.periodIndex]) / 1000,
    events: MatchAnnouncement[] = [];
  if (duration > 60)
    events.push({
      key: "t60",
      at: 60,
      message: "Plus qu'1 minute !",
      tone: "time",
      priority: 3,
    });
  if (duration > 30)
    events.push({
      key: "t30",
      at: 30,
      message:
        (l.stage === "extra" ? "Fin de la prolongation" : l.periodIndex === l.periodMs.length - 1
          ? "Fin du match"
          : "Fin de la période") + " dans 30 secondes !",
      tone: "time",
      priority: 2,
    });
  if (s.mode === "maracana" && s.maracana && preparation) {
    const waiting = s.maracana.waiting
      .map((id) => s.teams.find((t) => t.id === id)?.name)
      .filter((n): n is string => !!n);
    const one =
      s.teams.length === 3 ||
      (s.config.mode === "maracana" && s.config.rotation === "winnerStays");
    const upcoming = nextMatchInfo(s);
    const names = upcoming?.certain ? [upcoming.aLabel, upcoming.bLabel] : waiting.slice(0, one ? 1 : 2),
      who = names.join(" et ");
    if (who) {
      events.push(
        {
          key: "warm",
          at: prepLeadMs(duration / 60) / 1000,
          message: who + ", échauffez-vous !",
          tone: "warmup",
          priority: 1,
        },
        {
          key: "prep",
          at: 60,
          message: who + ", préparez-vous !",
          tone: "warmup",
          priority: 2,
        },
      );
      if (one && waiting[1])
        events.push({
          key: "following",
          at: 60,
          message: waiting[1] + ", préparez-vous pour la suite !",
          tone: "warmup",
          priority: 1,
        });
    }
  } else if (preparation && (s.mode === "cup" || s.mode === "survie")) {
    const upcoming = nextMatchInfo(s);
    if (upcoming?.certain) {
      const who = `${upcoming.aLabel} et ${upcoming.bLabel}`;
      events.push({ key: "warm", at: prepLeadMs(duration / 60) / 1000, message: `${who}, échauffez-vous !`, tone: "warmup", priority: 1 });
      events.push({ key: "prep", at: 60, message: `${who}, préparez-vous !`, tone: "warmup", priority: 2 });
    }
  }
  return events;
}
