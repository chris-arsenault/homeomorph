import { dossiers, encyclopedia } from "./story";
import { level, account } from "./story";
import { describe, expect, it } from "vitest";
import { campaign } from "./campaign";

function comicPage(n: number, state: string[]) {
  const comic = level(n - 1, state).interlude[0].pages[0];
  return {
    title: comic.game.title,
    panels: comic.parts.map((p) => [p.art, p.caption || p.balloons?.[0]]),
  };
}
function fieldScene(i: number, route: string[]) {
  return level(i, route)
    .debrief.flatMap((s) => s.pages.flatMap((p) => p.parts))
    .filter((p) => p.kind === "line")
    .map((b) => ({ line: b.text! }));
}
function epilogueAccounts(route: string[]) {
  return Object.fromEntries(
    ["mara", "iven", "sela", "tarn", "nera"].map((id) => [id, account(9, id, route)?.line])
  );
}

describe("Crew Seven’s field journal", () => {
  it("keeps the return channel, the Quiet Map and Nera’s decision out of the opening", () => {
    expect(dossiers(0, []).map((person) => person.id)).toEqual(["mara", "iven", "sela", "tarn"]);
    const namesAt = (through: number) => dossiers(through, []).map((person) => person.id);
    expect(namesAt(2)).not.toContain("eni");
    expect(namesAt(3)).toContain("eni");
    expect(namesAt(5)).not.toContain("nera");
    expect(namesAt(6)).toContain("nera");
    expect(encyclopedia(5).map((a) => a.title)).not.toContain("The Quiet Map");
    expect(encyclopedia(6).map((a) => a.title)).toContain("The Quiet Map");
    expect(
      dossiers(7, [])
        .flatMap((person) => person.notes)
        .every((n) => n.after <= 7)
    ).toBe(true);
  });

  it("gives every speaker a dossier and preserves the five final accounts", () => {
    const flags = ["ring=dockhands", "tram=nera", "ferry=ari", "map=lift"];
    const final = dossiers(10, flags);
    expect(final.map((person) => person.name).sort()).toEqual(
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
      const notes = final.find((person) => person.id === id)!.notes;
      expect(notes).toContainEqual({ after: 10, text: line });
    }
    expect(
      dossiers(9, flags)
        .flatMap((person) => person.notes)
        .some((n) => n.after === 10)
    ).toBe(false);
  });

  it("distinguishes optional rescues from assistance earned elsewhere", () => {
    expect(fieldScene(3, ["enemy=spared"])[0].line).not.toContain("medic");
    expect(fieldScene(3, ["medic=saved"])[0].line).toContain("medic");
    expect(fieldScene(6, ["winch=saved"])[0].line).toContain("tree");
    expect(fieldScene(6, ["riggers=saved"])[0].line).toContain("my people");
  });

  it.each([
    ["tow=garden", "garden", "Every fever tree", "come apart"],
    ["tow=workshop", "workshop", "three beans", "lathe"],
  ])(
    "carries the one surviving building through the comic, journal and walk for %s",
    (flag, saved, sela, tarn) => {
      expect(comicPage(9, [flag]).panels[0][1]).toContain(saved);
      const notes = dossiers(9, [flag]).find((person) => person.id === "sela")!.notes;
      expect(notes.find((note) => note.after === 9)!.text).toContain(saved);
      const accounts = epilogueAccounts([flag, "ring=vale", "tram=ari"]);
      expect(accounts.sela).toContain(sela);
      expect(accounts.tarn).toContain(tarn);
    }
  );

  it("records who overruled the gun order", () => {
    function renn(flags: string[]) {
      return dossiers(9, flags)
        .find((p) => p.id === "renn")!
        .notes.find((n) => n.after === 9)!.text;
    }
    expect(renn(["enemy=spared", "winch=saved", "train=beacon"])).toContain("herself");
    expect(renn(["tram=nera"])).toContain("relieved");
    expect(renn(["map=lift"])).toContain("reserve rig");
  });
});

describe("the illustrated crossings", () => {
  it("has a unique, lettered four-panel page between each pair of assignments", () => {
    const pages = campaign
      .slice(1)
      .map((m) => comicPage(m.sequence, ["tow=garden", "tram=mora", "ferry=ari", "ring=vale"]));
    expect(new Set(pages.map((p) => p.title)).size).toBe(9);
    for (const page of pages) {
      expect(page.panels).toHaveLength(4);
      for (const [alt, caption] of page.panels) {
        expect(alt).toBeTruthy();
        expect(typeof caption === "string" ? caption : caption?.text).toBeTruthy();
      }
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
    const ari = dossiers(9, later).find((p) => p.id === "ari")!;
    expect(ari.notes[0].text).toContain("sealed");
  });
});
