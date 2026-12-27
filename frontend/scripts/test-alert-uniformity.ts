import * as S from "../src/domain/session";
import { defaultConfig, defaultTeams } from "../src/domain/defaults";
import { prepLeadMs } from "../src/domain/preparation";
import { tournamentDefaults, tournamentTeams } from "../src/features/tournament-config-state";
import { createFreeTimer, defaultConfig as freeDefaults, advanceFree } from "../src/domain/free-timer";
import { freeCommand } from "../src/features/free-live-state";
import { matchAlertPlan } from "../src/notifications/end-alert-plan";
import type { AnyConfig } from "../src/domain/types";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const memory = new Map<string,string>();
const audio: string[] = [];
let vibrationCount = 0;
(globalThis as any).__roundrTestModules = {
  "@react-native-async-storage/async-storage": {
    async getAllKeys() { return [...memory.keys()]; }, async getItem(k: string) { return memory.get(k) ?? null; },
    async setItem(k: string,v:string) { memory.set(k,v); }, async removeItem(k:string) { memory.delete(k); },
  },
  react: { useSyncExternalStore() {} }, "react-native": { AppState: { currentState: "active" } }, "expo-keep-awake": {},
  "@/src/audio/sounds": { async playSound(sound:string, context?:string) { audio.push(context ? `${sound}:${context}` : sound); } },
  "@/src/haptics": { async selectionAsync() { vibrationCount++; } },
  "@/src/notifications/end-alerts": { syncEndAlerts() {} },
};
const store = require("../src/store/session-store") as typeof import("../src/store/session-store");
const prefs = require("../src/store/preferences") as typeof import("../src/store/preferences");
const free = require("../src/components/free-timer-runtime") as typeof import("../src/components/free-timer-runtime");
const originalNow = Date.now;
let now = 1_000_000;
Date.now = () => now;
const notice = () => store.getStoreState().notice;
const tick = (at:number) => { now = at; store.tick(); };
const start = (config:AnyConfig, teams = defaultTeams(config.mode, "teamCount" in config ? config.teamCount : 2)) => {
  assert(store.startSession(S.createSession(config,teams,now)));
  store.dispatchSession(S.startReady);
  audio.length = 0;
  return now;
};
async function main() {
  await store.loadStore();
  await prefs.setPreferences({ sounds:true, vibrations:true, preparation:true });
  // 1, 8: the actual UI uses a single banner component and passes the same cue
  // into both giant-clock instances, without switching the bottom dock.
  const src = (file:string) => fs.readFileSync(path.resolve(path.dirname(process.argv[1]),"../src",file),"utf8");
  const match = src("features/lovable-match.tsx"), freeUi = src("features/lovable-free-live.tsx"), giant = src("components/giant-chrono.tsx");
  assert.match(match,/match-notice-host[\s\S]*?<LiveNoticeBanner notice=\{notice\}/);
  assert.match(match,/<GiantChrono[\s\S]*?notice=\{notice\}/);
  assert.match(giant,/giant-notice-host[\s\S]*?<LiveNoticeBanner notice=\{notice\}/);
  assert.match(freeUi,/free-notice-host[\s\S]*?<LiveNoticeBanner notice=\{notice\}/);
  assert.match(freeUi,/free-giant-open[\s\S]*?<GiantChrono[\s\S]*?notice=\{notice\}/);
  assert(!freeUi.includes("noticeLayer"));

  // 2, 5, 6: Cup, Survie and Maracana cue at the same tick as sound.
  // Maracana 8 min uses 3 min (not a hardcoded 4 min), as does a known next match.
  for (const mode of ["cup","survie","maracana"] as const) {
    now += 1_000_000;
    const config = mode === "maracana" ? {...defaultConfig(mode),mode,matchMin:8,teamCount:3} as AnyConfig : {...tournamentDefaults(mode),matchMin:8,teamCount:8,draw:"manual"} as AnyConfig;
    const base = start(config, mode === "maracana" ? defaultTeams(mode,3) : tournamentTeams(8));
    const due = base + 480000 - prepLeadMs(8);
    tick(due-250); assert.equal(notice(),null); assert.deepEqual(audio,[]);
    tick(due); assert.match(notice()!.message,/échauffez-vous/); assert.deepEqual(audio,["prep"]);
    tick(due+250); assert.equal(audio.length,1);
    now = due+4500; store.dismissNotice(); audio.length = 0;
    tick(base+420000); assert.equal(notice()!.message,"Plus qu'1 minute !"); assert.deepEqual(audio,["gong"]);
    now += 4500; store.dismissNotice();
    assert.match(notice()!.message,/préparez-vous/); assert.deepEqual(audio,["gong","prep"]);
    if (mode !== "maracana") assert.match(notice()!.message,/ et /);
    now += 4500; store.dismissNotice(); assert.equal(notice(),null);
  }

  // 3, 4: a tied extended match emits minute, thirty seconds, then the end-of-period cue.
  now += 1_000_000;
  const extraBase = start({...defaultConfig("survie"),mode:"survie",teamCount:2,matchMin:2,drawRule:"extraThenShootout",extraMin:2} as AnyConfig);
  tick(extraBase + 120000); assert.equal(store.getStoreState().session!.live!.stage,"extra");
  now += 4500; store.dismissNotice(); audio.length = 0;
  tick(extraBase+180000); assert.match(notice()!.message,/1 minute/); assert.deepEqual(audio,["gong"]);
  now += 4500; store.dismissNotice();
  tick(extraBase+210000); assert.match(notice()!.message,/prolongation.*30 secondes/); assert.equal(audio.at(-1),"gong");
  now += 4500; store.dismissNotice();
  tick(extraBase+240000); assert.equal(store.getStoreState().session!.live!.stage,"shootout");
  assert.equal(notice()!.message,"Fin de la prolongation"); assert.equal(audio.at(-1),"gong:periodEnd");

  // 9: Cup's local switch suppresses audio (foreground and locked-screen plan), not the visual cue.
  now += 1_000_000;
  const cup = {...tournamentDefaults("cup"),matchMin:2,sounds:false} as AnyConfig;
  const cupBase = start(cup,tournamentTeams(8));
  assert.equal(matchAlertPlan(store.getStoreState().session,{ sounds:true,vibrations:true })!.sound,false);
  tick(cupBase+60000); assert.match(notice()!.message,/1 minute/); assert.deepEqual(audio,[]);
  assert.match(src("features/tournament-configuration.tsx"),/title="Sons \/ effets"/);

  // REC-002: a finished match selects its own context; the free timer and
  // period cue remain independent, and the same match never replays the cue.
  now += 1_000_000;
  const finishBase = start({...defaultConfig("classique"),mode:"classique",totalMin:2,periods:1,additional:false} as AnyConfig);
  tick(finishBase+120000);
  assert.equal(store.getStoreState().session!.live!.stage,"finished");
  assert.deepEqual(audio,["final:matchEnd"]);
  tick(finishBase+120250);
  assert.deepEqual(audio,["final:matchEnd"]);

  // 7: countdown alerts play the configured minute sound once and share the visual cue.
  now += 1_000_000; audio.length = 0;
  const ready = createFreeTimer({...freeDefaults("countdown"),durationMs:120000} as any);
  const running = freeCommand(ready,"toggle",now);
  free.updateFreeNotice(running,now); free.updateFreeTransition(ready,running,now);
  assert.deepEqual(audio,["whistle"]);
  free.updateFreeNotice(running,now+60000); assert.equal(free.getFreeNotice()!.message,"Plus qu'1 minute !"); assert.equal(audio.at(-1),"gong");
  free.updateFreeNotice(running,now+60250); assert.equal(audio.length,2);
  free.updateFreeNotice(running,now+90000); assert.match(free.getFreeNotice()!.message,/30 secondes/); assert.equal(audio.length,3);
  const ended = advanceFree(running,now+120000);
  free.updateFreeNotice(ended,now+120000); free.updateFreeTransition(running,ended,now+120000);
  assert.equal(free.getFreeNotice()!.message,"Chrono terminé !"); assert.equal(audio.at(-1),"final:freeEnd");
  const vibrations = vibrationCount;
  await prefs.setPreferences({ sounds:false,vibrations:false });
  audio.length=0; free.updateFreeNotice({...running,createdAt:running.createdAt+1},now+60000);
  assert(free.getFreeNotice()); assert.equal(audio.length,0); assert.equal(vibrationCount,vibrations);
  await store.flushStorage();
  console.log("V Lot 1: synchronized banners/audio, 1 min then teams, Cup/Survie/Maracana, overtime, free full screen, local/global mute and vibration");
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(() => { Date.now = originalNow; });
