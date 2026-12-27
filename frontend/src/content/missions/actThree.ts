import type { Encounter } from "../encounters";
import { at, contest, fight, guard, hunt, task, wave } from "./author";
import { aftershape } from "./walks";

const officer = "retrieval-officer";

const tramLine = [
  at(6, 4),
  at(7, 4),
  at(8, 4),
  at(9, 4),
  at(10, 4),
  at(11, 4),
  at(12, 4),
  at(13, 4),
  at(14, 4),
  at(14, 5),
  at(14, 6),
];

const theLastTram = fight({
  map: "civic",
  layout: "tramway",
  shiftRound: 3,
  tasks: [
    task("relay-a", "breach", at(4, 1), 2),
    task("relay-b", "escort", at(6, 4), tramLine.length, { track: tramLine, integrity: 4 }),
    task("relay-c", "hold", at(13, 7), 3),
    task("witness", "defeat", at(6, 7), 1, { optional: true, reward: "spotlight" }),
  ],
  enemies: [
    contest(officer, at(4, 3), "relay-a"),
    hunt("field-coordinator", at(4, 5)),
    contest(officer, at(7, 4), "relay-b"),
    contest("departure-auxiliary", at(12, 7), "relay-c"),
    guard("restraint-drone", at(6, 6), "witness"),
  ],
  waves: [
    wave("relay-a", [hunt(officer, at(6, 1)), hunt(officer, at(6, 8))]),
    wave("relay-b.1", [contest(officer, at(9, 1), "relay-b"), hunt(officer, at(9, 7))]),
    wave("relay-b.5", [
      contest(officer, at(14, 1), "relay-b"),
      hunt("surveyor", at(10, 6)),
      hunt(officer, at(14, 7)),
    ]),
    wave("relay-c.1", [contest(officer, at(9, 7), "relay-c"), hunt("restraint-drone", at(14, 5))]),
    wave("relay-c.2", [contest("brace-carrier", at(9, 7), "relay-c"), hunt(officer, at(14, 1))]),
    wave("final", [hunt(officer, at(14, 1)), hunt(officer, at(9, 7))]),
  ],
});

const anchors = ["anchor-a", "anchor-b", "anchor-c"];

const homeomorph = fight({
  map: "anchor",
  layout: "ring",
  passage: at(7, 1),
  shiftRound: 3,
  returnRound: 6,
  tasks: [
    task("anchor-a", "breach", at(4, 1), 2, { integrity: 3 }),
    task("anchor-b", "breach", at(12, 2), 2, { integrity: 3 }),
    task("anchor-c", "breach", at(8, 8), 2, { integrity: 3 }),
    task("renn", "defeat", at(13, 4), 3, { after: anchors }),
    task("passage", "defeat", at(13, 8), 2),
  ],
  enemies: [
    contest(officer, at(11, 1), "anchor-b"),
    contest(officer, at(8, 7), "anchor-c"),
    guard("lock-engineer", at(13, 4), "renn"),
    guard("linebreaker-rig", at(12, 4), "renn"),
    guard("departure-auxiliary", at(13, 7), "passage"),
    guard("restraint-drone", at(12, 8), "passage"),
  ],
  waves: [
    wave("anchor-a", [contest(officer, at(6, 1), "anchor-a")]),
    wave("anchor-b", [
      contest(officer, at(14, 1), "anchor-b"),
      hunt("field-coordinator", at(8, 4), { unless: "watch=yes" }),
    ]),
    wave("anchor-c", [contest(officer, at(8, 7), "anchor-c"), hunt(officer, at(14, 1))]),
    wave("final", [
      guard("lock-engineer", at(13, 3), "renn"),
      hunt(officer, at(14, 1)),
      hunt(officer, at(8, 5)),
      hunt("restraint-drone", at(14, 7)),
    ]),
  ],
});

export const actThree: readonly Encounter[] = [theLastTram, homeomorph, aftershape];
