import { soundAsset, soundPreviewContext, type SoundKey, type SoundPreference } from "../src/audio/sound-identity";
const builtin = (process as unknown as { getBuiltinModule: (id: string) => any }).getBuiltinModule;
const assert = builtin("assert/strict");
const fs = builtin("fs"), path = builtin("path"), crypto = builtin("crypto");
const root = path.join(path.dirname(process.argv[1]), "../assets/sounds");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "official-manifest.json"), "utf8"));
// Approved bytes are pinned independently of the editable manifest.
const approved: Record<string, string> = {
  "whistle.wav": "086cdf9bdfa95e276b83bdf98467005e547f40aecc29933bf1174f9ef1c9aecd",
  "final.wav": "086cdf9bdfa95e276b83bdf98467005e547f40aecc29933bf1174f9ef1c9aecd",
  "alert.wav": "c61ae5ccd68106e637d678bf54d1389dacd94c16b666f0fe300d184b919408cc",
  "gong.wav": "28a186bad50d6de17424d06eae43a70ce54dcea08eff0b1466d270d72a76cd16",
  "prep.wav": "213bddb0017dfacccb04ce97cebb0559846fe405ca89e7a7fcc54f8fd98374a0",
  "free-final.wav": "086cdf9bdfa95e276b83bdf98467005e547f40aecc29933bf1174f9ef1c9aecd",
  "confirmation.wav": "41a603d2ae46827f4d1436522fc4fa78e341b02d6b3185032bdaa1e4ec4534e6",
};
assert.deepEqual(manifest.outputs.map((o: {file: string}) => o.file).sort(), Object.keys(approved).sort());
for (const key of ["alert", "whistle", "final", "prep", "gong"] as SoundKey[]) {
  assert.equal(soundAsset(key), key, "Saved preference keys retain their selected resource");
  for (const context of ["periodEnd", "freeTransition", "freeEnd"] as const) {
    if (key !== "gong" && key !== "final") assert.equal(soundAsset(key, context), key);
  }
}
assert.equal(soundAsset("gong", "periodEnd"), "final", "Historical period preference uses the buzzer, not the team chime");
assert.equal(soundAsset("gong", "freeTransition"), "final");
assert.equal(soundAsset("final", "freeEnd"), "free-final");
assert.equal(soundAsset("gong", "freeEnd"), "gong");
assert.equal(soundAsset("final", "periodEnd"), "final");
assert.equal(soundAsset("final", "matchEnd"), "match-final");
assert.equal(soundAsset("whistle", "matchEnd"), "match-final");
for (const key of ["gong", "prep", "alert"] as const) assert.equal(soundAsset(key, "matchEnd"), key);
for (const output of manifest.outputs) {
  const bytes = fs.readFileSync(path.join(root, output.file));
  assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), output.sha256);
  assert.equal(output.sha256, approved[output.file]);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
  assert.equal(bytes.readUInt16LE(20), 1); // PCM, compatible WAV on web/iOS/Android
  assert.equal(bytes.readUInt16LE(22), 2);
  assert.equal(bytes.readUInt32LE(24), 44100);
  assert.equal(bytes.readUInt16LE(34), 16);
  assert.equal((bytes.length - 44) / 176400, output.seconds);
  assert.ok(output.validatedPack && output.validatedMember);
  assert.ok(output.seconds > 0 && output.seconds <= 4);
  if (!output.retained) {
    let peak = 0;
    for (let offset = 44; offset < bytes.length; offset += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(offset)));
    const peakDbFS = 20 * Math.log10(peak / 32768);
    assert.ok(peakDbFS <= -0.99, `${output.file}: approved -1 dBFS ceiling`);
    assert.ok(Math.abs(peakDbFS - output.peakDbFS) < 0.02, `${output.file}: measured peak matches pack`);
  }
}
const buzzer = fs.readFileSync(path.join(root, "whistle.wav"));
const triple = fs.readFileSync(path.join(root, "match-final.wav"));
const rate = 44100, frameBytes = 4, burst = Math.round(rate * .300), gap = Math.round(rate * .140);
assert.equal(triple.length, 44 + (3 * burst + 2 * gap) * frameBytes);
const firstPulse = triple.subarray(44, 44 + burst * frameBytes);
assert(firstPulse.some((byte: number) => byte !== 0));
for (let i = 0; i < 3; i++) {
  const start = 44 + i * (burst + gap) * frameBytes;
  assert.deepEqual(triple.subarray(start, start + burst * frameBytes), firstPulse);
  if (i < 2) assert(triple.subarray(start + burst * frameBytes, start + (burst + gap) * frameBytes).every((byte: number) => byte === 0));
}
assert.deepEqual(fs.readFileSync(path.join(root, "final.wav")), buzzer, "Start and end use the exact same approved buzzer");
assert.deepEqual(fs.readFileSync(path.join(root, "free-final.wav")), buzzer, "Free timer uses the exact same approved buzzer");
assert.notDeepEqual(fs.readFileSync(path.join(root, "prep.wav")), buzzer, "Team call is a distinct signature");
const periodChoices = {whistle:"whistle",final:"final",alert:"alert",prep:"prep",gong:"final"};
for (const key of Object.keys(periodChoices) as SoundKey[]) {
  assert.equal(soundAsset(key, soundPreviewContext("periodSound")), periodChoices[key]);
  for (const preference of ["startSound", "goalSound", "minuteSound", "endSound", "warmupSound"] as SoundPreference[]) {
    const expected = preference === "endSound" && (key === "final" || key === "whistle") ? "match-final" : key;
    assert.equal(soundAsset(key, soundPreviewContext(preference)), expected, "Alternative saved selections remain effective in previews");
  }
}

async function testPlayer() {
  const req = builtin("module").createRequire(process.argv[1]);
  const Module = builtin("module");
  const created: any[] = [];
  (globalThis as any).__roundrTestModules = {
    "@/src/store/preferences": {getPreferences: () => ({volume:.8})},
    "expo-audio": {
      async setAudioModeAsync() {},
      createAudioPlayer(source: string) {
        const player = {source, volume:0, seeks:[] as number[], plays:0, async seekTo(n: number) {this.seeks.push(n);}, play() {this.plays++;}};
        created.push(player); return player;
      },
    },
  };
  Module._extensions[".wav"] = (module: any, filename: string) => {module.exports = filename;};
  const {playSound, SOUND_CATALOG, soundOptions} = req("../src/audio/sounds.ts");
  // Settings present one Buzzer but keep whichever compatible legacy key was saved.
  for (const event of ["startSound", "goalSound", "minuteSound", "periodSound", "endSound", "warmupSound"] as SoundPreference[]) {
    for (const selected of ["whistle", "final", "gong", "alert", "prep", "off"] as const) {
      const options = soundOptions(event, selected);
      assert.equal(options.filter((o: any) => o.label === "Buzzer sportif").length, 1);
      assert(options.some((o: any) => o.value === selected), "The saved selection remains represented");
      if (event === "periodSound" && selected === "gong") assert.equal(options.find((o: any) => o.value === "gong").label, "Buzzer sportif");
    }
  }
  await playSound("gong", soundPreviewContext("periodSound"));
  assert.equal(path.basename(created[0].source), "final.wav", "Period preview plays the real period buzzer");
  await playSound("gong", soundPreviewContext("minuteSound"));
  assert.equal(path.basename(created[1].source), "gong.wav", "Time alert plays the approved vibraphone");
  await playSound("alert", soundPreviewContext("periodSound"));
  assert.equal(path.basename(created[2].source), "alert.wav", "Custom period sound is not replaced");
  await playSound("final", "freeEnd");
  assert.equal(path.basename(created[3].source), "free-final.wav");
  await playSound("whistle", soundPreviewContext("startSound"));
  assert.equal(path.basename(created[4].source), "whistle.wav");
  await playSound("prep", soundPreviewContext("warmupSound"));
  assert.equal(path.basename(created[5].source), "prep.wav");
  await playSound("final", soundPreviewContext("endSound"));
  assert.equal(path.basename(created[6].source), "match-final.wav", "The match-end preview uses the three-pulse resource");
  assert(created.every(p => p.volume === .8 && p.plays === 1 && p.seeks[0] === 0));
  assert(!created.some(p => path.basename(p.source) === "confirmation.wav"), "E1 has no new trigger");
  for (const item of SOUND_CATALOG) {
    const entry = manifest.outputs.find((o: {file:string}) => o.file === item.key + ".wav");
    assert(Math.abs(item.duration - entry.seconds) < .001, "Catalog duration matches the actual WAV");
  }
  console.log("Seven approved WAV hashes, identical sports buzzers, peak ceilings, previews, alternatives and player calls passed");
}
testPlayer().catch(error => {console.error(error); process.exitCode = 1;});
