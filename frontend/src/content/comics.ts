type Flags = readonly string[];
export type Caption = string | { speaker: string; line: string };
type Panel = readonly [description: string, caption: Caption];

interface Comic {
  title: string;
  location: string;
  panels: readonly [Panel, Panel, Panel, Panel];
}

function passengerBook(flags: Flags) {
  if (flags.includes("public-passengers"))
    return "They pin the list up beside the tap. A single drop hits the pail.";
  if (flags.includes("private-passengers"))
    return "The seal on the book is still warm when the taps run dry.";
  return "Ari slips the book into a bag. The orchard taps cough once.";
}

function lastWord(flags: Flags) {
  if (flags.includes("mora-speaks"))
    return { speaker: "Mora, on air", line: "Page four. I’ll read you every name on it." };
  if (flags.includes("nera-speaks"))
    return {
      speaker: "Nera, on air",
      line: "Retrieval watch, this is Quill. I refused the order.",
    };
  return {
    speaker: "Ari, on air",
    line: "Pilots, take the lane. Leave room for people coming back.",
  };
}

const crossings: readonly ((flags: Flags) => Comic)[] = [
  () => ({
    title: "One ring",
    location: "Canal depot",
    panels: [
      ["A brass bell swings in a shower of plaster.", "One ring. Too early for the fruit."],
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
          line: "Receiving, this is the Safekeeping. Where can we put down?",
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
        { speaker: "Renn", line: "Close the platforms. Keep the families together." },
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
        "The rescue register says the whole floor is empty.",
      ],
    ],
  }),
  () => ({
    title: "All hands",
    location: "Orchard landing",
    panels: [
      [
        "Iven throws a mooring line from the ferry towards the quay.",
        "Eni brings the ferry for the cook’s neighbours. The quay slips sideways.",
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
        "Renn gives the pilots until castoff. For one crossing, everyone walks free.",
      ],
    ],
  }),
  (flags) => ({
    title: "The dry end",
    location: "Orchard supply",
    panels: [
      ["The last drop of water falls into an enamel pail.", passengerBook(flags)],
      [
        "Tarn vaults a dry irrigation channel.",
        { speaker: "Tarn", line: "This was running when we tied up." },
      ],
      [
        "Tarn levers a hatch open through a cloud of steam.",
        "An old inspection hatch. Last Turn it opened onto the pump floor.",
      ],
      [
        "Lamplight and torch beams pick out rolls of drawings in the civic archive.",
        { speaker: "Tarn", line: "Iven. Bring a light. I’ve found the missing surveys." },
      ],
    ],
  }),
  () => ({
    title: "Clear of the door",
    location: "Stabilizer works",
    panels: [
      [
        "Nera pulls the earpiece out of her ear.",
        { speaker: "Command", line: "Quill, confirm destruction of the archive." },
      ],
      [
        "A huge clamp bites into a water main in a shower of sparks.",
        "Another clamp bites. The whole hall goes quiet.",
      ],
      [
        "Nera dives underneath a closing security shutter.",
        { speaker: "Nera", line: "You’ve got the map. Go!" },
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
        { speaker: "Vale", line: "I’ve got the whole test. Where’s the public feed?" },
      ],
      [
        "Tarn heaves a valve wheel shut.",
        { speaker: "Tarn", line: "Committee cut it. Try the kitchen." },
      ],
      [
        "Vale connects his recorder to a wall exchange.",
        flags.includes("independent-repair")
          ? "Six district workshops pick up. Then a woman asks him to play it again."
          : "The crew at the far end picks up. Then a woman asks him to play it again.",
      ],
    ],
  }),
  (flags) => ({
    title: "The last word",
    location: "Assembly line",
    panels: [
      ["The cook presses the kitchen switch beside the microphone.", lastWord(flags)],
      [
        "Bridges wheel around a great brass ring above the clouds.",
        "Before the switch springs back, the city turns.",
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
    title: "First delivery",
    location: "The new crossing",
    panels: [
      [
        "Water surges along an aqueduct under the great ring.",
        flags.includes("shared-authority")
          ? "Vale and Tarn call out the readings together. Full flow."
          : "The district inspectors chalk up their first reading. Full flow.",
      ],
      [
        "A ripe orange tumbles towards the rushing water.",
        "The upper orchard sends a test shipment.",
      ],
      [
        "An orange rides the current through an archway into the depot.",
        "Travel time to the depot used to be forty minutes.",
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
