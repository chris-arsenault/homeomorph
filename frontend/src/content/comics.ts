type Flags = readonly string[];
export type Caption = string | { speaker: string; line: string };
type Panel = readonly [description: string, caption: Caption];

interface Comic {
  title: string;
  location: string;
  panels: readonly [Panel, Panel, Panel, Panel];
}

function crossing(flags: Flags) {
  if (flags.includes("public-passengers"))
    return "A hundred lanterns answer from shore. At the landing, the water stops.";
  if (flags.includes("private-passengers"))
    return "In the dark, a gunship passes over the ferry. On shore the taps run dry.";
  return "Ari brings six boats through. At the landing, the taps run dry.";
}

function lastTram(flags: Flags) {
  if (flags.includes("mora-speaks"))
    return { speaker: "Mora, on the line", line: "We’re in! All of us. You can cut her loose." };
  if (flags.includes("nera-speaks"))
    return {
      speaker: "Nera, on the line",
      line: "Watch, turn those guns. Catch the tram! I’ll answer to Renn.",
    };
  return { speaker: "Ari, on the line", line: "Tram’s on the deck. Get clear of the ring!" };
}

const crossings: readonly ((flags: Flags) => Comic)[] = [
  () => ({
    title: "One ring",
    location: "Canal depot",
    panels: [
      ["A brass bell swings in a shower of plaster.", "One ring. The first in seventeen years."],
      [
        "Iven lunges for an orange tool cart hurtling towards the quay.",
        { speaker: "Iven", line: "That’s a month’s pay on wheels!" },
      ],
      [
        "Mara catches Iven by his harness and hauls him back.",
        { speaker: "Mara", line: "I can replace the wheels." },
      ],
      [
        "A white and orange rescue ship sweeps low over the canal, throwing up a wall of water.",
        {
          speaker: "From the ship",
          line: "This is the Safekeeping. Clear the sky for the fleet.",
        },
      ],
    ],
  }),
  () => ({
    title: "The spare",
    location: "Receiving",
    panels: [
      [
        "Renn brings her hand down.",
        { speaker: "Renn", line: "Pin every moving street. Get the families aboard." },
      ],
      [
        "Rescue officers swing a barrier between the passengers.",
        "The gate comes down between a woman and her father.",
      ],
      [
        "A brass key on a red cord slips through a grate.",
        { speaker: "Iven", line: "There goes our spare." },
      ],
      [
        "Iven reaches after the key as the current takes it away.",
        { speaker: "Tarn", line: "Leave it. I know where this drain comes out." },
      ],
    ],
  }),
  () => ({
    title: "Someone in the walls",
    location: "West run",
    panels: [
      [
        "Iven turns from the switchboard with the receiver against his ear.",
        { speaker: "Iven", line: "Eni, hold on. Somebody’s knocking on your end." },
      ],
      [
        "An older cook beats a spoon against a copper pipe.",
        { speaker: "Eni", line: "Little brother, that’s your end." },
      ],
      [
        "Sela runs up the stairs, following the pipe.",
        { speaker: "Sela", line: "Three floors up. I can smell the onions." },
      ],
      [
        "Sela ducks under the blue line of a flying restraint drone.",
        "The knocking comes from the far side of a wall that opens onto sky.",
      ],
    ],
  }),
  () => ({
    title: "All hands",
    location: "Orchard landing",
    panels: [
      [
        "Iven throws a mooring line from the ferry towards the quay.",
        "Eni brings the ferry alongside. The quay slips sideways.",
      ],
      [
        "Ari catches the rope and skids on wet tiles.",
        { speaker: "Ari", line: "Somebody take the slack!" },
      ],
      [
        "Mara and Ari heave the rope round a bollard.",
        { speaker: "Mara", line: "Hang on, Ari. I’ve got the other end." },
      ],
      [
        "Renn and a young officer step ashore among laughing passengers as oranges scatter.",
        "The pilots pull Renn herself out of the water. She grants them one free crossing.",
      ],
    ],
  }),
  (flags) => ({
    title: "The dry end",
    location: "Orchard supply",
    panels: [
      ["The last drop of water falls into an enamel pail.", crossing(flags)],
      [
        "Tarn vaults a dry irrigation channel.",
        { speaker: "Tarn", line: "Same pipe as High Orchard. They’ve lost their water too." },
      ],
      [
        "Tarn levers a hatch open through a cloud of steam.",
        "An old inspection hatch. Last Turn it opened onto the pump floor.",
      ],
      [
        "Lamplight and torch beams pick out rolls of drawings in the buried pump hall.",
        { speaker: "Tarn", line: "Iven, look under those drawings. Is that a little tram?" },
      ],
    ],
  }),
  () => ({
    title: "Clear of the door",
    location: "Stabilizer works",
    panels: [
      [
        "Nera pulls the earpiece out of her ear.",
        { speaker: "Command", line: "Quill! Smash the model. That ring stays still." },
      ],
      [
        "A huge clamp bites into a water main in a shower of sparks.",
        "Another clamp bites. The whole hall goes quiet.",
      ],
      [
        "Nera dives underneath a closing security shutter.",
        { speaker: "Nera", line: "Get clear! There’s no time for me." },
      ],
      [
        "Mara catches Nera’s wrist and pulls her through.",
        { speaker: "Mara", line: "I count four on this side. Should be five." },
      ],
    ],
  }),
  (flags) => ({
    title: "Sound carries",
    location: "Pump hall",
    panels: [
      [
        "The glass on a pressure gauge shatters in a jet of water.",
        "A last surge blows the face off the gauge.",
      ],
      [
        "Vale raises an orange recorder above the spray.",
        { speaker: "Vale", line: "I’ve got the beat. How do we get it to the pilots?" },
      ],
      [
        "Tarn heaves a valve wheel shut.",
        { speaker: "Tarn", line: "Try the kitchen. The cook can see the whole sky." },
      ],
      [
        "Vale connects his recorder to a wall exchange.",
        flags.includes("independent-repair")
          ? "The dockhands cut the gears free. The first pilot picks up the beat."
          : "Vale sends his riggers up the ring. The pilots count the beats.",
      ],
    ],
  }),
  (flags) => ({
    title: "One revolution",
    location: "Lower kitchen",
    panels: [
      ["The cook presses the kitchen switch beside the microphone.", lastTram(flags)],
      [
        "Bridges wheel around a great brass ring above the clouds.",
        "The last car lands. Above the empty Span, the city turns.",
      ],
      [
        "Mara runs and casts a grappling line across a widening gap.",
        { speaker: "Mara", line: "Watch the ring. It comes round once." },
      ],
      [
        "The hook bites into brass and the rope snaps taut.",
        "On the other end, three anchors have to hold.",
      ],
    ],
  }),
  (flags) => ({
    title: "First light",
    location: "The new crossing",
    panels: [
      [
        "A street of houses plummets into the shaft, trailing roof tiles and washing.",
        flags.includes("shared-authority")
          ? "The tug lifts Tarn’s workshop. Mara pulls the pin. Their street falls away in pieces."
          : "The garden clears the rail. Mara pulls the pin. Their street falls away in pieces.",
      ],
      [
        "Chains haul a terraced district through the clouds. People wave from sunlit balconies.",
        "The weight of their homes lifts eight hundred people into the sun.",
      ],
      [
        "An orange rides the current through an archway into the depot.",
        "High Orchard to the depot used to take forty minutes.",
      ],
      [
        "A soaked, grinning Iven catches the orange on the depot steps.",
        { speaker: "Iven", line: "Call it three seconds." },
      ],
    ],
  }),
];

export function comicPage(page: number, flags: Flags): Comic {
  return crossings[page - 1](flags);
}
