import archive from "./archive.mp3";
import assembly from "./assembly.mp3";
import depot from "./depot.mp3";
import garden from "./garden.mp3";
import lock from "./lock.mp3";
import orchard from "./orchard.mp3";
import rooms from "./rooms.mp3";
import signal from "./signal.mp3";
import transit from "./transit.mp3";
import turn from "./turn.mp3";

// The title foreshadows the garden. The final scene returns to the depot.
const cues = [
  garden,
  depot,
  signal,
  transit,
  rooms,
  orchard,
  archive,
  lock,
  assembly,
  turn,
  garden,
  depot,
];

async function decode(context: AudioContext, uri: string, signal: AbortSignal) {
  // Vite supplies an embedded data URL offline and a fingerprinted file on the web.
  const response = await fetch(uri, { signal });
  if (!response.ok) throw new Error(`Music request failed (${response.status})`);
  return context.decodeAudioData(await response.arrayBuffer());
}

/** A single loop is decoded on entry. Changing scenes cancels pending playback, too. */
export function playScore(context: AudioContext, output: AudioNode, mission: number): () => void {
  const cue = cues[mission + 1] ?? depot;
  const volume = context.createGain();
  const source = context.createBufferSource();
  const controller = new AbortController();
  let playing = false;
  source.loop = true;
  source.connect(volume);
  source.onended = () => volume.disconnect();
  decode(context, cue, controller.signal)
    .then((buffer) => {
      if (controller.signal.aborted || context.state === "closed") return;
      const now = context.currentTime;
      source.buffer = buffer;
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(1, now + 0.6);
      volume.connect(output);
      source.start(now);
      playing = true;
    })
    .catch((error: unknown) => {
      if (!controller.signal.aborted) console.error("Could not play the Homeomorph score", error);
    });

  return () => {
    controller.abort();
    if (!playing || context.state === "closed") return;
    const now = context.currentTime;
    const level = volume.gain.value;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setValueAtTime(level, now);
    volume.gain.linearRampToValueAtTime(0, now + 0.45);
    source.stop(now + 0.46);
    playing = false;
  };
}
