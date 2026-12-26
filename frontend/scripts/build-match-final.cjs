// REC-002: edit the approved, local sports buzzer; do not replace its identity.
// Three 300 ms bursts with 140 ms gaps. Short fades avoid clicks at each cut.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '../assets/sounds');
const source = fs.readFileSync(path.join(dir, 'final.wav'));
if (source.toString('ascii', 36, 40) !== 'data' || source.readUInt16LE(20) !== 1 || source.readUInt16LE(34) !== 16) throw Error('Expected canonical PCM WAV');
const rate = source.readUInt32LE(24), channels = source.readUInt16LE(22), frameBytes = channels * 2;
const burst = Math.round(rate * .300), gap = Math.round(rate * .140), attack = Math.round(rate * .008), release = Math.round(rate * .035);
const frames = 3 * burst + 2 * gap;
const output = Buffer.alloc(44 + frames * frameBytes);
source.copy(output, 0, 0, 44);
output.writeUInt32LE(output.length - 8, 4);
output.writeUInt32LE(output.length - 44, 40);
for (let pulse = 0; pulse < 3; pulse++) {
  for (let frame = 0; frame < burst; frame++) {
    const gain = Math.min(1, frame / attack, (burst - 1 - frame) / release);
    for (let channel = 0; channel < channels; channel++) {
      const sample = source.readInt16LE(44 + frame * frameBytes + channel * 2);
      const index = 44 + (pulse * (burst + gap) + frame) * frameBytes + channel * 2;
      output.writeInt16LE(Math.round(sample * gain), index);
    }
  }
}
fs.writeFileSync(path.join(dir, 'match-final.wav'), output);
