import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "../App";
import { deploy, newSession } from "../game/campaign";
import { start } from "../game/progression";
import { loadSession, saveSession } from "../storage/saves";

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
});

async function click(label: string) {
  const button = [...container.querySelectorAll("button")].find(
    (element) => element.textContent?.trim() === label
  );
  if (!button) throw new Error(`Missing button: ${label}`);
  await act(async () => button.click());
}

it("keeps the saved campaign until a title screen replacement is confirmed", async () => {
  const saved = deploy(newSession());
  await saveSession(saved);
  await act(async () => root.render(<App />));
  await click("New campaign");
  expect(container.querySelector("dialog[open]")?.textContent).toContain("Replace this campaign?");
  await click("Keep current campaign");
  expect(container.querySelector(".welcome")).not.toBeNull();
  expect(await loadSession()).toEqual(saved);

  await click("Continue campaign");
  await click("New campaign");
  await click("Keep current campaign");
  expect(await loadSession()).toEqual(saved);
  expect(container.querySelector(".board-grid")).not.toBeNull();
});

it("starts from the opening with the selected difficulty when replacement is confirmed", async () => {
  await saveSession(deploy(newSession()));
  await act(async () => root.render(<App />));
  await click("New campaign");
  await click("Exacting");
  await click("Start new campaign");
  expect(container.querySelector(".welcome")).toBeNull();
  const opening = start(newSession());
  expect(await loadSession()).toMatchObject({
    stage: opening.stage,
    page: opening.page,
    reading: opening.reading,
    mission: 0,
    battle: null,
    difficulty: { name: "Exacting" },
  });
});
