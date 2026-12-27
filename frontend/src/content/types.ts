export type CampaignAct = "I" | "II" | "III" | "Epilogue";
export type Point = Readonly<{ x: number; y: number }>;

export interface MissionDefinition {
  readonly id: string;
  readonly sequence: number;
  readonly act: CampaignAct;
  readonly title: string;
  readonly location: string;
}

export interface CharacterDefinition {
  readonly id: string;
  readonly combatIdentity: string;
  readonly branches: readonly [string, string];
}

export type EnemyKind = "human" | "drone" | "rig";

export interface EnemyDefinition {
  readonly id: string;
  readonly name: string;
  readonly kind: EnemyKind;
  readonly purpose: string;
  readonly intent: string;
  readonly counterplay: string;
}

export interface SkillChoiceDefinition {
  readonly id: string;
  readonly characterId: string;
  readonly tier: 1 | 2 | 3;
  readonly branch: string;
  readonly name: string;
  readonly effect: string;
}

/** Visits belong to the two walks. Everything else is a fight. */
export type TaskKind = "breach" | "defeat" | "hold" | "protect" | "escort" | "visit";
export type Reward = "heal" | "cover" | "spotlight";

export interface TaskDefinition {
  id: string;
  kind: TaskKind;
  position: Point;
  needed: number;
  optional: boolean;
  /** Objectives that must be finished first. */
  after: readonly string[];
  /** Hits a protected object or escorted vehicle can take. Zero means it cannot be hit. */
  integrity: number;
  /** Tiles an escort follows, starting with the launch point. */
  track: readonly Point[];
  reward: Reward | null;
}

/** Hunters attack the crew, contesters go for an objective, guards hold a post, runners leave. */
export type Assignment = "hunt" | "contest" | "guard" | "flee";

export interface Post {
  role: string;
  position: Point;
  assignment: Assignment;
  /** Objective this opponent contests, guards or is the target of. */
  goal: string | null;
  cast: string | null;
  exit: Point | null;
  /** Finished objective that keeps this opponent out of the fight. */
  unless: string | null;
}

export interface Wave {
  /** An objective key, a progress step such as "hold.1", or "final" for the last primary. */
  when: string;
  units: readonly Post[];
  trigger: string | null;
}
