import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "../App";
import { deploy, newSession } from "../game/campaign";
import { loadSession, saveSession } from "../storage/saves";
import { TacticalGame } from "./TacticalGame";

let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  await saveSession(deploy(newSession()));
  await act(async () => root.render(<App />));
  await click("Continue campaign");
  await act(async () => tile(1, 2).click());
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

function tile(x: number, y: number) {
  return container.querySelector<HTMLButtonElement>(`button[aria-label^="${x}, ${y}:"]`)!;
}

async function click(label: string, within = container as HTMLElement) {
  const button = [...within.querySelectorAll("button")].find((element) =>
    element.textContent?.trim().startsWith(label)
  );
  if (!button) throw new Error(`Missing button: ${label}`);
  await act(async () => button.click());
}

it("opens contextual Guard without spending AP on the tile click", async () => {
  const point = tile(2, 2);
  await act(async () => point.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true })));
  const menu = container.querySelector<HTMLDialogElement>(".tile-actions[open]")!;
  expect(menu.textContent).toContain("gains Guard");
  expect((await loadSession())?.battle?.ap).toBe(2);
  await click("Guard", menu);
  const battle = (await loadSession())!.battle!;
  expect(battle.units[0]).toMatchObject({ guard: 1, position: { x: 1, y: 2 } });
  expect(battle.ap).toBe(1);
  expect(container.querySelector(".tile-actions")).toBeNull();
});

it("allows keyboard and touch players to open a tile menu without acting", async () => {
  const point = tile(2, 2);
  await act(async () =>
    point.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "F10",
        shiftKey: true,
        bubbles: true,
      })
    )
  );
  await click("Close", container.querySelector(".tile-actions[open]")!);
  await click("Tile actions");
  await act(async () => point.click());
  const menu = container.querySelector<HTMLDialogElement>(".tile-actions[open]")!;
  expect((await loadSession())?.battle?.ap).toBe(2);
  await click("Move", menu);
  expect((await loadSession())?.battle).toMatchObject({
    ap: 1,
    units: expect.arrayContaining([
      expect.objectContaining({ id: "mara", position: { x: 2, y: 2 } }),
    ]),
  });
});

it("places ambient lines at their sprites only after ending a quiet activation", async () => {
  await act(async () => tile(2, 2).click());
  expect(container.querySelector(".banter-bubble")).toBeNull();
  await click("End activation");
  const bubble = container.querySelector(".banter-bubble");
  expect(bubble?.closest(".board-cell")?.querySelector(".unit-token")).not.toBeNull();
  expect(container.querySelectorAll(".banter-bubble")).toHaveLength(1);
  expect(container.querySelector(".mission-story")).toBeNull();
  await act(async () => tile(1, 3).click());
  expect(container.querySelector(".banter-bubble")).toBeNull();
});

it("moves the keyboard to the far edges of a larger board", async () => {
  await act(async () => root.unmount());
  const completed = [0, 1, 2, 3, 4, 5, 6];
  const session = deploy({ ...newSession(), mission: 7, completed });
  const ignore = vi.fn();
  root = createRoot(container);
  await act(async () =>
    root.render(<TacticalGame session={session} battle={session.battle!} onChange={ignore} />)
  );
  expect(container.querySelectorAll(".board-cell")).toHaveLength(160);
  const press = (from: HTMLButtonElement, key: string) =>
    act(async () => from.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
  await press(tile(14, 8), "ArrowRight");
  expect(document.activeElement).toBe(tile(15, 8));
  await press(tile(15, 8), "ArrowRight");
  expect(document.activeElement).toBe(tile(15, 8));
  await press(tile(15, 8), "ArrowDown");
  expect(document.activeElement).toBe(tile(15, 9));
});
