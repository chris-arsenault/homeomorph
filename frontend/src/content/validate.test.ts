import { describe, expect, it } from "vitest";
import { campaign } from "./campaign";
import { characters } from "./characters";
import { enemies } from "./enemies";
import { skillChoices } from "./skills";
import type { GameContent } from "./validate";
import { validateContent } from "./validate";
import { encounters, mapTiles } from "./encounters";
import { validateCampaign, validateDeployment } from "./validateEncounters";

const content: GameContent = {
  missions: campaign,
  characters,
  enemies,
  skills: skillChoices,
};

describe("validateContent", () => {
  it("validates playable maps and rejects deleted campaign content", () => {
    expect(validateCampaign()).toEqual([]);
    expect(validateContent({ ...content, missions: campaign.slice(0, 8) })).toContain(
      "Campaign requires nine missions and an epilogue."
    );
  });
  it("accepts the authored Homeomorph foundation", () => {
    expect(validateContent(content)).toEqual([]);
  });

  it("finds duplicate ids and campaign gaps", () => {
    const broken: GameContent = {
      ...content,
      missions: [campaign[0], { ...campaign[0], sequence: 2 }],
    };

    expect(validateContent(broken)).toContain("Duplicate content id: before-the-turn.");
    expect(validateContent(broken)).toContain(
      "Campaign sequence must be contiguous; expected 1, found 2."
    );
  });

  it("finds an incomplete skill tier", () => {
    const broken: GameContent = {
      ...content,
      skills: skillChoices.filter((skill) => skill.id !== "mara-holdfast"),
    };

    expect(validateContent(broken)).toContain("mara must have two distinct choices at tier 1.");
  });
});

describe("encounter deployments", () => {
  it("rejects overlapping or off-board placements and unknown reserve roles", () => {
    const encounter = structuredClone(encounters[1]);
    encounter.enemies[0].position = encounter.enemies[2].position;
    encounter.enemies[1].position = { x: 16, y: 3 };
    encounter.waves[0].units[0].role = "unknown";
    expect(validateDeployment(encounter, mapTiles(1))).toEqual([
      "spawn or objective outside playable terrain.",
      "overlapping spawn.",
      "unknown enemy.",
    ]);
  });

  it("keeps six starting opponents as an upper bound", () => {
    const encounter = structuredClone(encounters[8]);
    encounter.enemies.push({ ...encounter.enemies[0], position: { x: 3, y: 5 } });
    expect(validateDeployment(encounter, mapTiles(8))).toContain("enemy budget exceeded.");
  });

  it("rejects an objective nobody fights over and a mission without a last wave", () => {
    const encounter = structuredClone(encounters[1]);
    encounter.waves = [];
    encounter.enemies = encounter.enemies.filter((post) => post.goal !== "survey");
    const errors = validateDeployment(encounter, mapTiles(1));
    expect(errors).toContain("missing final wave.");
    expect(errors).toContain("survey has no fight.");
  });
});
