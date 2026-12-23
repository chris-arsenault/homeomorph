# Music of Nacre

Each sequence has a sixteen-bar loop. The title borrows the garden music from the epilogue.
The final report returns to the depot theme. The ten cues total about 7 minutes 20 seconds.

| Sequence          | Project                          | Cue                    | BPM |
| ----------------- | -------------------------------- | ---------------------- | --: |
| Before the Turn   | [depot](depot.project.txt)       | Walk the Old Route     |  74 |
| Receiving Light   | [signal](signal.project.txt)     | Two Calls for Passage  |  92 |
| Emergency Custody | [transit](transit.project.txt)   | All Lanes Inbound      | 106 |
| The Unreceived    | [rooms](rooms.project.txt)       | Counting the Windows   |  82 |
| Willing Passage   | [orchard](orchard.project.txt)   | Water at the Landing   |  88 |
| The Quiet Map     | [archive](archive.project.txt)   | The Quiet Map          |  78 |
| A Safe Shape      | [lock](lock.project.txt)         | Pressure at the Relays | 114 |
| Terms of Survival | [assembly](assembly.project.txt) | The Floor Is Open      |  86 |
| Homeomorph        | [turn](turn.project.txt)         | At the Third Anchor    | 108 |
| Aftershape        | [garden](garden.project.txt)     | The Door in the Garden |  68 |

The crew's A–D–E–F figure starts in the low register on a struck ceramic sound. The
Safekeeping announces itself with two evenly spaced A notes and a falling E–D reply.
Ari's passage tune climbs C–E–G–A–B. In the finale the passage tune rises over the rescue
signal in bars 5 and 6. The crew's theme comes back an octave higher in bar 13.

## Edit the score

The source files are complete Voltaflora 1 projects. Import one in Voltaflora Studio via
**Files → Open → Import file**. A project replaces the whole Studio session, so save other
work first. The four instruments share a reverb and a stereo delay. All sounds, including the
percussion, are synthesized. These projects use no recorded sample banks.

The projects were checked with Voltaflora MCP's `validate_document` and rendered locally.
In Sulion use `with-cred --` for MCP commands that need `AHARA_API_KEY`. Elsewhere, supply the
key through the environment. Rendering and playing this game require no credentials.

## Render an edit locally

Homeomorph includes finished MP3s. Only score editing needs a separate Voltaflora checkout.
The optional [renderer](render.mjs) uses Studio's arrangement parser and synth engine
(tested with revision `589820d`), its installed esbuild dependency, and its compiled
`src/audio/wasm/dsp_kernel.wasm`. Use Node 24 and FFmpeg with libmp3lame.

From the Homeomorph repository root, with a prepared Voltaflora checkout beside it, render
a cue to a fresh directory for comparison.

```sh
game="$PWD"
studio="$game/../voltaflora/frontend"
output="$(mktemp -d)"
(cd "$output" && node "$game/docs/music/render.mjs" "$studio" "$game/docs/music/turn.project.txt")
echo "$output/turn.mp3"
```

The renderer blends four seconds from the next loop into the opening to carry the room
sound across the seam. It measures loudness and peak level before encoding 44.1 kHz,
112 kbps stereo. It refuses to overwrite files. A fresh render can differ slightly from
the supplied recording. Check the sound and loop seam before replacing
the matching file in `frontend/src/audio` and run `pnpm build` from `frontend`. The
[playback module](../../frontend/src/audio/score.ts) embeds every cue in the offline build
and decodes one when its scene starts.
