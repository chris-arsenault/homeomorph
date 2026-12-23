import type { Point, TaskDefinition } from "./types";
import boards from "./boards.json";

export interface Encounter {
  map: keyof typeof boards.maps;
  briefing: string;
  resolution: string;
  tasks: TaskDefinition[];
  enemies: { id: string; position: Point }[];
  shiftRound: number;
  deadline: number;
  hold: { task: string; label: string } | null;
  reinforcement: string | null;
  choices: readonly [string, string, string][];
}

function task(
  id: string,
  name: string,
  x: number,
  y: number,
  needed = 1,
  flag: string | null = null
): TaskDefinition {
  return { id, name, position: { x, y }, needed, optional: flag !== null, flag };
}

function post(id: string, x: number, y: number) {
  return { id, position: { x, y } };
}

export const encounters: readonly Encounter[] = [
  {
    hold: null,
    map: "depot",
    briefing:
      "Mara: The streets will shift for three days. Check the west and north thresholds and get the last chairs into shelter. When round 2 starts, the violet crossing closes and the upper passage opens.",
    resolution:
      "The last wheelchair rolls into shelter. Behind the old dispatch desk, a strip of loose tile comes away in Iven’s hand.",
    tasks: [
      task("west", "Inspect west threshold", 3, 2),
      task("north", "Brace north threshold", 8, 2),
      task("residents", "Guide residents to shelter", 9, 6),
    ],
    enemies: [],
    shiftRound: 2,
    deadline: 0,
    reinforcement: null,
    choices: [
      [
        "careful-routes",
        "Publish the maintenance report",
        "The crew records the neglected routes openly.",
      ],
    ],
  },
  {
    hold: null,
    map: "receiving",
    briefing:
      "Sela: The surveyors found a crack. Their commander just declared emergency custody. Get the survey team off the dock, check the anchor and open the market exit. People are being taken aboard against their will.",
    resolution:
      "The market shutters lift. Above the noise of the crowd, Commander Ossa Renn asks for a private line to the crew.",
    tasks: [
      task("survey", "Guide surveyors from the dock", 4, 2),
      task("anchor", "Inspect damaged anchor", 9, 2),
      task("exit", "Open market escape", 9, 6),
      task("equipment", "Preserve survey equipment", 7, 7, 1, "shared-repair"),
    ],
    enemies: [post("retrieval-officer", 6, 3), post("retrieval-officer", 8, 5)],
    shiftRound: 2,
    deadline: 7,
    reinforcement: null,
    choices: [
      [
        "shared-repair",
        "Return the survey instruments",
        "A surveyor keeps a copy of the crew's measurements.",
      ],
      [
        "open-passage",
        "Use the instruments to open another exit",
        "Residents gain a second way through custody.",
      ],
    ],
  },
  {
    hold: null,
    map: "receiving",
    briefing:
      "Tarn: That drain runs to the east office. Recover the keys there and free the concourse. The lock has three catches. Send a pair to work faster, or split up to reach the passengers.",
    resolution:
      "The boards light up. One of the transit keys releases six years of mail for Iven Ro. Then a call comes through.",
    tasks: [
      task("keys", "Recover transit keys", 9, 2),
      task("route", "Release concourse lock", 9, 6, 3),
      task("detained", "Release detained passengers", 7, 1, 2, "open-passage"),
    ],
    enemies: [
      post("retrieval-officer", 6, 6),
      post("brace-carrier", 7, 6),
      post("retrieval-officer", 6, 2),
      post("departure-auxiliary", 9, 1),
    ],
    shiftRound: 3,
    deadline: 7,
    reinforcement: "retrieval-officer",
    choices: [
      [
        "mercy",
        "Give the retreating officers safe passage",
        "An officer reports that Crew Seven kept its word.",
      ],
      [
        "local-truth",
        "Broadcast the custody orders",
        "The districts hear the orders in the commander's own words.",
      ],
    ],
  },
  {
    map: "civic",
    briefing:
      "Sela: Three kitchens marked empty. I can hear someone knocking on the pipe. Reconnect the west and east lines. The switch in the lower kitchen springs back. Somebody has to hold it down while they answer.",
    resolution:
      "Sela listens until the last household answers. She lays the evacuation register next to Mara’s work sheet.",
    tasks: [
      task("house-a", "Reconnect west household", 4, 1),
      task("house-b", "Reconnect east household", 9, 3, 2),
      task("house-c", "Hold the kitchen line", 9, 7, 2),
      task("medic", "Protect the field medic", 6, 6, 2, "mercy"),
    ],
    enemies: [
      post("restraint-drone", 4, 5),
      post("retrieval-officer", 6, 3),
      post("brace-carrier", 7, 3),
      post("retrieval-officer", 8, 7),
    ],
    shiftRound: 3,
    deadline: 6,
    hold: { task: "house-c", label: "Kitchen line" },
    reinforcement: "restraint-drone",
    choices: [
      [
        "mercy",
        "Share supplies with the field medic",
        "The medic will treat people from either side.",
      ],
      [
        "local-truth",
        "Publish the omitted register",
        "The Assembly must answer for every missing address.",
      ],
    ],
  },
  {
    hold: null,
    map: "orchard",
    briefing:
      "Ari: The pilots have a truce until we cast off. We’ve got four different answers to a simple question. Who gets to see the passenger book?",
    resolution:
      "The ferry sounds its whistle. Ari Tann lays the passenger book on the rail and offers Eni Ro a pen.",
    tasks: [
      task("gather", "Meet Ari at the gate", 4, 2),
      task("crossing", "Find Sela at the shelter", 7, 4),
      task("transport", "Visit Eni on deck", 10, 6),
      task("guide", "Join Iven and the guide", 8, 1),
    ],
    enemies: [],
    shiftRound: 0,
    deadline: 0,
    reinforcement: null,
    choices: [
      [
        "public-passengers",
        "Publish the passenger list",
        "Public testimony establishes that departure was voluntary.",
      ],
      [
        "private-passengers",
        "Seal the passenger list",
        "Residents retain control of their whereabouts.",
      ],
      [
        "ari-trusted",
        "Entrust the record to Ari",
        "Ari will speak for the passengers at the Assembly.",
      ],
    ],
  },
  {
    hold: null,
    map: "works",
    briefing:
      "Iven: The archive is still here. It is the door that moved. Recover both records in either order, then transmit the forecast. Their coordinator strengthens nearby attacks. Surveyors aim at a tile. Step off it before they fire.",
    resolution:
      "The districts hear the warning. Before Iven can send the records, the officer from the ferry puts down her weapon. Her badge reads Nera Quill.",
    tasks: [
      task("record-a", "Recover transition records", 8, 1, 2),
      task("record-b", "Recover concealed forecast", 9, 6, 2),
      task("transmit", "Transmit the Quiet Map", 10, 4, 3),
      task("privacy", "Redact private medical routes", 6, 7, 2, "private-records"),
    ],
    enemies: [
      post("surveyor", 4, 1),
      post("field-coordinator", 9, 4),
      post("retrieval-officer", 6, 4),
      post("surveyor", 10, 6),
      post("restraint-drone", 8, 4),
    ],
    shiftRound: 3,
    deadline: 7,
    reinforcement: "retrieval-officer",
    choices: [
      [
        "local-truth",
        "Release the full engineering record",
        "Neither government can suppress the measurements.",
      ],
      [
        "private-records",
        "Publish with residents' routes protected",
        "The evidence stands without exposing private journeys.",
      ],
    ],
  },
  {
    hold: null,
    map: "works",
    briefing:
      "Nera: I know the service codes. We can cut all three relays. The network adds one pressure each round until we finish a relay. Each engineer adds another on their turn. At eight pressure the anchors fail.",
    resolution:
      "The relays fall silent. Kero Vale, the expedition’s senior engineer, asks to see the orchard supply line.",
    tasks: [
      task("relay-a", "Disable upper lock relay", 8, 1, 3),
      task("relay-b", "Disable central lock relay", 10, 4, 3),
      task("relay-c", "Disable lower lock relay", 8, 7, 3),
      task("vale", "Secure Vale's tools and team", 6, 6, 2, "shared-repair"),
    ],
    enemies: [
      post("lock-engineer", 9, 3),
      post("linebreaker-rig", 6, 4),
      post("retrieval-officer", 4, 6),
      post("brace-carrier", 7, 2),
      post("retrieval-officer", 8, 2),
      post("restraint-drone", 6, 7),
    ],
    shiftRound: 4,
    deadline: 7,
    reinforcement: "lock-engineer",
    choices: [
      [
        "shared-repair",
        "Keep Vale's team working with the crew",
        "Outside engineers join the final repairs.",
      ],
      [
        "independent-repair",
        "Put the network under neighborhood control",
        "Local crews share the procedures openly.",
      ],
    ],
  },
  {
    map: "civic",
    hold: { task: "relay-c", label: "Broadcast" },
    briefing:
      "Mara: The committee cut the public feed. The cook from the lower kitchen has offered us a microphone and the use of her table. Connect both testimonies and give them three rounds on air.",
    resolution:
      "The emergency committee loses its vote. For the first time, residents on both sides of the crossing can question Convenor Jalen Mora directly.",
    tasks: [
      task("relay-a", "Connect residents' testimony", 4, 1),
      task("relay-b", "Connect departure testimony", 9, 3),
      task("relay-c", "Hold the kitchen microphone", 9, 7, 3),
      task("witness", "Protect independent witnesses", 6, 6, 2, "local-truth"),
    ],
    enemies: [
      post("field-coordinator", 4, 4),
      post("retrieval-officer", 4, 3),
      post("brace-carrier", 6, 4),
      post("departure-auxiliary", 7, 7),
      post("retrieval-officer", 8, 3),
      post("restraint-drone", 7, 6),
    ],
    shiftRound: 3,
    deadline: 7,
    reinforcement: "retrieval-officer",
    choices: [
      [
        "mora-speaks",
        "Let Mora answer last",
        "Mora must open the committee minutes to the households.",
      ],
      ["ari-trusted", "Give Ari the final word", "Civilian crews protect the passage lane."],
      [
        "nera-speaks",
        "Give Nera the final word",
        "Safekeeping personnel hear one of their own refuse custody.",
      ],
    ],
  },
  {
    hold: null,
    map: "anchor",
    briefing:
      "Mara: Three anchors to repair. One lane to keep open. Renn’s lock adds one pressure each round until we cut it. The middle crossing closes in round 3 and returns in round 6. Check who answered our call before you split up.",
    resolution:
      "The last anchor catches. As the central lock drops out, a pipe runs cold under Mara’s hand. Someone opens the command channel.",
    tasks: [
      task("anchor-a", "Repair upper anchor", 4, 1, 3),
      task("anchor-b", "Repair east anchor", 9, 2, 3),
      task("anchor-c", "Repair lower anchor", 8, 7, 3),
      task("renn", "Disable Renn's central lock", 10, 4, 3),
      task("passage", "Keep voluntary passage open", 10, 7),
    ],
    enemies: [
      post("surveyor", 4, 4),
      post("retrieval-officer", 4, 6),
      post("field-coordinator", 6, 3),
      post("linebreaker-rig", 6, 4),
      post("lock-engineer", 9, 4),
      post("lock-engineer", 7, 7),
    ],
    shiftRound: 3,
    deadline: 8,
    reinforcement: "retrieval-officer",
    choices: [
      [
        "open-oversight",
        "Place the repairs under public oversight",
        "Every district can inspect the new maintenance record.",
      ],
      [
        "shared-authority",
        "Share authority among local and visiting crews",
        "No single institution controls the routes again.",
      ],
    ],
  },
  {
    hold: null,
    map: "depot",
    briefing:
      "Iven: Same depot. Different garden through the door. Walk the district and speak with five people before filing our report. There is no deadline and nobody to fight.",
    resolution:
      "The depot door now opens onto the orchard. Five signed accounts lie on the dispatch desk beside a blank recommendation sheet.",
    tasks: [
      task("mara", "Hear Mara's account", 4, 1),
      task("iven", "Ask Iven about the voyage", 8, 1),
      task("sela", "Visit Sela's passage office", 9, 4),
      task("tarn", "Inspect Tarn's public workshop", 8, 7),
      task("nera", "Hear Nera's testimony", 4, 7),
    ],
    enemies: [],
    shiftRound: 0,
    deadline: 0,
    reinforcement: null,
    choices: [
      [
        "report-stay",
        "Recommend open civic stewardship",
        "Each district elects a crew to inspect the anchors. At the first inspection, the cook brings Mara’s signed order and a pencil. This time they walk the route together.",
      ],
      [
        "report-passage",
        "Recommend a permanent right of passage",
        "Ari secures a regular civilian crossing in both directions. The first timetable has a blank column for passengers to request new stops.",
      ],
      [
        "report-repair",
        "Recommend shared repair and accountability",
        "The depot keeps two repair books, one here and one aboard the expedition. Each crew signs its work and sends the other a copy.",
      ],
    ],
  },
];

export const deploymentPoints: readonly Point[] = boards.crew;

export function mapTiles(mission: number): string[] {
  const { map, shiftRound } = encounters[mission];
  const tiles = [...boards.maps[map]];
  if (shiftRound > 0) tiles[1] = tiles[1].slice(0, 5) + "#" + tiles[1].slice(6);
  if (mission === 6) tiles[7] = tiles[7].slice(0, 5) + "." + tiles[7].slice(6);
  return tiles;
}
