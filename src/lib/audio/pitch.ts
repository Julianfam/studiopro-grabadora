/** Autocorrelation pitch detect for monophonic input (tuner). */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
): { frequency: number; note: string; cents: number } | null {
  const size = buffer.length;
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buffer[i]! * buffer[i]!;
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return null;

  let r1 = 0;
  let r2 = size - 1;
  const thres = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]!) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]!) < thres) {
      r2 = size - i;
      break;
    }
  }

  const buf2 = buffer.slice(r1, r2);
  const c = new Float32Array(buf2.length).fill(0);
  for (let i = 0; i < buf2.length; i++) {
    for (let j = 0; j < buf2.length - i; j++) {
      c[i]! += buf2[j]! * buf2[j + i]!;
    }
  }

  let d = 0;
  while (d < c.length - 1 && c[d]! > c[d + 1]!) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < c.length; i++) {
    if (c[i]! > maxval) {
      maxval = c[i]!;
      maxpos = i;
    }
  }
  if (maxpos <= 0) return null;

  let T0 = maxpos;
  const x1 = c[T0 - 1] ?? 0;
  const x2 = c[T0] ?? 0;
  const x3 = c[T0 + 1] ?? 0;
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a) T0 = T0 - b / (2 * a);

  const frequency = sampleRate / T0;
  if (frequency < 40 || frequency > 2000) return null;

  const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2)) + 69;
  const noteRounded = Math.round(noteNum);
  const cents = Math.floor((noteNum - noteRounded) * 100);
  const noteNames = [
    "C",
    "C#",
    "D",
    "D#",
    "E",
    "F",
    "F#",
    "G",
    "G#",
    "A",
    "A#",
    "B",
  ];
  const note = noteNames[((noteRounded % 12) + 12) % 12]!;
  const octave = Math.floor(noteRounded / 12) - 1;

  return { frequency, note: `${note}${octave}`, cents };
}
