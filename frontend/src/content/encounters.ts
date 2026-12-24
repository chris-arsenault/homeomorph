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
      "Mara: That bridge with the houses on it? We call it the Span. We live there. A tram just came through my bedroom wall. Set both braces and get our neighbours into shelter. The middle crossing moves north in round 2.",
    resolution:
      "The last wheelchair clears the tracks. Fire crews wave from the rooftops of the Span. Iven hears a tiny sound behind the tiles.",
    tasks: [
      task("west", "Brace the west rail", 3, 2),
      task("north", "Brace the north rail", 8, 2),
      task("residents", "Guide residents to shelter", 9, 6),
    ],
    enemies: [],
    shiftRound: 2,
    deadline: 0,
    reinforcement: null,
    choices: [
      [
        "careful-routes",
        "Tear out the tiles",
        "Whatever is ringing in there has waited long enough.",
      ],
    ],
  },
  {
    hold: null,
    map: "receiving",
    briefing:
      "Sela: One ship came down in the market. I got halfway through bandaging the pilot before the sun went out. Look up. There must be a thousand of them. Their troops are dragging people aboard. Get the pilots clear, brace the dock and lift the market gate.",
    resolution:
      "The gate lifts a handspan. People roll through on their sides. A face fills every window on the quay. Commander Ossa Renn speaks from the flagship.",
    tasks: [
      task("survey", "Rescue the fallen pilots", 4, 2),
      task("anchor", "Brace the cracked dock", 9, 2),
      task("exit", "Lift the market gate", 9, 6),
      task("equipment", "Salvage Vale’s winch", 7, 7, 1, "shared-repair"),
    ],
    enemies: [post("retrieval-officer", 6, 3), post("retrieval-officer", 8, 5)],
    shiftRound: 2,
    deadline: 7,
    reinforcement: null,
    choices: [
      ["shared-repair", "Tow the wreck to Vale", "Save his heavy lifting gear for the ring."],
      [
        "open-passage",
        "Ram the blockade with the wreck",
        "Clear a channel for the civilian ferries.",
      ],
    ],
  },
  {
    hold: null,
    map: "receiving",
    briefing:
      "Tarn: They’ve packed a whole platform into one tram. The key washed down here. Get it out of the sump and break the wheel clamps. We need both before that ship hauls the car off the rails.",
    resolution:
      "The tram drops onto the canal line and tears the tow hook out of the ship. On the roof, Iven plugs his headset into a nest of sparking wires.",
    tasks: [
      task("keys", "Fish out the switch key", 9, 2),
      task("route", "Break the wheel clamps", 9, 6, 3),
      task("detained", "Free the ferry pilots", 7, 1, 2, "open-passage"),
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
        "Pull the boarding party onto the roof",
        "Bring the stranded officers with you before the tram dives into the tunnel.",
      ],
      [
        "local-truth",
        "Climb the mast and fire the first beacon",
        "Show the next district how to find the gap in the fleet.",
      ],
    ],
  },
  {
    map: "civic",
    briefing:
      "Sela: Someone’s beating a spoon on the pipe. The sound follows me upstairs. We can patch the two roof aerials into the kitchen phone. The switch springs back, so keep a hand on it while we listen.",
    resolution:
      "For a moment the steam clears. In the kitchen window, above the clouds, a second kitchen hangs upside down. A woman lifts a spoon to the glass.",
    tasks: [
      task("house-a", "Rig west aerial", 4, 1),
      task("house-b", "Rig east aerial", 9, 3, 2),
      task("house-c", "Hold the kitchen switch", 9, 7, 2),
      task("medic", "Rescue the fleet medic", 6, 6, 2, "mercy"),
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
        "Lower a rope to the stranded patrol",
        "Mara stays on the roof until every white coat is up.",
      ],
      [
        "local-truth",
        "Light the roof beacons",
        "Give the districts a way to find each other when the streets go dark.",
      ],
    ],
  },
  {
    hold: null,
    map: "orchard",
    briefing:
      "Ari: We get one crossing before Renn sends the gunships back. Even the pilots have gone ashore. There’s hot bread at the gate and two people on the jetty who haven’t seen each other in six years.",
    resolution:
      "The whistle blows. On the far side of the ferry, a gangway unfolds towards a wall of cloud. Iven stands on the last plank.",
    tasks: [
      task("gather", "Meet Ari at the gate", 4, 2),
      task("crossing", "Find Sela by the ovens", 7, 4),
      task("transport", "Visit Eni on deck", 10, 6),
      task("guide", "Join Iven on the jetty", 8, 1),
    ],
    enemies: [],
    shiftRound: 0,
    deadline: 0,
    reinforcement: null,
    choices: [
      [
        "public-passengers",
        "Set every lantern blazing",
        "Give the families searching from shore a chance to see each other.",
      ],
      [
        "private-passengers",
        "Slip past in the dark",
        "Carry people the fleet is hunting under the noses of the gunships.",
      ],
      ["ari-trusted", "Give Ari the helm", "Take the lead boat out to rally the scattered pilots."],
    ],
  },
  {
    hold: null,
    map: "works",
    briefing:
      "Iven: It’s Nacre in miniature. There’s even a chip in the roof where I dropped a spanner. Wind both drums, then throw the drive lever. We can watch the next hour happen in seconds. Get off the surveyors’ sights before they fire.",
    resolution:
      "The model runs. A brass orchard swings up from underneath the table. Three hooks miss it by a hair. A tiny street of houses hangs on the other end of the chain.",
    tasks: [
      task("record-a", "Wind the sky drum", 8, 1, 2),
      task("record-b", "Wind the canal drum", 9, 6, 2),
      task("transmit", "Run the Quiet Map", 10, 4, 3),
      task("privacy", "Free the clinic lift", 6, 7, 2, "private-records"),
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
        "Send the ring’s rhythm up the beacon chain",
        "The districts can time their crossings to the moving bridges.",
      ],
      [
        "private-records",
        "Turn the drive shaft into a hidden escape lift",
        "Give Sela a way to smuggle the wounded past the fleet.",
      ],
    ],
  },
  {
    hold: null,
    map: "works",
    briefing:
      "Nera: No ship fits down that shaft. We need the ring, and the clamps I helped install are tearing it apart. Cut any relay to stop the pulse, then take down the other two. The engineers can still push the pressure to eight.",
    resolution:
      "The first free spoke rises through the pump hall floor. In the spray, a fleet engineer hangs by his knees from a ladder, laughing.",
    tasks: [
      task("relay-a", "Shear the upper relay", 8, 1, 3),
      task("relay-b", "Cut the hub relay", 10, 4, 3),
      task("relay-c", "Blow the lower relay", 8, 7, 3),
      task("vale", "Haul Vale’s team clear", 6, 6, 2, "shared-repair"),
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
        "Bring Vale onto the anchor crew",
        "His engineers can rig the three catches before you reach them.",
      ],
      [
        "independent-repair",
        "Give the dockhands the cutting torches",
        "They can split the jammed gears and salvage steel for new benches.",
      ],
    ],
  },
  {
    map: "civic",
    hold: { task: "relay-c", label: "Ferries across" },
    briefing:
      "Mara: There are still people on the Span. The ferries are flying blind between the spokes. Light the landing and start the tram for everyone left on the bridge. Eni needs a voice on that kitchen switch for each of three crossings.",
    resolution:
      "Three ferries come out of the storm. The last tram is clear of the bridge, hanging on a single rail. A man in a torn coat climbs out of its rear window.",
    tasks: [
      task("relay-a", "Light the landing", 4, 1),
      task("relay-b", "Launch the last tram", 9, 3),
      task("relay-c", "Guide three ferries", 9, 7, 3),
      task("witness", "Save the beacon crew", 6, 6, 2, "local-truth"),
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
        "Trust Mora to drive the tram home",
        "Put him at the controls with the families he nearly left behind.",
      ],
      [
        "ari-trusted",
        "Call Ari for a tow",
        "The flotilla can pull the tram in and hold the escape lane.",
      ],
      [
        "nera-speaks",
        "Let Nera call her watch",
        "Ask the flagship crew to turn their own guns away and catch the tram.",
      ],
    ],
  },
  {
    hold: null,
    map: "anchor",
    briefing:
      "Mara: All clear on the Span. I can see my washing on the line. Catch all three anchors, break Renn’s lock and keep the ferries clear. The crossing shuts in round 3 and returns in round 6. We have one tug. It can lift one building before we drop our street.",
    resolution:
      "Three cables sing. High Orchard swings below them, close enough to see faces in the windows. The fleet’s last gun turns towards the release pin.",
    tasks: [
      task("anchor-a", "Catch the school tower", 4, 1, 3),
      task("anchor-b", "Catch the east terraces", 9, 2, 3),
      task("anchor-c", "Catch the spring house", 8, 7, 3),
      task("renn", "Break Renn’s central lock", 10, 4, 3),
      task("passage", "Open the ferry lane", 10, 7),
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
        "Tow Sela’s rooftop garden. Cut the Span.",
        "The fever trees and their seed beds come with us. Tarn’s workshop goes down with our homes.",
      ],
      [
        "shared-authority",
        "Tow Tarn’s workshop. Cut the Span.",
        "Save the only lathe that can turn an anchor tooth. The rooftop garden falls with the street.",
      ],
    ],
  },
  {
    hold: null,
    map: "depot",
    briefing:
      "Iven: Mind the gap outside the ticket hall. Habit took me three steps towards home before I remembered. There’s a path through the old dispatch office now. You’ll want to see what’s on the other side.",
    resolution:
      "A door opens behind the dispatch desk. Sunlight falls across a woman in a floury apron. Mara takes a step towards her and stops.",
    tasks: [
      task("mara", "Walk with Mara", 4, 1),
      task("iven", "Find Iven by the gangway", 8, 1),
      task("sela", "Meet Sela in the sun", 9, 4),
      task("tarn", "Sit beside Tarn", 8, 7),
      task("nera", "Find Nera at the rail", 4, 7),
    ],
    enemies: [],
    shiftRound: 0,
    deadline: 0,
    reinforcement: null,
    choices: [
      [
        "report-stay",
        "Stay for breakfast",
        "The crew pulls up four more chairs. Halfway through breakfast Mara catches her mother staring. “I’m trying to get used to the grey,” her mother says. Mara reaches across and pulls a white hair out of her mother’s sleeve. “You first.”",
      ],
      [
        "report-passage",
        "Take the first boat out",
        "They put the cook at the wheel. She steers them straight through a school arch and out above the fleet. A thousand white hulls turn gold in the morning sun. “Again,” she says, before anyone can offer to take over.",
      ],
      [
        "report-repair",
        "Build a way across the gap",
        "By sunset a footbridge reaches the first of the new terraces. At both ends people wait for the other side to go first. Then a little girl runs the whole length of it to catch a dog.",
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
