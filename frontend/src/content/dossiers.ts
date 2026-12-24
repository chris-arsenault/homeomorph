import { characters } from "./characters";
import { rennFate } from "./scenes";
import { epilogueAccounts } from "./testimony";

export const names: Record<string, string> = {
  ...Object.fromEntries(characters.map((character) => [character.id, character.name])),
  renn: "Commander Ossa Renn",
  ari: "Ari Tann",
  eni: "Eni Ro",
  vale: "Kero Vale",
  mora: "Convenor Jalen Mora",
};

type Flags = readonly string[];
type Note = readonly [number, string | ((flags: Flags) => string)];

interface Dossier {
  id: string;
  after: number;
  role: string;
  portrait: string;
  quote: string;
  notes: readonly Note[];
}

function crossing(flags: Flags) {
  if (flags.includes("private-passengers"))
    return "Ari sealed the cabin shutters with strips of a good coat. In the dark, the people the fleet was hunting could sit up straight for the first time since boarding.";
  if (flags.includes("public-passengers"))
    return "Ari ran the length of the deck lighting lamps. Across the water came the answering lights, whole families standing at their windows.";
  return "Ari took the helm and called the other pilots. Each time another ferry fell in behind, Ari gave the wheel a little kiss.";
}

function rennOutcome(flags: Flags) {
  const outcome = rennFate(flags);
  if (outcome === "stand-down")
    return "Renn gave the order to stand down herself. Her hand stayed on the transmitter until the last ship answered.";
  if (outcome === "relieved")
    return "Her watch relieved her of command. Out of habit she stepped aside to let them reach the controls. Then she understood what she’d done.";
  return "Crew Seven cut the reserve rig. For a few seconds Renn kept working the dead controls, trying to bring the clamps back up.";
}

function lastTow(flags: Flags) {
  return flags.includes("open-oversight")
    ? "The tow brought Sela’s garden in. When she saw the empty bolt holes where the workshop roof had joined it, she sat down in the soil."
    : "Tarn’s workshop came in on the tow. Sela watched the garden go down until the white flowers were too small to see.";
}

const people: readonly Dossier[] = [
  {
    id: "mara",
    after: 0,
    role: "Turn captain · Crew Seven",
    portrait:
      "Mara calls the roll twice. The second time she walks the length of the Span, putting a hand on each door as she goes. She can do the whole street in the dark. On the last landing she always takes an extra step, as if there ought to be one more stair.",
    quote: "If I say a place is clear, I’ve been inside it.",
    notes: [
      [
        4,
        "Seventeen years ago an apprentice cut the bridge to the High Orchard on Mora’s word that it was empty. Today the apprentice heard her mother’s voice coming through a kitchen wall.",
      ],
      [
        8,
        "Mara kept a hand on the kitchen line while the ferries crossed. Between calls, she and her mother worked out how old they both were.",
      ],
    ],
  },
  {
    id: "iven",
    after: 0,
    role: "Route-reader · Crew Seven",
    portrait:
      "Iven marks a little fork on his charts wherever the crew can stop for dinner. On his oldest chart somebody else drew forks too. For six years he’s folded it inside out to keep those marks from wearing away.",
    quote: "A shortcut’s only good if you can explain it to someone carrying soup.",
    notes: [
      [
        3,
        "When the prison train came free, so did seventy-three messages from Eni. Iven played the beginning of each one. He wanted to hear his older sibling say his name.",
      ],
      [5, "At the Low Orchard landing he got the old chart out. Eni drew a fork on the ferry."],
    ],
  },
  {
    id: "sela",
    after: 0,
    role: "Medic · Crew Seven",
    portrait:
      "Sela grows the Span’s seed garden on the roof. Some beds hold a single plant. Some have six colours of bean tangled round the same pole. She can tell a good year by the number of people who come up to help and fall asleep in the sun.",
    quote: "Let the last two pears go soft. I want the pips.",
    notes: [
      [
        4,
        "When Mara recognised the voice in the wall, Sela took over holding the switch. It left Mara both hands to cup around the mouthpiece.",
      ],
      [
        6,
        "The little brass Span on the Quiet Map has a flat roof. Sela asked Tarn for a dab of green paint.",
      ],
      [9, lastTow],
    ],
  },
  {
    id: "tarn",
    after: 0,
    role: "Structure technician · Crew Seven",
    portrait:
      "Tarn built his workbench into the ribs of the Span. On windy days the bridge flexes and the bottom drawer slides open. He keeps the biscuits in there. Anyone who comes in out of the weather gets offered one.",
    quote: "Look at the teeth on that wheel. Somebody filed those by hand.",
    notes: [
      [
        6,
        "He ran the brass mechanism backwards to see if he could lift the High Orchard and keep the Span. The little bridge rose beautifully. The district sank out of sight.",
      ],
      [
        7,
        "Under the ring, he felt the clamps come off through the soles of his boots. It was the first time he’d felt Nacre move freely since the invasion.",
      ],
    ],
  },
  {
    id: "renn",
    after: 2,
    role: "Expedition commander · Safekeeping",
    portrait:
      "Ossa Renn was eight when her mother put her through an evacuation hatch and stayed behind to count the others. For years Renn slept with a fist closed around the ticket. She can still tell you which corner had been clipped.",
    quote: "I can find you another place to live. Tell me where to find you another hour.",
    notes: [
      [
        6,
        "Renn ordered Nera to smash the Quiet Map. When no answer came, she tried again, this time using Nera’s first name.",
      ],
      [9, rennOutcome],
    ],
  },
  {
    id: "vale",
    after: 2,
    role: "Senior stabilization engineer · Safekeeping",
    portrait:
      "Kero Vale can put a clamp across a widening crack from the deck of a ship in motion. Back aboard he cleans the threads with a soft brush, picking out bits of tile in colours he’ll never see again.",
    quote: "Get me close enough to see the grout. I can take it from there.",
    notes: [
      [
        7,
        "The bolts held. The ring around them was about to shatter. Vale knew the sound of a thread giving way, and this time he was glad to hear it.",
      ],
      [
        9,
        "Vale watched three anchors catch the High Orchard. Afterwards, with the noise still in his ears, he could feel the weight of the Span leaving the ring.",
      ],
    ],
  },
  {
    id: "eni",
    after: 3,
    role: "Navigator · Civilian ferry",
    portrait:
      "Eni Ro left Nacre six years ago. They learned to steer by watching the reflection of a landing in the water. When two quays hang one above the other in the sky, the water tells you which one you can reach.",
    quote: "Iven, if you get a whole lot of these at once, start with the short one.",
    notes: [
      [
        5,
        "Eni had rehearsed what to say when they saw Iven. Then he got a coat button caught in their hair and the first thing out was the same old plea to hold still.",
      ],
      [
        10,
        "When the garden bell rang twice for fruit to spare, Iven drew a little fork on Eni’s new chart. It’s right where the bridge used to be.",
      ],
    ],
  },
  {
    id: "ari",
    after: 4,
    role: "Ferry organizer · Departure Circle",
    portrait:
      "Ari Tann sleeps in a hammock at the Low Orchard landing. A loose board in the ramp creaks whenever someone comes down to the water. Ari has paid twice to have the boards on either side repaired.",
    quote: "If you change your mind halfway up the ramp, I’ll carry your bag back down.",
    notes: [
      [5, crossing],
      [
        8,
        "Three crossings in a turning sky. Ari knew which ferry was coming by the sound its engine made down the kitchen line.",
      ],
    ],
  },
  {
    id: "mora",
    after: 4,
    role: "Convenor · Nacre Assembly",
    portrait:
      "Jalen Mora ran the bridge gang last Turn. He was the last man to cross from High Orchard. He told Mara everyone was out. Seventeen years later she can still give him his exact words.",
    quote: "She was an apprentice. I was the one she was supposed to be able to ask.",
    notes: [
      [
        6,
        "Mora built his first house on the Span. When Mara tells him what the little brass street is for, he asks how many are still out there.",
      ],
      [
        8,
        (flags) =>
          flags.includes("mora-speaks")
            ? "Mora went back for the stragglers. He drove the last tram home with the cab window open so he could hear anyone calling."
            : "Mora went back down the Span to bring out the stragglers. At each door he waited for an answer before he went on.",
      ],
    ],
  },
  {
    id: "nera",
    after: 6,
    role: "Fleet officer · Crew Seven",
    portrait:
      "Nera Quill has carried people out of homes that collapsed minutes later. One street she cleared is still standing. She knows the address by heart. When the order came to smash the Quiet Map, she put herself between the brass and the hammers.",
    quote: "I’m still wearing the uniform. I want them to see who’s doing this.",
    notes: [
      [
        7,
        "Nera knew the release sequence for the clamps so well she could tap it out against her hip. She did it all the way back from the ring.",
      ],
      [
        8,
        (flags) =>
          flags.includes("nera-speaks")
            ? "Nera called for mutiny over the kitchen line. She used the same steady voice she’d used to bring the watch to attention."
            : "Nera stood close to the kitchen speaker. Even under the noise of the ferries she could pick out the voices of her watch.",
      ],
    ],
  },
];

export function dossiers(through: number, flags: Flags) {
  return people
    .filter((person) => person.after <= through)
    .map((person) => {
      const worker = characters.find((c) => c.id === person.id);
      const notes = person.notes
        .filter(([after]) => after <= through)
        .map(([after, text]) => ({
          after,
          text: typeof text === "string" ? text : text(flags),
        }));
      if (worker && through === 10)
        notes.push({ after: 10, text: epilogueAccounts(flags)[worker.id] });
      return { ...person, name: names[person.id], duty: worker?.combatIdentity, notes };
    });
}
