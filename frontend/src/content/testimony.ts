type Flags = readonly string[];

function nera(flags: Flags): string {
  if (flags.includes("nera-speaks"))
    return "The gun deck followed me. Now they want me to captain a ship. I asked Renn what to say to them. She said to start with where we’re going.";
  if (flags.includes("mercy"))
    return "I’m staying. An old man I dragged out of his house handed me the other end of a plank today. We carried it half a mile. Tomorrow I’ll ask what we’re building.";
  return "My bunk’s been stripped. Even the little stars I stuck to the ceiling. Ari found me a cabin on a civilian ship. This one has a window.";
}

function tarn(flags: Flags): string {
  const place = flags.includes("shared-authority")
    ? "The lathe is level. I checked three times. I keep waiting for the floor to sway and the biscuit drawer to slide open."
    : "Saw my whole workshop come apart on the way down. I could tell you the order the bolts went. I wish I couldn’t.";
  if (flags.includes("independent-repair"))
    return place + " The dockhands saved enough steel for six new benches.";
  return place + " Vale brought biscuits.";
}

export function epilogueAccounts(flags: Flags): Record<string, string> {
  const garden = flags.includes("open-oversight")
    ? "Every fever tree made it. One even kept its bird’s nest."
    : "I had three beans in my pocket when the garden went. We’ll plant them where the sun hits first.";
  return {
    mara: flags.includes("mora-speaks")
      ? "Mora drove that tram all the way to the depot. He’s still sitting in the cab. He wants me to introduce him to my mother. He can wait."
      : "I used to imagine the last thing she saw was me with the cutters. She just told Sela over the phone she was downstairs with a pot boiling over. She never saw me at all.",
    iven:
      flags.includes("open-passage") || flags.includes("ari-trusted")
        ? "I leave with Eni on the evening tide. Terrible pay. A bunk that smells of onions. A hatch that always opens onto the same corridor. Imagine that."
        : "I’m staying through the first harvest. Eni sent a chart of the next voyage. I sent back a chart of the new kitchen and a very formal invitation to breakfast.",
    sela:
      garden +
      (flags.includes("private-records") || flags.includes("private-passengers")
        ? " The people we slipped past the fleet have found us a new roof."
        : " I’ve got eight hundred people offering advice."),
    tarn: tarn(flags),
    nera: nera(flags),
  };
}

export function isWalk(mission: number) {
  return mission === 4 || mission === 9;
}

const orchard: Record<string, { speaker: string; line: string }> = {
  gather: {
    speaker: "ari",
    line: "See that man on the roof with the lamp? His daughters are on my boat. He’s trying to teach them how to flash their names before we sail.",
  },
  crossing: {
    speaker: "sela",
    line: "A woman asked if I could put her down as a second crate of pears. The man she’s running from flies one of those gunships. I told her to bring a blanket. It’s cold in the hold.",
  },
  transport: {
    speaker: "eni",
    line: "I’d rehearsed what I’d say. Then he got his coat button caught in my hair. Six years apart and the first thing I said was ‘Iven, for pity’s sake, hold still.’",
  },
  guide: {
    speaker: "iven",
    line: "When I was little I thought Eni could steer by the stars. Turns out they watch the water. You can see a bridge coming in the reflection a full minute before it’s overhead.",
  },
};

export function account(mission: number, id: string, flags: Flags) {
  if (mission === 4) return orchard[id];
  if (mission === 9) return { speaker: id, line: epilogueAccounts(flags)[id] };
}
