import archive from "./archive.mp3?inline";
import assembly from "./assembly.mp3?inline";
import depot from "./depot.mp3?inline";
import garden from "./garden.mp3?inline";
import lock from "./lock.mp3?inline";
import orchard from "./orchard.mp3?inline";
import rooms from "./rooms.mp3?inline";
import signal from "./signal.mp3?inline";
import transit from "./transit.mp3?inline";
import turn from "./turn.mp3?inline";

// The title foreshadows the garden. The final report returns to the depot.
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

function decode(context: AudioContext, uri: string) {
  const encoded = uri.slice(uri.indexOf(",") + 1);
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  return context.decodeAudioData(bytes.buffer);
}

/** A single loop is decoded on entry. Changing scenes cancels pending playback, too. */
export function playScore(context: AudioContext, output: AudioNode, mission: number): () => void {
  const cue = cues[mission + 1] ?? depot;
  const volume = context.createGain();
  const source = context.createBufferSource();
  let stopped = false;
  let playing = false;
  source.loop = true;
  source.connect(volume);
  source.onended = () => volume.disconnect();
  decode(context, cue)
    .then((buffer) => {
      if (stopped || context.state === "closed") return;
      const now = context.currentTime;
      source.buffer = buffer;
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(1, now + 0.6);
      volume.connect(output);
      source.start(now);
      playing = true;
    })
    .catch((error: unknown) => {
      if (!stopped) console.error("Could not play the Homeomorph score", error);
    });

  return () => {
    stopped = true;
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
