import { describe, expect, it } from "vitest";
import { session } from "./gates";
import { playMission } from "./plan";

const crew = ["mara", "iven", "sela", "tarn", "nera"];

describe.each([6, 7, 8])("fight %i with a full roster to choose from", (mission) => {
  it.each(crew)("can be won without %s", (absent) => {
    const roster = crew.filter((id) => id !== absent);
    expect(playMission(session(mission, 1, roster)).outcome).toBe("won");
  });
});
