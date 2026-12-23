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
      "A city built in layers, with streets on surfaces that look like ceilings from the quay below. Residents call each inhabited layer a shell. A street address gives the shell, the door and, in small print, the nearest working threshold.",
    detail:
      "The Glass Frontier holds many connected habitats. What a doorway does in Nacre tells a visitor very little about the next place they’ll land.",
  },
  {
    title: "The Long Turn",
    category: "Calendar",
    after: 0,
    map: "anchor",
    overview:
      "Every seventeen local years, Nacre takes three days to change which passages meet. A school wall becomes the approach to a bridge. An orchard reaches its winter reservoir. The school and the trees stay where they are.",
    detail:
      "There are adults working this Turn who slept through the last one in a basket. Older crews walk them around the long way before showing them which walls will open.",
  },
  {
    title: "Thresholds and anchors",
    category: "Public works",
    after: 0,
    map: "works",
    overview:
      "A threshold is a place where two routes can meet. An anchor holds its frame steady under the strain of changing neighbours. Look for violet paint at a crossing due to move.",
    detail:
      "A good inspection means walking both approaches. A sound frame on the depot side is small comfort to someone facing a flight of stairs on the other.",
  },
  {
    title: "The Turnward",
    category: "Civic service",
    after: 0,
    map: "depot",
    overview:
      "The municipal crews paint temporary routes, brace crossings and help people move before a shift. A crew carries medical supplies and enough tools to cut its way out of a room.",
    detail:
      "Crew Seven works out of the canal depot. Before a Turn, the dispatch desk takes requests for a hand on the stairs. After it, the same desk takes reports of where the stairs ended up.",
  },
  {
    title: "The Nacre Assembly",
    category: "Government",
    after: 0,
    map: "civic",
    overview:
      "The districts elect coordinators who fund the Turnward and negotiate with visitors. During a Turn a smaller committee can issue urgent route orders in the Assembly’s name.",
    detail:
      "The person who signs an order keeps one copy. A second goes to the civic archive. At a public hearing a resident can ask for both to be read side by side.",
  },
  {
    title: "The Departure Circle",
    category: "Civic life",
    after: 0,
    map: "orchard",
    overview:
      "Long before the rescue ships came, neighbours met after work to find passages out of Nacre. The Circle matches travellers with pilots, a place to wait and someone to carry a letter back.",
    detail:
      "The Circle has a simple test for a pilot. If a passenger changes their mind at the top of the gangway, who carries the bag back down?",
  },
  {
    title: "Receiving",
    category: "District",
    after: 1,
    map: "receiving",
    overview:
      "Passengers off a ship share a platform with the market trams. The dock was built this way so a worker could unload a whole harvest between tides.",
    detail:
      "One row of barriers can stop both a tram and a ship’s passengers. When that happens, the keys in the east office become the only public way to release the gates.",
  },
  {
    title: "The Safekeeping",
    category: "Visiting society",
    after: 1,
    map: "receiving",
    overview:
      "Descendants of survivors from several lost habitats travel together in rescue fleets. Their ships carry survey teams, mobile clinics and enough empty berths to take whole districts aboard.",
    detail:
      "Their oldest teaching goes from parent to child. You can find another home. You cannot replace a person. It explains both the empty berths and the restraints in the lockers beneath them.",
  },
  {
    title: "Emergency custody",
    category: "Fleet doctrine",
    after: 2,
    map: "receiving",
    overview:
      "When a commander believes local pressure makes free consent impossible, the fleet can take control of transit and order evacuation. Officers call the act of taking someone aboard a retrieval.",
    detail:
      "Some Circle volunteers took work as auxiliaries to get the quays open. Once custody began, even a willing passenger needed an officer’s permission to walk back down the ramp.",
  },
  {
    title: "The return channel",
    category: "Communications",
    after: 3,
    map: "depot",
    overview:
      "A transit key opens more than a gate. It also releases correspondence held for travellers whose passages the Assembly has yet to recognize.",
    detail:
      "Each month a navigator sent the depot a message for Iven Ro. The system accepted every one. When the key turned, six years of mail arrived together.",
  },
  {
    title: "The lower kitchen",
    category: "Household record",
    after: 4,
    map: "civic",
    overview:
      "Three occupied homes were marked empty on the evacuation register. With the household lines cut, a cook beat a spoon on a water pipe until somebody came upstairs.",
    detail:
      "The switch in the lower kitchen springs open as soon as a hand lets go. Anyone can hold it. That makes it possible to trade places and keep talking while the next person puts dinner on.",
  },
  {
    title: "The reservoir crossing",
    category: "Civilian passage",
    after: 5,
    map: "orchard",
    overview:
      "The orchard ferry carries fruit on its lower deck and passengers above. The civilian pilots negotiated a pause in retrievals long enough to take a roll at the landing.",
    detail:
      "A signature can prove someone boarded by choice. A published name can also tell a pursuer which ship to follow. The pilot needs a head count. Who needs the names is a harder question.",
  },
  {
    title: "The Quiet Map",
    category: "Civic archive",
    after: 6,
    map: "works",
    overview:
      "Superimpose generations of Turnward surveys. The busy lines show a street changing neighbours. The quiet parts show the connections people have always been able to count on, including the supply route to the orchard.",
    detail:
      "Three anchor readings have drifted outside that history. The Assembly’s committee had the forecast before the fleet arrived. The fleet detected the fractures but had only a single view of the changing streets.",
  },
  {
    title: "The stabilization lock",
    category: "Fleet machinery",
    after: 6,
    map: "works",
    overview:
      "A relay drives clamps that pin neighbouring surfaces together. At a damaged dock that can buy a rescue team precious minutes. Applied across Nacre, the lock holds an entire city in one part of its cycle.",
    detail:
      "The orchard relies on the next alignment to draw water. Keep the current one and the trees go dry. The same danger faces the heating and cultivation lines across the shells.",
  },
  {
    title: "The paired test",
    category: "Evidence",
    after: 7,
    map: "works",
    overview:
      "Vale and Tarn took readings at both ends of the orchard supply. Every time the lock drew current, the water stopped. When it let go, both needles rose.",
    detail:
      "People listening over a household line could hear the test for themselves. The sharp knock is the valve. The silence after it is the part that matters.",
  },
  {
    title: "The kitchen hearing",
    category: "Public record",
    after: 8,
    map: "civic",
    overview:
      "The emergency committee shut the public feed. Residents lent their kitchen line to the Assembly. With each change of hands on the switch, another witness could put a question to the people who signed the orders.",
    detail:
      "Mora named the vote that buried the forecast. Mara named the crew that carried out the routing order. Both names went into the same record.",
  },
  {
    title: "The garden door",
    category: "New survey",
    after: 9,
    map: "depot",
    overview:
      "The depot now opens directly onto the orchard. A buried wire behind the dispatch desk reaches the pickers’ bell again. Two rings mean there’s fruit to spare.",
    detail:
      "A brass plate by the threshold still lists the old canal approach. The first entry in the new maintenance book asks for a second hook beside it, for a basket.",
  },
];

export function encyclopedia(through: number) {
  return articles.filter((entry) => entry.after <= through);
}
