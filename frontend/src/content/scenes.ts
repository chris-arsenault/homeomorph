type Speaker =
  "mara" | "iven" | "sela" | "tarn" | "nera" | "renn" | "ari" | "eni" | "vale" | "mora";
type Scene = readonly { speaker: Speaker; line: string }[];
type Flags = readonly string[];

function say(speaker: Speaker, line: string) {
  return { speaker, line };
}

function atTheLock(flags: Flags): Scene {
  if (flags.includes("shared-repair") && flags.includes("local-truth"))
    return [
      say(
        "vale",
        "Commander, the orchard meter just turned. Ask the depot to read you the other end."
      ),
      say("mara", "Four hundred litres. And rising. You can hear it in the pipes."),
      say("renn", "I can hear it. All crews, stand down. Keep the ships here for anyone who asks."),
      say("renn", "Vale, stay on this channel. I have to tell the families what I ordered."),
    ];
  if (flags.includes("nera-speaks") || flags.includes("mercy"))
    return [
      say("renn", "Transfer custody control to the reserve deck."),
      say(
        "nera",
        "The watch has relieved you, Commander. They’ve asked me to witness the handover."
      ),
      say("renn", "Who has the departure ships?"),
      say("ari", "The pilots. I’m standing here with the next passenger."),
    ];
  return [
    say(
      "renn",
      "My reserve rig can still hold the crossing. Give me nine minutes to clear those houses."
    ),
    say("tarn", "Cut the feed. Both ends. The rig has its own cell."),
    say("mara", "Done. Ossa, can you hear me through the glass?"),
    say("renn", "Yes. There’s a child here asking which way is home. Show me."),
  ];
}

function onRecord(flags: Flags): Scene {
  const list = flags.includes("public-passengers")
    ? "You’ve seen our names. Now listen to what we asked for."
    : "I can speak for my own crossing. Anyone else who wants to speak has the line.";
  return [
    say(
      "ari",
      flags.includes("ari-trusted")
        ? "I have the passenger record here. Seven people asked me to read their statements."
        : list
    ),
    say(
      "mora",
      "Six people fell on the stairs at the last alarm. When the committee tied on whether to publish the forecast, I voted to hold it back."
    ),
    say(
      "mara",
      "I put those homes last. The fleet counted every door we hadn’t reached as empty. I signed the order. Put my name under his."
    ),
    say("sela", "The cook wants to know which of you will be here tomorrow to put the names back."),
  ];
}

const scenes: readonly ((flags: Flags, helped: boolean) => Scene)[] = [
  () => [
    say("iven", "Found a doorbell behind the depot tiles. Anyone expecting a house?"),
    say(
      "tarn",
      "That’s a garden bell. Last Turn the pickers rang twice when there was fruit to spare."
    ),
    say("mara", "Leave the wire connected. Mark it on the report."),
  ],
  (_, helped) => [
    say(
      "renn",
      "Back home, we waited for a second reading. I was eight. My mother put me through a hatch and stayed to count the others. I still have her ticket."
    ),
    say("sela", "My patients are behind your gate, Commander. Who’s gone back to count them?"),
    say(
      "vale",
      helped
        ? "You saved the recorder. Hear that chirp? First fracture alarm. Your Assembly signed for it six months ago."
        : "The first fracture alarm came six months ago. Your Assembly signed for it. Here’s the receipt."
    ),
  ],
  (flags) => [
    say(
      "iven",
      flags.includes("open-passage")
        ? "The second exit’s taking people in both directions. Someone just came back for a kettle."
        : "A civilian ship just asked for our transit keys. Wait. I know that voice."
    ),
    say("eni", "Iven? It’s Eni. Try the return channel. I’ve sent one a month since I left."),
    say("iven", "Six years. You’re telling me I’ve got seventy-two messages from you?"),
    say("eni", "Seventy-three. Happy birthday, little brother."),
  ],
  (_, helped) => [
    say(
      "sela",
      helped
        ? "A retrieval medic showed me the register. Three kitchens full of people, all marked empty."
        : "Three kitchens full of people, all marked empty. The last one asked us to leave the line connected."
    ),
    say("mara", "My initials. I put the west run last. Who changed ‘last’ to ‘empty’?"),
    say("sela", "The woman with the spoon wants to know that too. I said I’d bring the captain."),
    say("mara", "Give me a minute to find the order. She can keep my copy."),
  ],
  (flags) => [
    say(
      "eni",
      "When I left, the clerk drew a line through my name. I’ve been trying to get back on that piece of paper ever since."
    ),
    say(
      "ari",
      flags.includes("open-passage")
        ? "We’ve got an open crossing now. What do you want written beside your name?"
        : "What should I put beside your name in the passenger book?"
    ),
    say("eni", "Navigator. And if I’m late again, tell him it’s the shift roster."),
    say(
      "ari",
      "I’ve got a pilot asking for a count and a crowd asking for names. I can give the pilot a number. What do I tell the crowd?"
    ),
  ],
  (_, helped) => [
    say(
      "tarn",
      "Three bad anchors. See the blue line under them? The orchard gets water when that line meets the reservoir. Freeze the streets and it never will."
    ),
    say(
      "nera",
      "Command labelled this map contamination. I was to destroy the original and certify there were no copies."
    ),
    say("mara", "And the original?"),
    say(
      "nera",
      helped
        ? "Safe in the clinic. You blacked out the patients’ routes on this copy. I’d like to sign it."
        : "In my coat. I’ll sign for it, if you can find me a dry pen."
    ),
  ],
  (_, helped) => [
    say(
      "vale",
      helped
        ? "Your crew got my people out with both gauges. Let’s put one here and one at the orchard."
        : "I need a second gauge. Has anyone got one that’ll take this pressure?"
    ),
    say(
      "tarn",
      helped
        ? "Good fittings. I’ll take the far end. Listen for the knock."
        : "Take mine. Hold this end against the pipe. Now listen."
    ),
    say("vale", "Every time our lock draws current, the water stops."),
    say("tarn", "There. That’s the sound I’ve been trying to put in a report for eleven years."),
  ],
  onRecord,
  atTheLock,
  (flags) => [
    say("iven", "Someone’s ringing the depot bell. Twice."),
    say("tarn", "Told you."),
    say(
      "mara",
      flags.includes("shared-authority")
        ? "Ask the visiting crew how many they want. Then bring the basket in here."
        : "Go on, get a basket. I’ll finish the report."
    ),
    say("sela", "Leave the door open. They’ll want to read it."),
  ],
];

export function fieldScene(mission: number, flags: Flags, helped = false): Scene {
  return scenes[mission](flags, helped);
}
