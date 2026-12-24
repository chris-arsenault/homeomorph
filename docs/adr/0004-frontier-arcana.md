# 0004 — Publish the web build through Frontier Arcana

**Status** Accepted

## Context

The [offline edition](0003-offline-game.md) embeds the entire campaign so it opens from disk.
That makes a new web visitor download all nine comics and ten music cues before playing.

## Decision

Build both editions from the same code and media. Keep `dist/index.html` self-contained.
Write the web edition to `dist-web/` with relative asset URLs. Vite fingerprints the game
assets. Browser image requests follow the current scene. Audio starts on interaction, skips
muted scenes and cancels unfinished downloads on scene changes. The compact title illustration
also supplies the hosted page’s social preview.

On a push to `main`, CI passes only `frontend/dist-web/` as the `homeomorph-web` artifact to
[Frontier Arcana](https://github.com/chris-arsenault/frontier-arcana/blob/main/INTEGRATION.md).
The publishing job assumes the existing page publisher role. Homeomorph owns no deployment
infrastructure. The shared publisher adds the site client and generates the directory listing
from the title and description. Gameplay calls no online services.

Main-Town currently pushes a listing image and its description below the building’s shadow.
The hosted page uses `og:image:url` and `twitter:image` for sharing. Once Main-Town fixes its
image layout, use `og:image` for the same asset so the publisher includes it in the listing.

## Consequences

Publish the shared workflow with artifact support before the first Homeomorph push.
Check `https://frontierarcana.com/homeomorph/app.json` for the repository and timestamp, then
open the game and start a mission. A missing path may return the town homepage with HTTP 200.
Hosted play needs a connection for unseen media. Players can move progress between the hosted
and offline editions by exporting and importing a save.
