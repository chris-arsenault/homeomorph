import type { Page } from "@yarnomancy/campaign";
import { after, dossiers, journalPages, level, account } from "./story";
import { describe, expect, it } from "vitest";
import { campaign } from "./campaign";

function people(through: number, state: string[] = []) {
  return dossiers(journalPages(through, state), through, state);
}
function lore(through: number, state: string[] = []) {
  return journalPages(through, state).filter((p) => p.layout === "Lore");
}
function noteText(note: Page) {
  return note.parts
    .filter((p) => p.kind === "paragraph")
    .map((p) => p.text)
    .join(" ");
}
function comicPage(n: number, state: string[]) {
  const comic = level(n - 1, state)
    .interlude.flatMap((s) => s.pages)
    .find((p) => p.layout === "Comic")!;
  return {
    title: comic.game.title,
    panels: comic.parts.map((p) => [p.art, p.caption || p.balloons?.[0]]),
  };
}
function fieldScene(i: number, route: string[]) {
  return level(i, route)
    .debrief.flatMap((s) => s.pages.flatMap((p) => p.parts))
    .map((b) => ({ line: b.text! }));
}
function epilogueAccounts(route: string[]) {
  return Object.fromEntries(
    ["mara", "iven", "sela", "tarn", "nera"].map((id) => [id, account(9, id, route)?.line])
  );
}

describe("Crew Seven’s field journal", () => {
  it("keeps the return channel, the Quiet Map and Nera’s decision out of the opening", () => {
    expect(people(0).map((person) => person.id)).toEqual(["mara", "iven", "sela", "tarn"]);
    const namesAt = (through: number) => people(through).map((person) => person.id);
    expect(namesAt(2)).not.toContain("eni");
    expect(namesAt(3)).toContain("eni");
    expect(namesAt(5)).not.toContain("nera");
    expect(namesAt(6)).toContain("nera");
    expect(lore(5).map((a) => a.game.title)).not.toContain("The Quiet Map");
    expect(lore(6).map((a) => a.game.title)).toContain("The Quiet Map");
    expect(
      people(7)
        .flatMap((person) => person.notes)
        .every((n) => after(n) <= 7)
    ).toBe(true);
  });

  it("gives every speaker a dossier and preserves the five final accounts", () => {
    const flags = ["ring=dockhands", "tram=nera", "ferry=ari", "map=lift"];
    const final = people(10, flags);
    expect(final.map((person) => person.title).sort()).toEqual(
      [
        "Mara Ell",
        "Iven Ro",
        "Sela Om",
        "Tarn Vey",
        "Nera Quill",
        "Commander Ossa Renn",
        "Kero Vale",
        "Eni Ro",
        "Convenor Jalen Mora",
        "Ari Tann",
      ].sort()
    );
    for (const [id, line] of Object.entries(epilogueAccounts(flags))) {
      expect(final.find((person) => person.id === id)!.epilogue).toBe(line);
    }
    expect(people(9, flags).some((person) => person.epilogue !== null)).toBe(false);
  });

  it("distinguishes optional rescues from assistance earned elsewhere", () => {
    const copy = (mission: number, flag: string) =>
      fieldScene(mission, [flag])
        .map(({ line }) => line)
        .join(" ");
    expect(copy(3, "enemy=spared")).not.toContain("the medic she freed");
    expect(copy(3, "medic=saved")).toContain("the medic she freed");
    expect(copy(6, "winch=saved")).toContain("tree");
    expect(copy(6, "riggers=saved")).toContain("my people");
  });

  it.each([
    ["tow=garden", "garden", "Every fever tree", "come apart"],
    ["tow=workshop", "workshop", "three beans", "lathe"],
  ])(
    "carries the one surviving building through the comic, journal and walk for %s",
    (flag, saved, sela, tarn) => {
      expect(comicPage(9, [flag]).panels[0][1]).toContain(saved);
      const notes = people(9, [flag]).find((person) => person.id === "sela")!.notes;
      expect(noteText(notes.find((note) => after(note) === 9)!)).toContain(saved);
      const accounts = epilogueAccounts([flag, "ring=vale", "tram=ari"]);
      expect(accounts.sela).toContain(sela);
      expect(accounts.tarn).toContain(tarn);
    }
  );

  it("records who overruled the gun order", () => {
    function renn(flags: string[]) {
      const note = people(9, flags)
        .find((p) => p.id === "renn")!
        .notes.find((n) => after(n) === 9)!;
      return noteText(note);
    }
    expect(renn(["enemy=spared", "winch=saved", "train=beacon"])).toContain("herself");
    expect(renn(["tram=nera"])).toContain("relieved");
    expect(renn(["map=lift"])).toContain("reserve rig");
  });
});

describe("the illustrated crossings", () => {
  it("has one illustrated and lettered comic between each pair of assignments", () => {
    const pages = campaign
      .slice(1)
      .map((m) => comicPage(m.sequence, ["tow=garden", "tram=mora", "ferry=ari", "ring=vale"]));
    expect(new Set(pages.map((p) => p.title)).size).toBe(9);
    for (const page of pages) {
      expect(page.panels.length).toBeGreaterThanOrEqual(4);
      expect(page.panels.every(([art]) => art)).toBe(true);
      expect(
        page.panels.some(([, caption]) => (typeof caption === "string" ? caption : caption?.text))
      ).toBe(true);
    }
  });
  it("keeps a dark crossing dark when Ari tows the tram later", () => {
    const book = ["ferry=dark"];
    const later = [...book, "tram=ari"];
    expect(comicPage(5, later)).toEqual(comicPage(5, book));
    expect(comicPage(5, later).panels[0][1]).toContain("dark");
    expect(comicPage(8, later).panels[0][1]).toMatchObject({ speaker: "ari" });
    expect(comicPage(8, ["ferry=ari", "tram=nera"]).panels[0][1]).toMatchObject({
      speaker: "nera",
    });
    const ari = people(9, later).find((p) => p.id === "ari")!;
    expect(noteText(ari.notes[0])).toContain("sealed");
  });
});
