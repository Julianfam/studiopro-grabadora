import { create } from "zustand";
import { toast } from "sonner";
import {
  studioEngine,
  type LevelSnapshot,
  type PitchSnapshot,
} from "@/lib/audio/engine";
import { mixTracksToWav } from "@/lib/audio/wav";
import {
  generateTrack as renderGenerated,
  type GeneratorPreset,
} from "@/lib/audio/generate";
import { saveAudioSmart } from "@/lib/download";
import { uid } from "@/lib/utils";

export type Track = {
  id: string;
  name: string;
  blob: Blob;
  buffer: AudioBuffer | null;
  duration: number;
  gain: number;
  muted: boolean;
  solo: boolean;
  color: string;
  createdAt: number;
  generated?: boolean;
};

export type StudioTab =
  | "estudio"
  | "pistas"
  | "generar"
  | "afinador"
  | "ajustes";

type StudioState = {
  ready: boolean;
  micReady: boolean;
  permissionError: string | null;
  sessionName: string;
  tracks: Track[];
  selectedTrackId: string | null;
  recording: boolean;
  playing: boolean;
  recordTime: number;
  playhead: number;
  countInRemaining: number;
  bpm: number;
  beatsPerBar: number;
  metronome: boolean;
  countInBars: number;
  monitor: boolean;
  inputGain: number;
  masterGain: number;
  inputLevel: LevelSnapshot;
  outputLevel: LevelSnapshot;
  waveform: Float32Array;
  pitch: PitchSnapshot;
  tab: StudioTab;
  devices: MediaDeviceInfo[];
  selectedDeviceId: string;
  beatFlash: number;
  exporting: boolean;
  generating: boolean;

  init: () => Promise<void>;
  refreshDevices: () => Promise<void>;
  selectDevice: (id: string) => Promise<void>;
  setSessionName: (name: string) => void;
  setTab: (tab: StudioTab) => void;
  setBpm: (bpm: number) => void;
  setBeatsPerBar: (n: number) => void;
  setMetronome: (on: boolean) => void;
  setCountInBars: (n: number) => void;
  setMonitor: (on: boolean) => void;
  setInputGain: (v: number) => void;
  setMasterGain: (v: number) => void;
  toggleRecord: () => Promise<void>;
  togglePlay: () => void;
  stopAll: () => void;
  selectTrack: (id: string | null) => void;
  renameTrack: (id: string, name: string) => void;
  setTrackGain: (id: string, gain: number) => void;
  toggleMute: (id: string) => void;
  toggleSolo: (id: string) => void;
  deleteTrack: (id: string) => void;
  downloadTrack: (id: string) => Promise<void>;
  downloadMix: () => Promise<void>;
  shareTrack: (id: string) => Promise<void>;
  generateTrack: (opts: {
    preset: GeneratorPreset;
    bars: number;
    bpm: number;
    beatsPerBar: number;
  }) => Promise<boolean>;
  clearSession: () => void;
};

const TRACK_COLORS = [
  "#e8a4b8",
  "#c9b0d4",
  "#f0b7a4",
  "#a8c5d4",
  "#d4a5c9",
  "#b8d4c8",
  "#f2c4d0",
  "#c4b0e0",
];

const zeroLevel: LevelSnapshot = { peak: 0, rms: 0, level: 0 };

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(
      () => reject(new Error(`${label} (tiempo agotado)`)),
      ms,
    );
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

function nextColor(tracks: Track[]) {
  return TRACK_COLORS[tracks.length % TRACK_COLORS.length]!;
}

export const useStudio = create<StudioState>((set, get) => {
  const wireEngine = () => {
    studioEngine.setCallbacks({
      onLevel: (input, output) =>
        set({ inputLevel: input, outputLevel: output }),
      onWaveform: (waveform) => set({ waveform }),
      onPitch: (pitch) => set({ pitch }),
      onRecordProgress: (recordTime) => set({ recordTime }),
      onPlayProgress: (playhead) => set({ playhead }),
      onPlayEnded: () => set({ playing: false, playhead: 0 }),
      onCountInTick: (countInRemaining) => set({ countInRemaining }),
      onMetronomeTick: (beat) => set({ beatFlash: beat }),
    });
  };

  const pushTrack = (partial: Omit<Track, "id" | "color" | "createdAt">) => {
    const state = get();
    const track: Track = {
      ...partial,
      id: uid("trk"),
      color: nextColor(state.tracks),
      createdAt: Date.now(),
    };
    set({
      tracks: [...state.tracks, track],
      selectedTrackId: track.id,
    });
    return track;
  };

  return {
    ready: false,
    micReady: false,
    permissionError: null,
    sessionName: "Sesión " + new Date().toLocaleDateString("es-CO", {
      day: "numeric",
      month: "short",
    }),
    tracks: [],
    selectedTrackId: null,
    recording: false,
    playing: false,
    recordTime: 0,
    playhead: 0,
    countInRemaining: 0,
    bpm: 100,
    beatsPerBar: 4,
    metronome: true,
    countInBars: 1,
    monitor: false,
    inputGain: 1,
    masterGain: 1,
    inputLevel: zeroLevel,
    outputLevel: zeroLevel,
    waveform: new Float32Array(128),
    pitch: null,
    tab: "estudio",
    devices: [],
    selectedDeviceId: "",
    beatFlash: 0,
    exporting: false,
    generating: false,

    init: async () => {
      wireEngine();
      try {
        await withTimeout(studioEngine.init(), 8000, "AudioContext");
        await withTimeout(studioEngine.requestMic(), 12000, "Micrófono");
        studioEngine.setBpm(get().bpm);
        studioEngine.setBeatsPerBar(get().beatsPerBar);
        studioEngine.setMetronome(get().metronome);
        studioEngine.setMonitor(get().monitor);
        studioEngine.setInputGain(get().inputGain);
        studioEngine.setMasterGain(get().masterGain);
        const devices = await studioEngine.listInputs();
        set({
          ready: true,
          micReady: true,
          permissionError: null,
          devices,
          selectedDeviceId: devices[0]?.deviceId ?? "",
        });
      } catch (e) {
        const msg =
          e instanceof Error
            ? e.message
            : "No se pudo acceder al micrófono";
        const denied =
          /Permission|NotAllowed|denied|NotFound|tiempo agotado/i.test(msg);
        set({
          ready: true,
          micReady: false,
          permissionError: denied
            ? "Permiso de micrófono necesario. Toca «Activar micrófono» y acepta el acceso."
            : msg,
        });
        try {
          await studioEngine.init();
        } catch {
          /* ignore */
        }
      }
    },

    refreshDevices: async () => {
      const devices = await studioEngine.listInputs();
      set({ devices });
    },

    selectDevice: async (id) => {
      set({ selectedDeviceId: id });
      try {
        await withTimeout(
          studioEngine.requestMic(id || undefined),
          10000,
          "Micrófono",
        );
        set({ micReady: true, permissionError: null });
      } catch (e) {
        set({
          micReady: false,
          permissionError:
            e instanceof Error ? e.message : "Error al cambiar de entrada",
        });
      }
    },

    setSessionName: (sessionName) => set({ sessionName }),
    setTab: (tab) => set({ tab }),

    setBpm: (bpm) => {
      const v = Math.round(Math.max(40, Math.min(240, bpm)));
      studioEngine.setBpm(v);
      set({ bpm: v });
    },

    setBeatsPerBar: (n) => {
      studioEngine.setBeatsPerBar(n);
      set({ beatsPerBar: n });
    },

    setMetronome: (on) => {
      studioEngine.setMetronome(on);
      set({ metronome: on });
    },

    setCountInBars: (n) => set({ countInBars: Math.max(0, Math.min(4, n)) }),

    setMonitor: (on) => {
      studioEngine.setMonitor(on);
      set({ monitor: on });
    },

    setInputGain: (v) => {
      studioEngine.setInputGain(v);
      set({ inputGain: v });
    },

    setMasterGain: (v) => {
      studioEngine.setMasterGain(v);
      set({ masterGain: v });
    },

    toggleRecord: async () => {
      const state = get();
      if (state.recording) {
        try {
          const { blob, duration } = await studioEngine.stopRecording();
          studioEngine.stopPlayback();
          const buffer = await studioEngine.decodeBlob(blob);
          const idx = state.tracks.filter((t) => !t.generated).length + 1;
          pushTrack({
            name: `Toma ${idx}`,
            blob,
            buffer,
            duration: buffer.duration || duration,
            gain: 1,
            muted: false,
            solo: false,
          });
          set({
            recording: false,
            playing: false,
            recordTime: 0,
          });
          toast.success("Toma guardada");
        } catch (e) {
          set({ recording: false });
          console.error(e);
          toast.error("No se pudo guardar la toma");
        }
        return;
      }

      if (!state.micReady) {
        await get().init();
        if (!get().micReady) return;
      }

      studioEngine.stopPlayback();
      set({ playing: false, playhead: 0 });

      try {
        if (state.countInBars > 0) {
          await studioEngine.countIn(state.countInBars);
        }

        const playable = get().tracks.filter((t) => t.buffer);
        if (playable.length > 0) {
          studioEngine.playTracks(
            playable.map((t) => ({
              buffer: t.buffer!,
              gain: t.gain,
              muted: t.muted,
              solo: t.solo,
            })),
            0,
          );
          set({ playing: true });
        }

        await studioEngine.startRecording();
        set({ recording: true, recordTime: 0 });
      } catch (e) {
        console.error(e);
        set({
          recording: false,
          permissionError:
            e instanceof Error ? e.message : "No se pudo iniciar la grabación",
        });
      }
    },

    togglePlay: () => {
      const state = get();
      if (state.recording) return;
      if (state.playing) {
        studioEngine.stopPlayback();
        set({ playing: false });
        return;
      }
      const playable = state.tracks.filter((t) => t.buffer);
      if (playable.length === 0) return;
      studioEngine.playTracks(
        playable.map((t) => ({
          buffer: t.buffer!,
          gain: t.gain,
          muted: t.muted,
          solo: t.solo,
        })),
        state.playhead > 0.15 ? state.playhead : 0,
      );
      set({ playing: true });
    },

    stopAll: () => {
      if (get().recording) {
        void get().toggleRecord();
        return;
      }
      studioEngine.stopPlayback();
      set({ playing: false, playhead: 0 });
    },

    selectTrack: (id) => set({ selectedTrackId: id }),

    renameTrack: (id, name) =>
      set({
        tracks: get().tracks.map((t) =>
          t.id === id ? { ...t, name: name.trim() || t.name } : t,
        ),
      }),

    setTrackGain: (id, gain) =>
      set({
        tracks: get().tracks.map((t) =>
          t.id === id ? { ...t, gain: Math.max(0, Math.min(2, gain)) } : t,
        ),
      }),

    toggleMute: (id) =>
      set({
        tracks: get().tracks.map((t) =>
          t.id === id ? { ...t, muted: !t.muted } : t,
        ),
      }),

    toggleSolo: (id) =>
      set({
        tracks: get().tracks.map((t) =>
          t.id === id ? { ...t, solo: !t.solo } : t,
        ),
      }),

    deleteTrack: (id) => {
      const tracks = get().tracks.filter((t) => t.id !== id);
      set({
        tracks,
        selectedTrackId:
          get().selectedTrackId === id
            ? (tracks[0]?.id ?? null)
            : get().selectedTrackId,
      });
    },

    downloadTrack: async (id) => {
      const track = get().tracks.find((t) => t.id === id);
      if (!track) return;
      set({ exporting: true });
      try {
        // Prefer decoded WAV; for generated tracks blob is already WAV
        let wav: Blob;
        if (
          track.blob.type.includes("wav") ||
          track.blob.type === "audio/wave"
        ) {
          wav = track.blob;
        } else {
          wav = await studioEngine.exportWav(track.blob);
        }
        // Ensure correct MIME for mobile save
        if (!wav.type || wav.type === "application/octet-stream") {
          wav = new Blob([await wav.arrayBuffer()], { type: "audio/wav" });
        }
        const name = `${sanitize(get().sessionName)}-${sanitize(track.name)}.wav`;
        await saveAudioSmart(wav, name);
      } catch (e) {
        console.error(e);
        toast.error("Error al exportar la pista");
      } finally {
        set({ exporting: false });
      }
    },

    shareTrack: async (id) => {
      await get().downloadTrack(id);
    },

    downloadMix: async () => {
      const tracks = get().tracks.filter((t) => t.buffer && !t.muted);
      if (tracks.length === 0) {
        toast.message("No hay pistas para exportar");
        return;
      }
      set({ exporting: true });
      try {
        const wav = await mixTracksToWav(
          get()
            .tracks.filter((t) => t.buffer)
            .map((t) => t.buffer!),
          get()
            .tracks.filter((t) => t.buffer)
            .map((t) => t.gain),
          get()
            .tracks.filter((t) => t.buffer)
            .map((t) => t.muted),
        );
        const typed = new Blob([await wav.arrayBuffer()], {
          type: "audio/wav",
        });
        await saveAudioSmart(
          typed,
          `${sanitize(get().sessionName)}-mix.wav`,
        );
      } catch (e) {
        console.error(e);
        toast.error("Error al exportar el mix");
      } finally {
        set({ exporting: false });
      }
    },

    generateTrack: async ({ preset, bars, bpm, beatsPerBar }) => {
      set({ generating: true });
      try {
        await studioEngine.init();
        const result = await renderGenerated({
          preset,
          bars,
          bpm,
          beatsPerBar,
          sampleRate: studioEngine.audioContext?.sampleRate ?? 48000,
        });
        pushTrack({
          name: result.name,
          blob: result.blob,
          buffer: result.buffer,
          duration: result.duration,
          gain: 1,
          muted: false,
          solo: false,
          generated: true,
        });
        toast.success("Pista generada", {
          description: `${result.name} · ${bars} compases`,
        });
        return true;
      } catch (e) {
        console.error(e);
        toast.error("No se pudo generar la pista");
        return false;
      } finally {
        set({ generating: false });
      }
    },

    clearSession: () => {
      studioEngine.stopPlayback();
      if (get().recording) {
        void studioEngine.stopRecording().catch(() => undefined);
      }
      set({
        tracks: [],
        selectedTrackId: null,
        recording: false,
        playing: false,
        playhead: 0,
        recordTime: 0,
      });
    },
  };
});

function sanitize(name: string) {
  return (
    name
      .replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]+/gi, "")
      .trim()
      .replace(/\s+/g, "-") || "pista"
  );
}
