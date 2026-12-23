import { characters } from "./characters";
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

function passengerList(flags: Flags) {
  if (flags.includes("private-passengers"))
    return "The list stayed sealed. Ari kept a copy of their own passage slip to show anyone who asked.";
  if (flags.includes("public-passengers"))
    return "The list went up at the landing. Ari circled their mark and stood beside it to take questions.";
  return "The crew left the book with Ari. Seven passengers asked them to read a statement.";
}

function rennOutcome(flags: Flags) {
  if (flags.includes("shared-repair") && flags.includes("local-truth"))
    return "Renn heard the water return at both ends of the line. She withdrew the order herself and asked Vale to stay while she called the families.";
  if (flags.includes("mercy") || flags.includes("nera-speaks"))
    return "Her own watch relieved her. Her first question was who had the ships. Ari answered from the boarding line.";
  return "Renn held out until the crew cut power to her reserve rig. A child at the glass asked her which way was home.";
}

const people: readonly Dossier[] = [
  {
    id: "mara",
    after: 0,
    role: "Turn captain · Crew Seven",
    portrait:
      "Mara calls the roll twice. The second time she goes backwards, so the quiet people at the end get a turn while the room is still listening. She keeps the signed copy of every route order in her breast pocket.",
    quote: "Give me the name of the last person through. Then I can close it.",
    notes: [
      [
        4,
        "Her order put the west run last. On the fleet’s copy, three of those addresses were marked empty. Mara gave the cook her own copy.",
      ],
      [
        8,
        "When Mora named the deciding vote, Mara volunteered the name beneath the routing order. Her own.",
      ],
    ],
  },
  {
    id: "iven",
    after: 0,
    role: "Route-reader · Crew Seven",
    portrait:
      "Iven draws a little fork on his charts wherever the crew can stop for dinner. He can find the way to a hundred kitchens. For six years he’s been trying to find a route to the person who taught him the first one.",
    quote: "A shortcut’s only good if you can explain it to someone carrying soup.",
    notes: [
      [
        3,
        "His older sibling Eni had sent a message every month. Six years of them were waiting behind a transit key.",
      ],
      [
        5,
        "A letter reached him at the reservoir by hand. The envelope had a single word on it. Iven.",
      ],
    ],
  },
  {
    id: "sela",
    after: 0,
    role: "Medic and civic liaison · Crew Seven",
    portrait:
      "When the Departure Circle began arranging berths, Sela took the evening shift at its desk. She put two chairs outside the door, far enough apart that a patient could speak without a relative leaning in to answer.",
    quote: "I asked where you want to go. We’ll do the stairs afterwards.",
    notes: [
      [
        4,
        "She made the captain walk the west run with her. It took longer to explain the list at each door than it had to put the lines back.",
      ],
      [
        5,
        (flags) =>
          flags.includes("private-passengers")
            ? "The passenger book went under seal. Sela asked the pilots to keep a separate tally of occupied seats."
            : "The woman who asked to travel as freight had a second name ready. Sela witnessed the mark under the name the woman chose.",
      ],
    ],
  },
  {
    id: "tarn",
    after: 0,
    role: "Structure technician · Crew Seven",
    portrait:
      "Tarn dates every temporary repair with a punch. A few brackets in the works have outlasted the apprentices who fitted them. He saves the best examples for the day the Assembly asks how long a temporary repair will hold.",
    quote: "Look at the teeth on that wheel. Somebody filed those by hand.",
    notes: [
      [
        6,
        "Eleven years of his repair slips make sense beside the forecast. Three anchors are wearing out together.",
      ],
      [
        7,
        (flags) =>
          flags.includes("independent-repair")
            ? "He passed the procedures to the district workshops. Two asked for a lesson in cutting brackets."
            : "The two needles fell together. Tarn cleared a space for Vale at his bench.",
      ],
    ],
  },
  {
    id: "renn",
    after: 2,
    role: "Expedition commander · Safekeeping",
    portrait:
      "At eight, Ossa Renn went through an evacuation hatch alone. Her mother stayed to count the people behind her. When a surveyor asks for time to take a second reading, Renn can still hear that hatch seal.",
    quote: "I can give you another place to live. Tell me how to give you another hour.",
    notes: [
      [
        6,
        "Renn’s ship reads a moving street as the first sign of collapse. Her orders authorize the fleet to hold every street still.",
      ],
      [9, rennOutcome],
    ],
  },
  {
    id: "vale",
    after: 2,
    role: "Senior stabilization engineer · Safekeeping",
    portrait:
      "Kero Vale carries two gauges in a padded case. He fits one at either end of a line, swaps them and runs the test again. His first survey of Nacre ended at the dock. The crew wants him to try the other end.",
    quote: "Tell me where to put the second gauge.",
    notes: [
      [
        7,
        "The gauges agreed. Water to the orchard stopped every time the lock took current. Vale sent the sound of the test to the kitchens.",
      ],
      [
        9,
        (flags) =>
          flags.includes("shared-repair")
            ? "His crew prepared the anchors ahead of the final shift. The final fitting took a single pass."
            : "The district crews made the final fittings. Vale gave them the readings from his end of the pipe.",
      ],
    ],
  },
  {
    id: "eni",
    after: 3,
    role: "Junior navigator · Civilian transport",
    portrait:
      "Eni Ro left Nacre through a passage the Assembly refused to recognize. Now their ship follows the rescue fleet. Eni can put a ferry alongside a moving quay, but for six years couldn’t get a letter across the last few metres to Iven.",
    quote: "If you’re going to put me in the book, put my job beside my name.",
    notes: [
      [
        5,
        "Eni signed as navigator. For the first time, a Nacre clerk had to write down where they’d gone.",
      ],
      [
        10,
        (flags) =>
          flags.includes("open-passage") || flags.includes("ari-trusted")
            ? "The morning watch has a second Ro on the roster."
            : "On the next visit, Eni has a standing invitation to breakfast in a newly charted kitchen.",
      ],
    ],
  },
  {
    id: "ari",
    after: 4,
    role: "Passage organizer · Departure Circle",
    portrait:
      "Ari Tann keeps a list of volunteers with spare beds near the reservoir. People lose their nerve on the quay. A place to sleep means they can decide again in the morning. Ari has a berth on the first crossing.",
    quote: "If you change your mind halfway up the ramp, I’ll carry your bag back down.",
    notes: [
      [5, passengerList],
      [
        9,
        (flags) =>
          flags.includes("open-passage") || flags.includes("ari-trusted")
            ? "The pilots took responsibility for the passage lane while Crew Seven worked on the anchors."
            : "The crew held a lane open for Ari’s pilots until the last anchor caught.",
      ],
    ],
  },
  {
    id: "mora",
    after: 4,
    role: "Convenor · Nacre Assembly",
    portrait:
      "Jalen Mora can tell you how many people fit on every platform in Receiving. He can also tell you how few it takes to jam the stairs. He chairs the emergency committee that gave Mara the order to defer the west run.",
    quote: "I thought I could get the work done before anyone had to make that choice.",
    notes: [
      [
        6,
        "The sealed forecast predates the visitors. The emergency committee knew which anchors would fail.",
      ],
      [
        8,
        (flags) =>
          flags.includes("mora-speaks")
            ? "Mora had the last word. He agreed to release the minutes, including his deciding vote."
            : "Under questioning from the lower kitchen, Mora admitted he cast the deciding vote to withhold the forecast.",
      ],
    ],
  },
  {
    id: "nera",
    after: 6,
    role: "Retrieval officer · Attached to Crew Seven",
    portrait:
      "Crew Seven met Nera Quill on the orchard ferry. She’s carried people out of homes that collapsed minutes later. One of the streets she cleared is still standing. She knows the address by heart. At the archive, her orders required her to destroy the evidence that could settle the question here.",
    quote: "I can give you my orders. I can also tell you which parts were my idea.",
    notes: [
      [
        6,
        "She put down her weapon and kept the original. Her service codes still work on the expedition’s relays.",
      ],
      [
        8,
        (flags) =>
          flags.includes("nera-speaks")
            ? "Nera read her refusal over the kitchen line so her own watch could hear it."
            : "Nera gave her signed orders to the residents taking testimony.",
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
