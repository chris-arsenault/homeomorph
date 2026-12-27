import type { Assignment, Point, Post, TaskKind } from "../content/types";
export type { Point } from "../content/types";
export type Condition = "marked" | "restrained" | "braced" | "jammed" | "exposed";
export type Side = "crew" | "enemy";
export type Action =
  | "move"
  | "strike"
  | "guard"
  | "assist"
  | "interact"
  | "core1"
  | "core2"
  | "skill1"
  | "skill2"
  | "skill3";

export interface Unit {
  id: string;
  template: string;
  name: string;
  side: Side;
  kind: "human" | "drone" | "rig";
  position: Point;
  vitality: number;
  maximumVitality: number;
  armor: number;
  power: number;
  range: number;
  movement: number;
  guard: number;
  conditions: Condition[];
  restraintSource: string | null;
  ready: boolean;
  surrendered: boolean;
  moved: boolean;
  used: string[];
  skills: string[];
  assignment: Assignment;
  goal: string | null;
  exit: Point | null;
  /** Someone from the shore is walking beside this worker. */
  leading: boolean;
}

export interface Intent {
  unitId: string;
  destination: Point;
  targetId: string | null;
  action: "strike" | "lock" | "guard" | "sabotage";
  path: Point[];
  aim: Point | null;
}

export interface Objective {
  id: string;
  name: string;
  kind: TaskKind;
  position: Point;
  needed: number;
  progress: number;
  integrity: number;
  /** The chance to finish this optional objective has gone. */
  failed: boolean;
  optional: boolean;
  flag: string | null;
}

export interface Arrival {
  id: string;
  post: Post;
  round: number;
}

export interface RadioEntry {
  radio: string[];
}

export type LogEntry = string | RadioEntry;

export interface Battle {
  route: string[];
  mission: number;
  round: number;
  tiles: string[];
  units: Unit[];
  objectives: Objective[];
  activeId: string | null;
  ap: number;
  intents: Intent[];
  shifted: boolean;
  /** Announced opponents who have not reached the board. */
  incoming: Arrival[];
  /** Waves already called, by their authored key. */
  called: string[];
  /** Most primary progress held at the end of any round. A round that adds none calls a patrol. */
  ground: number;
  pressure: number;
  outcome: "playing" | "won" | "lost";
  storyEvents: number;
  log: LogEntry[];
}

export interface Difficulty {
  name: "Story" | "Standard" | "Exacting" | "Custom";
  rewinds: number;
  waveDelay: number;
  waveExtra: number;
  eliteVitality: number;
  pressureLimit: number;
  preview: number;
}

export interface Session {
  version: 2;
  page: number;
  reading: string | null;
  seed: number;
  chatter: Record<number, string>;
  found: string[];
  placements: Record<string, string>;
  stage: "opening" | "introduction" | "briefing" | "battle" | "debrief" | "interlude" | "ending";
  mission: number;
  completed: number[];
  roster: string[];
  skills: Record<string, string[]>;
  story: string[];
  difficulty: Difficulty;
  battle: Battle | null;
  checkpoint: Battle | null;
  rewindsUsed: number;
}

export type Command =
  | { type: "select"; unitId: string }
  | { type: "act"; action: Action; target: Point }
  | { type: "end" };

export interface Transition {
  state: Battle;
  legal: boolean;
  message: string;
}
