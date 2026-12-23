// Optional authoring tool. It needs the Studio source tree only while rendering.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [, , studioPath, ...projects] = process.argv;
if (!studioPath || !projects.length) {
  throw Error("Usage: node render.mjs /path/to/voltaflora/frontend name.project.txt ...");
}

const studio = resolve(studioPath);
const { build } = createRequire(join(studio, "package.json"))("esbuild");
const scratch = mkdtempSync(join(tmpdir(), "homeomorph-score-"));
const bundle = join(scratch, "studio.mjs");
const rate = 44100;

async function loadEngine() {
  mkdirSync(join(scratch, "wasm"));
  const kernel = "wasm/dsp_kernel.wasm";
  copyFileSync(join(studio, "src/audio", kernel), join(scratch, kernel));
  await build({
    stdin: {
      contents: `export { planRender } from "./src/render/render";
                 export { Ensemble } from "./src/engine/ensemble";`,
      resolveDir: studio,
      loader: "ts",
    },
    platform: "node",
    format: "esm",
    bundle: true,
    outfile: bundle,
    target: "node24",
    define: { "import.meta.env.BASE_URL": '"/"' },
    banner: {
      js: 'import {createRequire} from "node:module"; const require = createRequire(import.meta.url);',
    },
  });
  return import(pathToFileURL(bundle).href);
}

function loop(engine, frames) {
  const tail = 4 * rate;
  const channels = [new Float32Array(frames + tail), new Float32Array(frames + tail)];
  engine.running = true;
  for (let i = 0; i < frames + tail; i += 8192) {
    engine.render(...channels.map((channel) => channel.subarray(i, i + 8192)));
  }
  // Start with the second pass so the first beat carries the previous bar's ambience.
  const stereo = new Float32Array(frames * 2);
  for (let i = 0; i < frames; i++) {
    const mix = i >= tail ? 0 : (1 + Math.cos((Math.PI * i) / tail)) / 2;
    for (const [side, channel] of channels.entries()) {
      stereo[2 * i + side] = channel[i] * (1 - mix) + (channel[frames + i] ?? 0) * mix;
    }
  }
  return Buffer.from(stereo.buffer);
}

function encode(pcm, output) {
  const input = ["-f", "f32le", "-ar", String(rate), "-ac", "2", "-i", "pipe:0"];
  const filters = "highpass=f=33,bass=g=-1.9:f=110,treble=g=3.5:f=1400";
  const stats = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      ...input,
      "-af",
      filters + ",ebur128=peak=true:framelog=verbose",
      "-f",
      "null",
      "-",
    ],
    { input: pcm, stdio: ["pipe", "ignore", "pipe"] }
  );
  if (stats.error) throw stats.error;
  const report = stats.stderr.toString().split("Summary:").at(-1);
  const integrated = Number(report.match(/I:\s+([-\d.]+)/)?.[1]);
  const peak = Number(report.match(/Peak:\s+([-\d.]+)/)?.[1]);
  const gain = Math.min(-19 - integrated, -1.5 - peak);
  if (stats.status !== 0 || !Number.isFinite(gain)) throw Error(report);
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-n",
      ...input,
      "-af",
      filters + ",volume=" + gain.toFixed(1) + "dB",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "112k",
      output,
    ],
    { input: pcm }
  );
}

try {
  const { planRender, Ensemble } = await loadEngine();
  for (const project of projects) {
    const { session, frames } = planRender({
      text: readFileSync(project, "utf8"),
      mode: "download",
    });
    const engine = new Ensemble(rate);
    engine.set(session);
    const output = basename(project, ".project.txt") + ".mp3";
    encode(loop(engine, frames), output);
    console.log(output, (frames / rate).toFixed(2), "seconds");
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
