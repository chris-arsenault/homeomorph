// Every call comes from something that just happened on the board. Held lines
// have one reply per successful round, even when workers trade places.
export const calls: readonly Record<string, string | readonly string[]>[] = [
  {
    west: "Tarn · That’s my workshop under the rail. Never seen it from above.",
    north: "Sela · There’s a tram in my rooftop garden. Mind the fever trees!",
    residents: "Mara · Count the chairs again. Good. Take them through.",
  },
  {
    survey: "Pilot · My wing’s still coming in. Get off the roof!",
    anchor: "Tarn · I can see daylight all the way down that crack.",
    exit: "Sela · Slide the children through first. I’ll take them.",
    equipment: "Vale · That little yellow winch could lift a house.",
  },
  {
    keys: "Iven · Key’s hot. That current’s coming from the tram.",
    route: "Tarn · Wheels are free. Keep your hands inside.",
    detained: "Pilot · You lot ever need a boat, whistle.",
  },
  {
    "house-a": "Sela · Same tune on every pipe. Someone’s playing it with a spoon.",
    "house-b": "Iven · There’s a street reflected in that window. Where’s the street?",
    "house-c": [
      "Kitchen · …hear me down there? …please…",
      "Kitchen · If you can hear me, tell Pip I’m still here.",
    ],
    medic: "Medic · My kit’s in the rubble. I can still help.",
  },
  {},
  {
    "record-a": "Iven · A whole orchard just rose out of the floor.",
    "record-b": "Tarn · There’s our street. Why’s it on a chain?",
    transmit: "Sela · Watch the little brass houses.",
    privacy: "Sela · Lift’s clear. Bring the stretchers up.",
  },
  {
    "relay-a": "Nera · Upper jaw’s loose. Watch for falling teeth.",
    "relay-b": "Iven · The spoke’s moving. It’s taking the stairs with it!",
    "relay-c": "Tarn · Water’s coming through the bolt holes. Get high.",
    vale: "Vale · Four of us on the ladder. Haul away!",
  },
  {
    "relay-a": "Eni · There’s the landing! I can see it in the water.",
    "relay-b": "Mora · We’re rolling. I’m on the back step. No one left behind.",
    "relay-c": [
      "Cook · First boat, hard left. There’s a chimney coming up under you.",
      "Eni · Second boat through. Lost a little paint off the roof.",
      "Cook · Three! Three boats! Pip, I can see you from here.",
    ],
    witness: "Beacon crew · We’ll light every step to the ring.",
  },
  {
    "anchor-a": "School · We’ve got the rope round the tower. Pull when you’re ready!",
    "anchor-b": "Terraces · The line’s gone through six kitchens. We’re all hanging on.",
    "anchor-c": "Cook · Cable’s fast. I can hear my old bell down there.",
    renn: "Nera · Lock’s broken. Her reserve gun can still weld the pin.",
    passage: "Ari · Last boat’s away. Anyone coming back, follow my wake.",
  },
];
