import type { Encounter } from "../encounters";
import { at, contest, fight, flee, guard, hunt, task, wave } from "./author";

const officer = "retrieval-officer";

const beforeTheTurn = fight({
  map: "depot",
  shiftRound: 2,
  tasks: [
    task("west", "breach", at(3, 2)),
    task("north", "breach", at(8, 2), 1, { after: ["west"] }),
    task("residents", "hold", at(9, 6), 2, { after: ["north"] }),
  ],
  enemies: [],
  waves: [
    wave("west", [hunt(officer, at(6, 2)), contest(officer, at(8, 3), "north")], "officers"),
    wave("final", [
      contest(officer, at(10, 5), "residents"),
      hunt(officer, at(10, 1)),
      hunt(officer, at(10, 7)),
    ]),
    wave("residents.1", [contest(officer, at(10, 7), "residents"), hunt(officer, at(10, 2))]),
  ],
});

const receivingLight = fight({
  map: "receiving",
  layout: "quay",
  shiftRound: 2,
  tasks: [
    task("survey", "breach", at(4, 2)),
    task("anchor", "breach", at(9, 1), 2),
    task("exit", "defeat", at(13, 7), 2),
    task("equipment", "defeat", at(7, 7), 1, { optional: true }),
  ],
  enemies: [
    contest(officer, at(6, 3), "survey"),
    contest(officer, at(9, 2), "anchor"),
    guard("brace-carrier", at(12, 6), "exit"),
    guard(officer, at(12, 7), "exit"),
    flee(officer, at(7, 6), "equipment", at(14, 1)),
  ],
  waves: [
    wave("survey", [hunt(officer, at(7, 1))]),
    wave("anchor", [hunt(officer, at(14, 1)), hunt(officer, at(7, 1))]),
    wave("final", [hunt(officer, at(14, 4)), hunt(officer, at(14, 8)), hunt(officer, at(8, 1))]),
  ],
});

const runaway = fight({
  map: "receiving",
  shiftRound: 3,
  tasks: [
    task("keys", "breach", at(9, 2)),
    task("route", "breach", at(9, 6), 3),
    task("detained", "defeat", at(7, 1), 1, { optional: true }),
  ],
  enemies: [
    contest("departure-auxiliary", at(8, 3), "keys", { cast: "davi-senn" }),
    contest(officer, at(8, 5), "route"),
    guard("lock-engineer", at(10, 4), "route"),
    contest("brace-carrier", at(9, 7), "route"),
    guard(officer, at(8, 1), "detained"),
  ],
  waves: [
    wave("keys", [hunt(officer, at(6, 6))]),
    wave("route.1", [hunt(officer, at(10, 7))]),
    wave("route.2", [
      contest(officer, at(10, 3), "route"),
      guard("lock-engineer", at(10, 1), "route"),
    ]),
    wave("final", [contest(officer, at(10, 7), "route"), hunt(officer, at(10, 1))]),
  ],
});

const theUnreceived = fight({
  map: "civic",
  shiftRound: 3,
  tasks: [
    task("house-a", "breach", at(4, 1)),
    task("house-b", "breach", at(9, 3), 2),
    task("house-c", "hold", at(9, 7), 2),
    task("medic", "breach", at(6, 6), 2, { optional: true, reward: "heal" }),
  ],
  enemies: [
    hunt("restraint-drone", at(4, 5)),
    contest(officer, at(8, 3), "house-b"),
    contest("brace-carrier", at(9, 2), "house-b"),
    contest(officer, at(8, 7), "house-c"),
  ],
  waves: [
    wave("house-a", [hunt(officer, at(10, 1))]),
    wave("house-b", [contest(officer, at(10, 1), "house-c")]),
    wave("house-c.1", [
      contest(officer, at(10, 5), "house-c"),
      hunt("restraint-drone", at(6, 1)),
      hunt(officer, at(6, 7)),
    ]),
    wave("final", [contest(officer, at(6, 7), "house-c"), hunt("restraint-drone", at(10, 1))]),
  ],
});

export const actOne: readonly Encounter[] = [beforeTheTurn, receivingLight, runaway, theUnreceived];
