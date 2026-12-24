import type { Encounter } from "./encounters";

interface Article {
  title: string;
  category: string;
  after: number;
  map: Encounter["map"];
  overview: string;
  detail: string;
}

const articles: readonly Article[] = [
  {
    title: "Nacre",
    category: "Habitat",
    after: 0,
    map: "civic",
    overview:
      "From the canal at night you can see a hundred streets of light above you. Each belongs to a different layer of the city. People here call the layers shells. If you live on one of those high streets, it’s the canal that winds across your sky.",
    detail:
      "There are other habitats in the Glass Frontier where the sky is empty for miles. A traveller from Nacre can spend a long first night awake there, waiting for the lights to come on.",
  },
  {
    title: "The Long Turn",
    category: "Calendar",
    after: 0,
    map: "anchor",
    overview:
      "Every seventeen years Nacre spends three days changing which streets meet. A wall comes away from a schoolyard to reveal a flight of steps. At the far end of the steps a door opens and the smell of the sea comes in.",
    detail:
      "On the eve of the Turn, people walk the old route to a favourite place one last time. The very young tend to run ahead. The very old have a way of stopping at every corner.",
  },
  {
    title: "The Span",
    category: "Home",
    after: 0,
    map: "depot",
    overview:
      "The inhabited bridge between the depot and the canal is just wide enough for two rows of houses and a tram. At the narrow end, you can lean out of a window and pass a hot dish to the other side of the street.",
    detail:
      "Crew Seven lives here. Tarn’s workshop shakes the spoons in their cups all morning. In the afternoon Sela waters the seed garden on the roof and it rains for ten minutes on the sunny side of the bridge.",
  },
  {
    title: "The Turnward",
    category: "Civic service",
    after: 0,
    map: "depot",
    overview:
      "Long before the shells begin to move, the Turnward crews walk the crossings with paint and string. A stripe of violet marks a threshold due to shift. A length of string from rail to rail helps a hand find the new route in the dark.",
    detail:
      "At the depot, Crew Seven practises carrying a full cup of water up and down the stairs on a stretcher. The first time they get it back with the floor dry, they stop for tea.",
  },
  {
    title: "Thresholds and anchors",
    category: "Public works",
    after: 0,
    map: "works",
    overview:
      "A threshold is a place where two streets can meet. An anchor takes the strain as the moving ends come together. Stand near one as it catches and you’ll feel a deep knock in your chest.",
    detail:
      "The frames have a little play in them. If the gap gets wide enough to swallow a tram wheel, a worker lays a temporary bridge across it. On the busiest routes those bridges wear smooth in a day.",
  },
  {
    title: "The Departure Circle",
    category: "Civic life",
    after: 0,
    map: "orchard",
    overview:
      "A seat on a ship out of Nacre used to be a family secret. The Departure Circle began when people waiting on the same quay got talking. Between them they had a pilot, enough fare for a crossing and nowhere to sleep.",
    detail:
      "The Circle still keeps beds near the water for anyone thinking of leaving. A bed is yours for the night even if you decide to go home in the morning.",
  },
  {
    title: "The garden bell",
    category: "Canal depot",
    after: 1,
    map: "depot",
    overview:
      "A wire finer than a sewing needle runs through the tiles behind the dispatch desk. On the end of it hangs a brass bell, dented along the lip from years of being struck in the same place.",
    detail:
      "For seventeen years it hung there quietly. As the Span emptied and the depot took the weight of the moving streets, it rang once.",
  },
  {
    title: "The Safekeeping",
    category: "Rescue fleet",
    after: 1,
    map: "receiving",
    overview:
      "The ships approaching Receiving belong to a society descended from the survivors of several lost habitats. The fleet carries mobile clinics, whole streets of folding beds and spare engines powerful enough to tow a stricken ship.",
    detail:
      "Their oldest teaching goes from parent to child. You can find another home. You cannot replace a person.",
  },
  {
    title: "The clamps",
    category: "Fleet machinery",
    after: 2,
    map: "receiving",
    overview:
      "One jaw bites into the street on either side of a moving joint. With the bolts driven home, the two halves hold still long enough to load an evacuation train. The teeth leave a mark in the paving the size of a front door.",
    detail:
      "Renn’s ships brought enough clamps to pin the streets of Nacre together. When the fleet came down on Receiving, the floor of the depot jumped with each bolt driven home.",
  },
  {
    title: "The prison train",
    category: "Receiving",
    after: 3,
    map: "receiving",
    overview:
      "The market cars used to bring fruit straight off the boats. Their doors could be latched from the platform to keep the load from spilling on a steep turn. The fleet found a use for those latches.",
    detail:
      "When Crew Seven broke the train free, the carriages carried the sound of every wheel over the joints in the track. From the platform came a different sound. A civilian navigator was trying to reach Iven Ro.",
  },
  {
    title: "The lower kitchen",
    category: "Household lines",
    after: 4,
    map: "civic",
    overview:
      "There’s a switch in the lower kitchen that springs open when you let go. Press it and a length of copper in the wall carries your voice to whatever kitchen is touching the other end.",
    detail:
      "This Turn it touched the High Orchard. Seventeen years after the district slipped away, a cook answered. Mara Ell was standing close enough to hear her mother take a breath.",
  },
  {
    title: "Low Orchard reservoir",
    category: "Truce",
    after: 5,
    map: "orchard",
    overview:
      "The Low Orchard trees grow along the bank with their roots in the cracks between the stones. Ferries tie up under the branches. In season a pilot can pick breakfast without leaving the wheel.",
    detail:
      "The truce held for one crossing. Out on the reservoir a single lamp shows twice, once on deck and once in the water. A family searching the far shore and a ship hunting a fugitive have the same good view.",
  },
  {
    title: "The Quiet Map",
    category: "Working model",
    after: 6,
    map: "works",
    overview:
      "Turn the brass handle slowly and a whole city moves under your hand. The little streets slide past one another on curved rails. At the end of the run, three hooks turn out to meet the High Orchard.",
    detail:
      "It takes a weight falling down the shaft to lift the district into reach of all three anchors. There is one spare weight on the ring. In the palm of your hand it’s a little strip of brass with a tram track down the middle. It’s the Span.",
  },
  {
    title: "The High Orchard",
    category: "Lost district",
    after: 6,
    map: "orchard",
    overview:
      "Last Turn the bridge was cut before the High Orchard could be emptied. As the district fell away from the city, the hot springs went with it. The water was too hot to drink straight from the ground. In the kitchens it came to the boil in seconds.",
    detail:
      "For seventeen years the district grew food under lamps and drew water from the springs. Now the water is failing. The ferries can’t reach across the gap. The whole district has to come home.",
  },
  {
    title: "The ring under strain",
    category: "Stabilizer works",
    after: 7,
    map: "works",
    overview:
      "The ring carries the load of the moving shells. Every joint held still by the fleet’s clamps put a little more of that load on the next. Down in the works the metal began to sing.",
    detail:
      "When Crew Seven severed the clamps, the note fell so low it could only be felt. The ring held. For the first time in seventeen years the High Orchard was coming round to the depot side.",
  },
  {
    title: "Three crossings",
    category: "Evacuation",
    after: 8,
    map: "civic",
    overview:
      "As the sky turned, the Span swung out of sight of the landing. From the other end of the kitchen line the High Orchard could see the ferries below. The cook who used to call out supper called the pilots through.",
    detail:
      "Three crossings carried people off the Span. The last tram ran out along the empty street. Behind it, every house still had a number, every door a key.",
  },
  {
    title: "The garden door",
    category: "Canal depot",
    after: 9,
    map: "depot",
    overview:
      "The Span fell down the shaft. The pull of it lifted the High Orchard until the three anchors caught. In the depot the door that used to open onto the bridge stood shut for a moment, with light showing underneath.",
    detail:
      "The orchard is on the other side now. There’s a little patch of bare wood on the door at shoulder height, worn smooth by everyone who ever pushed through on the way home.",
  },
];

export function encyclopedia(through: number) {
  return articles.filter((entry) => entry.after <= through);
}
