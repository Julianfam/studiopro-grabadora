/** Encode Float32 mono/stereo PCM into a WAV ArrayBuffer. */
export function encodeWav(
  channels: Float32Array[],
  sampleRate: number,
): ArrayBuffer {
  const numChannels = channels.length;
  const length = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch]?.[i] ?? 0));
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true,
      );
      offset += 2;
    }
  }
  return buffer;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export async function blobToAudioBuffer(
  blob: Blob,
  ctx: AudioContext | OfflineAudioContext,
): Promise<AudioBuffer> {
  const ab = await blob.arrayBuffer();
  return ctx.decodeAudioData(ab.slice(0));
}

export async function audioBufferToWavBlob(buffer: AudioBuffer): Promise<Blob> {
  const channels: Float32Array[] = [];
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }
  const wav = encodeWav(channels, buffer.sampleRate);
  return new Blob([wav], { type: "audio/wav" });
}

/** Mix multiple AudioBuffers into one stereo WAV (aligned to t=0). */
export async function mixTracksToWav(
  buffers: AudioBuffer[],
  gains: number[],
  muted: boolean[],
): Promise<Blob> {
  if (buffers.length === 0) {
    throw new Error("No hay pistas para exportar");
  }
  const sampleRate = buffers[0]!.sampleRate;
  let maxLength = 0;
  for (const b of buffers) maxLength = Math.max(maxLength, b.length);

  const offline = new OfflineAudioContext(2, maxLength, sampleRate);
  buffers.forEach((buf, i) => {
    if (muted[i]) return;
    const src = offline.createBufferSource();
    src.buffer = buf;
    const g = offline.createGain();
    g.gain.value = gains[i] ?? 1;
    src.connect(g);
    g.connect(offline.destination);
    src.start(0);
  });
  const rendered = await offline.startRendering();
  return audioBufferToWavBlob(rendered);
}
