import { audioBufferToWavBlob } from "./wav";

export type GeneratorPreset =
  | "click"
  | "beat"
  | "soft-beat"
  | "bass"
  | "pad"
  | "arpeggio"
  | "guide";

export type GeneratorOptions = {
  preset: GeneratorPreset;
  bpm: number;
  bars: number;
  beatsPerBar: number;
  sampleRate?: number;
};

export const GENERATOR_PRESETS: {
  id: GeneratorPreset;
  name: string;
  description: string;
}[] = [
  {
    id: "click",
    name: "Click track",
    description: "Metrónomo limpio para grabar encima",
  },
  {
    id: "beat",
    name: "Beat clásico",
    description: "Kick, snare y hi-hat en 4/4",
  },
  {
    id: "soft-beat",
    name: "Beat suave",
    description: "Percusión ligera, estilo pop",
  },
  {
    id: "bass",
    name: "Bajo",
    description: "Línea de bajo en la tonalidad",
  },
  {
    id: "pad",
    name: "Pad suave",
    description: "Acorde atmosférico sostenido",
  },
  {
    id: "arpeggio",
    name: "Arpegio",
    description: "Notas suaves en secuencia",
  },
  {
    id: "guide",
    name: "Melodía guía",
    description: "Melodía simple para inspirarte",
  },
];

/** Render a generated musical loop to WAV + AudioBuffer. */
export async function generateTrack(opts: GeneratorOptions): Promise<{
  blob: Blob;
  buffer: AudioBuffer;
  duration: number;
  name: string;
}> {
  const sampleRate = opts.sampleRate ?? 48000;
  const bpm = Math.max(40, Math.min(240, opts.bpm));
  const bars = Math.max(1, Math.min(16, opts.bars));
  const beatsPerBar = Math.max(2, Math.min(7, opts.beatsPerBar));
  const beatSec = 60 / bpm;
  const duration = bars * beatsPerBar * beatSec;
  const length = Math.ceil(duration * sampleRate);
  const offline = new OfflineAudioContext(2, length, sampleRate);

  switch (opts.preset) {
    case "click":
      renderClick(offline, bpm, bars, beatsPerBar);
      break;
    case "beat":
      renderBeat(offline, bpm, bars, beatsPerBar, false);
      break;
    case "soft-beat":
      renderBeat(offline, bpm, bars, beatsPerBar, true);
      break;
    case "bass":
      renderBass(offline, bpm, bars, beatsPerBar);
      break;
    case "pad":
      renderPad(offline, duration);
      break;
    case "arpeggio":
      renderArpeggio(offline, bpm, bars, beatsPerBar);
      break;
    case "guide":
      renderGuide(offline, bpm, bars, beatsPerBar);
      break;
  }

  const buffer = await offline.startRendering();
  // Soft fade edges to avoid clicks
  fadeEdges(buffer, 0.01);
  const blob = await audioBufferToWavBlob(buffer);
  const meta = GENERATOR_PRESETS.find((p) => p.id === opts.preset);
  return {
    blob,
    buffer,
    duration: buffer.duration,
    name: meta?.name ?? "Generada",
  };
}

function fadeEdges(buffer: AudioBuffer, sec: number) {
  const n = Math.floor(sec * buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < n && i < data.length; i++) {
      data[i]! *= i / n;
    }
    for (let i = 0; i < n && i < data.length; i++) {
      const idx = data.length - 1 - i;
      data[idx]! *= i / n;
    }
  }
}

function renderClick(
  ctx: OfflineAudioContext,
  bpm: number,
  bars: number,
  beatsPerBar: number,
) {
  const beatSec = 60 / bpm;
  const total = bars * beatsPerBar;
  for (let i = 0; i < total; i++) {
    const t = i * beatSec;
    const accent = i % beatsPerBar === 0;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = accent ? 1320 : 990;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(accent ? 0.35 : 0.18, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }
}

function renderBeat(
  ctx: OfflineAudioContext,
  bpm: number,
  bars: number,
  beatsPerBar: number,
  soft: boolean,
) {
  const beatSec = 60 / bpm;
  const total = bars * beatsPerBar;
  for (let i = 0; i < total; i++) {
    const t = i * beatSec;
    const beatInBar = i % beatsPerBar;
    // kick on 1 and 3 (or every beat soft)
    if (beatInBar === 0 || beatInBar === 2 || (soft && beatInBar === 0)) {
      synthKick(ctx, t, soft ? 0.35 : 0.55);
    }
    // snare on 2 and 4
    if (beatInBar === 1 || beatInBar === 3) {
      synthSnare(ctx, t, soft ? 0.22 : 0.4);
    }
    // hats every half beat
    synthHat(ctx, t, soft ? 0.08 : 0.12);
    synthHat(ctx, t + beatSec * 0.5, soft ? 0.05 : 0.08);
  }
}

function synthKick(ctx: OfflineAudioContext, t: number, gain: number) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(140, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.3);
}

function synthSnare(ctx: OfflineAudioContext, t: number, gain: number) {
  const noise = whiteNoise(ctx, 0.18);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1800;
  bp.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
  src.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  src.start(t);
  src.stop(t + 0.18);

  const tone = ctx.createOscillator();
  const tg = ctx.createGain();
  tone.type = "triangle";
  tone.frequency.value = 200;
  tg.gain.setValueAtTime(gain * 0.35, t);
  tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  tone.connect(tg);
  tg.connect(ctx.destination);
  tone.start(t);
  tone.stop(t + 0.1);
}

function synthHat(ctx: OfflineAudioContext, t: number, gain: number) {
  const noise = whiteNoise(ctx, 0.05);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  src.connect(hp);
  hp.connect(g);
  g.connect(ctx.destination);
  src.start(t);
  src.stop(t + 0.05);
}

function whiteNoise(ctx: OfflineAudioContext, seconds: number): AudioBuffer {
  const len = Math.max(1, Math.floor(seconds * ctx.sampleRate));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// C minor-ish soft palette: C3 D#3 F3 G3 A#3 C4
const SCALE = [130.81, 155.56, 174.61, 196.0, 233.08, 261.63, 311.13, 349.23];

function renderBass(
  ctx: OfflineAudioContext,
  bpm: number,
  bars: number,
  beatsPerBar: number,
) {
  const beatSec = 60 / bpm;
  const pattern = [0, 0, 3, 2, 0, 4, 3, 0]; // scale degrees
  const total = bars * beatsPerBar;
  for (let i = 0; i < total; i++) {
    const t = i * beatSec;
    const note = SCALE[pattern[i % pattern.length]!]! / 2;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 420;
    osc.type = "sawtooth";
    osc.frequency.value = note;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + beatSec * 0.85);
    osc.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + beatSec * 0.9);
  }
}

function renderPad(ctx: OfflineAudioContext, duration: number) {
  const chord = [SCALE[0]!, SCALE[2]!, SCALE[4]!, SCALE[5]!];
  for (const freq of chord) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, 0);
    g.gain.linearRampToValueAtTime(0.08, 0.8);
    g.gain.setValueAtTime(0.08, Math.max(0.9, duration - 0.8));
    g.gain.linearRampToValueAtTime(0.0001, duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(0);
    osc.stop(duration);
  }
}

function renderArpeggio(
  ctx: OfflineAudioContext,
  bpm: number,
  bars: number,
  beatsPerBar: number,
) {
  const step = 60 / bpm / 2; // 8ths
  const seq = [0, 2, 4, 5, 4, 2, 0, 3];
  const steps = bars * beatsPerBar * 2;
  for (let i = 0; i < steps; i++) {
    const t = i * step;
    const freq = SCALE[seq[i % seq.length]!]!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq * 2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.9);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + step);
  }
}

function renderGuide(
  ctx: OfflineAudioContext,
  bpm: number,
  bars: number,
  beatsPerBar: number,
) {
  const beatSec = 60 / bpm;
  // Simple motif
  const notes = [5, 4, 3, 2, 3, 4, 5, 5, 4, 3, 2, 0, 2, 3, 4, 5];
  const total = bars * beatsPerBar;
  for (let i = 0; i < total; i++) {
    const t = i * beatSec;
    const freq = SCALE[notes[i % notes.length]!]! * 2;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + beatSec * 0.75);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + beatSec * 0.8);
  }
}
