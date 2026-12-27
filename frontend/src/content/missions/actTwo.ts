import type { Encounter } from "../encounters";
import { at, contest, fight, guard, hunt, task, wave } from "./author";
import { oneCrossing } from "./walks";

const officer = "retrieval-officer";

const theQuietMap = fight({
  map: "works",
  shiftRound: 3,
  tasks: [
    task("record-a", "breach", at(8, 1), 3),
    task("record-b", "breach", at(9, 6), 2),
    task("transmit", "protect", at(10, 4), 3, { after: ["record-a", "record-b"], integrity: 3 }),
    task("privacy", "breach", at(6, 7), 2, { optional: true, reward: "cover" }),
  ],
  enemies: [
    hunt("surveyor", at(4, 1)),
    hunt(officer, at(6, 4)),
    contest(officer, at(8, 2), "record-a"),
    guard("surveyor", at(10, 6), "record-b"),
    hunt("restraint-drone", at(8, 4)),
  ],
  waves: [
    wave("record-a", [hunt(officer, at(10, 1)), hunt("restraint-drone", at(6, 1))]),
    wave("record-b", [hunt(officer, at(10, 7)), hunt(officer, at(6, 7))]),
    wave("final", [
      contest("linebreaker-rig", at(8, 5), "transmit"),
      hunt("field-coordinator", at(10, 1)),
    ]),
    wave("transmit.1", [contest(officer, at(10, 1), "transmit"), hunt(officer, at(6, 7))]),
    wave("transmit.2", [contest(officer, at(10, 7), "transmit")]),
  ],
});

const aSafeShape = fight({
  map: "works",
  layout: "relays",
  passage: at(6, 1),
  shiftRound: 4,
  tasks: [
    task("relay-a", "breach", at(9, 1), 3),
    task("relay-b", "defeat", at(13, 4), 1),
    task("relay-c", "breach", at(8, 8), 4),
    task("vale", "breach", at(7, 6), 2, { optional: true }),
  ],
  enemies: [
    guard("lock-engineer", at(11, 1), "relay-a"),
    contest(officer, at(9, 2), "relay-a"),
    guard("linebreaker-rig", at(13, 4), "relay-b"),
    guard("lock-engineer", at(10, 8), "relay-c"),
    contest("brace-carrier", at(9, 7), "relay-c"),
    hunt(officer, at(8, 4)),
  ],
  waves: [
    wave("relay-a", [
      hunt(officer, at(14, 1)),
      hunt("restraint-drone", at(7, 1)),
      hunt(officer, at(14, 8)),
    ]),
    wave("relay-c", [
      hunt(officer, at(14, 8)),
      guard("lock-engineer", at(14, 6), "relay-b", { unless: "vale" }),
      hunt(officer, at(7, 1)),
    ]),
    wave("final", [
      hunt(officer, at(14, 1)),
      hunt(officer, at(14, 8)),
      hunt("field-coordinator", at(7, 1)),
    ]),
  ],
});

export const actTwo: readonly Encounter[] = [oneCrossing, theQuietMap, aSafeShape];
