import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { levelComics, story } from "../content/story";
import { loadSession, saveSession } from "../storage/saves";
import { declareIntents } from "../game/intents";
import { continueStory, debrief, deploy, newSession } from "../game/campaign";
import { choices, start } from "../game/progression";
import * as release from "../game/release";

vi.mock("../../campaign-release", () => ({ episodeEnd: "emergency-custody" }));

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function button(text: string): HTMLButtonElement {
  const result = [...container.querySelectorAll("button")].find((element) =>
    element.textContent?.includes(text)
  );
  if (!result) throw new Error(`Missing button: ${text}`);
  return result;
}
async function click(text: string) {
  await act(async () => button(text).click());
}
async function resumeCampaign() {
  await act(async () => root.render(<App />));
  await click("Continue campaign");
}
async function readTo(text: string) {
  for (let i = 0; i < 20; i += 1) {
    if ([...container.querySelectorAll("button")].some((b) => b.textContent?.includes(text)))
      return;
    const next = container.querySelector<HTMLButtonElement>(".reader-controls .primary");
    if (!next) break;
    await act(async () => next.click());
  }
  throw Error(`Story did not reach ${text}.`);
}

function boardTile(x: number, y: number): HTMLButtonElement {
  const tile = container.querySelector<HTMLButtonElement>(`[aria-label^="${x}, ${y}:"]`);
  if (!tile) throw new Error("Missing board tile");
  return tile;
}

async function hoverTile(tile: HTMLButtonElement) {
  await act(async () =>
    tile.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }))
  );
}

describe("playable browser controls", () => {
  it("previews a move on hover, moves in one click and rewinds after a reload", async () => {
    await act(async () => root.render(<App />));
    await click("New campaign");
    await click("Start new campaign");
    expect(container.querySelector(".assignment, .comic-page")).toBeNull();
    await readTo("Prepare for the assignment");
    const panels = [
      ...container.querySelectorAll(".illustrated-reader .comic-page svg[role=img] image"),
    ];
    expect(panels.map((panel) => panel.getAttribute("href"))).toEqual(
      levelComics(0, [])[0].parts.map((part) => story.assets[part.art!])
    );
    await click("Prepare for the assignment");
    await click("Begin Before the Turn");
    await click("Mara Ell");
    const tile = boardTile(3, 2);
    await hoverTile(tile);
    expect((await loadSession())?.battle?.units[0].position).toEqual({ x: 1, y: 2 });
    expect(container.querySelector(".preview")?.textContent).toContain("moves to 3,2");
    await act(async () => tile.click());
    expect((await loadSession())?.battle?.units[0].position).toEqual({ x: 3, y: 2 });
    await act(async () => root.unmount());
    root = createRoot(container);
    await act(async () => root.render(<App />));
    expect(container.querySelector(".welcome h1")).toHaveProperty("textContent", "Homeomorph");
    await click("Continue campaign");
    expect(container.querySelector("#action-heading")?.textContent).toContain("1 AP");
    await click("Rewind activation");
    const save = await loadSession();
    expect(save?.battle?.units[0].position).toEqual({ x: 1, y: 2 });
    expect(save?.rewindsUsed).toBe(1);
  });
});

it("collects a map find for the journal without an activation", async () => {
  await saveSession(deploy(newSession()));
  await resumeCampaign();
  await click("Inspect at");
  expect(container.querySelector(".mission-story")?.textContent).toContain("Depot chalkboard");
  expect((await loadSession())?.found).toHaveLength(1);
  await click("Journal");
  const tab = [...document.querySelectorAll("dialog button")].find((b) =>
    b.textContent?.includes("Finds")
  ) as HTMLButtonElement;
  await act(async () => tab.click());
  expect(document.querySelector(".journal-entry")?.textContent).toContain(
    "Leave yours with a neighbour"
  );
});
describe("orchard truce", () => {
  it("offers a walk without combat preparation and lets the player revisit a voice", async () => {
    vi.spyOn(release, "isEpisodePaused").mockReturnValue(false);
    await saveSession({ ...newSession(), mission: 4, completed: [0, 1, 2, 3] });
    await resumeCampaign();
    expect(container.querySelector(".deployment-grid")).toBeNull();
    await click("Begin One Crossing");
    await click("Mara Ell");
    await act(async () => boardTile(3, 2).click());
    await act(async () => boardTile(4, 2).click());
    expect(container.querySelector(".walk-voice")?.textContent).toContain("Ari Tann");
    await click("End activation");
    await click("Visit Eni");
    expect(container.querySelector(".walk-voice")).toBeNull();
    await click("Meet Ari");
    expect(container.querySelector(".walk-voice")?.textContent).toContain("flash their names");
  });
});

describe("episodic release", () => {
  it("saves the final decision, pauses through reload, and resumes at the next interlude", async () => {
    const won = deploy({ ...newSession(), mission: 2, completed: [0, 1] });
    won.battle!.outcome = "won";
    await saveSession(debrief(won));
    await resumeCampaign();
    await readTo("Haul the officers in");
    const option = choices((await loadSession())!)[0];
    await click(option.text!);
    expect(container.textContent).toContain("What did you do that for?");
    expect((await loadSession())?.story).toContain(option.sets);
    await click("Continue");

    const parked = (await loadSession())!;
    expect(parked).toMatchObject({ stage: "interlude", mission: 3, completed: [0, 1, 2] });
    expect(parked.story).toContain(option.sets);
    expect(continueStory(parked)).toBe(parked);
    expect(container.querySelector("h1")?.textContent).toBe("To be continued");
    expect(container.textContent).not.toContain("The Unreceived");
    expect(button("Export save")).toBeTruthy();

    await click("Journal");
    const dialog = document.querySelector("dialog")!;
    const comics = [...dialog.querySelectorAll("button")].find((b) =>
      b.textContent?.startsWith("Comics")
    )!;
    await act(async () => comics.click());
    expect(dialog.querySelectorAll(".journal-index button")).toHaveLength(3);
    expect(dialog.textContent).toContain("Someone in the walls");
    expect(dialog.textContent).not.toContain("Halfway across");

    await act(async () => root.unmount());
    root = createRoot(container);
    await resumeCampaign();
    expect(container.querySelector("h1")?.textContent).toBe("To be continued");
    expect(await loadSession()).toEqual(parked);

    vi.spyOn(release, "isEpisodePaused").mockReturnValue(false);
    await act(async () => root.unmount());
    root = createRoot(container);
    await resumeCampaign();
    expect(container.textContent).toContain("The old kitchen under the Sway, that night");
    await readTo("Begin The Unreceived");
    expect((await loadSession())?.story).toEqual(parked.story);
    expect(button("Begin The Unreceived")).toBeTruthy();
  });

  it("keeps a save from a later act intact while that act is unavailable", async () => {
    const later = deploy({ ...newSession(), mission: 4, completed: [0, 1, 2, 3] });
    await saveSession(later);
    await resumeCampaign();
    expect(container.querySelector("h1")?.textContent).toBe("To be continued");
    expect(container.querySelector(".deployment-grid, .board, .journal-button")).toBeNull();
    expect(await loadSession()).toEqual(later);
  });
});

describe("board actions", () => {
  it("selects on the board and offers an adjacent interaction without spending the second AP", async () => {
    await saveSession(deploy(newSession()));
    await resumeCampaign();
    await act(async () => boardTile(1, 2).click());
    expect((await loadSession())?.battle?.activeId).toBe("mara");
    await act(async () => boardTile(2, 2).click());
    const preview = (await loadSession())!.battle!;
    expect(preview.ap).toBe(1);
    expect(preview.objectives[0].progress).toBe(0);
    expect(preview.units.filter((u) => u.side === "enemy")).toHaveLength(0);
    await hoverTile(boardTile(3, 2));
    expect(container.textContent).toContain("Opponents enter and declare their plans.");
    await act(async () => boardTile(3, 2).click());
    const committed = (await loadSession())!.battle!;
    expect(committed.objectives[0].progress).toBe(1);
    expect(committed.units.filter((u) => u.side === "enemy")).toHaveLength(2);
    expect(committed.intents).toHaveLength(2);
    expect(container.querySelector(".mission-story")?.textContent).toContain(
      "You can win with both officers still standing."
    );
    await click("End activation");
    await act(async () => boardTile(2, 2).click());
    expect((await loadSession())?.battle?.activeId).toBeNull();
    await click("Get the passengers to shelter");
    expect(document.activeElement).toBe(boardTile(9, 6));
  });

  it("shows the next enemy attack and previews a strike without committing it", async () => {
    const session = deploy({ ...newSession(), completed: [0], mission: 1 });
    const officer = session.battle!.units[4];
    officer.position = { x: 3, y: 2 };
    declareIntents(session.battle!);
    await saveSession(session);
    await resumeCampaign();
    expect(container.querySelector(".attack-route")).not.toBeNull();
    await act(async () => boardTile(1, 2).click());
    await hoverTile(boardTile(3, 2));
    expect(container.querySelector(".unit-inspection")).toHaveProperty(
      "textContent",
      expect.stringContaining(officer.name)
    );
    expect((await loadSession())?.battle?.units[4].vitality).toBe(officer.vitality);
    await act(async () => boardTile(3, 2).click());
    expect((await loadSession())?.battle?.units[4].vitality).toBeLessThan(officer.vitality);
  });

  it("moves board focus with arrows without spending AP", async () => {
    await saveSession(newSession());
    await resumeCampaign();
    await click("Begin Before the Turn");
    await click("Mara Ell");
    const tile = boardTile(1, 2);
    await act(async () => {
      tile.focus();
      tile.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^2, 2:/);
    expect((await loadSession())?.battle?.ap).toBe(2);
  });
});

describe("crew dossiers", () => {
  it("opens a specific worker’s notes from deployment without announcing a later defection", async () => {
    await saveSession(newSession());
    await resumeCampaign();
    expect(container.textContent).not.toContain("Nera Quill");
    const portrait = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Dossier for Tarn Vey"]'
    )!;
    await act(async () => portrait.click());
    const dialog = document.querySelector("dialog")!;
    expect(dialog.querySelector("h3")?.textContent).toBe("Tarn Vey");
    expect(dialog.textContent).toContain("In the field: Builds cover");
    expect(dialog.textContent).not.toContain("In the field In the field");
    expect(dialog.textContent).not.toContain("Three anchors are wearing out");
    await act(async () => dialog.close());
  });
});

describe("illustrated crossings", () => {
  it("resumes on the authored scene and continues into the next briefing once", async () => {
    await saveSession({
      ...newSession(),
      stage: "interlude",
      mission: 1,
      completed: [0],
      story: ["wall=opened"],
    });
    await resumeCampaign();
    expect(container.textContent).toContain("The flagship · Earlier that morning");
    await readTo("Begin Receiving Light");
    await click("Begin Receiving Light");
    expect((await loadSession())?.mission).toBe(1);
  });
  it("keeps a selected crew member active while reading a journal entry", async () => {
    await saveSession(deploy(newSession()));
    await resumeCampaign();
    await click("Mara Ell");
    const before = await loadSession();
    await click("Journal");
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain("Mara looks after the crossings");
    expect(dialog.textContent).not.toContain("Nera Quill");
    await act(async () => dialog.close());
    expect(await loadSession()).toEqual(before);
    expect(container.querySelector("#action-heading")?.textContent).toContain("2 AP");
  });
});

describe("Yarnomancy screen progression", () => {
  it("reveals the authored outcome after selecting a choice", async () => {
    const won = deploy({ ...newSession(), mission: 1, completed: [0] });
    won.battle!.outcome = "won";
    await saveSession({ ...won, stage: "debrief" });
    await resumeCampaign();
    expect(container.textContent).not.toContain("Tarn stows the wreck");
    await readTo("Hide the wreck for its lifting gear");
    await click("Hide the wreck for its lifting gear");
    expect(container.textContent).toContain("Tarn stows the wreck");
    expect(container.textContent).not.toContain("Iven jams the throttle");
    expect((await loadSession())?.stage).toBe("debrief");
    await click("Continue");
    expect((await loadSession())?.stage).toBe("interlude");
  });

  it("steps through multi-screen endings before showing the final reunion", async () => {
    vi.spyOn(release, "isEpisodePaused").mockReturnValue(false);
    const endingIndex = story.data.screens.findIndex((s) => s.stage === "ending");
    const reunion = story.data.screens[endingIndex];
    const prelude = {
      ...reunion,
      id: "extra-ending-screen",
      pages: [
        {
          ...reunion.pages[0],
          id: "extra-ending-page",
          parts: [{ id: "extra-ending-part", kind: "paragraph", guard: "", text: "Before dawn." }],
        },
      ],
    };
    story.data.screens.splice(endingIndex, 0, prelude);
    try {
      await saveSession({
        ...newSession(),
        stage: "ending",
        mission: 9,
        completed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        story: ["morning=stay"],
      });
      await resumeCampaign();
      expect(container.textContent).toContain("Before dawn.");
      expect(container.querySelector(".ending-accounts")).toBeNull();
      await click("Continue");
      expect(container.querySelector(".ending-accounts")).not.toBeNull();
      expect((await loadSession())?.page).toBe(1);
    } finally {
      story.data.screens.splice(endingIndex, 1);
    }
  });
});

it("uses the campaign title on extra opening screens and route-aware briefing advice", async () => {
  const opening = story.data.screens[0];
  const extra = {
    ...opening,
    id: "extra-opening-screen",
    pages: [
      {
        ...opening.pages[0],
        id: "extra-opening-page",
        parts: [{ id: "extra-opening-part", kind: "paragraph", guard: "", text: "Prologue note." }],
      },
    ],
  };
  const briefingPage = story.data.screens
    .find((s) => s.id === "before-the-turn-briefing")!
    .pages.find((page) => page.layout === "Mission")!;
  const guarded = {
    id: "guarded-instruction",
    kind: "instruction",
    guard: "wall=opened",
    text: "Route-specific instruction.",
  };
  story.data.screens.splice(1, 0, extra);
  briefingPage.parts.push(guarded);
  try {
    await saveSession(start(newSession()));
    await resumeCampaign();
    expect(container.querySelector("h1")?.textContent).toBe("Homeomorph");
    expect(container.textContent).toContain("Prologue note.");
    await click("Continue");
    await act(async () => root.unmount());
    root = createRoot(container);
    const battleSession = deploy({ ...newSession(), stage: "briefing", story: ["wall=opened"] });
    await saveSession(battleSession);
    await resumeCampaign();
    await click("Read briefing");
    expect(container.querySelector(".mission-story")?.textContent).toContain(
      "Route-specific instruction."
    );
  } finally {
    story.data.screens.splice(1, 1);
    briefingPage.parts.pop();
  }
});
