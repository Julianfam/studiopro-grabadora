import { detectPitch } from "./pitch";
import { audioBufferToWavBlob, blobToAudioBuffer } from "./wav";

export type LevelSnapshot = {
  peak: number;
  rms: number;
  /** 0..1 normalized meter */
  level: number;
};

export type PitchSnapshot = {
  frequency: number;
  note: string;
  cents: number;
} | null;

type EngineCallbacks = {
  onLevel?: (input: LevelSnapshot, output: LevelSnapshot) => void;
  onPitch?: (pitch: PitchSnapshot) => void;
  onWaveform?: (samples: Float32Array) => void;
  onRecordProgress?: (seconds: number) => void;
  onPlayProgress?: (seconds: number) => void;
  onPlayEnded?: () => void;
  onCountInTick?: (remaining: number) => void;
  onMetronomeTick?: (beat: number) => void;
};

/**
 * Mobile-first audio engine: mic capture, multi-track playback, metronome,
 * levels, pitch, and MediaRecorder capture with overdub monitoring.
 */
export class StudioEngine {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private inputGain: GainNode | null = null;
  private inputAnalyser: AnalyserNode | null = null;
  private outputAnalyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private monitorGain: GainNode | null = null;
  private recorderDest: MediaStreamAudioDestinationNode | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordChunks: Blob[] = [];
  private recordStartMs = 0;
  private meterRaf = 0;
  private playRaf = 0;
  private recordRaf = 0;
  private playSources: AudioBufferSourceNode[] = [];
  private playStartCtxTime = 0;
  private playOffset = 0;
  private playing = false;
  private recording = false;
  private metronomeOn = false;
  private bpm = 120;
  private beatsPerBar = 4;
  private nextClickTime = 0;
  private beatCount = 0;
  private clickTimer: number | null = null;
  private playEndTimer: number | null = null;
  private callbacks: EngineCallbacks = {};
  private waveBuf = new Float32Array(0);
  private pitchBuf = new Float32Array(0);
  private levelHistory: number[] = [];

  setCallbacks(cb: EngineCallbacks) {
    this.callbacks = cb;
  }

  get audioContext() {
    return this.ctx;
  }

  get isRecording() {
    return this.recording;
  }

  get isPlaying() {
    return this.playing;
  }

  async init(): Promise<void> {
    if (this.ctx) {
      if (this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    this.ctx = new Ctx({ latencyHint: "interactive", sampleRate: 48000 });

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 1;
    this.outputAnalyser = this.ctx.createAnalyser();
    this.outputAnalyser.fftSize = 2048;
    this.outputAnalyser.smoothingTimeConstant = 0.7;
    this.masterGain.connect(this.outputAnalyser);
    this.outputAnalyser.connect(this.ctx.destination);

    this.monitorGain = this.ctx.createGain();
    this.monitorGain.gain.value = 0;
    this.monitorGain.connect(this.masterGain);

    this.inputGain = this.ctx.createGain();
    this.inputGain.gain.value = 1;
    this.inputAnalyser = this.ctx.createAnalyser();
    this.inputAnalyser.fftSize = 2048;
    this.inputAnalyser.smoothingTimeConstant = 0.65;
    this.inputGain.connect(this.inputAnalyser);
    this.inputGain.connect(this.monitorGain);

    this.recorderDest = this.ctx.createMediaStreamDestination();
    this.inputGain.connect(this.recorderDest);

    this.waveBuf = new Float32Array(this.inputAnalyser.fftSize);
    this.pitchBuf = new Float32Array(this.inputAnalyser.fftSize);

    this.startMeterLoop();
  }

  async requestMic(deviceId?: string): Promise<void> {
    await this.init();
    if (!this.ctx || !this.inputGain) throw new Error("Audio no inicializado");

    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.micSource?.disconnect();
      this.micSource = null;
    }

    const constraints: MediaStreamConstraints = {
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
        sampleRate: 48000,
      },
      video: false,
    };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    }

    this.micSource = this.ctx.createMediaStreamSource(this.stream);
    this.micSource.connect(this.inputGain);
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  async listInputs(): Promise<MediaDeviceInfo[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === "audioinput");
  }

  setMonitor(enabled: boolean, gain = 0.6) {
    if (this.monitorGain) {
      this.monitorGain.gain.value = enabled ? gain : 0;
    }
  }

  setInputGain(value: number) {
    if (this.inputGain) this.inputGain.gain.value = value;
  }

  setMasterGain(value: number) {
    if (this.masterGain) this.masterGain.gain.value = value;
  }

  setBpm(bpm: number) {
    this.bpm = Math.max(40, Math.min(240, bpm));
  }

  setBeatsPerBar(n: number) {
    this.beatsPerBar = Math.max(1, Math.min(12, n));
  }

  setMetronome(on: boolean) {
    this.metronomeOn = on;
    if (on) this.scheduleMetronome();
    else this.stopMetronomeScheduler();
  }

  private scheduleMetronome() {
    if (!this.ctx) return;
    this.stopMetronomeScheduler();
    this.nextClickTime = this.ctx.currentTime + 0.05;
    this.beatCount = 0;
    const tick = () => {
      if (!this.ctx || !this.metronomeOn) return;
      const now = this.ctx.currentTime;
      while (this.nextClickTime < now + 0.12) {
        this.playClick(
          this.nextClickTime,
          this.beatCount % this.beatsPerBar === 0,
        );
        this.callbacks.onMetronomeTick?.(this.beatCount % this.beatsPerBar);
        this.beatCount++;
        this.nextClickTime += 60 / this.bpm;
      }
      this.clickTimer = window.setTimeout(tick, 25);
    };
    tick();
  }

  private stopMetronomeScheduler() {
    if (this.clickTimer != null) {
      clearTimeout(this.clickTimer);
      this.clickTimer = null;
    }
  }

  private playClick(when: number, accent: boolean) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.value = accent ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(accent ? 0.22 : 0.12, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.07);
  }

  async countIn(bars = 1): Promise<void> {
    await this.init();
    if (!this.ctx) return;
    const beats = bars * this.beatsPerBar;
    const interval = 60 / this.bpm;
    for (let i = 0; i < beats; i++) {
      const remaining = beats - i;
      this.callbacks.onCountInTick?.(remaining);
      this.playClick(this.ctx.currentTime + 0.02, i % this.beatsPerBar === 0);
      await sleep(interval * 1000);
    }
    this.callbacks.onCountInTick?.(0);
  }

  private pickMimeType(): string {
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ];
    for (const t of candidates) {
      if (
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported(t)
      ) {
        return t;
      }
    }
    return "";
  }

  async startRecording(): Promise<void> {
    await this.init();
    if (!this.stream || !this.recorderDest) {
      await this.requestMic();
    }
    if (!this.recorderDest) throw new Error("Sin destino de grabación");

    this.recordChunks = [];
    const mime = this.pickMimeType();
    const stream = this.recorderDest.stream;
    this.mediaRecorder = mime
      ? new MediaRecorder(stream, {
          mimeType: mime,
          audioBitsPerSecond: 256000,
        })
      : new MediaRecorder(stream);

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.recordChunks.push(e.data);
    };

    this.mediaRecorder.start(100);
    this.recording = true;
    this.recordStartMs = performance.now();
    this.pumpRecordProgress();

    if (this.metronomeOn) this.scheduleMetronome();
  }

  private pumpRecordProgress() {
    cancelAnimationFrame(this.recordRaf);
    const step = () => {
      if (!this.recording) return;
      const sec = (performance.now() - this.recordStartMs) / 1000;
      this.callbacks.onRecordProgress?.(sec);
      this.recordRaf = requestAnimationFrame(step);
    };
    this.recordRaf = requestAnimationFrame(step);
  }

  async stopRecording(): Promise<{
    blob: Blob;
    duration: number;
    mimeType: string;
  }> {
    if (!this.mediaRecorder || !this.recording) {
      throw new Error("No hay grabación activa");
    }
    const duration = (performance.now() - this.recordStartMs) / 1000;
    const recorder = this.mediaRecorder;
    const blob = await new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const type = recorder.mimeType || "audio/webm";
        resolve(new Blob(this.recordChunks, { type }));
      };
      recorder.onerror = () => reject(new Error("Error al grabar"));
      recorder.stop();
    });
    this.recording = false;
    cancelAnimationFrame(this.recordRaf);
    this.mediaRecorder = null;
    return { blob, duration, mimeType: blob.type };
  }

  async decodeBlob(blob: Blob): Promise<AudioBuffer> {
    await this.init();
    if (!this.ctx) throw new Error("Sin contexto de audio");
    return blobToAudioBuffer(blob, this.ctx);
  }

  async exportWav(blob: Blob): Promise<Blob> {
    const buf = await this.decodeBlob(blob);
    return audioBufferToWavBlob(buf);
  }

  stopPlayback() {
    for (const s of this.playSources) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
      s.disconnect();
    }
    this.playSources = [];
    this.playing = false;
    cancelAnimationFrame(this.playRaf);
    if (this.playEndTimer != null) {
      clearTimeout(this.playEndTimer);
      this.playEndTimer = null;
    }
  }

  playTracks(
    tracks: {
      buffer: AudioBuffer;
      gain: number;
      muted: boolean;
      solo?: boolean;
    }[],
    offsetSeconds = 0,
  ) {
    if (!this.ctx || !this.masterGain) return;
    this.stopPlayback();
    const anySolo = tracks.some((t) => t.solo);
    const now = this.ctx.currentTime + 0.02;
    this.playStartCtxTime = now;
    this.playOffset = offsetSeconds;
    this.playing = true;

    let maxDur = 0;
    for (const t of tracks) {
      if (t.muted) continue;
      if (anySolo && !t.solo) continue;
      maxDur = Math.max(maxDur, t.buffer.duration);
      const src = this.ctx.createBufferSource();
      src.buffer = t.buffer;
      const g = this.ctx.createGain();
      g.gain.value = t.gain;
      src.connect(g);
      g.connect(this.masterGain);
      const startOff = Math.min(offsetSeconds, t.buffer.duration);
      try {
        src.start(now, startOff);
      } catch {
        /* ignore */
      }
      this.playSources.push(src);
    }

    const remaining = Math.max(0, maxDur - offsetSeconds);
    this.playEndTimer = window.setTimeout(() => {
      if (this.playing) {
        this.playing = false;
        cancelAnimationFrame(this.playRaf);
        this.callbacks.onPlayEnded?.();
      }
    }, remaining * 1000 + 30);

    const progress = () => {
      if (!this.playing || !this.ctx) return;
      const t =
        this.playOffset + (this.ctx.currentTime - this.playStartCtxTime);
      this.callbacks.onPlayProgress?.(t);
      this.playRaf = requestAnimationFrame(progress);
    };
    this.playRaf = requestAnimationFrame(progress);

    if (this.metronomeOn) this.scheduleMetronome();
  }

  getPlayhead(): number {
    if (!this.playing || !this.ctx) return this.playOffset;
    return this.playOffset + (this.ctx.currentTime - this.playStartCtxTime);
  }

  private startMeterLoop() {
    const loop = () => {
      this.rafMeters();
      this.meterRaf = requestAnimationFrame(loop);
    };
    this.meterRaf = requestAnimationFrame(loop);
  }

  private rafMeters() {
    const input = this.readAnalyser(this.inputAnalyser);
    const output = this.readAnalyser(this.outputAnalyser);
    if (input) this.callbacks.onLevel?.(input, output ?? input);

    if (this.inputAnalyser) {
      this.inputAnalyser.getFloatTimeDomainData(this.waveBuf);
      const out = new Float32Array(128);
      const step = Math.max(1, Math.floor(this.waveBuf.length / 128));
      for (let i = 0; i < 128; i++) {
        let peak = 0;
        for (let j = 0; j < step; j++) {
          const v = Math.abs(this.waveBuf[i * step + j] ?? 0);
          if (v > peak) peak = v;
        }
        out[i] = peak;
      }
      this.callbacks.onWaveform?.(out);

      this.inputAnalyser.getFloatTimeDomainData(this.pitchBuf);
      if (this.ctx) {
        const pitch = detectPitch(this.pitchBuf, this.ctx.sampleRate);
        this.callbacks.onPitch?.(pitch);
      }
    }
  }

  private readAnalyser(analyser: AnalyserNode | null): LevelSnapshot | null {
    if (!analyser) return null;
    const data = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    let sum = 0;
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] ?? 0;
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / data.length);
    const raw = Math.min(1, peak * 1.4);
    this.levelHistory.push(raw);
    if (this.levelHistory.length > 4) this.levelHistory.shift();
    const level =
      this.levelHistory.reduce((a, b) => a + b, 0) / this.levelHistory.length;
    return { peak, rms, level };
  }

  dispose() {
    this.stopPlayback();
    this.stopMetronomeScheduler();
    cancelAnimationFrame(this.meterRaf);
    cancelAnimationFrame(this.playRaf);
    cancelAnimationFrame(this.recordRaf);
    if (this.recording && this.mediaRecorder) {
      try {
        this.mediaRecorder.stop();
      } catch {
        /* ignore */
      }
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close();
    this.ctx = null;
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export const studioEngine = new StudioEngine();
