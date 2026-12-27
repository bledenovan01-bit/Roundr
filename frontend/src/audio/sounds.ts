// §9 / C19 — Audio local (WAV embarqués, aucune voix, aucun réseau).
// Coexistence avec la musique externe : mode "mixWithOthers", jamais de stop.
import { getPreferences } from "@/src/store/preferences";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";

import { soundAsset, soundPreviewContext, type SoundKey, type SoundAsset, type SoundContext, type SoundPreference } from "./sound-identity";
export type { SoundKey } from "./sound-identity";
export const SOUND_CATALOG: {key:SoundKey; title:string; role:string; duration:number}[] = [
  {key:"whistle",title:"Buzzer sportif — départ",role:"Coup d'envoi et reprise de période",duration:2.606643990929705},
  {key:"final",title:"Buzzer sportif — fin",role:"Fin de match, période, étape ou chrono libre",duration:2.606643990929705},
  {key:"alert",title:"Goal Horn prolongé",role:"But marqué",duration:2.037823129251701},
  {key:"prep",title:"Airplane Cabin Chime",role:"Échauffement et appel des équipes uniquement",duration:2.237256235827664},
  {key:"gong",title:"Vibraphone grave",role:"Alertes 1 minute et 30 secondes",duration:1.647301587301587},
];

const SOURCES: Record<SoundAsset, number> = {
  gong: require("../../assets/sounds/gong.wav"),
  alert: require("../../assets/sounds/alert.wav"),
  whistle: require("../../assets/sounds/whistle.wav"),
  final: require("../../assets/sounds/final.wav"),
  "match-final": require("../../assets/sounds/match-final.wav"),
  prep: require("../../assets/sounds/prep.wav"),
  "free-final": require("../../assets/sounds/free-final.wav"),
  // Selected E1 resource, reserved: no confirmation event exists in this base.
  confirmation: require("../../assets/sounds/confirmation.wav"),
};

/** Display each audible choice once, even though saved aliases stay valid.
 * If an existing selection uses an alias, retain its value (do not migrate it).
 */
export function soundOptions(preference: SoundPreference, selected: SoundKey | "off") {
  const choices = new Map<string, {value:SoundKey | "off"; label:string}>();
  choices.set("off", {value:"off", label:"Aucun son"});
  const preferredBuzzer = preference === "periodSound" || preference === "endSound" ? "final" : "whistle";
  for (const item of SOUND_CATALOG) {
    const asset = soundAsset(item.key, soundPreviewContext(preference));
    const buzzer = asset === "whistle" || asset === "final" || asset === "free-final" || asset === "match-final";
    const family = buzzer ? "buzzer" : asset;
    const existing = choices.get(family);
    if (!existing || item.key === selected || (buzzer && existing.value !== selected && item.key === preferredBuzzer)) {
      choices.set(family, {value:item.key, label:buzzer ? "Buzzer sportif" : item.title});
    }
  }
  return [...choices.values()];
}

const players: Partial<Record<SoundAsset, AudioPlayer>> = {};
let modeReady = false;

async function ensureMode() {
  if (modeReady) return;
  modeReady = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "mixWithOthers",
      shouldPlayInBackground: false,
    });
  } catch {
    // Web / plateforme sans réglage : lecture simple.
  }
}

export async function playSound(key: SoundKey, context?: SoundContext): Promise<void> {
  try {
    const asset = soundAsset(key, context);
    await ensureMode();
    let p = players[asset];
    if (!p) {
      p = createAudioPlayer(SOURCES[asset]);
      players[asset] = p;
    }
    p.volume = getPreferences().volume;
    await p.seekTo(0);
    p.play();
  } catch {
    // Jamais bloquant : le retour visuel reste disponible.
  }
}
