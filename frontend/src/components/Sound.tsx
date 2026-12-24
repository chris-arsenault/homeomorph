import { useEffect, useRef, useState } from "react";
import { playScore } from "../audio/score";
import type { Battle, Session } from "../game/types";

const volumeKey = "homeomorph-volume";
const normal = 0.45;

function savedVolume() {
  try {
    const level = Number(localStorage.getItem(volumeKey) ?? normal);
    return level >= 0 && level <= 1 ? level : normal;
  } catch {
    return normal;
  }
}

function createMixer() {
  const context = new AudioContext();
  const output = context.createGain();
  output.gain.value = 0;
  output.connect(context.destination);
  return { context, output };
}

type Mixer = ReturnType<typeof createMixer>;

function cue(before: Battle, after: Battle) {
  if (after.outcome === "won") return [294, 349, 440, 659];
  if (after.outcome === "lost") return [220, 147, 110];
  if (after.shifted !== before.shifted) return [147, 294, 440, 659];
  if (after.objectives.some((o, i) => o.progress > before.objectives[i].progress))
    return [440, 587];
  if (after.units.some((u, i) => u.vitality < before.units[i]?.vitality)) return [147, 110];
  if (after.round > before.round) return [220, 294];
  if (!before.activeId && after.activeId) return [440];
  if (after.ap < before.ap) return [294, 220];
  return [];
}

function chime({ context, output }: Mixer, notes: number[]) {
  notes.forEach((hz, index) => {
    const tone = context.createOscillator();
    const envelope = context.createGain();
    const time = context.currentTime + 0.095 * index;
    const sustain = notes.length > 2 ? 0.86 : 0.24;
    tone.type = "triangle";
    tone.frequency.value = hz;
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(0.12, time + 0.007);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + sustain);
    tone.connect(envelope).connect(output);
    tone.start(time);
    tone.stop(time + sustain);
  });
}

function usePlayback(session: Session | null, volume: number) {
  const [mixer, setMixer] = useState<Mixer | null>(null);
  const scene = session?.stage === "ending" ? 10 : (session?.mission ?? -1);
  const battle = session?.battle;
  const previous = useRef(battle);
  useEffect(() => {
    if (typeof AudioContext === "undefined") return;
    let audio: Mixer | undefined;
    function activate() {
      if (!audio) {
        audio = createMixer();
        setMixer(audio);
      }
      if (audio.context.state === "suspended") audio.context.resume().catch(console.error);
    }
    window.addEventListener("click", activate);
    window.addEventListener("keydown", activate);
    return () => {
      window.removeEventListener("click", activate);
      window.removeEventListener("keydown", activate);
      if (audio) audio.context.close().catch(console.error);
    };
  }, []);
  useEffect(() => {
    if (!mixer) return;
    const { context, output } = mixer;
    output.gain.setTargetAtTime(volume, context.currentTime, 0.02);
  }, [mixer, volume]);
  const muted = volume === 0;
  useEffect(() => {
    if (!mixer || muted) return;
    return playScore(mixer.context, mixer.output, scene);
  }, [mixer, scene, muted]);
  useEffect(() => {
    const old = previous.current;
    previous.current = battle;
    if (mixer && old && battle && old.mission === battle.mission && old !== battle)
      chime(mixer, cue(old, battle));
  }, [mixer, battle]);
}

export function Sound({ session }: Readonly<{ session: Session | null }>) {
  const [volume, setVolume] = useState(savedVolume);
  const lastAudible = useRef(normal);
  usePlayback(session, volume);
  function adjust(value: number) {
    if (volume > 0) lastAudible.current = volume;
    setVolume(value);
    try {
      localStorage.setItem(volumeKey, String(value));
    } catch {
      // The volume still applies for this session when storage is unavailable.
    }
  }
  const label = volume > 0 ? "Mute sound" : "Unmute sound";
  return (
    <div className="sound-controls">
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => adjust(volume > 0 ? 0 : lastAudible.current)}
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 9h4l5-4v14l-5-4H3Z" />
          <path d={volume > 0 ? "M16 8q4 4 0 8M19 5q7 7 0 14" : "M16 9l6 6m-6 0 6-6"} />
        </svg>
      </button>
      <input
        type="range"
        aria-label="Sound volume"
        min="0"
        max="100"
        value={Math.round(volume * 100)}
        onChange={(e) => adjust(Number(e.target.value) / 100)}
      />
    </div>
  );
}
