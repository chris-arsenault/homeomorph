// Version one merged several rescues and decisions into one benefit.
// Keep the benefit without claiming a particular optional task was completed.
const legacy: Record<string, string> = {
  "careful-routes": "wall=opened",
  "shared-repair": "repair=yes",
  "open-passage": "passage=yes",
  mercy: "enemy=spared",
  "local-truth": "guard=yes",
  "public-passengers": "ferry=lanterns",
  "private-passengers": "ferry=dark",
  "private-records": "shelter=found",
  "independent-repair": "ring=dockhands",
  "mora-speaks": "tram=mora",
  "nera-speaks": "tram=nera",
  "ari-trusted": "passage=yes",
  "open-oversight": "tow=garden",
  "shared-authority": "tow=workshop",
  "report-stay": "morning=stay",
  "report-passage": "morning=sail",
  "report-repair": "morning=build",
};

// The first Yarnomancy export used short placement IDs in version-two saves.
const banterIds = new Map([
  ["at-screw", "the-missing-screwdriver"],
  ["at-pear", "lunch"],
  ["at-short", "the-scenic-route"],
  ["at-chalk", "chalk-dust"],
  ["at-steps", "counting"],
  ["at-boots", "boots"],
  ["at-orders", "flight-school"],
  ["at-pin", "the-collar"],
  ["at-route", "lanterns"],
]);
const discoveryIds = new Map([
  ["at-label", "a-brass-luggage-tag"],
  ["at-recipe", "a-floury-page"],
  ["at-rent", "a-room-to-let"],
  ["at-post", "a-postcard-with-two-stamps"],
  ["at-yard", "depot-chalkboard"],
  ["at-ship", "a-childs-ferry-ticket"],
  ["at-med", "inside-a-bandage-tin"],
  ["at-tower", "a-folded-timetable"],
]);

function remapEntries(value: unknown, ids: ReadonlyMap<string, string>) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, id]) => [
      key,
      typeof id === "string" ? (ids.get(id) ?? id) : id,
    ])
  );
}

function updatePlacementIds(old: Record<string, unknown>) {
  const { found, placements, chatter } = old;
  return {
    ...old,
    reading: old.reading === undefined ? null : old.reading,
    found: Array.isArray(found)
      ? found.map((id) => (typeof id === "string" ? (discoveryIds.get(id) ?? id) : id))
      : found,
    placements: remapEntries(placements, discoveryIds),
    chatter: remapEntries(chatter, banterIds),
  };
}

export function migrate(old: Record<string, unknown>) {
  if (old.version === 2) return updatePlacementIds(old);
  if (old.version !== 1) return old;
  const { flags, ...rest } = old;
  if (
    !Array.isArray(flags) ||
    !flags.every((f) => typeof f === "string" && Object.prototype.hasOwnProperty.call(legacy, f))
  )
    throw Error("Damaged campaign flags.");
  const story = new Set<string>(flags.map((f) => legacy[f]));
  const completed = Array.isArray(old.completed) ? old.completed.length : 0;
  recover(story, flags, completed);
  return {
    ...rest,
    version: 2,
    page: 0,
    reading: null,
    seed: 0,
    chatter: {},
    found: [],
    placements: {},
    story: [...story],
  };
}
function recover(story: Set<string>, flags: string[], completed: number) {
  if (flags.includes("open-passage")) story.add("iven=sails");
  if (flags.includes("shared-repair") && flags.includes("local-truth"))
    story.add("renn=stand-down");

  if (flags.includes("ari-trusted")) story.add("iven=sails");
  recoverDecisions(story, flags, completed);
}
function recoverDecisions(story: Set<string>, flags: string[], completed: number) {
  if (
    completed >= 5 &&
    !flags.includes("public-passengers") &&
    !flags.includes("private-passengers")
  )
    story.add("ferry=ari");
  if (completed >= 8 && !flags.includes("mora-speaks") && !flags.includes("nera-speaks"))
    story.add("tram=ari");
  if (completed >= 7 && !flags.includes("independent-repair")) story.add("ring=vale");
}
