import * as S from "../src/domain/session";
import { createFreeTimer, startFree, type FreeTimerConfig } from "../src/domain/free-timer";
import { lovableConfigTeams, lovableLaunchDefaults } from "../src/features/lovable-config-state";
import { tournamentDefaults, tournamentTeams } from "../src/features/tournament-config-state";
import { createTournamentSession } from "../src/domain/tournament-presentation";
import { classicTotalMinutes, canEditReadyMatch, canEditReadyFree, freeReadyRows, matchReadyRows, showClockCents, startSoundEnabled } from "../src/features/ready-presentation";

const builtin = (process as unknown as { getBuiltinModule: (id: string) => any }).getBuiltinModule;
const assert = builtin("assert/strict"), fs = builtin("fs"), path = builtin("path");
const root = path.join(path.dirname(process.argv[1]), "..");
const source = (file: string): string => fs.readFileSync(path.join(root, file), "utf8");
const now = 1700000000000;

// Displayed duration includes the configured pause without mutating match time.
assert.equal(classicTotalMinutes({ totalMin: 30, periods: 2, breakMin: 5 }), 35);
assert.equal(classicTotalMinutes({ totalMin: 30, periods: 1, breakMin: 5 }), 30);
const defaults = lovableLaunchDefaults("classique");
if (defaults.mode !== "classique") throw Error("Classic defaults");
function prepare(s: ReturnType<typeof S.createSession>) { return S.launchNext({ ...s, live: null, matches: s.matches.map(m => ({ ...m, status: m.status === "live" ? "scheduled" as const : m.status })) }, now); }
const classic = prepare(S.createSession({ ...defaults, totalMin: 30, periods: 2, breakMin: 5, score: true, additional: false }, lovableConfigTeams("classique", 2), now));
const raw = JSON.stringify(classic);
assert.equal(matchReadyRows(classic).find(([key]) => key === "Durée totale")?.[1], "35 min (pause incluse)");
assert.equal(JSON.stringify(classic), raw);
assert.equal(classic.live?.chrono.runningSince, null);
assert(canEditReadyMatch(classic));
assert(!canEditReadyMatch(S.startReady(classic, now)));
assert(!canEditReadyMatch({ ...classic, matches: classic.matches.map(match => ({ ...match, status: "finished" })) }));
const maracana = prepare(S.createSession(lovableLaunchDefaults("maracana"), lovableConfigTeams("maracana", 5), now));
assert(canEditReadyMatch(maracana));
assert(matchReadyRows(maracana).some(([key]) => key === "Temps de jeu"));
for (const mode of ["cup", "survie"] as const) {
  const c = tournamentDefaults(mode);
  const prepared = S.launchNext(createTournamentSession(c, tournamentTeams(c.teamCount), now), now);
  assert(prepared.live?.stage === "ready", mode + ": opening the match is not starting it");
  assert(canEditReadyMatch(prepared));
  assert(matchReadyRows(prepared).some(([key]) => key === "Score"));
  assert(!canEditReadyMatch(S.startReady(prepared, now)));
}

// Free chrono: ready editing is tied to the exact session, not a restored/active one.
const config: FreeTimerConfig = { kind: "countdown", durationMs: 180000, endSignal: true, sounds: true, withTeams: false, display: "numeric" };
const timer = createFreeTimer(config), id = String(timer.createdAt), rawTimer = JSON.stringify(timer);
assert(canEditReadyFree(timer, id));
assert(!canEditReadyFree(timer, "stale"));
assert(!canEditReadyFree(startFree(timer, now), id));
assert(!canEditReadyFree(null, id));
assert(freeReadyRows(timer).some(([key, value]) => key === "Durée totale" && value.includes("3")));
assert.equal(JSON.stringify(timer), rawTimer);
for (const kind of ["match", "countdown", "interval"] as const) assert.equal(showClockCents(kind), false);
assert.equal(showClockCents("stopwatch"), true);
assert(startSoundEnabled(true, true, "whistle"));
assert(!startSoundEnabled(false, true, "whistle"));
assert(!startSoundEnabled(true, false, "whistle"));
assert(!startSoundEnabled(true, true, "off"));

// UI wiring: test the actual shared components, not only their pure helpers.
const cfg = source("src/components/lovable/configuration.tsx"), tournament = source("src/features/tournament-configuration.tsx"), freeCfg = source("src/features/lovable-free-config.tsx");
assert(cfg.indexOf('key="teams"') < cfg.indexOf('key="duration" mode='));
assert(tournament.indexOf('key="teams"') < tournament.indexOf('key="duration"'));
assert(freeCfg.indexOf('key="teams"') < freeCfg.indexOf('key="duration"'));
for (const text of [cfg, tournament, freeCfg]) assert.match(text, /<MoreOptions/);
assert.match(cfg, /classicTotalMinutes\(config\)/);
assert.match(cfg, /Préparer le match/);
assert.match(tournament, /Préparer la Cup/);
assert.match(freeCfg, /Préparer le chrono/);
const match = source("src/features/lovable-match.tsx"), free = source("src/features/lovable-free-live.tsx"), ui = source("src/components/lovable/match-ui.tsx"), giant = source("src/components/giant-chrono.tsx");
assert.match(match, /beforeKickoff=\{beforeKickoff\}/);
assert.match(ui, /scoreOn && !beforeKickoff \? <GoalControls/);
assert.match(free, /beforeKickoff=\{stage === "ready"\}/);
assert.match(free, /scoreOn && stage !== "ready" \? \([\s\S]*?<GoalControls/);
assert.match(ui, /width: 44,\s+minWidth: 44/);
assert.match(ui, /flex: 1,\s+minWidth: 52/);
assert.match(ui, /\+1 but/);
assert.match(ui, /<FullScreenButton onPress=\{onGiant\}/);
assert.match(free, /<FullScreenButton testID="free-giant-open"/);
for (const [component, id] of [[match,"match-notice-host"],[free,"free-notice-host"],[giant,"giant-notice-host"]]) {
  const line = component.split("\n").find(l => l.includes(id))!;
  assert(line && !line.includes('position: "absolute"'), id + " must never cover commands");
}
assert.match(match, /time=\{projection.main\}/);
assert.match(free, /showClockCents\(ft.config.kind\)/);
assert.match(ui, /<TimerDigits main=\{projection.main\} cents=""/);
const summary = source("src/components/lovable/ready-summary.tsx");
assert.match(summary, /startSoundEnabled\(prefs.sounds, sounds, prefs.startSound\)/);
assert.match(summary, /playSound\(prefs.startSound\)/);
assert.match(match, /<ReadySummary/);
assert.match(free, /<ReadySummary/);
assert.match(source("app/config/[mode].tsx"), /canEditReadyMatch\(getStoreState\(\).session!/);
assert.match(freeCfg, /canEditReadyFree\(getStoreState\(\).freeTimer, readyEditId\)/);
console.log("V Lot 3: ready guards, totals, all team-first configs, shared score/fullscreen, no cents except stopwatch, neutral home and non-overlapping notices");
