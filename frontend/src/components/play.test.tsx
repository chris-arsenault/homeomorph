import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { loadSession, saveSession } from "../storage/saves";
import { declareIntents } from "../game/intents";
import { deploy, newSession } from "../game/campaign";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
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

function boardTile(x: number, y: number): HTMLButtonElement {
  const tile = container.querySelector<HTMLButtonElement>(`[aria-label^="${x}, ${y}:"]`);
  if (!tile) throw new Error("Missing board tile");
  return tile;
}

describe("playable browser controls", () => {
  it("previews a move, requires confirmation, saves it and rewinds after a reload", async () => {
    await act(async () => root.render(<App />));
    await click("Start campaign");
    await click("Begin Before the Turn");
    await click("Mara Ell");
    const tile = boardTile(3, 2);
    await act(async () => tile.click());
    expect((await loadSession())?.battle?.units[0].position).toEqual({ x: 1, y: 2 });
    expect(container.querySelector(".preview")?.textContent).toContain("moves to 3,2");
    await click("Confirm Move");
    expect((await loadSession())?.battle?.units[0].position).toEqual({ x: 3, y: 2 });
    await act(async () => root.unmount());
    root = createRoot(container);
    await act(async () => root.render(<App />));
    expect(container.querySelector("#action-heading")?.textContent).toContain("1 AP");
    await click("Rewind activation");
    const save = await loadSession();
    expect(save?.battle?.units[0].position).toEqual({ x: 1, y: 2 });
    expect(save?.rewindsUsed).toBe(1);
  });
});

it("collects a map find for the journal without an activation", async () => {
  await saveSession(deploy(newSession()));
  await act(async () => root.render(<App />));
  expect(container.querySelectorAll(".find-mark")).toHaveLength(2);
  await click("Inspect at");
  expect(container.textContent).toContain("Depot chalkboard");
  expect((await loadSession())?.found).toHaveLength(1);
  await click("Journal");
  const tab = [...document.querySelectorAll("dialog button")].find((b) =>
    b.textContent?.includes("Finds")
  ) as HTMLButtonElement;
  await act(async () => tab.click());
  expect(document.querySelector(".journal-entry")?.textContent).toContain("feet drawn in chalk");
});
describe("orchard truce", () => {
  it("offers a walk without combat preparation and lets the player revisit a voice", async () => {
    await saveSession({ ...newSession(), mission: 4, completed: [0, 1, 2, 3] });
    await act(async () => root.render(<App />));
    expect(container.querySelector(".deployment-grid")).toBeNull();
    await click("Begin One Crossing");
    await click("Mara Ell");
    expect(container.querySelector(".action-options")?.textContent).not.toContain("Strike");
    await act(async () => boardTile(3, 2).click());
    await click("Confirm Move");
    await click("Confirm Interact");
    expect(container.querySelector(".walk-voice")?.textContent).toContain("Ari Tann");
    await click("End activation");
    await click("Visit Eni");
    expect(container.querySelector(".walk-voice")).toBeNull();
    await click("Meet Ari");
    expect(container.querySelector(".walk-voice")?.textContent).toContain("flash their names");
  });
});

describe("board actions", () => {
  it("selects on the board and offers an adjacent interaction without spending the second AP", async () => {
    await saveSession(deploy(newSession()));
    await act(async () => root.render(<App />));
    await act(async () => boardTile(1, 2).click());
    expect((await loadSession())?.battle?.activeId).toBe("mara");
    await act(async () => boardTile(2, 2).click());
    expect(container.querySelector(".move-route")).not.toBeNull();
    await click("Confirm Move");
    const preview = (await loadSession())?.battle;
    expect(preview?.ap).toBe(1);
    expect(preview?.objectives[0].progress).toBe(0);
    expect(boardTile(3, 2).getAttribute("aria-pressed")).toBe("true");
    await click("Confirm Interact");
    expect((await loadSession())?.battle?.objectives[0].progress).toBe(1);
    await click("End activation");
    await act(async () => boardTile(2, 2).click());
    expect((await loadSession())?.battle?.activeId).toBeNull();
    await click("Guide residents to shelter");
    expect(document.activeElement).toBe(boardTile(9, 6));
  });

  it("shows the next enemy attack and previews a strike without committing it", async () => {
    const session = deploy({ ...newSession(), completed: [0], mission: 1 });
    const officer = session.battle!.units[4];
    officer.position = { x: 3, y: 2 };
    declareIntents(session.battle!);
    await saveSession(session);
    await act(async () => root.render(<App />));
    expect(container.querySelector(".attack-route")).not.toBeNull();
    await act(async () => boardTile(1, 2).click());
    await act(async () => boardTile(3, 2).click());
    expect(button("Confirm Strike").disabled).toBe(false);
    expect((await loadSession())?.battle?.units[4].vitality).toBe(officer.vitality);
    await click("Confirm Strike");
    expect((await loadSession())?.battle?.units[4].vitality).toBeLessThan(officer.vitality);
  });

  it("moves board focus with arrows without spending AP", async () => {
    await saveSession(newSession());
    await act(async () => root.render(<App />));
    await click("Begin Before the Turn");
    await click("Mara Ell");
    const tile = container.querySelector<HTMLButtonElement>('[aria-label^="1, 2:"]');
    if (!tile) throw new Error("Missing tile");
    await act(async () => {
      tile.focus();
      tile.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^2, 2:/);
    expect((await loadSession())?.battle?.ap).toBe(2);
  });

  it("keeps progress when a new campaign is canceled", async () => {
    await saveSession(newSession());
    await act(async () => root.render(<App />));
    await click("Begin Before the Turn");
    await click("New campaign");
    expect(container.querySelector('[role="alertdialog"]')).not.toBeNull();
    await click("Keep current campaign");
    expect((await loadSession())?.stage).toBe("battle");
  });
});

describe("crew dossiers", () => {
  it("opens a specific worker’s notes from deployment without announcing a later defection", async () => {
    await saveSession(newSession());
    await act(async () => root.render(<App />));
    expect(container.textContent).not.toContain("Nera Quill");
    const portrait = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Dossier for Tarn Vey"]'
    )!;
    await act(async () => portrait.click());
    const dialog = document.querySelector("dialog")!;
    expect(dialog.querySelector("h3")?.textContent).toBe("Tarn Vey");
    expect(dialog.textContent).not.toContain("Three anchors are wearing out");
    await act(async () => dialog.close());
  });
});

describe("illustrated crossings", () => {
  it("resumes on the whole page and continues into the next briefing once", async () => {
    await saveSession({
      ...newSession(),
      stage: "interlude",
      mission: 1,
      completed: [0],
      story: ["wall=opened"],
    });
    await act(async () => root.render(<App />));
    expect(container.querySelectorAll(".comic-page figure")).toHaveLength(4);
    expect(container.querySelectorAll(".comic-page svg[aria-label] image[href]")).toHaveLength(4);
    await click("Continue to Receiving Light");
    expect((await loadSession())?.stage).toBe("briefing");
    await click("Begin Receiving Light");
    expect((await loadSession())?.mission).toBe(1);
  });
  it("keeps a selected crew member active while reading a journal entry", async () => {
    await saveSession(deploy(newSession()));
    await act(async () => root.render(<App />));
    await click("Mara Ell");
    const before = await loadSession();
    await click("Journal");
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain("Mara calls the roll");
    expect(dialog.textContent).not.toContain("Nera Quill");
    await act(async () => dialog.close());
    expect(await loadSession()).toEqual(before);
    expect(container.querySelector("#action-heading")?.textContent).toContain("2 AP");
  });
});
