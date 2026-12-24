type Speaker =
  "mara" | "iven" | "sela" | "tarn" | "nera" | "renn" | "ari" | "eni" | "vale" | "mora";
type Scene = readonly { speaker: Speaker; line: string }[];
type Flags = readonly string[];

function say(speaker: Speaker, line: string) {
  return { speaker, line };
}

export function rennFate(flags: Flags) {
  if (flags.includes("shared-repair") && flags.includes("local-truth")) return "stand-down";
  return flags.includes("nera-speaks") || flags.includes("mercy") ? "relieved" : "cut";
}

function atTheLock(flags: Flags): Scene {
  switch (rennFate(flags)) {
    case "stand-down":
      return [
        say("vale", "Ossa, look down the cable I rigged. See the beacons on the ring?"),
        say("renn", "There are lights between them. Thousands of them."),
        say("mara", "Those are windows. We need a little help pulling."),
        say(
          "renn",
          "Gunners, stand down. All ships, put your backs to the sun. On her mark, burn."
        ),
      ];
    case "relieved":
      return [
        say("renn", "Gun deck, you have a clear shot. Fuse the pin."),
        say("nera", "They’ve turned the gun around, Commander. Your watch has relieved you."),
        say("renn", "Who’s flying my ship?"),
        say(
          "nera",
          flags.includes("nera-speaks")
            ? "Your first pilot. You taught me how to catch a falling city. I need you on the brake."
            : "The officers Crew Seven spared. They’ve got a line on the school tower."
        ),
      ];
    case "cut":
      return [
        say(
          "renn",
          "I can hold it here for nine minutes. Give me nine minutes to get the children out."
        ),
        say("tarn", "That cable has nine seconds. Cut the feed to her reserve rig. Both ends!"),
        say("mara", "Done. Ossa, can you hear me through the glass?"),
        say("renn", "Yes. There’s a child here asking which way is home. Show me."),
      ];
  }
}

function ferrySignal(flags: Flags) {
  if (flags.includes("public-passengers"))
    return "Remember the lanterns on our ferry? Every window along the track has one now.";
  if (flags.includes("private-passengers"))
    return "The people we smuggled out are back. They’re crawling along the rail with a rope.";
  return "The boats that followed me out of Low Orchard are right under that car.";
}

function lastTram(flags: Flags, helped: boolean): Scene {
  return [
    say("ari", ferrySignal(flags)),
    say("mora", "Span’s empty, Mara. I walked the length of it. I looked under every bed."),
    say("mara", "Last time you said that, I cut my mother loose. Did you know?"),
    say(
      "mora",
      helped
        ? "Yes. Another minute and we’d have lost both sides. Ask the beacon crew on the roof to count us again. Please."
        : "Yes. Another minute and we’d have lost both sides. I could have told you that. I let you think she’d gone home."
    ),
  ];
}

const scenes: readonly ((flags: Flags, helped: boolean) => Scene)[] = [
  () => [
    say("iven", "Did your wall just ring?"),
    say("tarn", "High Orchard garden bell. Two rings meant there was fruit to spare."),
    say(
      "mara",
      "I cut the bridge to High Orchard seventeen years ago. I watched the whole district go over the edge."
    ),
    say("iven", "Well, somebody down there wants your attention."),
  ],
  (_, helped) => [
    say(
      "renn",
      "I’ve seen a crack like that go right around a world. By the time we felt it under our feet there was room for one more ship."
    ),
    say(
      "renn",
      "I was eight. My mother put me through the hatch and stayed to count the others. I still have her ticket."
    ),
    say(
      "sela",
      "Then look down. Your men are loading children. Their parents are on this side of the fence."
    ),
    say(
      "vale",
      helped
        ? "You got my winch out of the wreck. Give me a minute and I can lift that whole ship."
        : "There’s one good engine left on that wreck. Where do you want me to point it?"
    ),
  ],
  (flags) => [
    say(
      "iven",
      flags.includes("open-passage")
        ? "Ferry traffic on the tram radio. Somebody’s singing that awful song about the eel."
        : "Somebody’s singing that awful song about the eel. I only know one person who knows the last verse."
    ),
    say(
      "eni",
      "Iven? For six years I’ve been hailing this station. One message a month. Where have you been?"
    ),
    say("iven", "Here. Right here. You’re telling me I’ve got seventy-two messages from you?"),
    say("eni", "Seventy-three. Happy birthday, little brother."),
  ],
  (_, helped) => [
    say(
      "sela",
      helped
        ? "The fleet medic gave me his stethoscope. Here. The cook’s asking for someone called Pip."
        : "She’s asking for Pip. Captain, the cook keeps asking for Pip."
    ),
    say("mara", "Mum? But Mora said you’d all crossed. I asked him twice."),
    say(
      "mara",
      "She says I’m to get a coat. It’s cold where they are. Seventeen years and she wants to know where my coat is."
    ),
    say("tarn", "Ask her how many dinners she made tonight."),
  ],
  () => [
    say("iven", "You had a berth for me the whole time?"),
    say("eni", "First two years. After that I let a man keep his onions in it."),
    say("iven", "What would you have done if I’d come?"),
    say("eni", "Thrown the onions overboard. You got your bag?"),
  ],
  (_, helped) => [
    say(
      "tarn",
      "It’s a lift. The whole city’s a lift. High Orchard comes within reach once in seventeen years. Catch those three anchors and we can haul it up."
    ),
    say("sela", "Run it again. What happens to our street?"),
    say(
      "tarn",
      "We drop the Span down the shaft. The weight pulls them home. Look at the bottom of the model. That dust used to be our houses."
    ),
    say(
      "nera",
      helped
        ? "I saw you pull our wounded through that lift. Officer Quill, gun deck. My orders are to smash this thing. How long do you need?"
        : "Officer Quill, gun deck. They told me to smash the model. I’ve wedged my rifle in the gears of that shutter instead. Run it again."
    ),
  ],
  (_, helped) => [
    say(
      "vale",
      helped
        ? "You got my people out. One of them saw a tree go past the window. Roots first."
        : "There’s a tree going past the window. Roots first."
    ),
    say("tarn", "Those lamps in the branches. How long have they been growing food down there?"),
    say(
      "mara",
      "Seventeen winters. Hot springs kept them alive. Mum cooked eight hundred dinners last night. Today the spring ran dry."
    ),
    say(
      "vale",
      "Listen. Three knocks and the spoke goes by. A pilot could fly through that gap with their eyes shut."
    ),
  ],
  lastTram,
  atTheLock,
  () => [
    say("iven", "Someone’s ringing the depot bell. Twice."),
    say("tarn", "Told you."),
    say(
      "mara",
      "I had a whole speech. She put a knife in my hand and held out an orange. We used to race to see who could get the peel off in one piece."
    ),
    say("iven", "You lost, didn’t you?"),
  ],
];

export function fieldScene(mission: number, flags: Flags, helped = false): Scene {
  return scenes[mission](flags, helped);
}
