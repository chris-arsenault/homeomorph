type Flags = readonly string[];

function statement(flags: Flags): string {
  if (flags.includes("nera-speaks"))
    return "I’m going back with a signed account of every retrieval I led. Twelve officers have asked to add their names. Our first hearing is aboard the ship where I learned the procedure.";
  if (flags.includes("mercy"))
    return "I asked the west district for leave to stay. They offered me a room above the clinic and a seat at the inquiry. I accepted both. I’ve started with the names of the people I took.";
  return "I gave the inquiry my orders and my own account of carrying them out. The fleet has struck me from its rolls. A civilian ship will take me as far as its next stop. I don’t know what comes after that.";
}

function workshop(flags: Flags): string {
  if (flags.includes("independent-repair"))
    return "Six workshops have a copy of the plans. Each keeps its own tools. By noon three had sent corrections, two of them to my arithmetic.";
  if (flags.includes("shared-authority"))
    return "Vale’s crew cut the brackets. We fit them. Tomorrow we swap jobs, so if either of us has to leave, someone here can still make the whole thing.";
  return "The public workshop has a window big enough to see the gauges from the street. A child caught a pressure drop yesterday before I did. Sharp eyes. I’ve put a stool by the window.";
}

export function epilogueAccounts(flags: Flags): Record<string, string> {
  return {
    mara: flags.includes("mora-speaks")
      ? "Mora released the minutes. My signature is on page four. The west households asked to chair the next routing meeting. I’ve put them first on the agenda."
      : "I took the route order back to the west households. They wanted to know why I hadn’t come to ask. I said I thought I knew the answer. They let me sit through the rest of the meeting.",
    iven:
      flags.includes("open-passage") || flags.includes("ari-trusted")
        ? "Eni’s ship needs a route-reader. I leave on the morning watch. We’ve agreed on a terrible rate of pay and a berth by a hatch that always opens onto the same corridor. Imagine that."
        : "I’m staying through the first harvest. Eni sent me a chart of the next survey run. I’ve sent back a chart of the new kitchen and a very formal invitation to breakfast.",
    sela:
      flags.includes("private-records") || flags.includes("private-passengers")
        ? "Our independent passage office issues two receipts. One says a seat is taken. The other says who took it. Only the passenger gets the second one."
        : "The first outbound medical ship needs a medic, so I’m going. The departure office has my return date. If I want to change it, there’s a box on the form. I drew it there myself.",
    tarn: workshop(flags),
    nera: statement(flags),
  };
}

export function isWalk(mission: number) {
  return mission === 4 || mission === 9;
}

const orchard: Record<string, { speaker: string; line: string }> = {
  gather: {
    speaker: "ari",
    line: "See the cross beside my name? I made it myself. If they say I was dragged aboard, I want my neighbours to see that page.",
  },
  crossing: {
    speaker: "sela",
    line: "A woman asked if we could put her down as a second crate of pears. The man she’s leaving checks the lists at every port.",
  },
  transport: {
    speaker: "eni",
    line: "I spent six years trying to get one word back to Iven. Alive. I’d have given a week’s pay to have it printed beside my name.",
  },
  guide: {
    speaker: "iven",
    line: "The guide’s been taking letters for Ari. You seal yours, write one name on the fold and Ari finds them. Here’s one for me.",
  },
};

export function account(mission: number, id: string, flags: Flags) {
  if (mission === 4) return orchard[id];
  if (mission === 9) return { speaker: id, line: epilogueAccounts(flags)[id] };
}
