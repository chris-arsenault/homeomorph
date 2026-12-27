import type { Encounter } from "../encounters";
import type { Streets } from "../streets";
import { at, fight, task } from "./author";

const deck = [1, 2, 3, 4, 5, 6, 7].flatMap((y) => [at(9, y), at(10, y)]);

/**
 * Two canals and a printed timetable. The families are out of the way of the nearest worker, so
 * the crew has to swap sides early to make the last useful openings.
 */
const ferryStreets: Streets = {
  tiles: [
    "############",
    "#...c#..#..#",
    "#.##.#c.#..#",
    "#..#.#..#..#",
    "#....#.c#..#",
    "#.##.#..#..#",
    "#..c.#c.#..#",
    "#....#..#..#",
    "############",
  ],
  streets: [
    { kind: "timed", gate: at(5, 2), cycle: 3, open: [1] },
    { kind: "timed", gate: at(5, 6), cycle: 4, open: [0, 1] },
    { kind: "timed", gate: at(8, 5), cycle: 4, open: [0, 1] },
    { kind: "timed", gate: at(8, 7), cycle: 4, open: [0] },
  ],
  meeting: deck,
  meetingName: "On deck",
  pace: [3, 2],
  families: ["gather", "crossing", "guide"],
};

export const oneCrossing: Encounter = fight({
  map: "orchard",
  shiftRound: 0,
  deadline: 5,
  enemies: [],
  waves: [],
  streets: ferryStreets,
  tasks: [
    task("gather", "visit", at(1, 7)),
    task("crossing", "visit", at(7, 3)),
    task("transport", "visit", at(10, 2)),
    task("guide", "visit", at(6, 7)),
  ],
});

/**
 * Five rooms in a line. Each street has plates in two rooms, so somebody always has to hold a
 * street for the others, and nobody can be left where the rest cannot reach them.
 */
const depotStreets: Streets = {
  tiles: [
    "############",
    "#...#...#..#",
    "#.......#..#",
    "#...#...#..#",
    "#...##.###.#",
    "#...#...#..#",
    "#...#......#",
    "#...#...#..#",
    "############",
  ],
  streets: [
    { kind: "plate", gate: at(4, 2), plates: [at(3, 1), at(5, 7)] },
    { kind: "plate", gate: at(6, 4), plates: [at(3, 7), at(9, 7)] },
    { kind: "plate", gate: at(8, 6), plates: [at(7, 5), at(9, 1)] },
    { kind: "plate", gate: at(10, 4), plates: [at(1, 7), at(9, 3)] },
  ],
  meeting: [1, 2, 3].flatMap((y) => [at(9, y), at(10, y)]),
  meetingName: "At the dispatch desk",
  pace: [4, 4],
  families: [],
};

export const aftershape: Encounter = fight({
  map: "depot",
  shiftRound: 0,
  enemies: [],
  waves: [],
  streets: depotStreets,
  tasks: [
    task("mara", "visit", at(2, 1)),
    task("iven", "visit", at(6, 2)),
    task("sela", "visit", at(6, 6)),
    task("tarn", "visit", at(10, 6)),
    task("nera", "visit", at(10, 2)),
  ],
});
